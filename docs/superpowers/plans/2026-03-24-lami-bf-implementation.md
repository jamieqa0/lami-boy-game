# lami-bf Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a browser game where the player feeds Korean taffy to a grumpy boyfriend, trying to avoid the hidden dental veneer tooth in 3 clicks.

**Architecture:** Pure HTML/CSS/JS — no build tools, no frameworks, no dependencies. Three files: `index.html` (markup + inline SVG character), `style.css` (all styles + keyframe animations), `main.js` (game state + click handling). Screen switching is done by toggling CSS classes on the `<body>` element.

**Tech Stack:** HTML5, CSS3 (custom properties, keyframes, transitions), Vanilla JS (ES6)

---

## File Map

| File | Responsibility |
|------|---------------|
| `index.html` | All screens (start, game, success, fail) as `<section>` elements; inline SVG character; tooth grid container |
| `style.css` | Layout, colors, character state classes, tooth states, all animations, responsive |
| `main.js` | Game state object, tooth generation + click handler, character state transitions, animation lock, result text randomizer |

---

### Task 1: HTML Scaffold

**Files:**
- Create: `lami-bf/index.html`

- [ ] **Step 1: Create index.html with all four screens**

```html
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>라미네이트 남친 게임</title>
  <link rel="stylesheet" href="style.css">
</head>
<body class="screen-start">

  <!-- 시작 화면 -->
  <section id="screen-start">
    <div class="character-wrap">
      <!-- SVG will go here in Task 3 — placeholder for now -->
      <div class="character-placeholder">😤</div>
    </div>
    <p class="intro-text">남자친구가 라미네이트를 했대...<br>어느 이빨인지는 모르지만<br>엿이나 한번 먹여볼까?</p>
    <button id="btn-start">엿 드시겠어요?</button>
  </section>

  <!-- 게임 화면 -->
  <section id="screen-game">
    <div class="hud">
      <span class="chance" data-index="0">🍬</span>
      <span class="chance" data-index="1">🍬</span>
      <span class="chance" data-index="2">🍬</span>
    </div>
    <div class="character-wrap">
      <div class="character-placeholder">😤</div>
    </div>
    <div id="tooth-grid"></div>
  </section>

  <!-- 성공 화면 -->
  <section id="screen-success">
    <div class="character-wrap">
      <div class="character-placeholder">😏</div>
    </div>
    <p id="success-text" class="result-text"></p>
    <button class="btn-replay">다시 하기</button>
  </section>

  <!-- 실패 화면 -->
  <section id="screen-fail">
    <div class="character-wrap">
      <div class="character-placeholder">😡</div>
    </div>
    <p id="fail-text" class="result-text"></p>
    <button class="btn-replay">다시 하기</button>
  </section>

  <script src="main.js"></script>
</body>
</html>
```

- [ ] **Step 2: Open index.html in browser, verify 시작 화면 placeholder emoji is visible**

Open `lami-bf/index.html` directly in Chrome/Edge.
Expected: 😤 emoji and "엿 드시겠어요?" button visible. Other screens hidden (they won't be styled yet, all visible — that's OK for now).

- [ ] **Step 3: Commit**

```bash
git add lami-bf/index.html
git commit -m "feat: add lami-bf HTML scaffold with four screens"
```

---

### Task 2: CSS Base — Screen Switching + Layout

**Files:**
- Create: `lami-bf/style.css`

- [ ] **Step 1: Create style.css with CSS custom properties + screen switching**

```css
/* ── Custom Properties ── */
:root {
  --bg: #fff9f0;
  --accent: #ff4d4d;
  --tooth-default: #ffffff;
  --tooth-used: #ffe08a;
  --tooth-fail: #ff4d4d;
  --text-dark: #222;
  --max-width: 480px;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background: var(--bg);
  font-family: 'Apple SD Gothic Neo', sans-serif;
  display: flex;
  justify-content: center;
  min-height: 100vh;
}

/* ── Screen container ── */
section {
  display: none;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: var(--max-width);
  padding: 2rem 1rem;
  gap: 1.5rem;
}

/* Screen visibility controlled by body class */
body.screen-start   #screen-start  { display: flex; }
body.screen-game    #screen-game   { display: flex; }
body.screen-success #screen-success { display: flex; }
body.screen-fail    #screen-fail   { display: flex; }

/* ── Typography ── */
.intro-text, .result-text {
  font-size: 1.1rem;
  text-align: center;
  line-height: 1.7;
  color: var(--text-dark);
}

.result-text {
  font-size: 1.3rem;
  font-weight: bold;
}

/* ── Buttons ── */
button {
  padding: 0.8rem 2rem;
  font-size: 1.1rem;
  border: 3px solid var(--text-dark);
  background: var(--bg);
  border-radius: 12px;
  cursor: pointer;
  font-weight: bold;
  transition: transform 0.1s;
}
button:active { transform: scale(0.95); }

/* ── HUD (chances) ── */
.hud {
  display: flex;
  gap: 0.5rem;
  font-size: 2rem;
}
.chance.used { opacity: 0.2; }

/* ── Character placeholder (replaced by SVG in Task 3) ── */
.character-placeholder {
  font-size: 8rem;
  line-height: 1;
}
```

