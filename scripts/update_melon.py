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
_GOOD_WORDS = (
    "official", "mv", "m/v", "뮤직비디오", "official video", "official audio", "오피셜",
)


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

    t = norm(title)
    parts = artist_parts(artist)
    nt = cand["title"].lower()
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

    if t and t in ntt:
        score += 4.0
    else:
        # 곡명 단어 일부라도 (괄호 부제 등)
        words = [w for w in re.split(r"[\s()\[\]'\"’‘“”]+", title.lower()) if len(w) >= 2]
        ratio = 0.0
        if words:
            hit = sum(1 for w in words if norm(w) and norm(w) in ntt)
            ratio = hit / len(words)
            score += 3.0 * ratio
        if ratio < 0.7:
            score -= 9.0  # 곡명이 사실상 없는 영상(같은 가수 다른 곡 M/V 등)

    # 가수: 표기(한글/영문) 중 하나라도 제목·채널에 있으면
    in_title = any(norm(p) in ntt for p in parts)
    in_chan = any(norm(p) in nch for p in parts)
    if in_title:
        score += 2.5
    if in_chan:
        score += 3.0
    if nch.endswith("topic"):
        score += 2.0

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
    for w in _GOOD_WORDS:
        if w in nt:
            score += 2.5
            break
    if "official" in nch_raw or "official" in nt:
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


def find_video(song: dict) -> dict | None:
    title, artist = song["title"], song["artist"]
    queries = [f"{artist} {title}", f"{title} {artist} official"]
    for q in queries:
        try:
            cands = search_youtube(q)
        except Exception:  # noqa: BLE001
            cands = []
        if not cands:
            time.sleep(1.0)
            continue
        ranked = sorted(cands[:12], key=lambda c: score_candidate(c, title, artist), reverse=True)
        checked = 0
        for c in ranked:
            if score_candidate(c, title, artist) < 2.0:
                break
            checked += 1
            if oembed_ok(c["videoId"]):
                return {
                    "videoId": c["videoId"],
                    "ytTitle": c["title"],
                    "ytChannel": c["channel"],
                    "ytSeconds": c["seconds"],
                }
            time.sleep(0.15)
            if checked >= 4:
                break
        time.sleep(0.6)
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
