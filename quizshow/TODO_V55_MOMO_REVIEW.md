# 신영네 파티 v5.5 개선 메모 (모모 교차 리뷰 + 원본 대조 확정)

- 작성일: 2026-12-31
- 상태: **구현 완료 (v5.5, 2026-12-31)** — 사용자 `"진행해 ... 개발 다 하자"` 승인 후 1~11번 전부 반영

## 1순위: 타이머·재접속 기준 시각 통일
1. `host52.js:902` `onSendState(pid)`: `st.lastM52` 재전송 시 `sentAt: now()`와 실제 남은 시간 기준으로 갱신 (재접속 시 3-2-1 유예 재실행 방지).
2. `player52.js:128~132, 354, 991~992` `localStartFrom()`: `sentAt`/`startAt` 무시하지 않고 반영.
3. `engine52.js:634` `c31EmitState()` & `player52.js:375`: `deadline` 절대 시각 대신 `remainingMs`(또는 `sentAt`) 내려 기기 시계 오차 제거.

## 2순위: `m52Ack` 수신 + 타이머 정리 + 이탈자 분리
4. `player52.js:980~998` `intercept()`: `case 'm52Ack'` 수신 토스트 추가 (`host52.js:835` 송신 짝 맞춤).
5. `host52.js:789~794` `m52Result` 진입 시 `clearInterval(st.tick)` 추가.
6. `host52.js:969~977` `reset()`에 `clearTimeout(st.graceTimer)` 추가.
7. `engine52.js:568~574` `finishG52()`: 접속 끊긴 플레이어(`connected === false`)를 미제출자와 구분 표시.

## 3순위: UX·템포 개선
8. 랜딩 화면(`index.html`): 배너 아래 6~7줄 설명 → 핵심 2줄로 축소해 TV/폰 버튼 가독성 확보.
9. `player52.js:366` `showC31()`: 대기 중에도 비활성 `−1/−2/−3` 버튼 자리 고정.
10. `engine52.js:634` & `host52.js:926~933`: `대폭발 31` 가변 타이머(초반 5초 / `n<=10` 후반 7~8초) + 3초 이하 빨간 강조.
11. TV 대기 화면: `"와이파이 켜고 찍어 주세요!"` 1줄 안내 추가 검토.