- [ ] **Step 2: Open browser, verify only 시작 화면 is visible, layout is centered**

Expected: Only the start screen is visible. Other screens hidden.

- [ ] **Step 3: Commit**

```bash
git add lami-bf/style.css
git commit -m "feat: add CSS base with screen switching and layout"
```

---

### Task 3: SVG Character (4 States)

**Files:**
- Modify: `lami-bf/index.html` (replace `.character-placeholder` divs with inline SVG)
- Modify: `lami-bf/style.css` (add character state rules)

The character is a simple cartoon face. All four expressions are drawn in the same SVG; CSS classes show/hide expression layers.

- [ ] **Step 1: Replace all `.character-placeholder` divs with the shared SVG markup**

In `index.html`, replace every `<div class="character-placeholder">...</div>` with this single SVG (same markup in all four screens):

```html
<svg class="character" viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" width="180">
  <!-- 얼굴 베이스 -->
  <circle cx="100" cy="100" r="85" fill="#ffe0b2" stroke="#333" stroke-width="3"/>

  <!-- 눈썹 (기본: 찌푸림) -->
  <g class="brow-default brow-chewing">
    <line x1="55" y1="68" x2="80" y2="75" stroke="#333" stroke-width="4" stroke-linecap="round"/>
    <line x1="120" y1="75" x2="145" y2="68" stroke="#333" stroke-width="4" stroke-linecap="round"/>
  </g>
  <!-- 눈썹 (분노: 더 찌푸림) -->
  <g class="brow-angry brow-smirk" style="display:none">
    <line x1="50" y1="72" x2="82" y2="63" stroke="#333" stroke-width="5" stroke-linecap="round"/>
    <line x1="118" y1="63" x2="150" y2="72" stroke="#333" stroke-width="5" stroke-linecap="round"/>
  </g>

  <!-- 눈 (기본/씹는중/비웃음: 반쯤 감긴 귀찮은 눈) -->
  <g class="eyes-default eyes-chewing eyes-smirk">
    <ellipse cx="75" cy="95" rx="12" ry="8" fill="#333"/>
    <ellipse cx="125" cy="95" rx="12" ry="8" fill="#333"/>
  </g>
  <!-- 눈 (분노: 크게 뜬 눈) -->
  <g class="eyes-angry" style="display:none">
    <circle cx="75" cy="95" r="14" fill="white" stroke="#333" stroke-width="2"/>
    <circle cx="125" cy="95" r="14" fill="white" stroke="#333" stroke-width="2"/>
    <circle cx="75" cy="95" r="7" fill="#333"/>
    <circle cx="125" cy="95" r="7" fill="#333"/>
  </g>

  <!-- 입 (기본: 꾹 다문) -->
  <g class="mouth-default">
    <line x1="75" y1="135" x2="125" y2="135" stroke="#333" stroke-width="3" stroke-linecap="round"/>
  </g>
  <!-- 입 (씹는중: 조금 벌림) -->
  <g class="mouth-chewing" style="display:none">
    <path d="M75,132 Q100,142 125,132" stroke="#333" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>
  <!-- 입 (분노: 크게 벌린 화남) -->
  <g class="mouth-angry" style="display:none">
    <path d="M65,130 Q100,155 135,130" stroke="#333" stroke-width="3" fill="#c62828" stroke-linecap="round"/>
  </g>
  <!-- 입 (비웃음: 한쪽만 올라간) -->
  <g class="mouth-smirk" style="display:none">
    <path d="M80,135 Q110,128 130,132" stroke="#333" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>

  <!-- 볼 홍조 (씹는중에만) -->
  <g class="blush" style="display:none">
    <ellipse cx="58" cy="115" rx="14" ry="8" fill="#ffb3b3" opacity="0.6"/>
    <ellipse cx="142" cy="115" rx="14" ry="8" fill="#ffb3b3" opacity="0.6"/>
  </g>

  <!-- 이마 핏줄 (분노에만) -->
  <g class="vein" style="display:none">
    <path d="M85,45 L90,38 L95,45 L100,35" stroke="#ff4d4d" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  </g>
</svg>
```

