# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

라미보이게임(lami-boy-game) — 라미네이트 남친 브라우저 미니게임. 빌드 없음, 프레임워크 없음, 의존성 없음.
`index.html`을 브라우저에서 직접 열어 실행.

스펙: `docs/superpowers/specs/`, 구현 플랜: `docs/superpowers/plans/`

## 아키텍처

### 화면 전환

`<body>` 클래스를 교체해 화면을 전환. 4가지 상태:
- `screen-start` → `screen-game` → `screen-success` / `screen-fail`

각 `<section id="screen-*">`은 CSS에서 `body.screen-X #screen-X { display: flex; }`로만 노출.

`showScreen(name)` — `document.body.className = 'screen-' + name`

### SVG 캐릭터 표정

4개 화면 모두 동일한 SVG 마크업을 인라인으로 포함. CSS 클래스로 레이어를 on/off:

| 클래스 | 표시 조건 |
|--------|----------|
| (없음) | 기본(권태기): 일자 눈썹 + 반쯤 감긴 눈·옆으로 돌린 시선·다크서클 + 꾹 다문 입 |
| `state-chewing` | 저작운동 ×3: 입이 실제로 다물림(`.mouth-hole` min-height `--open`→`--closed`, 턱 패널도 같이 줄어 턱이 올라감) + 아랫니 좌우 갈기 + 볼 불룩, 카드가 안 흔들리게 `jaw-space`로 여백 보정, 950ms 후 기본으로 복귀 |
| `state-angry` | 대폭발: V자 눈썹 + 핏발 선 큰 눈(떨리는 눈동자) + 빨간 얼굴 + 김 + 핏줄 + 갈린 이가 보이는 입, 영구 유지 |
| `state-happy` | 성공(다정 남친 변신): 웃는 눈 + 활짝 웃는 입 + 홍조, 성공 화면에 하트(`.love-marks`), 영구 유지 |
| `state-smirk` | 한쪽 올라간 눈썹 + 비웃음 입 (현재 미사용) |

`setCharacterState(stateName)` — 모든 `.character` 엘리먼트에 동시 적용

눈은 모든 표정이 **같은 아몬드 눈**(흰자 ellipse + 눈동자)이고, 피부색 눈꺼풀 `.lid`의 위치로 감정을 표현 (평소: 윗눈꺼풀 반쯤 / 화남: 안쪽으로 사선 / 기쁨: 눈꺼풀 없이 맑게 뜬 눈 + 큰 눈동자 반짝이 (반달눈은 음흉해 보여서 쓰지 않음)). `.lid`는 CSS로 얼굴색을 따라감. 새 표정도 이 구조를 지킬 것.
`angry`/`happy`는 버전 3개씩 랜덤 (`VARIANT_STATES`, `.v-1~3`): 화남 = 노려보기 / 부릅뜬 점눈 / >< 질끈, 기쁨 = 반짝 눈 / 하트 눈 / 감동 눈물. 그룹 클래스는 `eyes-angry(-2,-3)`, `eyes-happy(-2,-3)`.
실패 화면: `.fail-stage::before` 빨간 집중선 + 얼굴 `tremble-big` + `#fly-at-you`(엿 붙은 라미네이트가 화면 앞으로 날아옴, 실패 때 그 엿 색으로 칠함).

주의:
- SVG 클래스는 `setAttribute('class', ...)`로 바꿀 것. SVG의 `el.className = ...` 대입은 무시돼 표정이 안 바뀜.
- 표정 레이어에 인라인 `style="display:none"`을 넣지 말 것. 기본 숨김은 CSS가 하고, 인라인 스타일은 `.state-*` 규칙보다 우선해 레이어가 안 켜짐.

### 입 패널 (이빨)

게임 화면의 SVG는 `viewBox="0 0 200 135"`로 코 아래를 잘라 얼굴 상반부만 보이고,
그 아래 `#mouth-panel`(피부색 턱)이 seamless하게 이어지고, 안에 레퍼런스 이미지처럼 크게 벌린 타원형 입 `.mouth-hole`(목구멍·혀 `.tongue`·입술)이 있음. 폭은 CSS 변수 `--jaw` 기준.
윗니는 ∩, 아랫니는 ∪ 곡선(`arcOffset`: 가운데 0, 양끝 `ARC_DEPTH`). 잇몸은 이빨마다 `::before`로 붙어 곡선을 따라감.

`buildMouthPanel()` — `.teeth-upper` / `.teeth-lower`에 각 12개(`TOOTH_COUNT`) `<button class="tooth">` 생성 (index 0-11 위, 12-23 아래).
사람 이처럼 들쭉날쭉: 매 판 랜덤 `--tilt`(기울기)·`--h`(길이)·`--arc` 흔들림, 실제 치아 배열(`TOOTH_TYPES`: 가운데부터 중절치·측절치·송곳니·작은어금니×2·어금니)에 따라 `.t-<type>` 클래스와 `TOOTH_SHAPE`의 폭·길이를 적용 (아랫니 앞니는 더 좁음, 송곳니 뾰족, 어금니는 넓고 짧고 홈).
flex 배치 + `--arc` CSS 변수(`translateY`)로 곡선 표현.
tooth의 모든 transform(기본/:active/shake/yank)은 `translateY(var(--arc)) rotate(var(--tilt))`를 유지해야 이빨이 튀지 않음.
`setCharacterState()`가 `#mouth-panel[data-state]`도 갱신 → chewing 시 chomp, angry 시 rage 애니메이션.

