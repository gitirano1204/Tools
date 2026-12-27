#!/usr/bin/env python3
"""멜론 공식 차트(전체 + 장르별 일간 TOP100)를 받아 Tools/music/data/ 를 만든다.

- 전체: https://www.melon.com/chart/index.htm  → data/melon-top100.json
- 장르: https://www.melon.com/chart/day/index.htm?classCd=GNxxxx → data/melon-GNxxxx.json (각 100곡)
- 매니페스트: data/genres.json
- 추천(큐레이션): data/recommend.json — 실제 차트 곡(songId)을 키워드로 골라 묶은 리스트

YouTube videoId 는 기존 데이터/캐시에서 songId 로 재사용하고,
없는 곡만 YouTube 검색으로 찾는다(Tools/scripts/update_melon.py 의 find_video 재사용).

예시:
  python3 music/scripts/build_genres.py                     # 전체 라이브 갱신
  python3 music/scripts/build_genres.py --raw DIR --vidmap FILE   # 미리 받아 둔 차트/매핑 사용
"""
from __future__ import annotations

import argparse
import datetime as dt
import html as htmlmod
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

KST = dt.timezone(dt.timedelta(hours=9))
ROOT = Path(__file__).resolve().parents[2]      # Tools/
HERE = Path(__file__).resolve().parent          # Tools/music/scripts
DATA = HERE.parent / "data"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"
HEADERS = {"User-Agent": UA, "Accept-Language": "ko-KR,ko;q=0.9"}

CHARTS = [
    {"id": "ALL", "name": "전체", "code": None, "file": "melon-top100.json", "url": "https://www.melon.com/chart/index.htm"},
    {"id": "GN0100", "name": "발라드", "code": "GN0100", "file": "melon-GN0100.json", "url": "https://www.melon.com/chart/day/index.htm?classCd=GN0100"},
    {"id": "GN0200", "name": "댄스", "code": "GN0200", "file": "melon-GN0200.json", "url": "https://www.melon.com/chart/day/index.htm?classCd=GN0200"},
    {"id": "GN0300", "name": "랩/힙합", "code": "GN0300", "file": "melon-GN0300.json", "url": "https://www.melon.com/chart/day/index.htm?classCd=GN0300"},
    {"id": "GN0400", "name": "R&B/Soul", "code": "GN0400", "file": "melon-GN0400.json", "url": "https://www.melon.com/chart/day/index.htm?classCd=GN0400"},
    {"id": "GN0500", "name": "인디음악", "code": "GN0500", "file": "melon-GN0500.json", "url": "https://www.melon.com/chart/day/index.htm?classCd=GN0500"},
    {"id": "GN0600", "name": "록/메탈", "code": "GN0600", "file": "melon-GN0600.json", "url": "https://www.melon.com/chart/day/index.htm?classCd=GN0600"},
    {"id": "GN0700", "name": "트로트", "code": "GN0700", "file": "melon-GN0700.json", "url": "https://www.melon.com/chart/day/index.htm?classCd=GN0700"},
    {"id": "GN0800", "name": "포크/블루스", "code": "GN0800", "file": "melon-GN0800.json", "url": "https://www.melon.com/chart/day/index.htm?classCd=GN0800"},
    {"id": "GN0900", "name": "POP", "code": "GN0900", "file": "melon-GN0900.json", "url": "https://www.melon.com/chart/day/index.htm?classCd=GN0900"},
    {"id": "GN1500", "name": "OST", "code": "GN1500", "file": "melon-GN1500.json", "url": "https://www.melon.com/chart/day/index.htm?classCd=GN1500"},
]


def clean(s: str) -> str:
    return re.sub(r"[\s\u00a0]+", " ", str(s or "")).strip()


def http_get(url: str, timeout: int = 25, retries: int = 2) -> str:
    last = None
    for attempt in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=timeout) as res:
                return res.read().decode(res.headers.get_content_charset() or "utf-8", "replace")
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"GET 실패 {url}: {last}")


