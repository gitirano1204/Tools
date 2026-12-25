# 🎉 우리집 퀴즈쇼 v4 (가족용 TV 파티 퀴즈 · 10초 타이머 · TV↔폰 동기화 · 포켓몬 135종)

거실 TV(노트북·태블릿 OK)는 **사회자 겸 문제 화면**, 가족 폰은 **버저 겸 개인 조작 화면**으로 쓰는 가족용 퀴즈쇼입니다.
별도 가입·설치·API 키 없이 브라우저만으로 동작하며, TV와 폰은 **WSS 중계(공개 MQTT 브로커의 pub/sub)** 로 연결됩니다.
WebRTC(P2P)를 쓰지 않아 NAT·방화벽·삼성 스마트 TV 브라우저에서도 같은 방식으로 붙습니다.

- 주소: https://gitirano1204.github.io/Tools/quizshow/
- 데모(혼자 연습): https://gitirano1204.github.io/Tools/quizshow/host.html?demo=1

## v4에서 새로워진 것

### 1) TV ↔ 폰 화면 불일치(동기화) 완치 — 삼성 TV 실기기 사진으로 확인된 버그
- **원인**: TV(`host.js`)가 화면을 다 그리기 전에 방송을 먼저 보내고, TV 렌더 중 예외가 나면 엔진 흐름(다음 문제 타이머)까지 멈춰 TV만 `R2 준비` 보드에 남는 일이 있었습니다.
- **수정**
  - 모든 상태 전환(`question` · `board` · `reveal` · `stop` · `roulette` · `final`)에서 **TV DOM 전환·렌더링 완료 → try/catch 보호(예외는 `console.error` + `window.__qsErrors` 기록 + fallback 렌더) → 그 직후 브로드캐스트** 순서로 변경.
  - 모든 상태 메시지(그리고 하트비트)에 단조 증가 **`stateSeq` + `phase` + `qKey`**(`R2-Q1-<문제id>` / `C3-<id>` / `R2-PICK` / `R2-GO` / `FINAL` …)를 실어 보냄.
  - 폰은 2초 하트비트의 `stateSeq·phase·qKey`가 내 화면과 다르면 즉시 `sync` 를 요청하고, TV가 `sendState` 로 현재 상태를 다시 보내 **TV 상태 기준으로 자동 재동기화**합니다.
  - `sendState` 재전송이 `stopResult` · `rouletteResult` 에서도 정확한 화면을 보내도록 보강(재접속 폰 복구).

### 2) 타이머 **10초** + 막판 **5초** 똑딱 + TV 게이지 멈춤 완치
- `questions.json` `timeLimitSec` · `QS.DEFAULT_LIMIT_MS` · 호스트 fallback 모두 **10초**.
- 막판 텐션(BGM 덕킹 + 우드블록 `똑! 딱!` + 심장박동 + 빨간 warn) 시작점을 남은 **7초 → 5초**로 변경(`QS.TENSION_MS = 5000`).
- **게이지 멈춤 원인**이던 `transform: scaleX()` + `requestAnimationFrame` 을 버리고, TV·폰 모두 **`width: (ratio*100)%` 직접 대입 + `setInterval(100ms)`**(CSS `transition: none`)으로 변경. 정답 공개 자동 전환 바도 같은 방식.

### 3) 스테이지 보드 양옆 잘림 0 (1280×720 · 1920×1080)
- `.scene.board` 좌우 여백 + 5칸 각 셀(`.stage-node-col`)에 box-shadow 여백을 확보해 **R1 왼쪽·R5 오른쪽 카드가 잘리지 않음**(양쪽 여유 14px, E2E 실측). 보드 핀(아바타)도 화면 밖으로 나가지 않게 clamp.

