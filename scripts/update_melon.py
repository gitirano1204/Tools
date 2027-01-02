#!/usr/bin/env python3
"""멜론 TOP100 차트를 긁어 data/melon-top100.json 을 만든다.

- 멜론 차트 페이지(서버 렌더링 HTML) 파싱: 순위/곡명/가수/앨범/앨범커버/장르
- 각 곡을 YouTube 검색 결과와 대조해 재생 가능한(embed 허용) videoId 매핑
- 표준 라이브러리만 사용 (GitHub Actions / 로컬 공용)

사용법:
  python3 music/scripts/build_genres.py          # 전체·장르·추천 한 번에 갱신(일일 자동화가 쓰는 경로)
  python3 scripts/update_melon.py                 # 전체(melon-top100.json)만 빠르게 갱신
  python3 scripts/update_melon.py --no-genre      # 장르 상세 조회 생략(빠름)
  python3 scripts/update_melon.py --limit 5 --out /tmp/test.json

- 이 파일의 search_youtube/score_candidate/find_video/fetch_genre 는 build_genres.py 가 재사용한다.
- 단독 실행하면 melon-top100.json 을 예전 스키마(chart·chartId·code 없음)로 덮어쓰므로 일상 갱신은 build_genres.py 를 쓰는 것이 맞다.
"""
from __future__ import annotations

import argparse
import datetime as dt
import html as htmlmod
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

KST = dt.timezone(dt.timedelta(hours=9))
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0 Safari/537.36"
)
CHART_URL = "https://www.melon.com/chart/index.htm"
SONG_URL = "https://www.melon.com/song/detail.htm?songId={}"
MELON_HEADERS = {"User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9"}
YT_HEADERS = {
    "User-Agent": UA,
    "Accept-Language": "ko-KR,ko;q=0.9",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
}


def http_get(url: str, headers: dict, timeout: int = 25, retries: int = 2) -> str:
    last = None
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as res:
                raw = res.read()
                charset = res.headers.get_content_charset() or "utf-8"
                return raw.decode(charset, "replace")
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(1.2 * (attempt + 1))
    raise RuntimeError(f"GET 실패 {url}: {last}")


def strip_tags(s: str) -> str:
    s = re.sub(r"<[^>]+>", "", s)
    s = htmlmod.unescape(s)
    return re.sub(r"\s+", " ", s).strip()


def parse_chart(page: str) -> list[dict]:
    """멜론 차트 HTML -> 곡 목록(순위순)."""
    rows = re.findall(r'<tr[^>]*data-song-no="(\d+)"[^>]*>(.*?)</tr>', page, re.S)
    songs: list[dict] = []
    for song_id, row in rows:
        if 'class="ellipsis rank01"' not in row:
            continue
        # 곡명: rank01 안의 재생 링크
        seg = row[row.find('class="ellipsis rank01"'):]
        tm = re.search(r"<a[^>]*>([^<]+)</a>", seg)
        title = htmlmod.unescape(tm.group(1)).strip() if tm else ""

        # 가수: rank02 안의 앵커 텍스트 전부(공동 가수 포함)
        a = row.find('class="ellipsis rank02"')
        artist = ""
        if a >= 0:
            part = row[a:]
            cut = part.find('ellipsis rank03')
            if cut > 0:
                part = part[:cut]
            names: list[str] = []
            for name in re.findall(r"<a[^>]*>([^<]+)</a>", part):
                name = htmlmod.unescape(name).strip()
                if name and name not in names:
                    names.append(name)
            artist = ", ".join(names)

        # 앨범명: rank03
        album = ""
        b = row.find('class="ellipsis rank03"')
        if b >= 0:
            part = row[b: b + 1500]
            am = re.search(r"<a[^>]*>([^<]+)</a>", part)
            if am:
                album = htmlmod.unescape(am.group(1)).strip()

        # 앨범 커버
        cm = re.search(r'<img[^>]+src="(https://cdnimg\.melon\.co\.kr/[^"]+)"', row)
        cover = cm.group(1) if cm else ""

        if title:
            songs.append(
                {
                    "rank": len(songs) + 1,
                    "title": title,
                    "artist": artist,
                    "album": album,
                    "albumArt": cover,
                    "songId": song_id,
                }
            )
        if len(songs) >= 100:
            break
    return songs


