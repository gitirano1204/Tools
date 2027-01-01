# 신영네 파티 v5.7 — 기본 효과음 10종 출처 (OpenGameArt · 전부 CC0)

> 2027-01-01 추가. **CC0 (퍼블릭 도메인 헌정)** 팩 5곳에서 필요한 10개만 골라 짧게 잘라(trim·fade·normalize)
> 모노 44.1kHz MP3(VBR q5)로 변환했다. 원본 팩을 통째로 넣지 않았고 총 용량 59KB.
> CC0 이라 저작자 표기 의무는 없지만, 출처 추적을 위해 기록해 둔다.
> `audio.js` 의 `SFX_FILES` 에서 아래 파일을 참조한다.

| 파일 (assets/audio/v57/) | 용도 (SFX_FILES 키) | 길이 | 원본 팩 (작가) | 원본 파일 | 팩 페이지 (CC0 확인) |
| --- | --- | --- | --- | --- | --- |
| `cc0_click.mp3` | `click` · `select` (버튼 클릭·선택) | 0.09초 | 51 UI sound effects (buttons, switches and clicks) — Kenney | `click1.wav` | https://opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks |
| `cc0_pick.mp3` | `pick` · `pop` (탭·전환) | 0.30초 | 51 UI sound effects — Kenney | `switch2.wav` | 위와 같음 |
| `cc0_correct.mp3` | `correct` (정답) | 1.25초 | GUI Sound Effects — Lokif | `positive.wav` | https://opengameart.org/content/gui-sound-effects |
| `cc0_wrong.mp3` | `wrong` · `blockMiss` · `trafficFalse` (오답) | 0.75초 | GUI Sound Effects — Lokif | `negative.wav` | 위와 같음 |
| `cc0_coin.mp3` | `coin` · `goldMole` (코인·점수) | 0.50초 | Level up, power up, Coin get (13 Sounds) — wobbleboxx | `Coin01.aif` | https://opengameart.org/content/level-up-power-up-coin-get-13-sounds |
| `cc0_bonus.mp3` | `bonus` · `gold` (보너스·점수 획득) | 1.15초 | Level up, power up, Coin get — wobbleboxx | `Upper01.aif` | 위와 같음 |
| `cc0_roundclear.mp3` | `fanfare` (라운드 클리어·결과) | 0.69초 | Completion sound. — Brandon Morris (HaelDB) | `completetask_0.mp3` | https://opengameart.org/content/completion-sound |
| `cc0_start.mp3` | `start` · `roundStart` (게임·라운드 시작) | 0.55초 | Level up, power up, Coin get — wobbleboxx | `Rise02.aif` | https://opengameart.org/content/level-up-power-up-coin-get-13-sounds |
| `cc0_bombtick.mp3` | `bombTick` (폭탄 타이머 똑딱) | 0.18초 | 100 CC0 SFX #2 — rubberduck | `sfx100v2_switch_01.ogg` | https://opengameart.org/content/100-cc0-sfx-2 |
| `cc0_explode.mp3` | `bomb` · `explosion` (폭발) | 1.45초 | 100 CC0 SFX #2 — rubberduck | `sfx100v2_thunder_01.ogg` (0.74~2.19초 구간) | 위와 같음 |

## 변환 메모
- ffmpeg `-ac 1 -ar 44100 -c:a libmp3lame -q:a 5` · 앞뒤 무음/꼬리 구간을 `atrim` 으로 자르고 `afade` 로 페이드아웃, `volume` 으로 피크 ~0.85 로 정규화(디코드 후 클리핑 없음).
- 프리로드 실패·미로드 시에는 기존 Web Audio 합성음(`audio.js` `SFX{}`)으로 자동 폴백되고, 나머지 효과음(`win`·`applause`·`countdown`·`go`·`roulette*`·`diceRoll`·`blockHit`·`cupShuffle` 등)은 v5.4 Pixabay MP3(`assets/audio/sfx/`)를 그대로 유지한다.
- 오디오는 여전히 첫 사용자 터치(`unlock`) 뒤에만 재생되며 🔊 사운드 토글(BGM·효과음·MC 음성)을 그대로 따른다.