def parse_chart(page: str) -> list[dict]:
    rows = re.findall(r'<tr[^>]*data-song-no="(\d+)"[^>]*>(.*?)</tr>', page, re.S)
    songs, seen = [], set()
    for song_id, row in rows:
        if 'class="ellipsis rank01"' not in row or song_id in seen:
            continue
        seg = row[row.find('class="ellipsis rank01"'):]
        tm = re.search(r"<a[^>]*>([^<]+)</a>", seg)
        title = htmlmod.unescape(tm.group(1)).strip() if tm else ""
        a = row.find('class="ellipsis rank02"')
        artist = ""
        if a >= 0:
            part = row[a:]
            cut = part.find('ellipsis rank03')
            if cut > 0:
                part = part[:cut]
            names = []
            for name in re.findall(r"<a[^>]*>([^<]+)</a>", part):
                name = htmlmod.unescape(name).strip()
                if name and name not in names:
                    names.append(name)
            artist = ", ".join(names)
        album = ""
        b = row.find('class="ellipsis rank03"')
        if b >= 0:
            am = re.search(r"<a[^>]*>([^<]+)</a>", row[b:b + 1500])
            if am:
                album = htmlmod.unescape(am.group(1)).strip()
        cm = re.search(r'<img[^>]+src="(https://cdnimg\.melon\.co\.kr/[^"]+)"', row)
        if title:
            seen.add(song_id)
            songs.append({
                "rank": len(songs) + 1, "title": clean(title), "artist": clean(artist),
                "album": clean(album), "albumArt": cm.group(1) if cm else "", "songId": song_id,
            })
        if len(songs) >= 100:
            break
    return songs


def page_date(page: str) -> str:
    m = re.search(r'<span class="year">(\d{4}\.\d{2}\.\d{2})</span>', page)
    return m.group(1).replace(".", "-") if m else dt.datetime.now(KST).strftime("%Y-%m-%d")