### 게임 상태 (`state` 객체)

```js
{
  laminateSet: new Set(), // 라미네이트 6개(LAMINATE_COUNT, 성공률 약 40%) 인덱스, 매 게임마다 랜덤 설정
  clicksLeft: 3,
  clickedTeeth: new Set(),
  locked: false,         // 애니메이션 중 클릭 차단
}
```

### 클릭 흐름

- `state.locked === true` → 무시
- 이미 클릭한 이빨 → 무시
- 라미네이트 이빨 클릭 → 먼저 평소처럼 한 번 씹고(950ms) → `state-puzzled`(오묘: 평소 눈 그대로 눈동자만 입 쪽을 내려다보고, 한쪽 눈썹 살짝 들림, 작은 식은땀) → 2050ms에 `pullTooth()`: 엿 붙은 복제 이빨(`.flying-tooth`)이 날아가고 원래 자리는 `laminate-fail`(갈려서 작게 남은 원래 이) + 나머지 라미네이트 `laminate-reveal` + `state-angry` + `body.rage`(얼굴·턱 빨개짐, 김, 💢, 화면 흔들림) + 빨간 flash → 4150ms에 fail 화면
- 안전한 이빨 클릭 → `clicked` 클래스 + shake 애니메이션 + `state-chewing`(엿별 대사) → 950ms 후 기본 복귀
- 3번째 안전 클릭 → 마지막 엿도 씹고(950ms) → `state-happy` → 1600ms에 success 화면

### 애니메이션

모두 CSS `@keyframes`. JS에서 클래스 추가로 트리거, `animationend` 이벤트로 클래스 제거.
- `void btn.offsetWidth` — reflow 강제로 같은 애니메이션 재트리거 시 필요
- `state.locked` — 애니메이션이 완전히 끝날 때까지 클릭 차단

### 엿 3종

`YEOTS` — 쌀엿/고구마엿/호박엿. HUD 오른쪽부터 소모(`YEOTS[state.clicksLeft - 1]`가 다음 엿).
`paintYeot(el, yeot)`가 `--y-light/--y-base/--y-dark` CSS 변수를 심어 색을 정함 (HUD 막대, 이에 붙는 엿 덩어리).
`stickYeot(btn, yeot)` — 이빨 안에 `.yeot-blob`(가락엿 덩어리 + 늘어진 방울)을 붙임. 이 색은 안 바뀜. 라미네이트면 `.stuck`으로 잠깐 버티다 400ms 뒤 `pullTooth()`가 엿 붙은 채로 껍데기를 뽑아 날림(`cloneNode(true)`).

### 효과음 (`sound.js`)

Web Audio API로 소리를 직접 합성 (오디오 파일 없음). 전역 `sfx` — `tap/start/chew/pop/fail/success/stick/glint/boom/fanfare`, `toggleMute()/isMuted()` (localStorage `lami-muted`).
`sfx.buzz(name)` — 진동 (`navigator.vibrate`, 안드로이드만).
`sfx.voice(mood)` — 남친 목소리: 말풍선 대사는 읽지 않고, 순간마다 짧은 한마디만 랜덤 재생 (`voice/*.mp3`, `voice/voice.js`의 `VOICE_LINES = { mood: [{src,text}] }`; mood = idle/chew/puzzled/rage/yay/win/lose). 파일은 `voice/make_voice.py`(edge-tts, ko-KR-HyunsuMultilingualNeural 남자 음성, 보통 높이로 무뚝뚝하게·비명만 높게)로 만들고, 대사를 바꾸면 다시 실행. Web Audio로 재생(iOS 타이머 재생 대응). 못 불러오면 조용히 넘어감(시스템 TTS는 여자 목소리라 안 씀). 배포 후 캐시 때문에 옛 파일이 남지 않게 index.html의 `?v=` 값을 바꿀 것.
`sfx.music(name)` / `sfx.stopMusic()` — 합성 루프 음악 intro/win/lose. `showScreen()`이 화면별로 틀고 끔. 인트로는 로드 때 걸어 두고 첫 터치·키 입력 때 `sfx.unlock()`으로 재생 시작(브라우저 자동재생 제한), 게임 중엔 작게 계속. 음소거 시 소리·진동·목소리·음악 모두 꺼짐.

### 말풍선

게임 화면 `#speech` — `setCharacterState()`가 `SPEECH[state]`에서 랜덤 대사를 골라 표시.

### 배포

GitHub Pages (main 브랜치 루트): https://jamieqa0.github.io/lami-boy-game/ — main에 푸시하면 반영.

### HUD

`.chance[data-index]` 스팬 3개 — `state.clicksLeft`에 따라 `.used` 클래스 토글 (opacity 감소).
