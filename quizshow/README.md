# 🎉 우리집 퀴즈쇼 v5 (가족용 TV 파티 퀴즈 · 18분야 1841문제 · 미니게임 3종)

거실 TV(노트북·태블릿 OK)는 **사회자 겸 문제 화면**, 가족 폰은 **버저 겸 개인 조작 화면**으로 쓰는 가족용 퀴즈쇼입니다.
별도 가입·설치·API 키 없이 브라우저만으로 동작하며, TV와 폰은 **WSS 중계(공개 MQTT 브로커 pub/sub)** 로 연결됩니다.

- 주소: https://gitirano1204.github.io/Tools/quizshow/
- 데모(혼자 연습): https://gitirano1204.github.io/Tools/quizshow/host.html?demo=1

---

## v5에서 새로워진 것

### A. 대기 이월 + TV 실기기 버그 수정
1. **단답형 제한시간 20초** — 객관식은 10초 유지, `type:'short'`만 `QS.SHORT_LIMIT_MS=20000` (막판 5초 텐션 똑·딱 유지). TV 단답형 배지 `✍️ 단답형 · 20초 · 폰에 입력!`.
2. **스피드 OX 폰 버튼 아이콘 정리** — 버튼 안에 `⭕`+`O`가 겹치던 것을 **단일 `O` / `X` 글리프**(`.ox-glyph`)로 정리.
3. **재접속·아바타 변경 시 중복 유령 카드 제거** — `engine.addOrRestore`가 새 pid로 같은 닉네임이 들어오면 기존 엔트리(점수·아이템 기록·방장 자리 포함)를 병합하고, TV `renderLobby`도 닉네임 기준 중복 제거(연결·방장 우선). `engine._lastMergedPid`.
4. **방장 금색 배지 잘림 수정** — `.player-cards` 상단 패딩 + `.pc-host` 위치 조정으로 스크롤 컨테이너 안에 온전히 표시.
5. **TV 대기실 가로 넘침 수정** — `flex-wrap`, `max-width:100%`, `box-sizing`, 줄바꿈 허용으로 `1280×720`·`1920×1080`에서 `스피드 OX 20`·체크박스 우측 끝·하단 안내 줄이 화면 밖으로 잘리지 않음.

### B. 신규 기능
6. **수학 도형 SVG 잘림 수정** — 모든 수학 SVG에 `preserveAspectRatio="xMidYMid meet"` + 내용 bounds 기준 `viewBox` 패딩 재계산(기존 q042/q043 하단 잘림 해결), `.q-figure { flex: 0 1 auto; max-height: 32vh }`.
7. **미니게임 2종 추가 (보너스 라운드)**
   - **🥤 야바위 컵 섞기 (R1 끝)** — TV에 컵 3개·공 위치를 보여 준 뒤 7번 섞고, 끝나면 폰에서 `1/2/3` 선택(중계 딜레이 0). 정답 **+100점**(`QS.CUP_BONUS`). 엔진 phase: `cup → cupPick → cupResult`.
   - **🐹 폰 10초 두더지 잡기 (R3 끝)** — 각자 폰 화면 3×3 두더지판을 10초간 터치(`QS.MOLE_MS=10000`)해 점수를 쌓고 종료 시 점수를 TV로 제출, 등수별 **+150/+100/+50/0**(`QS.MOLE_BONUS`). 엔진 phase: `mole → moleResult`.
   - 기존 `⏱ 눈치 7.00초 스톱`(R2 끝) 유지. 보드 진행: R1 뒤 컵 → R2 뒤 스톱 → R3 뒤 두더지 → R4 뒤 룰렛.