- [ ] **Step 2: Add character state CSS to style.css**

```css
/* ── Character SVG ── */
.character { display: block; }

/* State: default (기본값, 클래스 없음) */
.character .brow-angry,
.character .brow-smirk,
.character .eyes-angry,
.character .mouth-chewing,
.character .mouth-angry,
.character .mouth-smirk,
.character .blush,
.character .vein { display: none; }

/* State: chewing */
.character.state-chewing .mouth-default { display: none; }
.character.state-chewing .mouth-chewing { display: block; }
.character.state-chewing .blush { display: block; }

/* State: angry */
.character.state-angry .brow-default { display: none; }
.character.state-angry .brow-angry { display: block; }
.character.state-angry .eyes-default { display: none; }
.character.state-angry .eyes-angry { display: block; }
.character.state-angry .mouth-default { display: none; }
.character.state-angry .mouth-angry { display: block; }
.character.state-angry .vein { display: block; }

/* State: smirk */
.character.state-smirk .brow-default { display: none; }
.character.state-smirk .brow-angry { display: block; }
.character.state-smirk .mouth-default { display: none; }
.character.state-smirk .mouth-smirk { display: block; }
```

- [ ] **Step 3: Manually verify each state in browser DevTools**

Open `index.html`. In DevTools console, run:
```js
document.querySelector('.character').classList.add('state-chewing')
// verify: bolus + blush visible
document.querySelector('.character').className = 'character state-angry'
// verify: wide eyes + vein + open angry mouth
document.querySelector('.character').className = 'character state-smirk'
// verify: one-sided smirk
document.querySelector('.character').className = 'character'
// verify: back to default grumpy face
```

- [ ] **Step 4: Commit**

```bash
git add lami-bf/index.html lami-bf/style.css
git commit -m "feat: add SVG character with 4 expression states"
```

---

### Task 4: Tooth Grid

**Files:**
- Create: `lami-bf/main.js` (tooth generation only for now)
- Modify: `lami-bf/style.css` (tooth styles)

Teeth are rendered as `<button>` elements, positioned on two semicircles using JavaScript trigonometry.

- [ ] **Step 1: Add tooth CSS to style.css**

```css
/* ── Tooth Grid ── */
#tooth-grid {
  position: relative;
  width: min(340px, 90vw);
  height: min(200px, 55vw);
  margin-top: 1rem;
}

.tooth {
  position: absolute;
  width: min(28px, 7.5vw);
  height: min(36px, 9.5vw);
  background: var(--tooth-default);
  border: 2px solid #bbb;
  border-radius: 4px 4px 8px 8px;
  cursor: pointer;
  transform: translate(-50%, -50%);
  transition: background 0.2s;
}

.tooth:hover:not(.clicked):not(:disabled) {
  background: #f0f0f0;
  border-color: #888;
}

.tooth.clicked {
  background: var(--tooth-used);
  cursor: default;
  border-color: #cca000;
}

.tooth.laminate-fail {
  background: var(--tooth-fail);
  border-color: #cc0000;
}
```

- [ ] **Step 2: Create main.js with tooth rendering**

```js
// ── Game State ──
const state = {
  laminateIndex: null,   // 0-27, set on game start
  clicksLeft: 3,
  clickedTeeth: new Set(),
  locked: false,         // true during animations
};

// ── Constants ──
const TOOTH_COUNT = 14;  // per row
const SUCCESS_TEXTS = [
  '...운 좋은 줄 알아',
  '흥. 다음엔 없어',
  '어디서 엿을 사온 거야 진짜',
  '...맛은 있었거든',
];
const FAIL_TEXTS = [
  '야!!! 100만원짜리라고!!!!',
  '너 이거 물어내',
  '씨— 치과 또 가야 해?!',
  '내 라미네이트... 내 라미네이트...',
];

// ── Tooth Grid ──
function buildTeethGrid() {
  const grid = document.getElementById('tooth-grid');
  grid.innerHTML = '';

  const W = grid.offsetWidth;
  const H = grid.offsetHeight;
  const cx = W / 2;
  const rx = W * 0.46;  // horizontal radius
  const ry = H * 0.72;  // vertical radius

  for (let row = 0; row < 2; row++) {
    // row 0 = upper teeth (top arc), row 1 = lower teeth (bottom arc)
    for (let i = 0; i < TOOTH_COUNT; i++) {
      const index = row * TOOTH_COUNT + i;
      // Spread angles: upper row from π to 0 (left to right across top)
      // Lower row from 0 to π (left to right across bottom)
      const t = (i + 0.5) / TOOTH_COUNT;  // 0..1
      const angle = row === 0
        ? Math.PI - t * Math.PI          // upper: 180° → 0°
        : t * Math.PI;                    // lower: 0° → 180°

      const x = cx + rx * Math.cos(angle);
      const y = H * 0.5 + ry * Math.sin(angle) * (row === 0 ? -1 : 1);

      const btn = document.createElement('button');
      btn.className = 'tooth';
      btn.dataset.index = index;
      btn.style.left = `${x}px`;
      btn.style.top  = `${y}px`;
      btn.addEventListener('click', () => onToothClick(index));
      grid.appendChild(btn);
    }
  }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', buildTeethGrid);
```