### 4) 갤럭시 폴드 8 내부 화면(가로 대비 세로가 짧은 비율) 하단 아이템 바 잘림 수정
- `@media (max-aspect-ratio: 4/3) and (min-width: 540px)` · `@media (max-height: 780px)` 로 문제 화면을 압축. **768×820 / 900×760 / 800×900** 모두 스크롤 없이 문제 + 보기 4개 + 하단 아이템 5개 100% 노출(E2E 실측).

### 5) 중복 출제 방지 — TV `localStorage` 출제 이력 (`qs-seen-q-v1`)
- 분야별로 이미 출제한 문제 id를 누적 저장하고, 새 게임·라운드에서 **아직 안 본 문제를 최우선**으로 뽑습니다. 그 분야 문제를 다 소진하면 **그 분야 이력만 초기화**하고 다시 섞습니다.
- `🏆 랭킹` 모달 아래 **`🔄 출제 이력 초기화`** 버튼(또는 방장 폰 리모컨 상태의 개수 확인).

### 6) 문제 덱 **180 → 458문제** (17분야)
- **포켓몬 20 → 135종 전부**: `assets/pokemon/<slug>.png`(160×160 64색 팔레트 PNG, alpha 유지) + `<slug>-sil.png`(RGB 전부 0, alpha 유지) 135쌍. 실루엣 문제 → 정답 공개 때 컬러 `*.png`로 교체(구형 Tizen `filter` 미사용).
- **스포츠 10 → 35**(축구 11명·농구 5명·야구 9명·배구 6명·핸드볼 7명·풋살 5명·럭비 15명, 쿼터/세트/시간, 올림픽·월드컵·KBO 상식 등) · **수학 10 → 42**(10초 컷 사칙연산·괄호·분수·소수·퍼센트·시계 각도·도형, 기존 도형/쌓기나무 SVG 5 포함).
- 나머지 분야도 골고루 증량(상식 21 · 역사 19 · 영어 21 · TV 프로그램 19 · 과학 21 · 지리 19 · 음식 18 · 넌센스 18 · 세대 차이 번역소 16 · 청주 로컬 15 · 동짓날 13 · 가짜 찾기 16 · 역사·세계 위인 15 · 연예·인물 힌트 15). **`동짓날`은 공개 플레이스 정보만, `국산`/`매일` 0건 유지.**
- 수학 연산 문항은 `"calc"` 필드의 식을 Python(Fraction)으로 재계산해 정답을 검증합니다.

### 7) ✏️ 내 문제 — **폰으로 편하게 추가(QR) + 방장 폰 리모컨**
- TV `✏️ 내 문제` 모달 안에 **"📱 폰으로 편하게 추가하기" QR** (`play.html?room=XXXX&addq=1`). QR을 찍으면 **닉네임·아바타 입장 없이** 바로 내 문제 추가 폼이 열리고, `📺 TV로 저장` → WSS 중계로 TV `localStorage(qs-custom-q-v1)`에 즉시 저장 → TV 모달 목록에 실시간 추가 + 폰에 "✅ TV에 저장 완료!" 표시. 목록에서 🗑 삭제도 가능. 사진(선택)은 **420px JPEG dataURL로 압축**하되 공개 중계 한도(`QS.PACK_LIMIT` 48,000자) 안에 들어오도록 품질·크기를 자동으로 낮춰 맞춥니다.
- **방장 폰(첫 입장 폰) 제어 패널에 `🎛 TV 리모컨`**: `✏️ 내 문제 추가`(폰에서 입력·목록·삭제 → TV 저장) · `🎵 BGM ON/OFF` · `🔔 효과음 ON/OFF` · `🏆 랭킹 열기/닫기` — TV 리모컨을 만질 필요 없이 폰에서 바로 제어하고 TV에 즉시 반영됩니다.
- 프라이버시: 내 문제(사진 포함)는 **TV 브라우저 localStorage에만** 저장되고 GitHub에는 올라가지 않습니다. addq 화면·TV 모달에 "공개 중계를 거치므로 주민번호·계좌번호 같은 민감 정보는 넣지 마세요" 안내 표시.