8. **음성 ON 무음 버그 수정** — `speechSynthesis` 존재 여부만 보지 않고 `getVoices()`(및 `voiceschanged`, 0.9초 대기)로 **ko-KR/ko 음성이 실제 있을 때만** 활성. 목록 확인 전 `🔇 음성 확인 중…`, 음성 0개면 **`🔇 음성 미지원`(비활성)**, 있으면 `🔇 음성 OFF ↔ 🔊 음성 ON`.
9. **보기 순서 매번 셔플** — 객관식 4지는 출제할 때마다 순서를 섞고 `curAns`를 재매핑(엔진 `curOpts/curAns/optOrder`). `noShuffle`·`모두 정답`/`위 보기` 같은 위치 의존 보기, OX·4칸 사진·단답형은 제외. 50:50·룰렛 힌트도 셔플 후 인덱스 사용.
10. **하극상 룰렛 8칸 확장** — `+150점` · `+100점` · `+50점` · `다음 문제 ×2` · `선두 −100점` · `전체 +50점` · `꽝(0점)` · `아이템 1개 충전`. TV는 4×2 그리드, 기존 슬롯음 `띠-리-리-리- 띠링!`(`rouletteStep`→`rouletteWin`) 그대로 연동.
11. **BGM 다양화** — 기존 MP3 2트랙에 더해 **Web Audio 합성 곡 3종**(`arcade` 업비트 아케이드 / `quizshow` 긴장 퀴즈 쇼 / `funkparty` 펑키 파티)을 `js/audio.js`에 추가. 판이 바뀔 때마다 프로필 `mp3 → arcade → quizshow → funkparty` 로테이션, 합성 프로필에서는 R2/R4 아이템전에 다른 곡으로 분위기 전환. 외부 음원·생성 API 없음.
12. **가짜 찾기 현실화** — 터무니없는 AI 합성 사진(날개 달린 펭귄 등 `fake_*.jpg`, `quad_img`)을 전면 제거하고 **실제 사진 OX 12장**(Wikimedia PD/CC: 블롭피시·넓적부리황새·용혈수·덤보문어·고블린상어·별코두더지·아이아이·키위·오카피·개복치·예티게·프릴드상어) + **텍스트 OX 58** + **4지선다 30** (“실제로 있는가?”/“다음 중 사실인 것은?”)으로 구성.
13. **분야별 ~100문제 확장 (총 1,841문제 · 18분야)**
    - 신규: **`크레스티드 게코` 100** (온도·습도·탈피·모프·먹이·수명·핸들링·번식 등 사육 상식)
    - **`동짓날` 100** — 공식 메뉴 15종·가격(팥빵 8종 2,500~2,800원 / 팥죽 2종 8,000원 / 빙수 4종 11,000~12,000원 / 양갱 1,500원)과 검증된 매장 정보(주소·전화·주차·영업시간·개별 케이스 포장), 그리고 동지(冬至) 절기 상식·세시풍속·천문 60여 문항. **`국산`·`매일` 금지어 0건**.
    - **`연예·영화·캐릭터`** (기존 `연예·인물 힌트` 개명) 100 — 사진 없이 이모지 조합·초성·명대사·작품 설정 퀴즈.
    - **`포켓몬` 141** — 기존 135쌍(컬러+검정 `*-sil.png`) 유지 + **함정 실루엣 6종**(위에서 본 푸린·거꾸로 피카츄·완전히 뒤집힌 잠만보·옆으로 누운 리자몽·180도 돌아간 이브이·거울에 비친 이상해씨. 살짝 회전/확대·반전한 `trap_*` 실루엣 → 정답 공개 때 원래 포켓몬).
    - `상식·역사·수학·영어·스포츠·TV 프로그램·과학·지리·음식·넌센스·세대 차이 번역소·청주 로컬·가짜 찾기·역사·세계 위인` 각 100.
    - 수학 100: 사칙연산·분수·소수·%·단위 변환·비율·규칙 찾기(`calc` 필드, Python `Fraction` 전수 검산 83문항) + 도형 세기 SVG 10문항(전수 재계산).
14. **정답 공개 화면: 참가자별 선택 + 맞힌 순서** (v5 추가 지시)
    - **정답 공개 시점에만** 모든 참가자의 닉네임·아바타와 `→ B (정답 +100)` / `→ C 오답` / `→ — 미응답` (단답형은 입력값) 표시. **정렬: 정답자(1등→2등→3등) 먼저, 그다음 오답, 미응답.** TV `#rAnswerers .ans-chip.all`, 폰 `#rChoices .rc-row` 모두 표시. 문제 푸는 동안에는 선택 내용을 일절 브로드캐스트/표시하지 않음.