- [ ] **Step 3: Manually verify tooth grid renders**

Change `body` class to `screen-game` in DevTools:
```js
document.body.className = 'screen-game'
```
Expected: 28 white tooth buttons in two arcs. Hover shows grey highlight.

- [ ] **Step 4: Commit**

```bash
git add lami-bf/main.js lami-bf/style.css
git commit -m "feat: render 28 teeth in two semicircular arcs"
```

---

### Task 5: Game Logic

**Files:**
- Modify: `lami-bf/main.js` (game start, click handler, state transitions)

- [ ] **Step 1: Add screen switching + game start logic to main.js**

Add after the `buildTeethGrid` function:

```js
// ── Screen Switching ──
function showScreen(name) {
  document.body.className = `screen-${name}`;
}

// ── Character State ──
function setCharacterState(stateName) {
  document.querySelectorAll('.character').forEach(el => {
    el.className = stateName ? `character state-${stateName}` : 'character';
  });
}

// ── HUD Update ──
function updateHud() {
  document.querySelectorAll('.chance').forEach((el, i) => {
    el.classList.toggle('used', i >= state.clicksLeft);
  });
}

// ── Random text helper ──
function randomFrom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── Start Game ──
function startGame() {
  state.laminateIndex = Math.floor(Math.random() * 28);
  state.clicksLeft = 3;
  state.clickedTeeth = new Set();
  state.locked = false;
  setCharacterState(null);
  updateHud();
  buildTeethGrid();
  showScreen('game');
}

// ── Wire start button ──
document.getElementById('btn-start').addEventListener('click', startGame);
```

- [ ] **Step 2: Add onToothClick handler to main.js**

```js
// ── Tooth Click Handler ──
function onToothClick(index) {
  if (state.locked) return;
  if (state.clickedTeeth.has(index)) return;

  state.locked = true;
  state.clickedTeeth.add(index);

  const btn = document.querySelector(`.tooth[data-index="${index}"]`);

  if (index === state.laminateIndex) {
    // ── FAIL PATH ──
    btn.classList.add('laminate-fail');
    setCharacterState('angry');
    flashScreen();
    setTimeout(() => {
      document.getElementById('fail-text').textContent = randomFrom(FAIL_TEXTS);
      showScreen('fail');
      state.locked = false;
    }, 700);
  } else {
    // ── SAFE PATH ──
    btn.classList.add('clicked');
    state.clicksLeft -= 1;
    updateHud();

    const isLastClick = state.clicksLeft === 0;
    if (isLastClick) {
      setCharacterState('smirk');
      setTimeout(() => {
        document.getElementById('success-text').textContent = randomFrom(SUCCESS_TEXTS);
        showScreen('success');
        state.locked = false;
      }, 400);
    } else {
      setCharacterState('chewing');
      shakeBtn(btn);
      setTimeout(() => {
        setCharacterState(null);
        state.locked = false;
      }, 600);
    }
  }
}
```

- [ ] **Step 3: Wire replay buttons**

```js
// ── Replay ──
document.querySelectorAll('.btn-replay').forEach(btn => {
  btn.addEventListener('click', () => showScreen('start'));
});
```

- [ ] **Step 4: Manually test the core game flow**

Open `index.html` in browser.
> ⚠️ `shakeBtn`과 `flashScreen`은 Task 6에서 추가됨. 이 단계에서 safe/fail 클릭 시 콘솔에 `ReferenceError`가 뜨는 건 정상 — 화면 전환과 HUD 업데이트만 확인하면 됨.

