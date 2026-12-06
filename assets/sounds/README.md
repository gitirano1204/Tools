# 효과음 · 배경음악 (선택)

지금은 **Web Audio 신스음**으로 모든 소리가 나기 때문에 파일이 없어도 됩니다.
mp3를 넣고 싶으면 이 폴더에 파일을 넣고 `manifest.json`의 `files` 배열에 파일 이름을 추가하세요.

```json
{ "files": ["correct.mp3", "wrong.mp3", "pull-legendary.mp3", "bgm.mp3"] }
```

| 이름 | 쓰이는 곳 |
|---|---|
| `correct.mp3` | 정답 |
| `wrong.mp3` | 오답 |
| `combo.mp3` | 3연속 정답 |
| `hint.mp3` | 힌트 |
| `gacha-start.mp3` | 뽑기 시작 |
| `pull-common.mp3` / `pull-epic.mp3` / `pull-legendary.mp3` / `pull-beast.mp3` | 등급별 뽑기 결과 |
| `stage-clear.mp3` | 스테이지 통과 |
| `level-up.mp3` | 레벨 업 |
| `click.mp3` | 버튼 |
| `skin-change.mp3` | 스킨·꾸미기 변경 |
| `bgm.mp3` | 배경음악 (반복) |

파일이 목록에 없으면 그 소리는 신스음으로 나고, 오류는 나지 않습니다.
