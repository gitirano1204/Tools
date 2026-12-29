# v5.4 이미지 에셋 교체 목록 (ASSETS_TODO)

> **상태(2026-12-29)**: v5.4 작업 중 `images` CLI 사용량 크레딧이 소진(`energy_exhausted · usage credits are used up`)되어
> AI 3D 일러스트 **14장을 만들지 못했습니다**. 저퀄 임시 합성을 만들지 않고, 아래 **기존 고퀄 3D 에셋을 임시 참조**로 연결해
> 깨진 이미지(404)·콘솔 에러 0건 상태로 배포했습니다. **크레딧 리셋 후 아래 파일들만 만들고 표시된 곳 1~3줄만 바꾸면**
> 원래 기획(신규 5종 3D 아이콘 · 숨은 그림 찾기 3D 배경 3장 · 짝 맞추기 3D 일러스트 6종)이 완성됩니다.

## 0. 공통 규칙 (v5.2 `assets/v52/` 제작 방식과 동일)
- `images` CLI 결과는 **마젠타(#FF00FF) 단색 배경**으로 받고 → 크로마키·트림·리사이즈 후 저장
  (기존 후처리: `scratch/qs_v52/make_assets.py` — `chroma_key()` · `trim()` · `fit()`)
- 스프라이트 PNG: 투명 RGBA, **가로 420px 기준** (아이콘), 360px 기준(카드 일러스트)
- 톤 통일: **단단한 3D 애니/SD 아케이드** — glossy clay render, 진한 채도, 두꺼운 둥근 형태, **실사풍 금지**
- 프롬프트 끝에 `solid pure magenta #FF00FF background, no white, no shadow on background, centered, no text` 추가
- 파일 저장 위치: `quizshow/assets/v54/`

---

## 1. 신규 미니게임 3D 아이콘 5장 (현재는 v52 아이콘 임시 참조)

| 최종 파일 (assets/v54/) | 크기 | 현재 임시 참조 | 교체할 곳 |
|---|---|---|---|
| `icon_stroop.png` | 420px 가로, RGBA | `assets/v52/icon_simon.png` (4색 버튼) | `js/shared.js` QS.MINIGAMES `stroop.img`, `js/game52.js` QS.M52.stroop `img`·`imgKey` |
| `icon_hilow.png` | 420px 가로, RGBA | `assets/v52/icon_dial.png` (게이지 바늘) | `shared.js` `hilow.img`, `game52.js` QS.M52.hilow |
| `icon_numtouch.png` | 420px 가로, RGBA | `assets/v52/icon_stop.png` (숫자판) | `shared.js` `numtouch.img`, `game52.js` QS.M52.numtouch |
| `icon_compare.png` | 420px 가로, RGBA | `assets/v52/icon_guard.png` | `shared.js` `compare.img`, `game52.js` QS.M52.compare |
| `icon_pairmatch.png` | 420px 가로, RGBA | `assets/v52/icon_cup.png` (뒤집힌 컵) | `shared.js` `pairmatch.img`, `game52.js` QS.M52.pairmatch |

**프롬프트(영문, 그대로 `images`에 전달)**
- `icon_stroop.png`
  > 3D cartoon arcade game icon, a glossy cute purple brain character with big funny mismatched eyes, surrounded by three floating paint splashes in green, red and blue with a big golden question mark, thick rounded shapes, vibrant saturated candy colors, shiny clay-render casual mobile party game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text
- `icon_hilow.png`
  > 3D cartoon arcade game icon, two fanned glossy playing cards with a big number 5 and a big number 9, a bright green up arrow and a red down arrow crossed behind them, thick rounded shapes, vibrant saturated colors, shiny clay-render casual mobile party game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text
- `icon_numtouch.png`
  > 3D cartoon arcade game icon, a 4x3 grid of glossy rounded square number tiles showing 1, 2, 3, 4, with one candy-red tile pressed by a cute cartoon pointing hand and sparkles, thick rounded shapes, vibrant saturated colors, shiny clay-render casual mobile party game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text
- `icon_compare.png`
  > 3D cartoon arcade game icon, two big glossy candy tiles side by side (sky blue and golden yellow) showing the numbers 8 and 6 with a huge bright golden greater-than symbol between them, thick rounded shapes, vibrant saturated colors, shiny clay-render casual mobile party game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text
- `icon_pairmatch.png`
  > 3D cartoon arcade game icon, three glossy purple cards fanned out, one flipped face-up showing a cute smiling tomato and another showing a golden star, with sparkles, thick rounded shapes, vibrant saturated colors, shiny clay-render casual mobile party game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text

---

## 2. 숨은 그림 찾기 배경 3장 (현재는 v52 장면 3장 임시 사용)

| 최종 파일 (assets/v54/) | 크기·비율 | 현재 임시 참조 (좌표도 이 그림 기준) |
|---|---|---|
| `hidden_living.jpg` — 아늑한 거실 | **1600×900 (16:9) JPG** | `assets/v52/keyart_banner.jpg` ('신영네 파티 무대') |
| `hidden_camp.jpg` — 캠핑장 | **1600×900 (16:9) JPG** | `assets/v52/arcade_banner.jpg` ('신나는 오락실', 1600×700) |
| `hidden_kitchen.jpg` — 신나는 주방 | **1600×900 (16:9) JPG** | `assets/v52/stage_bg.jpg` ('게임쇼 무대') |

**현재 QS.HIDDEN_BOARDS (js/game52.js) 좌표 — 임시 그림 기준으로 `read_file` 눈 검수 완료**
| id | 그림 | 물건 (x%, y%, r%) |
|---|---|---|
| board1 | keyart_banner | 분홍 풍선(22.6, 10.5, 3.8) · 노란 풍선(75.6, 13.0, 3.8) · 노란 별(37.0, 68.0, 8.0) · 보라 고양이(50.3, 66.5, 7.0) · 초록 젤리(63.0, 68.0, 8.0) |
| board2 | arcade_banner | 핑크 별 네온(44.0, 5.7, 4.2) · 초승달 네온(50.5, 18.0, 4.2) · 번개 네온(71.0, 15.5, 4.2) · 인형뽑기 집게(30.0, 43.5, 3.0) · 하늘색 곰인형(90.0, 50.0, 3.0) |
| board3 | stage_bg | 위쪽 하늘색 조명(21.3, 6.5, 2.6) · 위쪽 분홍 조명(67.3, 10.5, 2.8) · 가운데 보라 조명(44.0, 24.5, 2.4) · 왼쪽 노란 바닥 조명(26.5, 69.0, 2.8) · 오른쪽 분홍 바닥 조명(74.3, 71.0, 2.8) |

**새 3D 배경을 만들 때 지켜야 할 것**
1. 3장 모두 **같은 그림체**(단단한 3D 애니/일러스트, 실사풍 금지), **16:9 가로 1600×900**.
2. **그림마다 정확히 5개의 찾을 물건**을 지정하고, 그 물건이 충분히 구별되고(색·모양 뚜렷) 화면 곳곳에 흩어져 있어야 함.
3. 생성 후 **`read_file`로 직접 보고** 각 물건 중심의 `x%·y%`와 반경 `r%`(가로폭 기준)를 **실측**해 `QS.HIDDEN_BOARDS`의 `src`·`name`·`items`를 통째로 교체.
   (`r%`는 그 물건을 다 덮을 만큼, 화면 가로폭의 2.5~8% 정도)
4. 좌표 등록 후 폰 `hid-wrap` 화면에서 실제 탭 → `0/5 → 5/5` 확인(테스트 스크립트 `scratch/qs_v54/test_v54.py`의 odd 구간 재실행).

**프롬프트(영문)**
- `hidden_living.jpg` — 아늑한 거실
  > Rich 3D cartoon hidden-object illustration, a cozy Korean family living room with an orange sofa, wooden bookshelf, potted plants, warm rug, TV, coffee table, lamp and sleeping cat, clutter everywhere in a fun way. Hidden among the clutter, exactly five clearly visible findable objects: a yellow rubber duck on the bookshelf, a red-and-white striped candy cane behind the sofa cushion, a small blue alarm clock on the rug, a green umbrella leaning by the door, a pink frosted donut on the coffee table. Wide 16:9 landscape, bright warm lighting, crisp glossy 3D animated movie style, high detail, no text, no labels
- `hidden_camp.jpg` — 캠핑장
  > Rich 3D cartoon hidden-object illustration, a cheerful family campsite in a forest clearing with an orange tent, campfire, picnic table, backpack, lantern, pine trees and mountains. Hidden among the camping gear, exactly five clearly visible findable objects: a red thermos flask beside the campfire, a yellow star-shaped balloon tied to a tree, a blue flashlight under the picnic table, a pair of green boots near the tent door, a brown teddy bear peeking out of the backpack. Wide 16:9 landscape, bright daylight, crisp glossy 3D animated movie style, high detail, no text, no labels
- `hidden_kitchen.jpg` — 신나는 주방
  > Rich 3D cartoon hidden-object illustration, a lively colorful kitchen with hanging pots and pans, shelves of jars, a big fridge covered with magnets, a stove, a fruit bowl and a cheerful chef cat. Hidden among the kitchen clutter, exactly five clearly visible findable objects: a red mitten on the oven handle, a tiny yellow submarine toy on the top shelf, a green apple inside the fruit bowl, a purple teacup on the windowsill, a golden key hanging on a hook by the fridge. Wide 16:9 landscape, bright cheerful lighting, crisp glossy 3D animated movie style, high detail, no text, no labels

---

## 3. 짝 맞추기 카드 앞면 3D 일러스트 6종 (현재는 v52 3D 소품 임시 참조)

| 최종 파일 (assets/v54/) | 물건 | emoji 폴백 | 현재 임시 참조 |
|---|---|---|---|
| `pair_tomato.png` | 토마토 | 🍅 | `assets/v52/tomato.png` |
| `pair_star.png` | 별 | ⭐ | `assets/v52/coin.png` |
| `pair_rocket.png` | 로켓 | 🚀 | `assets/v52/trophy.png` |
| `pair_cat.png` | 고양이 | 🐱 | `assets/v52/pencil.png` |
| `pair_donut.png` | 도넛 | 🍩 | `assets/v52/die_red.png` |
| `pair_ball.png` | 축구공 | ⚽ | `assets/v52/bomb.png` |

- 교체할 곳: `js/game52.js` → `QS.PAIR_CARDS` 의 `src` 6개 (원래 기획 이름: `pair_tomato/star/rocket/cat/donut/ball.png`).
  현재 `id`·`name`·`em`도 임시 소품명(금화·트로피·연필·주사위·폭탄)으로 맞춰져 있으니, 새 그림에 맞게 함께 수정.
- 스프라이트 규칙: 투명 RGBA, 가로 360px 기준, 마젠타 배경 생성 후 크로마키.

**프롬프트(영문)**
- `pair_tomato.png` > 3D cartoon cute smiling tomato character, glossy shiny red, big happy eyes, thick rounded shapes, vibrant saturated colors, shiny clay-render casual mobile game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text
- `pair_star.png` > 3D cartoon cute smiling golden star character, glossy shiny, big happy eyes, thick rounded shapes, vibrant saturated colors, shiny clay-render casual mobile game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text
- `pair_rocket.png` > 3D cartoon cute smiling toy rocket with blue body and red fins, glossy shiny, big happy eyes, thick rounded shapes, vibrant saturated colors, shiny clay-render casual mobile game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text
- `pair_cat.png` > 3D cartoon cute smiling orange tabby kitten face, glossy shiny, big happy eyes, thick rounded shapes, vibrant saturated colors, shiny clay-render casual mobile game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text
- `pair_donut.png` > 3D cartoon cute smiling pink frosted donut with sprinkles, glossy shiny, big happy eyes, thick rounded shapes, vibrant saturated colors, shiny clay-render casual mobile game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text
- `pair_ball.png` > 3D cartoon cute smiling soccer ball with classic black and white pattern, glossy shiny, big happy eyes, thick round shapes, vibrant saturated colors, shiny clay-render casual mobile game style, centered, solid pure magenta #FF00FF background, no white, no shadow on background, no text

---

## 4. 교체 후 확인 체크리스트
1. `npm`/파서 없이도 검증: `python3 -c "import esprima; esprima.parseScript(open('js/game52.js').read())"` (문법) + `scratch/qs_v54/test_v54.py` (HTTP 200·좌표·16종 스모크).
2. 폰 390×844에서 `hid-wrap` 캔버스 비율은 이미지 `naturalWidth/Height`로 자동 적용 (`img.onload` → `canvas.style.aspectRatio`).
3. 새 배경 좌표 등록 시 `r%`는 **가로폭 기준**임 (폰 히트 테스트: `dx = (px-x)*W`, `rr = r*W`).
4. `host.html`·`play.html`의 `?v=55`를 `?v=56`으로 올려 캐시 갱신.