15. **폰 문제 화면에서 문제 본문 제거** (v5 추가 지시) — 폰에는 라운드·카테고리 배지, 타이머, 보기 버튼(텍스트 유지), 아이템, 그리고 한 줄 안내(`📺 TV 화면을 보고 고르세요!` / `📺 TV 화면의 문제를 보고 정답을 입력하세요!`)만. TV는 문제·그림·보기 전체 표시.
16. **분야 개수 숫자 숨김** (v5 추가 지시) — TV 커스텀 분야 그리드와 방장 폰 커스텀 패널에서 `이름 (개수)` → **이름만**. UI 버전 배지 `v5`.

---

## 분야별 문항 수 (v5)

| 분야 | 수 | 분야 | 수 |
|---|---|---|---|
| 상식 | 100 | 역사 | 100 |
| 수학 | 100 (calc 83 + 도형 SVG 10) | 영어 | 100 |
| 포켓몬 | 141 (135 + 함정 6) | 스포츠 | 100 |
| TV 프로그램 | 100 | 과학 | 100 |
| 지리 | 100 | 음식 | 100 |
| 넌센스 | 100 | 세대 차이 번역소 | 100 |
| 청주 로컬 | 100 | 동짓날 | 100 (가게 팩트 + 동지 절기) |
| 가짜 찾기 | 100 (사진 OX 12 + 텍스트 OX 58 + 4지 30) | 역사·세계 위인 | 100 |
| 연예·영화·캐릭터 | 100 (텍스트 전용) | 크레스티드 게코 | 100 |
| **합계** | **1,841문제** | | |

`questions.json` 크기: **531,904 bytes (원본 519.4KB) / 114,083 bytes (gzip 111.4KB)**.

---

## 문항 데이터 형식 (`questions.json`)

```jsonc
{
  "version": "v5",
  "timeLimitSec": 10,
  "categories": ["상식", "역사", ...],
  "questions": [
    {
      "id": "q001", "category": "상식",
      "question": "…", "options": ["A", "B", "C", "D"], "answer": 2,
      "explanation": "…",
      // 선택 필드
      "type": "ox",              // O/X (보기 2개, answer 0/1). image 있으면 사진 OX
      "type": "short",           // 단답형(내 문제). answerText:["42", "사십이"]
      "image": "assets/pokemon/pikachu.png", "silhouette": true,  // 실루엣은 같은 이름의 *-sil.png
      "svg": "<svg …>",          // 수학 도형 (preserveAspectRatio="xMidYMid meet")
      "calc": "13 * 6",          // 수학 연산 검산식
      "noShuffle": true          // 보기 셔플 제외(위치 의존 문항)
    }
  ],
  "oxBank": [ { "id": "ox1", "topic": "상식", "question": "…", "answer": 0, "explanation": "…" } ]
}
```

- 보기 순서는 **질문 빌드 시 1차 셔플 + 출제 시마다 엔진이 다시 셔플**한다(TV·폰이 같은 순서를 받음).
- 시각·이미지 무단 사용 없음: 연예 사진·영화 포스터·상업 캐릭터 이미지 0. 가짜 찾기·위인 사진은 Wikimedia PD/CC 원본만 사용.
- `assets/pokemon/trap_*` 은 기존 스프라이트를 회전·반전해 만든 함정 실루엣(컬러 + `-sil.png` 완전 검정 실루엣).

---

## 파일 구조

```
quizshow/
  index.html        랜딩(시작/코드 입장/데모)
  host.html         TV 호스트 화면
  play.html         폰 버저 화면
  questions.json    v5 문제 덱 (1,841문제)
  css/  base.css · landing.css · tv.css · phone.css
  js/   shared.js · relay.js · audio.js · engine.js · host.js · player.js · landing.js
  lib/  qrcode.js
  assets/
    avatars/ 24종 · pokemon/ 135쌍 + 함정 6쌍 · people/ 10장
    real_or_fake/ real_*.jpg 12장 (v5에서 fake_*.jpg·4칸 그리드는 미사용)
    audio/ bgm_lobby.mp3 · bgm_question.mp3
```

> `js/relay.js`(WSS MQTT 중계)는 v5에서 변경하지 않았습니다.