### v3 기능은 그대로
- 꼴찌 분야 선택 20초 + 확정, 방장 폰 제어(모드/프리셋/카테고리/시작/다음/새 게임), 고정 점수(100/200/300 × ×2 점수권), 셔플 폭탄 포함 아이템 5종, 눈치 7.00초 스톱, 하극상 룰렛(R5 힌트), 상단 실시간 현재 점수판, 우승 세레머니, 명예의 전당, BGM MP3 + 강화 신스, TV 전용 내 문제 모달.

## 사용법

1. TV에서 **TV 화면으로 시작** → 6자리 방 코드와 QR이 나옵니다.
2. 폰 카메라로 QR을 찍거나(`?room=XXXXXX` → 폰 참가 화면으로 자동 이동), 폰에서 `play.html`에 들어가 **6자리 방 코드**를 입력합니다.
3. 닉네임 + **포켓몬 아바타 24종**을 고르고 입장. **첫 입장한 폰이 방장 폰**이 되어 규칙·시작·TV 리모컨을 제어할 수 있습니다(TV도 그대로 제어 가능).
4. TV(또는 방장 폰)에서 모드 선택 → **🚀 게임 시작**.
5. 문제당 **10초**. 정답이면 고정 점수(100/200/300 × ×2 점수권). 오답·무응답은 0점. 남은 5초부터 BGM 덕킹 + `똑! 딱!`.
6. 정답 공개는 5초 뒤 자동으로 다음으로 넘어가며, TV `다음 문제 ▶` 또는 **방장 폰 `다음 ▶`** 으로 바로 넘길 수 있습니다.
7. 최종 결과(우승 세레머니) 화면에서 **TV의 `🔄 새 게임 시작`** 또는 **방장 폰의 `🔄 새 게임 시작`** 으로 대기실로 돌아갑니다.

### 라운드 구성 (5라운드 보드)

| 라운드 | 배수 | 점수 | 아이템 | 분야 |
|---|---|---|---|---|
| R1 🎲 기본 | ×1 | 100점 | 잠금 | 랜덤 시작 |
| R2 ⚡ 아이템전 | ×1 | 100점 | **사용 가능(5종)** | R1 종료 후 꼴찌가 20초 안에 확정 |
| → ⏱ 눈치 7.00초 스톱 | — | +150/+100/+50/0 | — | R2 뒤 보너스 미니게임 1회 |
| R3 💰 찬스 | **×2** | **200점** | 잠금 | 스톱 결과 후 꼴찌가 선택 |
| R4 ⚡ 아이템전 | ×1 | 100점 | **사용 가능(5종)** | R3 종료 후 꼴찌가 선택 |
| → 🎰 하극상 룰렛 | ±100 | — | — | R4 뒤 꼴찌가 1회 스핀 |
| R5 🔥 파이널 | **×3** | **300점** | 잠금 | 룰렛 결과 후 꼴찌가 선택 |

- 점수 = `100 × 라운드 배수 × (×2 점수권 사용 시 2)` — 시간과 무관한 고정 점수.
- 꼴찌(누적 점수 최하위, 동점 시 랜덤)는 **20초** 안에 후보 4개 중 하나를 하이라이트하고 `확정`으로 결정합니다. 타임아웃·연결 끊김 시 하이라이트한 분야(없으면 랜덤)로 TV가 자동 선택.

### 포켓몬 아바타 24종

`pikachu(피카츄)`, `charizard(리자몽)`, `bulbasaur(이상해씨)`, `squirtle(꼬부기)`, `eevee(이브이)`, `snorlax(잠만보)`,
`gengar(팬텀)`, `jigglypuff(푸린)`, `psyduck(고라파덕)`, `mew(뮤)`, `mewtwo(뮤츠)`, `lucario(루카리오)`,
`greninja(개굴닌자)`, `gardevoir(가디안)`, `dragonite(망나뇽)`, `gyarados(갸라도스)`, `lapras(라프라스)`, `togepi(토게피)`,
`mimikyu(따라큐)`, `umbreon(블래키)`, `sylveon(님피아)`, `meowth(나옹)`, `rayquaza(레쿠쟈)`, `tyranitar(마기라스)`

