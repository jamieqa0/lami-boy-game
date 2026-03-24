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
  showScreen('game');
  buildTeethGrid();
}

// ── Wire start button ──
document.getElementById('btn-start').addEventListener('click', startGame);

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

// ── Replay ──
document.querySelectorAll('.btn-replay').forEach(btn => {
  btn.addEventListener('click', () => { setCharacterState(null); showScreen('start'); });
});

// ── Animation Helpers ──
function shakeBtn(btn) {
  btn.classList.remove('shaking');
  void btn.offsetWidth; // force reflow to restart animation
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