def fetch_genre(song_id: str) -> str:
    if not song_id:
        return ""
    try:
        page = http_get(SONG_URL.format(song_id), MELON_HEADERS, timeout=20, retries=1)
        m = re.search(r"<dt>\s*장르\s*</dt>\s*<dd>(.*?)</dd>", page, re.S)
        if m:
            return strip_tags(m.group(1))
    except Exception:  # noqa: BLE001
        pass
    return ""


# ---------------------------------------------------------------------------
# YouTube 검색 매핑
# ---------------------------------------------------------------------------
# 제목/채널에 있으면 강하게 감점하는 단어 (리메이크·가사영상·직캠 등)
_BAD_WORDS = (
    "1시간", "한시간", "연속재생", "playlist", "플레이리스트", "모음", "매쉬업", "mashup",
    "reaction", "리액션", "cover", "커버", "piano", "피아노", "inst", "반주",
    "악보", "dance practice", "안무", "직캠", "fancam", "shorts", "쇼츠", "틱톡",
    "리믹스", "remix", "rem/x", "sped up", "slowed", "8d", "노래방", "karaoke", "tutorial", "튜토리얼",
    "loop", "asmr", "가사", "lyrics", "color coded", "번역", "해석", "한글자막", "원곡",
    "nightcore", "cmv", "カナルビ", "日本語", "일본어",
)
# 살짝만 감점(공식 라이브 클립이 정본인 곡도 있음)
_SOFT_BAD = ("live", "라이브", "stage", "무대", "concert", "콘서트", "음방", "음악방송", "방송")
_BAD_CHANNEL = ("lyrics", "가사", "music", "뮤직", "노래", "kpop", "케이팝", "playlist", "플레이리스트")

# --- 공식 음원 우선 매칭 규칙 -------------------------------------------------
# 티끌튜브는 음악을 듣는 앱이라 뮤직비디오(MV)·퍼포먼스 영상보다 스튜디오 음원이 정답이다.
# 1) Topic 채널: 유튜브 뮤직이 제공하는 자동 생성 아트 트랙(예: "ILLIT - Topic")  → 강한 가점
# 2) "Official Audio" / "Official Sound" / "Official Track" 표기                → 강한 가점
# 3) 제목에 "Audio"만 있는 트랙                                                → 중간 가점
# 4) MV·뮤직비디오·티저·퍼포먼스·직캠성 영상은 감점(음원 후보가 없을 때만 폴백)
# ---------------------------------------------------------------------------
_GOOD_WORDS = (
    "official audio", "official sound", "official track", "오피셜 오디오", "공식 음원", "official audio only",
)
_AUDIO_WORDS = ("audio", "오디오")
_MV_WORDS = (
    "official mv", "official music video", "music video", "official video", "m/v", "m.v", "mv",
    "뮤직비디오", "뮤비", "performance video", "performance ver", "choreography", "dance practice",
    "teaser", "티저", "visualizer", "visual artwork", "special video", "lyric video",
    "studio choom", "스튜디오 춤", "릴레이댄스",
)


def _has_token(text: str, word: str) -> bool:
    """영문 단어는 토큰 경계로(예: 'improve' 안의 'mv' 오탐 방지), 한글은 부분 문자열로 검사."""
    if re.search(r"[a-z]", word):
        return re.search(r"(?<![a-z0-9])" + re.escape(word) + r"(?![a-z0-9])", text) is not None
    return word in text


def _core_title(title: str) -> str:
    """괄호 부제(Feat.·OST 등)를 뗀 핵심 곡명."""
    t = re.sub(r"\(.*?\)|\[.*?\]|（.*?）", " ", title)
    t = re.sub(r"\s+", " ", t).strip()
    return t or title.strip()