## 문제 바꾸기 — `questions.json` 하나만 수정

```json
{
  "title": "우리집 퀴즈쇼",
  "timeLimitSec": 10,
  "categories": ["상식", "역사", "..."],
  "questions": [
    {
      "id": "q001",
      "category": "상식",
      "question": "문제 내용?",
      "options": ["보기A", "보기B", "보기C", "보기D"],
      "answer": 0,
      "explanation": "정답 공개 때 읽어 주는 한 줄 해설"
    },
    {
      "id": "q104",
      "category": "포켓몬",
      "question": "TV에 비친 검은 그림자! 이 포켓몬은 누구일까요? (전국도감 No.359)",
      "options": ["맘모꾸리", "앱솔", "레쿠쟈", "망나뇽"],
      "answer": 1,
      "explanation": "앱솔(은)는 전국도감 No.359 포켓몬이에요.",
      "image": "assets/pokemon/absol.png",
      "silhouette": true
    },
    {
      "id": "q051",
      "category": "수학",
      "question": "14 + 27 = ?",
      "options": ["31", "39", "41", "42"],
      "answer": 2,
      "explanation": "14 + 27 = 41이에요.",
      "calc": "14 + 27"
    }
  ]
}
```

- `options`는 정확히 4개, `answer`는 0~3.
- `svg`(선택): TV 문제 화면에 인라인 SVG.
- `image` + `"silhouette": true`: 문제 화면은 같은 이름의 **`*-sil.png`**(순수 검정 RGB 0) 로 표시, 정답 공개 때 컬러 `image` 로 "짠!" 오버레이. 새 포켓몬을 추가하면 같은 이름의 `-sil.png` 도 만들어 두세요(160×160).
- `image`만 있으면(위인 사진 등) 그대로 표시.
- `calc`(선택): 수학 연산 검증용 식(예: `(12 + 8) * 3`). `validate_questions.py` 가 Python으로 재계산해 정답을 확인합니다.
- 형식이 잘못되면 TV에 어떤 문제(번호)가 잘못됐는지 한글로 표시됩니다.

## 파일 구조

| 파일 | 역할 |
|---|---|
| `index.html` + `js/landing.js` | 랜딩 (TV 시작 / 폰 참가 / 데모 연습, `?room=` 자동 이동) |
| `host.html` + `js/host.js` | TV 호스트 화면 (대기실·QR·모드/커스텀·스테이지 보드·상단 점수판·문제·정답 공개·스톱·룰렛·우승 세레머니·명예의 전당·내 문제 모달+폰 QR·WSS 중계 호스트·**stateSeq 동기화**) |
| `play.html` + `js/player.js` | 폰 버저 화면 (입장·아바타·대기실 아바타 변경·방장 폰 제어 패널+**TV 리모컨**·문제·아이템 5종·꼴찌 선택·스톱·룰렛·결과·**내 문제 추가(addq=1 · 방장 폰)**·`sync` 재동기화) |
| `js/relay.js` | WSS 중계 통신 (MQTT 3.1.1 over WebSocket 최소 클라이언트·토픽·브로커 목록, ES5) — v3와 동일 유지 |
| `js/engine.js` | 게임 규칙 엔진 (모드·커스텀 분야·라운드·배수·고정 점수·아이템 5종·스톱·룰렛·R5 힌트·방장 hostPid·**출제 이력(중복 방지)**) |
| `js/audio.js` | Web Audio + MP3 BGM 엔진 (MP3 우선·신스 폴백, 5초 덕킹·우드블록 텐션, 효과음, ES5) |
| `js/shared.js` | 공용 유틸 (아바타 24종·라운드·고정 점수·프리셋·룰렛/스톱 상수·`silSrc`·명예의 전당·내 문제 localStorage·`QS.SeenQ`·`QS.TENSION_MS=5000`) |
| `questions.json` | 문제 덱 (**17분야 458문제**, `timeLimitSec: 10`, SVG·포켓몬 135 실루엣·위인 PD 사진·수학 `calc`) |
| `assets/avatars/` | 포켓몬 아바타 24종 (128×128 투명 PNG) |
| `assets/pokemon/` | 포켓몬 135종 퀴즈 이미지 + 실루엣 135종 (`*-sil.png`, 160×160, 64색 팔레트 PNG) |
| `assets/people/` | 위인 PD 사진 10장 + `CREDITS.md` (출처·라이선스) |
| `assets/audio/` | 게임쇼 루프 MP3 2종 (`bgm_lobby.mp3`, `bgm_question.mp3`, 80kbps 모노) |
| `css/` | `base.css`, `landing.css`, `tv.css`, `phone.css` |
| `lib/qrcode.js` | QR 코드 생성 라이브러리 (로컬 포함) |

