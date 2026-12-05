# 커스텀 스킨 넣는 법

`math-quest.html`의 스킨은 **CSS 효과(프레임·배지·포즈)** 와 **이미지 오버레이** 두 가지를 같이 쓸 수 있어요.
새 스킨을 추가하려면:

1. 이 폴더에 PNG 파일을 넣습니다. (투명 배경, 쿠키와 같은 크기 비율이면 가장 예쁩니다. 권장 600×600)
   예: `assets/skins/halloween-hat.png`

2. `math-quest.html` 안의 `SKINS` 배열(주석 `/* ---------------- 스킨(코스튬) ---------------- */` 바로 아래)에 한 줄을 추가합니다.

```js
{ id: 'halloween', name: '할로윈 모자', emoji: '🎃', price: 600,
  cls: 'sk-neon',                 // 생략 가능 (기존 효과 클래스 조합)
  desc: '호박 모자를 눌러썼어요.',
  img: 'assets/skins/halloween-hat.png' }   // 이 줄이 있으면 쿠키 위에 겹쳐 그려집니다
```

3. 저장하고 GitHub에 올리면 상점 → 스킨 탭에 자동으로 나타납니다.

## 쓸 수 있는 기존 효과 클래스

| 클래스 | 효과 |
|---|---|
| `sk-santa` | 눈 내리는 파란 링 + 🎅 배지 |
| `sk-sakura` | 벚꽃 잎 배경 |
| `sk-summer` | 여름 하늘·파도 배경 |
| `sk-cake` | 체크 식탁보 + 🍰 |
| `sk-rainbow` | 돌아가는 무지개 고리 |
| `sk-neon` | 보랏빛 네온 조명 |
| `sk-star` | 별이 빛나는 밤 |
| `sk-gold` | 금빛 왕관 링 + 👑 |
| `sk-halo` | 천사 링 + 😇 |
| `pose-jump` / `pose-wink` / `pose-spin` | 점프 / 윙크 / 흔들 포즈 |

효과 클래스는 여러 개를 띄어쓰기로 같이 쓸 수 있습니다. 예: `cls: 'sk-star pose-jump'`