def _title_present(needle: str, cand_title: str, ntt: str) -> bool:
    """곡명(조각)이 후보 제목에 있는지 — 짧은 곡명이 다른 단어 안에 우연히 들어가는 오탐 방지.

    예: '고백'이 '취중고백' 안에서, '자니'가 다른 곡 제목 안에서 걸리는 것을 막는다.
    원문 경계 일치를 먼저 보고, 4자 이상으로 긴 곡명만 정규화 부분 일치를 허용.
    """
    needle = (needle or "").strip()
    if not needle:
        return False
    nl = cand_title.lower()
    words = [re.sub(r"^[\W_]+|[\W_]+$", "", w) for w in re.split(r"\s+", needle.lower())]
    words = [w for w in words if w]
    if not words:
        return False
    pat = r"(?<![가-힣a-z0-9])" + r"\s*".join(re.escape(w) for w in words) + r"(?![가-힣a-z0-9])"
    if re.search(pat, nl):
        return True
    nt = norm(needle)
    return len(nt) >= 4 and nt in ntt


_MR_RE = re.compile(r"[\(\[\{]\s*mr\.?\s*[\)\]\}]|(?<![가-힣a-z0-9])mr\s*$", re.I)
# 원곡이 아닌 다른 버전(어쿠스틱·리메이크 등) — 원곡 음원이 있으면 그쪽을 우선
_VERSION_WORDS = ("acoustic", "instrumental", "orchestral", "cassette", "remake", "version", "ver")


def is_mr_track(cand: dict) -> bool:
    """반주(MR)·노래방 트랙인지."""
    t = (cand.get("title") or "").strip()
    ch = (cand.get("channel") or "").lower()
    if _MR_RE.search(t):
        return True
    return any(w in ch for w in ("노래방", "noraebang", "karaoke"))


def is_topic_channel(channel: str) -> bool:
    """유튜브 뮤직 자동 생성 아트 트랙 채널('아티스트 - Topic')인지."""
    raw = (channel or "").lower()
    return norm(raw).endswith("topic") or " - topic" in raw or raw.endswith("- topic")


def is_audio_title(cand: dict) -> bool:
    """뮤직비디오·티저·퍼포먼스·가사영상·반주가 아닌 음원 트랙 후보인지."""
    t = (cand.get("title") or "").lower()
    ch = (cand.get("channel") or "").lower()
    if is_mr_track(cand):
        return False
    if any(w in t for w in _BAD_WORDS):  # 커버·가사·리액션·노래방 등은 음원 우선 후보에서 제외
        return False
    if is_topic_channel(ch):
        return True
    text = t + " " + ch
    if any(_has_token(text, w) for w in _MV_WORDS):
        return False
    if any(_has_token(text, w) for w in _GOOD_WORDS):
        return True
    return any(_has_token(text, w) for w in _AUDIO_WORDS)


def norm(s: str) -> str:
    s = s.lower()
    s = re.sub(r"[\s\W_]+", "", s, flags=re.UNICODE)
    return s


def artist_parts(artist: str) -> list[str]:
    """'아일릿(ILLIT), OO' -> ['아일릿', 'ILLIT', 'OO']"""
    parts: list[str] = []
    for chunk in re.split(r"[,/&]|\s+(?:feat\.?|ft\.?|with)\s+", artist, flags=re.I):
        chunk = chunk.strip()
        if not chunk:
            continue
        parts.append(chunk)
        for sub in re.findall(r"\(([^)]+)\)", chunk):
            parts.append(sub)
        parts.append(re.sub(r"\([^)]*\)", "", chunk).strip())
    out: list[str] = []
    for p in parts:
        p = p.strip()
        if p and len(norm(p)) >= 2 and p not in out:
            out.append(p)
    return out


def parse_iso_duration(text: str) -> int:
    if not text:
        return 0
    parts = text.split(":")
    try:
        nums = [int(p) for p in parts]
    except ValueError:
        return 0
    sec = 0
    for n in nums:
        sec = sec * 60 + n
    return sec


