# 🎉 우리집 퀴즈쇼 (가족용 TV 파티 퀴즈)

거실 TV(노트북·태블릿 OK)는 **사회자 겸 문제 화면**, 가족 폰은 **버저**로 쓰는 가족용 퀴즈쇼입니다.
별도 가입·설치·API 키 없이 브라우저만으로 동작하며, TV와 폰은 **WSS 중계(공개 MQTT 브로커의 pub/sub)** 로 연결됩니다.
WebRTC(P2P)를 쓰지 않아 NAT·방화벽·삼성 스마트 TV 브라우저에서도 같은 방식으로 붙습니다.

- 주소: https://gitirano1204.github.io/Tools/quizshow/
- 데모(혼자 연습): https://gitirano1204.github.io/Tools/quizshow/host.html?demo=1

## 사용법

1. TV에서 **TV 화면으로 시작** → 6자리 방 코드와 QR이 나옵니다.
2. 폰 카메라로 QR을 찍거나(`?room=XXXXXX` → 폰 참가 화면으로 자동 이동), 폰에서 `play.html`에 들어가 **6자리 방 코드**를 입력합니다.
3. 닉네임 + 이모지 아바타를 고르고 입장 → TV에서 **게임 시작**.
4. 문제당 20초, 정답 기본 500점 + 남은 시간 비율 × 500점(최대 1,000점). 오답·무응답은 0점.
5. 방해 아이템은 1인당 각 1회(게임 내내): **얼리기 3초**(상대 버저 정지) · **안개 4초**(상대 보기 텍스트 가림).
6. 정답 공개 화면은 5초 뒤 자동으로 다음 문제로 넘어가며, `다음 문제 ▶`로 바로 넘길 수도 있습니다.

## 문제 바꾸기 — `questions.json` 하나만 수정

```json
{
  "title": "우리집 퀴즈쇼",
  "timeLimitSec": 20,
  "questions": [
    {
      "category": "일반상식",
      "question": "문제 내용?",
      "options": ["보기A", "보기B", "보기C", "보기D"],
      "answer": 0,
      "explanation": "정답 공개 때 읽어 주는 한 줄 해설"
    }
  ]
}
```

- `options`는 정확히 4개, `answer`는 0~3 (0 = 첫 번째 보기).
- `timeLimitSec`로 문제당 시간(초)을 바꿀 수 있고, `questions` 배열에 원하는 만큼 문제를 넣으면 됩니다.
- 형식이 잘못되면 TV에 어떤 문제(번호)가 잘못됐는지 한글로 표시됩니다.

## 파일 구조

| 파일 | 역할 |
|---|---|
| `index.html` | 랜딩 (TV 시작 / 폰 참가 / 데모 연습, `?room=` 자동 이동) |
| `host.html` + `js/host.js` | TV 호스트 화면 (대기실·QR·문제·정답 공개·최종 결과·TTS·WSS 중계 호스트) |
| `play.html` + `js/player.js` | 폰 버저 화면 (입장·A/B/C/D 버튼·방해 아이템·결과) |
| `js/relay.js` | WSS 중계 통신 (MQTT 3.1.1 over WebSocket 최소 클라이언트·토픽·브로커 목록, ES5) |
| `js/engine.js` | 게임 규칙 엔진 (점수·타이머·순위·아이템 검증, TV가 권한 보유) |
| `js/shared.js` | 공용 유틸 (점수 계산, 코드 생성 등) |
| `questions.json` | 문제 덱 |
| `css/` | `base.css`, `landing.css`, `tv.css`, `phone.css` |
| `lib/qrcode.js` | QR 코드 생성 라이브러리 (로컬 포함) |

## 통신 방식 (WSS 중계)

- 토픽: `pickle-qs-v1/{방코드}/to-host`(폰 → TV), `pickle-qs-v1/{방코드}/to-players`(TV → 전체 폰), `pickle-qs-v1/{방코드}/to-player/{pid}`(TV → 특정 폰).
- 공개 MQTT over WSS 브로커를 순서대로 시도하고, 실패하면 다음 브로커로 자동 폴백합니다(모두 443 포트).
  1. Shiftr public — `wss://public.cloud.shiftr.io/mqtt` (id/pw: public/public)
  2. TBMQ demo — `wss://demo.tbmq.io:443/mqtt` (id: demo)
  3. Coreflux public — `wss://iot.coreflux.cloud/mqtt`
- TV는 2초마다 하트비트(`hb`)를 보내고, 폰은 2.5초마다 `ping`을 보냅니다. 7초 넘게 TV 신호가 없으면 폰에 ‘TV와 연결이 끊겼어요’ 배너가 뜨고 자동으로 다시 찾습니다.
- 폰은 연결 직후 `hello`를 보내고 TV의 `lobby`/`question` 응답이 올 때까지 1.4초 간격으로 다시 보냅니다(최대 12초). 재접속하면 같은 `pid`로 점수·아이템 사용 기록이 복구됩니다.
- ⚠ 공개 브로커를 공유하므로 메시지는 누구나 구독할 수 있는 공개 영역입니다. 닉네임·아바타·정답 외의 개인정보(실명·전화번호·주소 등)는 넣지 마세요.

## 메모

- 점수 계산(기본 500 + 속도 500)은 `js/shared.js`의 `QS.BASE_SCORE`, `QS.SPEED_BONUS`에서 바꿀 수 있습니다.
- 폰이 중간에 새로고침·재접속해도 같은 탭이면 점수와 아이템 사용 기록이 유지됩니다.
- 같은 Wi-Fi가 아니어도, 집 밖에서도 인터넷만 연결되면 TV와 폰이 붙습니다. (중계 서버에 모두 연결되지 않으면 TV 화면 로비에 연결 상태와 `연결 다시 시도` 버튼이 표시됩니다.)
- 음성 사회자는 브라우저 내장 TTS(`ko-KR`)를 사용하며 TV 우상단 `음성 ON/OFF`로 끌 수 있습니다.
