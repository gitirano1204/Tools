# jp-units — 일본어 듀오 카드 아트

`japanese-duo.html` 의 캐릭터·펫·건물배경 카드 그림을 넣는 폴더입니다.

## 파일 규칙
| 타입 | 파일 | 크기 권장 | 비고 |
|---|---|---|---|
| 캐릭터 | `unit_001-head.png` | 256×256 | 투명 배경, 얼굴/상반신, 도감 미니카드·퀴즈 코치 |
| 캐릭터 | `unit_001-full.png` | 600×800 | 투명 배경, 전신, 카드 상세 |
| 펫 | `pet_001.png` | 512×512 | 투명 배경, 전신 |
| 건물배경 | `bg_001.png` | 960×600 | 카드 뒤 풍경, 좌우 여백 포함 |

- 용량: 모바일 로딩을 위해 PNG 팔레트(256색, 배경 200색) 최적화로 저장합니다. 캐릭터 8·펫 2·배경 6 = 16종 전체 약 2.9MB.
- 색: 카드 UI가 다크 네이비라 **어두운 배경에서도 실루엣이 살아야** 합니다. 밝은 테두리/림라이트 권장.
- 발주 목록: `roster.csv` (번호·id·등급·진영·외형 묘사·파일명).
- 넣은 뒤 `manifest.json` 의 `items` 에 아래처럼 등록합니다.

```json
"items": {
  "marine": { "head": "assets/jp-units/unit_003-head.png", "full": "assets/jp-units/unit_003-full.png" },
  "sheep":  { "art": "assets/jp-units/pet_001.png" },
  "nexus":  { "art": "assets/jp-units/bg_009.png" }
}
```

등록하지 않은 id는 앱이 진영 엠블럼 플레이스홀더로 그리며, 없는 파일을 요청하지 않습니다.