def search_youtube(query: str) -> list[dict]:
    url = "https://www.youtube.com/results?search_query=" + urllib.parse.quote(query) + "&hl=ko&gl=KR"
    page = http_get(url, YT_HEADERS, timeout=25, retries=1)
    m = re.search(r"var ytInitialData = (\{.*?\});</script>", page)
    if not m:
        return []
    try:
        data = json.loads(m.group(1))
    except Exception:  # noqa: BLE001
        return []

    out: list[dict] = []

    def walk(o):
        if isinstance(o, dict):
            if "videoRenderer" in o:
                v = o["videoRenderer"]
                vid = v.get("videoId")
                if vid:
                    title = "".join(r.get("text", "") for r in v.get("title", {}).get("runs", []))
                    ch_runs = v.get("ownerText", {}).get("runs", [])
                    channel = ch_runs[0].get("text", "") if ch_runs else ""
                    length = v.get("lengthText", {}).get("simpleText", "")
                    views_txt = v.get("viewCountText", {}).get("simpleText", "")
                    views = 0
                    vm = re.search(r"([\d,]+)", views_txt.replace("조회수", "").replace("회", ""))
                    if vm:
                        try:
                            views = int(vm.group(1).replace(",", ""))
                        except ValueError:
                            views = 0
                    out.append(
                        {
                            "videoId": vid,
                            "title": title,
                            "channel": channel,
                            "length": length,
                            "seconds": parse_iso_duration(length),
                            "views": views,
                        }
                    )
            for val in o.values():
                walk(val)
        elif isinstance(o, list):
            for val in o:
                walk(val)

    walk(data)
    return out


def score_candidate(cand: dict, title: str, artist: str) -> float:
    import math

    nt = cand["title"].lower()
    parts = artist_parts(artist)
    ntt = norm(cand["title"])
    nch = norm(cand["channel"])
    nch_raw = cand["channel"].lower()
    secs = cand["seconds"]
    score = 0.0
    if not secs:
        return -100.0  # live 등 길이 없는 영상 제외
    if secs < 75:
        return -100.0  # 1분 안팎 티저·쇼츠·댄스 클립 제외
    if 90 <= secs <= 420:
        score += 2.0
    elif secs <= 600:
        score += 0.3
    else:
        score -= 6.0  # 1시간 혼합본 등

    if _title_present(title, cand["title"], ntt):
        score += 4.0
    else:
        # 핵심 곡명(괄호 부제 제외) 기준으로 먼저 보고, 안 되면 전체 곡명 기준(부제만 있는 영상 등)
        def _ratio(src: str) -> float:
            ws = [w for w in re.split(r"[\s()\[\]'\"’‘“”]+", src.lower()) if norm(w)]
            if not ws:
                return 0.0
            return sum(1 for w in ws if _title_present(w, cand["title"], ntt)) / len(ws)

        ratio = max(_ratio(_core_title(title)), _ratio(title))
        score += 3.0 * ratio
        if ratio < 0.7:
            # 곡명이 사실상 없는 영상(같은 가수 다른 곡 M/V 등) — 공식 음원 가점이 있어도 못 이기게 강하게 배제
            score -= 20.0
    if is_mr_track(cand):
        score -= 12.0  # 반주(MR)·노래방 트랙은 음원이 아니다

    # 가수: 표기(한글/영문) 중 하나라도 제목·채널에 있으면
    in_title = any(norm(p) in ntt for p in parts)
    in_chan = any(norm(p) in nch for p in parts)
    if in_title:
        score += 2.5
    if in_chan:
        score += 3.0

    for w in _BAD_WORDS:
        if w in nt:
            score -= 5.0
    for w in _SOFT_BAD:
        if w in nt:
            score -= 1.8
            break
    for w in _BAD_CHANNEL:
        if w in nch_raw and not in_chan:
            score -= 1.5
            break

    # 공식 음원 우선: Topic 아트 트랙 > Official Audio > Audio > (폴백) MV·영상
    mv_text = nt + " " + nch_raw
    topic = is_topic_channel(cand["channel"])
    if topic:
        score += 6.0  # 유튜브 뮤직 자동 생성 공식 음원
    if any(_has_token(mv_text, w) for w in _GOOD_WORDS):
        score += 5.0  # "Official Audio" 등 공식 음원 표기
    elif any(_has_token(mv_text, w) for w in _AUDIO_WORDS):
        score += 2.5  # "Audio"만 있는 음원 트랙
    if any(_has_token(mv_text, w) for w in _MV_WORDS):
        score -= 5.0  # MV·뮤직비디오·티저·퍼포먼스 영상은 감점(음원이 없을 때만 폴백)
    if any(_has_token(mv_text, w) for w in _VERSION_WORDS):
        score -= 1.5  # 어쿠스틱·리메이크 등 다른 버전은 원곡보다 뒤로
    if "official" in nch_raw or "official" in nt or "오피셜" in nt:
        score += 0.5

    # 조회수: 로그 스케일 미세 가중 (1만=0, 100만≈0.6, 1억≈1.2)
    if cand["views"] > 0:
        score += max(0.0, min(1.2, (math.log10(cand["views"]) - 4) * 0.3))
    return score