---

## 게임 규칙 요약

- **5라운드 보드(기본)**: 15문제, R1 기본 ×1 → R2 아이템전 → R3 찬스 ×2 → R4 아이템전 → R5 파이널 ×3.
  맞춘 순서 차등 점수 **100/80/60/50** × 라운드 배수(1등·2등·3등·4등+). 오답·미응답 0점. **×2 점수권은 본인 획득 점수 ×2**(룰렛 `다음 문제 ×2`도 동일하게 다음 문제에 적용).
- 라운드 종료 보너스: **R1 뒤 🥤 야바위 컵(+100) · R2 뒤 ⏱ 눈치 7.00초 스톱(+150/+100/+50) · R3 뒤 🐹 폰 두더지 잡기(+150/+100/+50) · R4 뒤 🎰 하극상 룰렛 8칸(±150)**.
- 라운드마다 꼴찌가 **20초** 안에 다음 분야를 선택(폰에서 고르고 확정).
- **아이템 5종**(얼리기·안개·×2 점수권·50:50·셔플 폭탄)은 R2·R4 아이템전에서 각 1회.
- **⚡ 스피드 OX 20**(번외 모드): 5초 광속 O/X 20문제, 정답 공개 2.2초 자동 다음. `oxBank` 56 + 가짜 찾기 OX 70 = 126문제 풀.
- **클래식/커스텀**: 문제 수 5/10/15/20, 분야 체크, 중간 ×2·마지막 ×3. 단답형 내 문제는 TV 모달 또는 QR(`play.html?room=CODE&addq=1`)로 추가.
- **출제 이력**(`localStorage: qs-seen-q-v1`): 분야별로 아직 안 본 문제를 우선 출제.

---

## 검증 결과 (v5 · 2026-12-25)

### Python 전수 검증 (`scratch/qs_v5/validate_questions.py` → **ALL PASS**)
- 카테고리별 문항 수: 18분야 각 100 + 포켓몬 141 = **1,841**
- 정규화 중복 문제문 **0건**, id 중복 0, 보기/정답 인덱스 이상 0
- 수학 `calc` **83문항 100% 일치**(`Fraction` 재계산), 도형 SVG **10문항 재계산 일치**
  (삼각형 6·10, 정사각형 5·8·14, 쌓기나무 5·6·8·9)
- 모든 수학 SVG `preserveAspectRatio="xMidYMid meet"` · 내용 bounds가 viewBox 밖으로 나감 0
- 동짓날 금지어(`국산`·`매일`) **0건**, 공식 메뉴 15종·가격·주소·전화·영업시간·주차·케이스 포장 팩트 모두 등장
- 가짜 찾기 사진 12장 모두 `real_*.jpg`(AI 가짜 0) · `quad_img` 0건
- 포켓몬 141(135+함정 6) 파일 존재 · 함정 실루엣 RGB 검정 확인
- 연예·영화·캐릭터 100문항 전부 텍스트(사진 0)
- `questions.json` **531,904B / gzip 114,083B** (≈111.4KB) · 로컬 Chromium 측정 fetch 19.2ms + `JSON.parse` 0.8ms = 약 20ms

### Playwright E2E (`scratch/qs_v5/e2e_v5.py` — 실제 `wss://` 브로커 + 로컬 HTTP, **70 PASS / 0 FAIL**)
- 부팅: v5 배지, 1,841문제·18분야, 단답 20000ms, 룰렛 8칸, 컵 +100, 두더지 [150,100,50,0], BGM 8곡, 동짓날 금지어 0
- TV 대기실 `1280×720`·`1920×1080` 가로 넘침 0, **상엽 재접속 중복 카드 0**(카드 2장·1명당 1카드), 방장 배지 잘림 없음, 커스텀 분야 개수 숫자 0
- TTS: 헤드리스(ko 음성 없음) → `🔇 음성 미지원` 비활성 / mock ko-KR 음성 → OFF↔ON 동작
- 보기 셔플: 같은 문제 4회 → 순서 4종·정답 텍스트 일치 / `noShuffle`·`모두 정답` 제외
- 정답 공개: TV·폰 모두 `🥇 1등 신영 → A 정답 +100` → `상엽 → B 오답` → `엄마 → — 미응답` 순, 문제 푸는 동안 비공개
- 수학 도형 SVG 10문항 모두 잘림 0(`bottom ≤ figure/options/scene`)
- 단답형 20초(20s 타이머·5초 텐션), 폰 문제 본문 숨김
- 스피드 OX 폰 버튼: 단일 O/X 글리프(⭕/O 중복 0)
- 보드 5라운드 미니덱: 야바위 컵 정답 +100 반영, 폰 두더지 10초 실제 터치 플레이→등수별 보너스(+150/+100/+50), 룰렛 8칸 표시·슬롯음 17스텝+띠링 1회, BGM 로테이션(`arcade`, mode `synth`)
- `window.__qsErrors` [] · 모든 페이지 콘솔/페이지 에러 0

