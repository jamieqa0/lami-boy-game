# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

라미네이트 남친 게임 — 브라우저 미니게임. 빌드 없음, 프레임워크 없음, 의존성 없음.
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
| (없음) | 기본: 찌푸린 눈썹 + 꾹 다문 입 |
| `state-chewing` | 볼 움직임 + 홍조, 600ms 후 기본으로 복귀 |
| `state-angry` | 크게 뜬 눈 + 이마 핏줄 + 열린 입, 영구 유지 |
| `state-smirk` | 한쪽 올라간 눈썹 + 비웃음 입, 영구 유지 |

`setCharacterState(stateName)` — 모든 `.character` 엘리먼트에 동시 적용

### 이빨 그리드

`buildTeethGrid()` — `#tooth-grid`에 28개 `<button class="tooth">` 동적 생성.
삼각함수로 두 반원 배치 (위 14개 / 아래 14개). `grid.offsetWidth`에 의존하므로
**반드시 `showScreen('game')` 호출 후에 실행**해야 함 (그래야 offsetWidth가 0이 아님).

### 게임 상태 (`state` 객체)

```js
{
  laminateIndex: null,   // 0-27, 매 게임마다 랜덤 설정
  clicksLeft: 3,
  clickedTeeth: new Set(),
  locked: false,         // 애니메이션 중 클릭 차단
}
```

### 클릭 흐름

- `state.locked === true` → 무시
- 이미 클릭한 이빨 → 무시
- 라미네이트 이빨 클릭 → `laminate-fail` 클래스 + fly-out 애니메이션 + `state-angry` + 빨간 flash → 700ms 후 fail 화면
- 안전한 이빨 클릭 → `clicked` 클래스 + shake 애니메이션 + `state-chewing` → 600ms 후 기본 복귀
- 3번째 안전 클릭 → chewing 없이 즉시 `state-smirk` → 400ms 후 success 화면

### 애니메이션

모두 CSS `@keyframes`. JS에서 클래스 추가로 트리거, `animationend` 이벤트로 클래스 제거.
- `void btn.offsetWidth` — reflow 강제로 같은 애니메이션 재트리거 시 필요
- `state.locked` — 애니메이션이 완전히 끝날 때까지 클릭 차단

### HUD

`.chance[data-index]` 스팬 3개 — `state.clicksLeft`에 따라 `.used` 클래스 토글 (opacity 감소).