## 통신 방식 (WSS 중계 · v3 유지 + v4 동기화)

- 토픽: `pickle-qs-v1/{방코드}/to-host`(폰 → TV), `pickle-qs-v1/{방코드}/to-players`(TV → 전체 폰), `pickle-qs-v1/{방코드}/to-player/{pid}`(TV → 특정 폰).
- 공개 MQTT over WSS 브로커 폴백(443): 1) Shiftr `wss://public.cloud.shiftr.io/mqtt` 2) TBMQ `wss://demo.tbmq.io:443/mqtt` 3) Coreflux `wss://iot.coreflux.cloud/mqtt`.
- TV 2초 하트비트(`hb` 에 `stateSeq·phase·qKey` 포함), 폰 2.5초 ping, 7초 무신호 시 끊김 배너·재연결.
- v4 추가/변경 메시지:
  - TV → 폰: 모든 상태 메시지 + `hb` 에 **`stateSeq`(단조 증가) · `phase` · `qKey`** 추가. `tvState { bgmOn, sfxOn, rankOpen, customQCount, seenCount }`, `addqAck { ok, reason?, id?, deleted?, list }`, `addqList { list }`.
  - 폰 → TV: `sync { stateSeq, qKey }`(어긋날 때 현재 상태 재요청), `hostCtl { action:'tvctl', what:'bgm'|'sfx'|'rank'|'status' }`, `hostCtl { action:'seenReset' }`, `addq { item }`, `addqDel { id }`, `addqListReq`.
  - QR addq 페이지(`play.html?room=XXXX&addq=1`)는 입장(hello) 없이 자체 pid(`aq-…`)로 `to-host` 에 `addq` 를 보내고 `to-player/{aqpid}` 로 응답을 받습니다.
- ⚠ 공개 브로커를 공유하므로 메시지는 누구나 구독할 수 있는 공개 영역입니다. 닉네임·아바타·정답·내 문제 외의 개인정보(실명·전화번호·주소·주민번호·계좌번호 등)는 넣지 마세요.

## 오디오 · 생성물 메모

- **BGM MP3 2트랙**(`bgm_lobby.mp3` 대기실/보드/결과, `bgm_question.mp3` 문제 풀이)은 자체 생성한 저작권-프리 게임쇼 루프 80kbps 모노입니다(합계 약 592KB). MP3 로드 실패 시 강화 신스 BGM으로 자동 폴백합니다.
- 막판 **5초**: `Audio.startTension()` → BGM 덕킹(volume ↓·템포 ↑) + 우드블록·심장박동·상승 비프.
- Web Audio는 브라우저 autoplay 정책 때문에 **첫 클릭·터치 이후**부터 소리가 납니다. 음성 사회자(TTS `ko-KR`)는 기본 OFF.

## 저작권 · 프라이버시