# ---------------------------------------------------------------------------
# 추천(큐레이션) 리스트 — 실제 차트 곡에서 (곡명, 가수) 부분 일치로 고른다.
# 항목은 ("곡명 힌트", "가수 힌트") — 반드시 차트에 존재해야 하며 없으면 오류로 알린다.
# ---------------------------------------------------------------------------
RECOMMEND = [
    {
        "id": "weather", "title": "날씨별 추천", "subtitle": "오늘 하늘에 맞춰 고르는 4가지",
        "lists": [
            {"id": "w_clear", "title": "맑은 날", "subtitle": "햇살처럼 상큼한 리듬", "emoji": "☀️", "accent": "#FFB020",
             "picks": [("체포하겠어", "아일릿"), ("NEON", "A2O"), ("Dynamite", "방탄소년단"), ("Hype Boy", "NewJeans"),
                       ("Ditto", "NewJeans"), ("I AM", "IVE"), ("사쿠란보", "YENA"), ("How Sweet", "NewJeans"),
                       ("Supernova", "aespa"), ("우리 사랑하게 됐어요", "가인"), ("여행", "볼빨간사춘기"),
                       ("2002", "Anne-Marie"), ("Shape of You", "Ed Sheeran"), ("Cruel Summer", "Taylor Swift"),
                       ("I Like Me Better", "LAUV"), ("봄봄봄", "로이킴"), ("좋다고 말해", "볼빨간사춘기"),
                       ("Sunflower", "Post Malone"), ("Surfin' Boy", "Red Velvet")]},
            {"id": "w_rain", "title": "비 오는 날", "subtitle": "창밖 빗소리와 어울리는 감성", "emoji": "🌧️", "accent": "#4DA3FF",
             "picks": [("비의 랩소디", "임재현"), ("비도 오고 그래서", "헤이즈"), ("비 오는 날 듣기 좋은 노래", "에픽하이"),
                       ("우산", "에픽하이"), ("Rainy day", "PATEKO"), ("비", "폴킴"), ("소나기", "이클립스"),
                       ("여름비", "샘킴"), ("비와 당신", "이무진"), ("사랑은 봄비처럼", "임현정"), ("Sad Rain", "성리"),
                       ("니가 보고싶은 밤", "윤딴딴"), ("잊어야 한다는 마음으로", "김광석"), ("어제보다 슬픈 오늘", "우디"),
                       ("헤어지자 말해요", "박재정"), ("한숨", "이하이"), ("Rainy day", "PATEKO")]},
            {"id": "w_snow", "title": "눈 오는 날·추운 겨울", "subtitle": "첫눈, 크리스마스, 겨울 시즌감", "emoji": "❄️", "accent": "#8FD8FF",
             "picks": [("첫 눈", "EXO"), ("All I Want for Christmas Is You", "Mariah Carey"), ("Santa Tell Me", "Ariana Grande"),
                       ("크리스마스니까", "성시경"), ("미리 메리 크리스마스", "아이유"), ("Last Christmas", "WHAM!"),
                       ("Snowman", "Sia"), ("눈이 오잖아", "이무진"), ("12월의 기적", "EXO"), ("첫눈처럼 너에게 가겠다", "에일리"),
                       ("눈사람", "정승환"), ("겨울 고백", "성시경"), ("하얀 그리움", "프로미스나인"), ("화이트(WHITE)", "다비치"),
                       ("겨울을 걷는다", "윤딴딴"), ("따뜻한 겨울", "종현"), ("눈의 꽃", "박효신"), ("White Love", "터보")]},
            {"id": "w_cloud", "title": "흐린 날·잔잔한 공기", "subtitle": "구름 낀 날 조용히 스며드는 소리", "emoji": "☁️", "accent": "#9AA7B8",
             "picks": [("생각을 멈추다 보면", "최유리"), ("숲", "최유리"), ("그라데이션", "10CM"), ("오래된 노래", "스탠딩 에그"),
                       ("좋은 밤 좋은 꿈", "너드커넥션"), ("조용히 완전히 영원히", "너드커넥션"), ("가을밤에 든 생각", "잔나비"),
                       ("주저하는 연인들을 위해", "잔나비"), ("밤 산책", "아이유"), ("사랑하게 될 거야", "한로로"),
                       ("0+0", "한로로"), ("우리 사랑은 필름 같았으면 해요", "그_냥"), ("스토커", "10CM"),
                       ("잘 지내자, 우리", "최유리"), ("가을 아침", "아이유"), ("바다", "최유리"),
                       ("L'Amour, Les Baguettes, Paris", "스텔라장")]},
        ],
    },
    {
        "id": "situation", "title": "상황별 추천", "subtitle": "지금 하는 일에 딱 맞는 BGM",
        "lists": [
            {"id": "s_cafe", "title": "가게 일·오전 오픈 BGM", "subtitle": "문 열기 전, 포근하게 깨우는 아침", "emoji": "🥐", "accent": "#D9A066",
             "picks": [("그라데이션", "10CM"), ("오래된 노래", "스탠딩 에그"), ("봄봄봄", "로이킴"), ("좋다고 말해", "볼빨간사춘기"),
                       ("사랑은 은하수 다방에서", "10CM"), ("후라이의 꿈", "AKMU"), ("오랜 날 오랜 밤", "AKMU"),
                       ("200%", "AKMU"), ("Give Love", "AKMU"), ("동그라미", "최유리"), ("오늘", "오왠"),
                       ("Love Again", "존박"), ("Happy Song", "멜로망스"), ("고백", "멜로망스"), ("선물", "멜로망스"),
                       ("첫사랑", "백아"), ("봄이 좋냐", "10CM"), ("Love love love", "로이킴")]},
            {"id": "s_drive", "title": "드라이브·출퇴근", "subtitle": "창문 열고 달리는 도로 위 리듬", "emoji": "🚗", "accent": "#00CD3C",
             "picks": [("뛰어", "BLACKPINK"), ("APT.", "로제"), ("Seven", "정국"), ("like JENNIE", "제니"),
                       ("2002", "Anne-Marie"), ("Shape of You", "Ed Sheeran"), ("Cruel Summer", "Taylor Swift"),
                       ("There's Nothing Holdin' Me Back", "Shawn Mendes"), ("Sugar", "Maroon 5"), ("Memories", "Maroon 5"),
                       ("거짓말", "BIGBANG"), ("하루 하루", "BIGBANG"), ("뱅뱅뱅", "BIGBANG"), ("비행기", "거북이"),
                       ("마지막처럼", "BLACKPINK"), ("Heart Shaker", "TWICE"), ("붉은 노을", "BIGBANG"),
                       ("노스탈지아", "BIG Naughty"), ("한여름밤의 꿀", "산이")]},
            {"id": "s_workout", "title": "운동·텐션 업", "subtitle": "심박수 올리는 강한 비트", "emoji": "🔥", "accent": "#FF5A4D",
             "picks": [("BAD", "ATEEZ"), ("REDRED", "CORTIS"), ("GO!", "CORTIS"), ("Whiplash", "aespa"),
                       ("BANG BANG", "IVE"), ("404", "KiiiKiii"), ("SPAGHETTI", "LE SSERAFIM"), ("DRIP", "BABYMONSTER"),
                       ("Unstoppable", "Sia"), ("Believer", "Imagine Dragons"), ("WDA", "aespa"), ("Hooligan", "방탄소년단"),
                       ("2.0", "방탄소년단"), ("PO￦ER", "G-DRAGON"), ("삐딱하게", "G-DRAGON"), ("Skrr", "김하온"),
                       ("OVERDRIVE", "TWS"), ("BOOMPALA", "LE SSERAFIM"), ("UP (KARINA Solo)", "aespa"), ("BiiiG", "BIGBANG")]},
            {"id": "s_night", "title": "밤·새벽 감성", "subtitle": "불 끄고 이어폰 꽂는 시간", "emoji": "🌙", "accent": "#7B61FF",
             "picks": [("Drowning", "WOODZ"), ("toxic till the end", "로제"), ("손님", "AKMU"), ("밤양갱", "비비"),
                       ("밤이 되니까", "펀치"), ("늦은 밤 너의 집 앞 골목길에서", "노을"), ("밤편지", "아이유"),
                       ("시간이 들겠지", "로꼬"), ("And July", "헤이즈"), ("시차", "우원재"), ("instagram", "DEAN"),
                       ("D (half moon)", "DEAN"), ("Vancouver", "BIG Naughty"), ("사계", "양홍원"), ("last day", "Royal 44"),
                       ("Alone", "쿠기"), ("잘자", "BE'O"), ("문득", "BE'O"), ("꿈속에 너", "에이치코드"), ("위잉위잉", "혁오")]},
            {"id": "s_focus", "title": "집중·힐링", "subtitle": "방해 없이 흐르는 잔잔한 배경", "emoji": "🧘", "accent": "#35C9A3",
             "picks": [("생각을 멈추다 보면", "최유리"), ("숲", "최유리"), ("좋은 밤 좋은 꿈", "너드커넥션"), ("조용히 완전히 영원히", "너드커넥션"),
                       ("오늘", "오왠"), ("오래된 노래", "스탠딩 에그"), ("개화", "LUCY"), ("기억을 걷는 시간", "넬"),
                       ("시작의 아이", "박다혜"), ("오늘도 빛나는 너에게", "마크툽"), ("바람기억", "나얼"), ("같은 시간 속의 너", "나얼"),
                       ("Square (2017)", "백예린"), ("Bye bye my blue", "백예린"), ("yours", "데이먼스 이어"),
                       ("josee!", "데이먼스 이어"), ("L'Amour, Les Baguettes, Paris", "스텔라장"), ("사랑", "최유리"),
                       ("보고 싶어질 때면", "PATEKO"), ("은방울", "DANIEL")]},
        ],
    },
    {
        "id": "age", "title": "나이대별 추천", "subtitle": "세대별로 다시 꺼내 듣는 플레이리스트",
        "lists": [
            {"id": "a_10", "title": "10대 픽", "subtitle": "요즘 교실에서 흥얼거리는 최신곡", "emoji": "🎧", "accent": "#FF6FB5",
             "picks": [("체포하겠어", "아일릿"), ("It's Me", "아일릿"), ("Magnetic", "아일릿"), ("NOT CUTE ANYMORE", "아일릿"),
                       ("With", "RESCENE"), ("LOVE ATTACK", "RESCENE"), ("백화요란", "RESCENE"), ("NEON", "A2O"),
                       ("REDRED", "CORTIS"), ("BAD", "ATEEZ"), ("Looks Can Kill", "IVE"), ("BANG BANG", "IVE"),
                       ("Heavy Serenade", "NMIXX"), ("Blue Valentine", "NMIXX"), ("캐치 캐치", "YENA"), ("RUDE!", "Hearts2Hearts"),
                       ("404 (New Era)", "KiiiKiii"), ("첫 만남은 계획대로 되지 않아", "TWS"), ("오늘만 I LOVE YOU", "BOYNEXTDOOR"),
                       ("FAMOUS", "ALLDAY PROJECT")]},
            {"id": "a_20", "title": "20대 픽", "subtitle": "퇴근길·약속 전에 듣는 감각적인 리듬", "emoji": "🎤", "accent": "#00CD3C",
             "picks": [("기립", "BIGBANG"), ("HOME SWEET HOME", "G-DRAGON"), ("TOO BAD", "G-DRAGON"), ("Love Love Love", "에픽하이"),
                       ("미장센", "에픽하이"), ("노스탈지아", "BIG Naughty"), ("Vancouver", "BIG Naughty"), ("Love is Blind", "코드 쿤스트"),
                       ("Sink!", "코드 쿤스트"), ("삐그덕", "Crush"), ("Less than a Lover", "제니"), ("Insomnia", "RIIZE"),
                       ("만찬가", "태연"), ("어떻게 이별까지 사랑하겠어", "AKMU"), ("Love wins all", "아이유"),
                       ("Dear my crazy soulmate", "아이유"), ("Good Goodbye", "화사"), ("멸종위기사랑", "이찬혁"),
                       ("한 페이지가 될 수 있게", "DAY6"), ("너에게 닿기를", "10CM")]},
            {"id": "a_30", "title": "30대 픽", "subtitle": "그 시절 플리에 있던 그 노래", "emoji": "💿", "accent": "#4D8BFF",
             "picks": [("서른 즈음에", "김광석"), ("잊어야 한다는 마음으로", "김광석"), ("거리에서", "김광석"), ("가시", "버즈"),
                       ("겁쟁이", "버즈"), ("사랑했나봐", "윤도현"), ("기억을 걷는 시간", "넬"), ("옥탑방", "엔플라잉"),
                       ("예뻤어", "DAY6"), ("한시 오분", "검정치마"), ("봄날", "방탄소년단"), ("IF YOU", "BIGBANG"),
                       ("우주를 줄게", "볼빨간사춘기"), ("폰서트", "10CM"), ("벌써 일년", "브라운 아이즈"),
                       ("Must Have Love", "SG 워너비"), ("Timeless", "SG 워너비"), ("타임캡슐", "다비치"),
                       ("소녀", "오혁"), ("응급실", "izi"), ("모든 날, 모든 순간", "폴킴"), ("너의 모든 순간", "성시경"),
                       ("흔들리는 꽃들 속에서", "장범준")]},
            {"id": "a_40", "title": "40대+ 픽", "subtitle": "한 곡에 세월이 담긴 시절 인연", "emoji": "🎙️", "accent": "#F5A524",
             "picks": [("이제 나만 믿어요", "임영웅"), ("초혼", "장윤정"), ("별빛 같은 나의 사랑아", "임영웅"), ("고맙소", "조항조"),
                       ("어느 60대 노부부이야기", "임영웅"), ("아모르 파티", "김연자"), ("안동역에서", "진성"), ("테스형!", "나훈아"),
                       ("빵빵", "박상철"), ("홍시", "나훈아"), ("아파트", "윤수일"), ("잊혀진 사랑", "조용필"),
                       ("남자는 말합니다", "장민호"), ("막걸리 한잔", "영탁"), ("사랑의 배터리", "홍진영"), ("산다는 건", "홍진영"),
                       ("희나리", "구창모"), ("미운 사랑", "진미령"), ("사랑했지만", "김광석"), ("바람이 불어오는 곳", "김광석"),
                       ("내가 만일", "안치환"), ("널 사랑하겠어", "동물원"), ("솔파미레도시라솔", "김건모"), ("어느 60대 노부부 이야기", "김광석")]},
        ],
    },
]


