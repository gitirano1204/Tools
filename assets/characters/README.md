# 캐릭터 에셋 (루루 · 뀨뀨 외주용)

`math-quest.html`은 아래 순서로 캐릭터 그림을 찾습니다.

1. `assets/characters/manifest.json` 의 `characters[]` 항목 (가장 우선)
2. `assets/cookies/{id}-head.png` (기존 63종 공식 일러스트)
3. SVG 플레이스홀더 (파일이 없을 때 — 깨진 이미지 없이 자동 대체)

## 파일 이름 규칙

| 용도 | 파일 이름 | 예시 |
|---|---|---|
| 큰 그림 | `cookie_001-full.png` | `cookie_001-full.png` |
| 얼굴/아이콘 | `cookie_001-head.png` | `cookie_001-head.png` |
| 스킨 | `cookie_001-skin-winter.png` | `cookie_001-skin-winter.png` |
| 카드 배경 | `cookie_001-bg.png` | `cookie_001-bg.png` |

- `001`은 도감 순번입니다. (`RAW_COOKIES` → `RAW_OFFICIAL_ADD` → `RAW_ORIGINALS` → 생성 쿠키 순)
- 투명 PNG, 정사각형(600×600 권장), 글자 없는 그림만 사용하세요. 이름·수치는 HTML/CSS가 그립니다.
- 새 그림을 넣은 뒤 `manifest.json`에 한 줄 추가하면 앱을 고치지 않아도 반영됩니다.

```json
{ "id": "herb", "head": "assets/characters/cookie_064-head.png",
  "full": "assets/characters/cookie_064-full.png" }
```

## 저작권

공식 쿠키런 이미지는 학습용 팬 아트 범위에서만 사용합니다. 새로 그리는 그림은 직접 그린 오리지널이어야 하며, 다른 게임·애니메이션의 캐릭터 이미지를 가져오지 마세요.

## 현재 로스터

`roster.csv` 에 전체 117종의 번호(num)·id·이름·등급·공식/오리지널 구분이 있습니다. 그림을 그릴 때 이 번호로 파일 이름을 맞추세요. (예: 64번 허브맛 → `cookie_064-full.png`)

## 적용 현황 (2026-12-06)

- **103~112번(오리지널 1·2차)**: `cookie_1XX-full.png`(720×960) + `cookie_1XX-head.png`(256×256 얼굴 크롭) 배치 완료, `manifest.json` 등록 완료.
  - 원본 1776×2368 PNG는 웹 로딩을 위해 720px 폭으로 줄여 넣었습니다(카드 최대 표시 124px).
- **113~117번**: 아직 `(placeholder)` — 그림이 오면 같은 규칙으로 넣고 `manifest.json`에 한 줄 추가.
- 세로 3:4 그림도 카드·도감에서 잘리지 않고 그대로 나옵니다(`object-fit:contain`).