### 스크린샷 (`scratch/qs_v5/`)
`01_tv_lobby_1280x720.png`, `01b_tv_lobby_1920x1080.png`, `01c_tv_lobby_custom_1280x720.png`, `02_tv_math_svg_*.png`, `03_tv_reveal_participants_1280x720.png`, `03b_phone_reveal_participants.png`, `04_tv_short_20s_1280x720.png`, `05_phone_speed_ox.png`, `06_tv_gecko_question_1280x720.png`, `06_tv_dongji_question_1280x720.png`, `06b_phone_gecko.png`, `06b_phone_dongji.png`, `07_tv_cup_shuffle_1280x720.png`, `07b_phone_cup_pick.png`, `07c_tv_cup_result_1280x720.png`, `08_phone_mole_playing.png`, `08_tv_mole_playing_1280x720.png`, `08b_tv_mole_result_1280x720.png`, `08c_phone_mole_result.png`, `09_tv_roulette_8_1280x720.png`, `09b_tv_roulette_result_1280x720.png`

---

## 통신 방식 (WSS 중계 · v3/v4 유지)

- `js/relay.js` 공개 MQTT 브로커(`QS.BROKERS`) pub/sub. 방 코드 6자리 기반 토픽.
- TV → 전체: `lobby`, `pick`, `board`, `question`, `answered`(개수만 — **선택 내용 미포함**), `reveal`, `stopStart`, `stopAnswered`, `stopResult`, `cupStart`, `cupPick`, `cupAnswered`, `cupResult`, `moleStart`, `moleScore`, `moleResult`, `roulette`, `rouletteResult`, `final`.
- 폰 → TV: `answer`, `item`, `pickHi`, `pick`, `avatar`, `stop`, `cupPick`, `moleScore`, `rouletteSpin`, `hostCtl`, `sync`, `addq*`.
- 재접속: 폰 `sync` → TV `sendState`(현재 phase의 마지막 페이로드 재전송 + `stateSeq`).

---

## 남은 한계 (실기기 확인 필요)

- **삼성 Tizen 스마트 TV 실기기 미검증**: `speechSynthesis` 한국어 음성 유무(`🔇 음성 미지원` 판정), Web Audio 합성 BGM 3종의 지연·틱, 4×2 룰렛 그리드와 야바위 컵 `left` 트랜지션·두더지 10초 로컬 타이머의 리페인트 성능은 Chromium 헤드리스(1280×720·1920×1080)에서만 확인했습니다.
- 갤럭시 폴드 8 등 실제 폰 브라우저(주소창 포함 뷰포트)에서 두더지 터치 반응·진동(`navigator.vibrate`)·세로 스크롤은 실기기 확인 권장.
- TTS 문구 낭독(ko-KR)은 mock 음성으로 버튼 상태만 검증했고 실제 발음 품질은 실기기 확인 필요.
- `assets/real_or_fake/fake_*.jpg`·`sources.json`의 가짜 사진 기록은 남아 있으나 v5 문항에서는 사용하지 않습니다.
- 초기 덱 로딩 시 1,841문제(원본 519KB / gzip 111KB) 파싱은 로컬 Chromium에서 약 20ms(fetch 19.2 + parse 0.8)였으나, 구형 TV 브라우저에서는 GitHub Pages gzip 전송 후 파싱 시간을 한 번 확인해 보세요.
