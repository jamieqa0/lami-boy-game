# 입 레이아웃 + 라미네이트 개수 변경 디자인 스펙

**날짜**: 2026-03-24
**프로젝트**: lami-boyf

---

## 개요

현재 게임 화면은 캐릭터 SVG와 이빨 그리드(`#tooth-grid`)가 위아래로 분리된 구조다. 이를 캐릭터 얼굴 아래에 입 패널이 seamless하게 연결되고, 그 안에 이빨이 배치되는 구조로 변경한다. 아울러 라미네이트 수를 1개에서 3개로 늘려 승률을 약 70%로 조정한다.

---

## 레이아웃 구조

```
[ HUD: 🍬🍬🍬 ]
[ 캐릭터 얼굴 상반부 (눈/코/이마) ]  ← .character-wrap
[ 빨간 입 패널 (위 이빨 14개)      ]  ← #mouth-panel
[           (아래 이빨 14개)       ]
```

- 캐릭터 얼굴의 아랫부분(턱선)과 입 패널의 윗부분이 시각적으로 연결됨
- 입 패널: 빨간 배경(`#c62828`), 아래 둥근 모서리, 위 테두리 없음

---

## HTML 변경

### 게임 화면 (`#screen-game`)

```html
<!-- 기존 -->
<div class="character-wrap"> ... </div>
<div id="tooth-grid"></div>

<!-- 변경 후 -->
<div class="character-wrap"> ... </div>
<div id="mouth-panel">
  <div class="teeth-row teeth-upper"></div>
  <div class="teeth-row teeth-lower"></div>
</div>
```

### 캐릭터 SVG

- 현재 SVG의 `viewBox="0 0 200 220"` → `viewBox="0 0 200 155"` 로 변경해 얼굴 상반부(눈/코까지)만 표시
- 나중에 이미지 파일로 교체 시 `.character-wrap` 안의 SVG만 `<img>`로 교체하면 됨

---

## CSS 변경

### `#mouth-panel`

```css
#mouth-panel {
  width: min(340px, 90vw);
  background: #c62828;
  border: 3px solid #333;
  border-top: none;
  border-radius: 0 0 40px 40px;
  padding: 10px 12px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: -2px; /* 캐릭터와 seamless 연결 */
}
```

### `.teeth-row`

```css
.teeth-row {
  display: flex;
  justify-content: center;
  gap: 3px;
}
.teeth-upper { align-items: flex-start; }
.teeth-lower { align-items: flex-end; }
```

### `.tooth` — 기존 스타일 유지, `position: absolute` 제거

```css
.tooth {
  flex-shrink: 0;
  width: min(22px, 5.5vw);
  height: min(28px, 7vw);
  background: var(--tooth-default);
  border: 2px solid #bbb;
  border-radius: 4px 4px 8px 8px;
  cursor: pointer;
  transition: background 0.2s;
  /* position: absolute 제거 */
}
.teeth-lower .tooth {
  border-radius: 8px 8px 4px 4px;
}
```

---

## JS 변경

### 이빨 배치 (`buildTeethGrid` → `buildMouthPanel`)

- `position:absolute` + 삼각함수 좌표 계산 제거
- 위/아래 두 row div에 버튼을 append
- 호형 느낌은 CSS `transform: translateY()`로 각 버튼에 적용

```js
function buildMouthPanel() {
  const upper = document.querySelector('.teeth-upper');
  const lower = document.querySelector('.teeth-lower');
  upper.innerHTML = '';
  lower.innerHTML = '';

  // arc offsets: 가운데가 가장 길고 양끝으로 갈수록 짧아짐
  // 위 이빨: 가운데가 아래로 돌출 (translateY 양수)
  // 아래 이빨: 가운데가 위로 돌출 (translateY 음수)
  const arcOffset = (i, total) => {
    const t = (i / (total - 1)) * 2 - 1; // -1 ~ 1
    return Math.round((1 - t * t) * 8); // 0 ~ 8px
  };

  for (let i = 0; i < 14; i++) {
    const btn = document.createElement('button');
    btn.className = 'tooth';
    btn.dataset.index = i;
    btn.style.transform = `translateY(${arcOffset(i, 14)}px)`;
    btn.addEventListener('click', () => onToothClick(i));
    upper.appendChild(btn);
  }

  for (let i = 0; i < 14; i++) {
    const index = 14 + i;
    const btn = document.createElement('button');
    btn.className = 'tooth';
    btn.dataset.index = index;
    btn.style.transform = `translateY(-${arcOffset(i, 14)}px)`;
    btn.addEventListener('click', () => onToothClick(index));
    lower.appendChild(btn);
  }
}
```

- `document.addEventListener('DOMContentLoaded', buildTeethGrid)` → `buildMouthPanel`로 변경
- `startGame()` 안의 `buildTeethGrid()` 호출도 `buildMouthPanel()`로 변경
- `showScreen('game')` 이후에 `buildMouthPanel()` 호출 (기존 순서 유지)

### 라미네이트 3개 (`state` 변경)

```js
// 기존
const state = {
  laminateIndex: null,
  ...
};

// 변경 후
const state = {
  laminateSet: new Set(), // 3개 인덱스
  ...
};
```

```js
// startGame() 안
state.laminateSet = new Set();
while (state.laminateSet.size < 3) {
  state.laminateSet.add(Math.floor(Math.random() * 28));
}
```

```js
// onToothClick() 안
// 기존: if (index === state.laminateIndex)
// 변경: if (state.laminateSet.has(index))
```

- 실패 시 라미네이트 이빨 3개 모두 `laminate-fail` 클래스 추가 (어느 것을 눌렀는지 + 나머지도 표시)

---

## 게임 규칙 변경

| 항목 | 기존 | 변경 |
|------|------|------|
| 라미네이트 수 | 1개 | 3개 |
| 승률 (3번 클릭 기준) | ~89% | ~70% |
| 실패 조건 | 라미네이트 1개 클릭 | 라미네이트 3개 중 1개 클릭 |
| 성공 조건 | 3번 모두 안전 | 3번 모두 안전 (동일) |

---

## 이미지 교체 대비

캐릭터 표정 이미지(`state-default`, `state-chewing`, `state-angry`, `state-smirk`)를 나중에 파일로 교체할 때:
- `.character-wrap` 안의 `<svg class="character">` → `<img class="character" src="...">`로 교체
- JS의 `setCharacterState()` 함수에서 클래스 대신 `src` 속성을 바꾸도록 수정
- CSS의 `.character.state-*` 규칙은 이미지 교체 시 제거