def norm(s: str) -> str:
    return re.sub(r"[\s\W_]+", "", str(s).lower())


def resolve_pick(pool: list[dict], title_hint: str, artist_hint: str) -> dict | None:
    """풀에서 (곡명 힌트, 가수 힌트)에 맞는 곡 하나. 없으면 None."""
    th, ah = norm(title_hint), norm(artist_hint)
    cands = [s for s in pool if th in norm(s["title"]) and ah in norm(s["artist"])]
    if not cands:
        # 가수 힌트를 부분 토큰으로 완화
        cands = [s for s in pool if th in norm(s["title"]) and any(norm(p) and norm(p) in norm(s["artist"]) for p in re.split(r"[,&]", artist_hint))]
    if not cands:
        return None

    # 차트 순위가 가장 높은(=먼저 나온) 곡. 차트 이름이 목록에 없으면 맨 뒤로.
    def sort_key(s: dict):
        name = s.get("_chartName") or s.get("chart") or ""
        idx = next((i for i, c in enumerate(CHARTS) if c["name"] == name), len(CHARTS))
        return (idx, s.get("rank", 999))

    return sorted(cands, key=sort_key)[0]


def build_recommend(pool: list[dict], now: dt.datetime, fallback: list[dict] | None = None) -> dict:
    """pool(현재 차트 곡)에서 추천 목록을 만든다.

    차트에서 빠진 곡은 fallback(직전 recommend.json 의 곡)에서 찾아 유지하고,
    거기에도 없으면 경고만 남기고 건너뛴다(하루치 차트 변동으로 전체 갱신이 실패하지 않도록).
    """
    fallback = fallback or []
    sections = []
    for sec in RECOMMEND:
        lists = []
        for lst in sec["lists"]:
            songs, seen = [], set()
            for th, ah in lst["picks"]:
                s = resolve_pick(pool, th, ah) or resolve_pick(fallback, th, ah)
                if s is None:
                    print(f"  [warn] 추천 곡을 차트·직전 추천에서 찾지 못함: {th} / {ah}", flush=True)
                    continue
                if s["songId"] in seen or not s.get("videoId"):
                    continue
                seen.add(s["songId"])
                songs.append({
                    "songId": s["songId"], "title": s["title"], "artist": s["artist"], "album": s["album"],
                    "albumArt": s["albumArt"], "genre": s.get("genre", ""), "videoId": s["videoId"],
                    "chart": s.get("_chartName") or s.get("chart") or "", "rank": s["rank"],
                })
            if len(songs) < 12:
                print(f"  [warn] {lst['id']} 곡 수 {len(songs)}", flush=True)
            lists.append({
                "id": lst["id"], "title": lst["title"], "subtitle": lst["subtitle"], "emoji": lst["emoji"],
                "accent": lst["accent"], "count": len(songs), "songs": songs,
            })
        sections.append({"id": sec["id"], "title": sec["title"], "subtitle": sec["subtitle"], "lists": lists})
    return {
        "updatedAt": now.isoformat(timespec="seconds"),
        "source": "멜론 전체·장르별 TOP100 차트 기반 큐레이션",
        "note": "공식 추천 차트가 아니라, 멜론 차트에 실제로 있는 곡들을 날씨·상황·나이대 기준으로 골라 묶은 플레이리스트입니다.",
        "sections": sections,
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", help="미리 받아 둔 차트 페이지 파싱 결과 폴더(ALL.json, GN0100.json ...). 생략하면 멜론에서 직접 받는다")
    ap.add_argument("--vidmap", help="songId -> YouTube 매핑 캐시 JSON (없으면 새로 검색)")
    ap.add_argument("--no-map", action="store_true", help="새 YouTube 검색을 하지 않고 기존 매핑만 사용")
    ap.add_argument("--skip-detail-genre", action="store_true", help="전체 차트의 곡별 장르 상세 조회 생략")
    args = ap.parse_args()

    try:
        sys.path.insert(0, str(ROOT / "scripts"))
        import update_melon as um  # noqa: E402
    except Exception:  # noqa: BLE001
        um = None

    now = dt.datetime.now(KST)

    # 기존 데이터의 videoId 재사용
    vidmap: dict[str, dict] = {}
    for c in CHARTS:
        p = DATA / c["file"]
        if p.exists():
            try:
                d = json.loads(p.read_text("utf-8"))
                for s in d.get("songs", []):
                    if s.get("videoId"):
                        vidmap.setdefault(s["songId"], {k: s.get(k, "") for k in ("videoId", "ytTitle", "ytChannel", "ytSeconds")})
            except Exception:  # noqa: BLE001
                pass
    if args.vidmap and Path(args.vidmap).exists():
        vidmap.update(json.loads(Path(args.vidmap).read_text("utf-8")))

    raw_pages: dict[str, dict] = {}
    reused: list[str] = []
    for c in CHARTS:
        cid = c["id"]
        if args.raw:
            raw = json.loads((Path(args.raw) / f"{cid}.json").read_text("utf-8"))
            raw_pages[cid] = {"name": raw["name"], "date": raw["date"], "songs": raw["songs"]}
            print(f"[raw] {c['name']}: {len(raw['songs'])}곡 ({raw['date']})", flush=True)
        else:
            try:
                page = http_get(c["url"])
                songs = parse_chart(page)
                if len(songs) < 50:
                    raise RuntimeError(f"파싱된 곡이 {len(songs)}개뿐")
                raw_pages[cid] = {"name": c["name"], "date": page_date(page), "songs": songs}
                print(f"[melon] {c['name']}: {len(songs)}곡 ({raw_pages[cid]['date']})", flush=True)
            except Exception as exc:  # noqa: BLE001
                # 장르 차트 하나가 실패하면 기존 파일 내용으로 유지(전체 차트 실패는 그대로 오류)
                old_path = DATA / c["file"]
                if cid == "ALL" or not old_path.exists():
                    raise
                old = json.loads(old_path.read_text("utf-8"))
                old_songs = sorted(old.get("songs", []), key=lambda s: s.get("rank", 999))
                raw_pages[cid] = {"name": c["name"], "date": old.get("date") or now.strftime("%Y-%m-%d"), "songs": old_songs}
                reused.append(c["name"])
                print(f"[warn] {c['name']} 차트 받기 실패 → 기존 데이터 유지: {exc}", flush=True)
            time.sleep(1.1)

    # 전체 차트 곡별 장르 상세(기존 데이터와 같은 형식 유지)
    all_songs = raw_pages["ALL"]["songs"]
    if all_songs and all_songs[0].get("genre") is None:
        old_genre = {}
        p = DATA / "melon-top100.json"
        if p.exists():
            try:
                for s in json.loads(p.read_text("utf-8")).get("songs", []):
                    if s.get("genre"):
                        old_genre[s["songId"]] = s["genre"]
            except Exception:  # noqa: BLE001
                pass
        if args.skip_detail_genre or not um:
            for s in all_songs:
                s["genre"] = old_genre.get(s["songId"], "")
        else:
            from concurrent.futures import ThreadPoolExecutor
            print("전체 차트 곡별 장르 조회 중...", flush=True)
            with ThreadPoolExecutor(max_workers=4) as ex:
                gs = list(ex.map(lambda s: um.fetch_genre(s["songId"]), all_songs))
            for s, g in zip(all_songs, gs):
                s["genre"] = g or old_genre.get(s["songId"], "")
            print(f"  장르 {sum(1 for s in all_songs if s.get('genre'))}/{len(all_songs)}곡", flush=True)

    # YouTube 매핑: 없는 곡만 검색
    unique: dict[str, dict] = {}
    for c in CHARTS:
        for s in raw_pages[c["id"]]["songs"]:
            s["_chartName"] = c["name"]
            unique.setdefault(s["songId"], s)
    missing = [sid for sid in unique if not (vidmap.get(sid) or {}).get("videoId")]
    print(f"고유 곡 {len(unique)} · 기존 매핑 {len(unique) - len(missing)} · 새로 찾을 곡 {len(missing)}", flush=True)
    if missing and um and not args.no_map:
        for i, sid in enumerate(missing, 1):
            hit = um.find_video(unique[sid])
            vidmap[sid] = hit if hit else {"videoId": "", "ytTitle": "", "ytChannel": "", "ytSeconds": 0}
            if i % 10 == 0 or i == len(missing):
                print(f"  YouTube 검색 {i}/{len(missing)}", flush=True)
                if args.vidmap:
                    Path(args.vidmap).write_text(json.dumps(vidmap, ensure_ascii=False), "utf-8")
            time.sleep(0.3)

    # 차트 JSON 저장
    manifest_genres = []
    for c in CHARTS:
        r = raw_pages[c["id"]]
        songs = []
        for s in r["songs"][:100]:
            m = vidmap.get(s["songId"], {})
            item = {
                "rank": len(songs) + 1, "title": s["title"], "artist": s["artist"], "album": s["album"],
                "albumArt": s["albumArt"], "songId": s["songId"],
                "genre": (s.get("genre") or c["name"]) if c["id"] == "ALL" else c["name"],
                "videoId": m.get("videoId", ""), "ytTitle": m.get("ytTitle", ""),
                "ytChannel": m.get("ytChannel", ""), "ytSeconds": m.get("ytSeconds", 0),
            }
            songs.append(item)
        matched = sum(1 for s in songs if s["videoId"])
        payload = {
            "source": "melon.com/chart" if c["id"] == "ALL" else f"melon.com/chart/day?classCd={c['code']}",
            "chart": c["name"], "chartId": c["id"], "code": c["code"], "date": r["date"],
            "updatedAt": now.isoformat(timespec="seconds"), "count": len(songs), "matched": matched, "songs": songs,
        }
        (DATA / c["file"]).write_text(json.dumps(payload, ensure_ascii=False, indent=1), "utf-8")
        manifest_genres.append({"id": c["id"], "name": c["name"], "code": c["code"], "file": c["file"],
                                "count": len(songs), "date": r["date"], "matched": matched})
        print(f"[saved] {c['file']}: {len(songs)}곡 · videoId {matched}", flush=True)

    manifest = {
        "updatedAt": now.isoformat(timespec="seconds"),
        "source": "멜론 멜론차트(전체) + 장르별 일간 차트 TOP100",
        "note": "전체는 멜론차트, 장르별은 멜론 일간 장르차트(classCd) 100곡입니다.",
        "genres": manifest_genres,
    }
    (DATA / "genres.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), "utf-8")

    # 추천 큐레이션
    pool = []
    for c in CHARTS:
        for s in raw_pages[c["id"]]["songs"]:
            m = vidmap.get(s["songId"], {})
            if not m.get("videoId"):
                continue
            item = dict(s)
            item["videoId"] = m["videoId"]
            item["genre"] = (s.get("genre") or c["name"]) if c["id"] == "ALL" else c["name"]
            item["_chartName"] = c["name"]
            pool.append(item)
    # 직전 recommend.json 곡들 — 오늘 차트에서 빠진 추천곡을 그대로 유지하기 위한 fallback
    fallback = []
    old_rec_path = DATA / "recommend.json"
    if old_rec_path.exists():
        try:
            old_rec = json.loads(old_rec_path.read_text("utf-8"))
            for sec in old_rec.get("sections", []):
                for l in sec.get("lists", []):
                    for s in l.get("songs", []):
                        if s.get("videoId"):
                            fallback.append(s)
        except Exception as exc:  # noqa: BLE001
            print(f"[warn] 기존 recommend.json 읽기 실패: {exc}", flush=True)
    rec = build_recommend(pool, now, fallback)
    (DATA / "recommend.json").write_text(json.dumps(rec, ensure_ascii=False, indent=1), "utf-8")
    print("[saved] recommend.json:", ", ".join(f"{l['id']}={l['count']}" for sec in rec["sections"] for l in sec["lists"]), flush=True)
    if reused:
        print("[warn] 기존 데이터로 유지한 차트:", ", ".join(reused), flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