def oembed_ok(video_id: str) -> bool:
    url = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(
        f"https://www.youtube.com/watch?v={video_id}", safe=""
    )
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=12) as res:
            return res.status == 200
    except Exception:  # noqa: BLE001
        return False


def _hit_of(cand: dict) -> dict:
    return {
        "videoId": cand["videoId"],
        "ytTitle": cand["title"],
        "ytChannel": cand["channel"],
        "ytSeconds": cand["seconds"],
    }


def find_video(song: dict) -> dict | None:
    """공식 음원(Topic/Official Audio)을 먼저 찾고, 없을 때만 MV·영상으로 폴백."""
    title, artist = song["title"], song["artist"]
    queries = [
        f"{artist} {title} official audio",
        f"{artist} {title} audio",
        f"{artist} {title}",
    ]
    min_score = 2.0
    fallback: dict | None = None
    fallback_score = -1e9
    for q in queries:
        try:
            cands = search_youtube(q)
        except Exception:  # noqa: BLE001
            cands = []
        if not cands:
            time.sleep(1.0)
            continue
        ranked = sorted(cands[:20], key=lambda c: score_candidate(c, title, artist), reverse=True)
        checked = 0
        for c in ranked:
            sc = score_candidate(c, title, artist)
            if sc < min_score:
                break
            if is_audio_title(c):  # 음원 후보를 최우선으로
                checked += 1
                if oembed_ok(c["videoId"]):
                    return _hit_of(c)
                time.sleep(0.15)
                if checked >= 3:
                    break
            elif sc > fallback_score:  # MV 등은 폴백 후보로만 보관
                fallback, fallback_score = c, sc
        time.sleep(0.6)
    # 음원 후보가 하나도 없었을 때만 영상으로 폴백
    if fallback is not None and oembed_ok(fallback["videoId"]):
        return _hit_of(fallback)
    return None


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="music/data/melon-top100.json")
    ap.add_argument("--no-genre", action="store_true")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--delay", type=float, default=0.35)
    args = ap.parse_args()

    print("멜론 차트 불러오는 중...", flush=True)
    chart = http_get(CHART_URL, MELON_HEADERS)
    songs = parse_chart(chart)
    print(f"  {len(songs)}곡 파싱", flush=True)
    if len(songs) < 50:
        print("차트 파싱 실패: 곡이 너무 적습니다", file=sys.stderr)
        return 1
    if args.limit:
        songs = songs[: args.limit]

    if not args.no_genre:
        print("장르 조회 중...", flush=True)
        with ThreadPoolExecutor(max_workers=4) as ex:
            genres = list(ex.map(lambda s: fetch_genre(s["songId"]), songs))
        for s, g in zip(songs, genres):
            s["genre"] = g
        print(f"  장르 {sum(1 for g in genres if g)}/{len(songs)}곡 확인", flush=True)
    else:
        for s in songs:
            s.setdefault("genre", "")

    print("YouTube 영상 매핑 중...", flush=True)
    matched = 0
    for i, s in enumerate(songs, 1):
        hit = find_video(s)
        if hit:
            s.update(hit)
            matched += 1
        else:
            s.update({"videoId": "", "ytTitle": "", "ytChannel": "", "ytSeconds": 0})
        if i % 10 == 0 or i == len(songs):
            print(f"  {i}/{len(songs)} (매핑 {matched})", flush=True)
        time.sleep(args.delay)

    now = dt.datetime.now(KST)
    payload = {
        "source": "melon.com/chart (TOP100)",
        "updatedAt": now.isoformat(timespec="seconds"),
        "date": now.strftime("%Y-%m-%d"),
        "count": len(songs),
        "matched": matched,
        "songs": songs,
    }
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=1)
    print(f"저장: {args.out} ({len(songs)}곡, YouTube 매핑 {matched})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
