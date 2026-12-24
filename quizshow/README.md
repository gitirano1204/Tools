# 🎉 우리집 퀴즈쇼 (가족용 TV 파티 퀴즈)

거실 TV(노트북·태블릿 OK)는 **사회자 겸 문제 화면**, 가족 폰은 **버저**로 쓰는 가족용 퀴즈쇼입니다.
별도 가입·설치·API 키 없이 브라우저만으로 동작하며, TV와 폰은 **PeerJS(WebRTC P2P)** 로 직접 연결됩니다.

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
| `host.html` + `js/host.js` | TV 호스트 화면 (대기실·QR·문제·정답 공개·최종 결과·TTS·PeerJS 호스트) |
| `play.html` + `js/player.js` | 폰 버저 화면 (입장·A/B/C/D 버튼·방해 아이템·결과) |
| `js/engine.js` | 게임 규칙 엔진 (점수·타이머·순위·아이템 검증, TV가 권한 보유) |
| `js/shared.js` | 공용 유틸 (점수 계산, 코드 생성 등) |
| `questions.json` | 문제 덱 |
| `css/` | `base.css`, `landing.css`, `tv.css`, `phone.css` |
| `lib/peerjs.min.js`, `lib/qrcode.js` | 로컬에 포함한 라이브러리 (CDN 실패 시 대체 로드 포함) |

## 메모

- 점수 계산(기본 500 + 속도 500)은 `js/shared.js`의 `QS.BASE_SCORE`, `QS.SPEED_BONUS`에서 바꿀 수 있습니다.
- 폰이 중간에 새로고침·재접속해도 같은 탭이면 점수와 아이템 사용 기록이 유지됩니다.
- 실제 가족 게임은 같은 Wi-Fi에서 하는 것이 가장 안정적입니다. (WebRTC 연결이 막힌 네트워크에서는 TV 화면 하단에 연결 상태와 `연결 다시 시도` 버튼이 표시됩니다.)
- 음성 사회자는 브라우저 내장 TTS(`ko-KR`)를 사용하며 TV 우상단 `음성 ON/OFF`로 끌 수 있습니다.