- Click "엿 드시겠어요?" → game screen appears, 28 teeth visible, 🍬🍬🍬 in HUD
- Click 3 safe teeth → HUD 감소 확인, 3번째 클릭 후 success screen
- Click "다시 하기" → back to start screen
- Start again → click the veneer tooth (check `state.laminateIndex` in console) → fail screen
- Verify clicking already-clicked tooth does nothing (chance count stays same)

- [ ] **Step 5: Commit**

```bash
git add lami-bf/main.js
git commit -m "feat: implement core game logic with state transitions and result screens"
```

---

### Task 6: Animations

**Files:**
- Modify: `lami-bf/style.css` (keyframes)
- Modify: `lami-bf/main.js` (animation helpers)

- [ ] **Step 1: Add keyframe animations to style.css**

```css
/* ── Animations ── */

/* Tooth shake on safe click */
@keyframes shake {
  0%, 100% { transform: translate(-50%, -50%) rotate(0deg); }
  20%       { transform: translate(-50%, -50%) rotate(-8deg); }
  40%       { transform: translate(-50%, -50%) rotate(8deg); }
  60%       { transform: translate(-50%, -50%) rotate(-5deg); }
  80%       { transform: translate(-50%, -50%) rotate(5deg); }
}
.tooth.shaking { animation: shake 0.2s ease-in-out; }

/* Laminate fly-out */
@keyframes flyout {
  0%   { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
  100% { transform: translate(-50%, -250%) scale(1.4) rotate(30deg); opacity: 0; }
}
.tooth.laminate-fail { animation: flyout 0.3s ease-out forwards; }

/* Screen red flash on fail */
@keyframes flash {
  0%, 100% { opacity: 0; }
  30%       { opacity: 0.45; }
}
#flash-overlay {
  display: none;
  position: fixed;
  inset: 0;
  background: var(--accent);
  pointer-events: none;
  z-index: 100;
}
#flash-overlay.active {
  display: block;
  animation: flash 0.4s ease-out forwards;
}
```

- [ ] **Step 2: Add flash overlay element to index.html**

Add just before `</body>`:
```html
<div id="flash-overlay"></div>
```

- [ ] **Step 3: Add animation helpers to main.js**

```js
// ── Animation Helpers ──
function shakeBtn(btn) {
  btn.classList.remove('shaking');
  void btn.offsetWidth; // force reflow
  btn.classList.add('shaking');
  btn.addEventListener('animationend', () => btn.classList.remove('shaking'), { once: true });
}

function flashScreen() {
  const overlay = document.getElementById('flash-overlay');
  overlay.classList.remove('active');
  void overlay.offsetWidth;
  overlay.classList.add('active');
  overlay.addEventListener('animationend', () => overlay.classList.remove('active'), { once: true });
}
```

- [ ] **Step 4: Verify animations in browser**

- Safe click: tooth wiggles briefly (200ms shake), character shows chewing, reverts after 600ms
- Veneer click: tooth flies upward and fades out (300ms), red flash on screen (400ms), character goes angry
- No double-clicks during animation (clicking during animation should do nothing)

- [ ] **Step 5: Commit**

```bash
git add lami-bf/index.html lami-bf/style.css lami-bf/main.js
git commit -m "feat: add shake, fly-out, and flash animations"
```

---

### Task 7: Polish + Responsive

**Files:**
- Modify: `lami-bf/style.css`

- [ ] **Step 1: Add final polish CSS**

```css
/* ── Game screen layout ── */
#screen-game {
  justify-content: flex-start;
  padding-top: 1.5rem;
}

/* ── Tooth grid centering ── */
#tooth-grid {
  margin: 0 auto;
}

/* ── Start screen title ── */
#screen-start::before {
  content: '라미네이트 남친 게임';
  font-size: 1.5rem;
  font-weight: bold;
  color: var(--text-dark);
}

/* ── Result screens ── */
#screen-success .character,
#screen-fail .character {
  filter: drop-shadow(0 4px 12px rgba(0,0,0,0.15));
}
```

- [ ] **Step 2: Test on mobile viewport in DevTools**

In Chrome DevTools → toggle device toolbar → iPhone SE (375px).
Expected:
- All screens fit without horizontal scroll
- Teeth are clickable (not too small)
- Character is fully visible

- [ ] **Step 3: Final full playthrough**

Play 3 complete games:
1. Win on 3rd click → correct success text
2. Fail on 1st click → correct fail text, red flash, angry face
3. Fail on 3rd click → same as above

- [ ] **Step 4: Final commit**

```bash
git add lami-bf/style.css
git commit -m "feat: polish layout and responsive styles for lami-bf"
```