- **동짓날** 문제는 공개 네이버 플레이스 정보(주소·위치·영업시간·전화번호·주차·메뉴·수제 팥소 등)만 사용했습니다. `국산`·`매일` 단어 0건.
- **가족 생일·결혼기념일·민감 TMI·가족 사진은 `questions.json`(공개 깃허브)에 넣지 않습니다.** TV의 `✏️ 내 문제`(또는 폰 QR `addq=1`·방장 폰 리모컨)로 거실 TV `localStorage`(`qs-custom-q-v1`)에만 저장하세요.
- **생존 연예인 사진은 사용하지 않습니다.** 사진 인물 퀴즈는 위키미디어 공용 **퍼블릭 도메인** 역사·세계 위인 10장(`assets/people/`, 출처·라이선스는 `assets/people/CREDITS.md`)만 사용합니다.
- 포켓몬 이미지는 EnglishQuest 앱의 로컬 자산(`pokemon/*.png`)을 160px로 줄여 옮긴 것입니다(비영리 가족용).

## 검증 스크립트 (v4)

- `scratch/qs_v4/validate_questions.py` — 458문제·분야별 수·중복 질문 0·보기 4개/정답 인덱스·`동짓날` 금지어 0·포켓몬 135쌍(실루엣 RGB 0·alpha)·수학 `calc` 30문항 Python 재계산·`timeLimitSec == 10`.
- `scratch/qs_v4/e2e_v4.py` — 실제 `wss://` 브로커 경유 Playwright E2E (TV 1280×720 + 폰 390×844 · 768×820): 보드 잘림 0 · 타이머 10→5→2초 width% 감소·5초 tension · stateSeq 동기화+hb→sync 회복 · 중복 방지 2회차 겹침 0·분야 소진 리셋 · 폴드8 3비율 아이템 5개 노출 · 포켓몬 실루엣→컬러 · addq QR 저장 · 방장 폰 리모컨(BGM/효과음/랭킹/내 문제) · 콘솔 에러 0. 스크린샷은 `scratch/qs_v4/*.png`.
- `scratch/qs_v4/smoke_demo_v4.py` — 데모 모드 스모크.

## 메모

- 점수 상수: `js/shared.js`의 `QS.BASE_SCORE=100`, `QS.SPEED_BONUS=0`, 라운드 배수는 `QS.ROUNDS`, 스톱 보너스는 `QS.STOP_BONUS=[150,100,50,0]`, 룰렛 결과는 `QS.ROULETTE`, 꼴찌 선택 제한은 `QS.PICK_MS=20000`, 문제 제한시간 기본 `QS.DEFAULT_LIMIT_MS=10000`, 텐션 시작 `QS.TENSION_MS=5000`.
- 명예의 전당 기록은 그 TV 브라우저의 `localStorage`(`qs-hall-v1`), 내 문제는 `qs-custom-q-v1`, 출제 이력(중복 방지)은 `qs-seen-q-v1`에 저장됩니다. 데모 연습(`?demo=1`)은 기록하지 않습니다.
- 폰이 중간에 새로고침·재접속해도 같은 탭이면(방 코드별 `sessionStorage` pid) 점수·아이템 사용 기록·현재 화면이 복구됩니다.
- 같은 Wi-Fi가 아니어도, 집 밖에서도 인터넷만 연결되면 TV와 폰이 붙습니다.
- **실기기 미검증 한계**: v4 수정(동기화·10초 타이머·width% 게이지·보드 여백·폴드8 레이아웃·QR addq·방장 폰 리모컨)은 Chromium 1280×720/1920×1080·390×844·768×820·900×760·800×900 헤드리스 E2E로만 검증했으며, **실제 삼성 TV와 갤럭시 폴드 8 실기기에서의 최종 확인이 남아 있습니다**(특히 Tizen 브라우저의 `setInterval` 타이머 리페인트·`localStorage` 용량·폴드 8 브라우저 주소창까지 포함한 실제 뷰포트).
