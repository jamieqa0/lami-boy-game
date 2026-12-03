// ── Game State ──
const state = {
  laminateSet: new Set(), // 3 indexes (0-27), set on game start
  clicksLeft: 3,
  clickedTeeth: new Set(),
  locked: false,         // true during animations
};

// ── Constants ──
const TOOTH_COUNT = 14;  // per row
const LAMINATE_COUNT = 3;
const ARC_DEPTH = 8;     // px, how far the middle teeth stick out
const SUCCESS_TEXTS = [
  '...운 좋은 줄 알아',
  '흥. 다음엔 없어',
  '어디서 엿을 사온 거야 진짜',
  '...맛은 있었거든',
];
const SPEECH = {
  idle:    ['...뭘 봐', '왜 자꾸 쳐다봐', '...뭐'],
  chewing: ['우물우물...', '...끈적해', '이거 엿이야?', '쩝쩝'],
  angry:   ['야!!!!!', '내 이!!!'],
  smirk:   ['흥.', '이게 다야?'],
};
const FAIL_TEXTS = [
  '야!!! 100만원짜리라고!!!!',
  '너 이거 물어내',
  '씨— 치과 또 가야 해?!',
  '내 라미네이트... 내 라미네이트...',
];

// ── Mouth Panel ──
// Arc offset: 0 at both ends, ARC_DEPTH in the middle
function arcOffset(i) {
  const t = (i / (TOOTH_COUNT - 1)) * 2 - 1; // -1 ~ 1
  return Math.round((1 - t * t) * ARC_DEPTH);
}

function buildMouthPanel() {
  const rows = [
    document.querySelector('.teeth-upper'),
    document.querySelector('.teeth-lower'),
  ];
  rows.forEach((rowEl, row) => {
    rowEl.innerHTML = '';
    for (let i = 0; i < TOOTH_COUNT; i++) {
      const index = row * TOOTH_COUNT + i;
      const btn = document.createElement('button');
      btn.className = 'tooth';
      btn.dataset.index = index;
      btn.setAttribute('aria-label', `${row === 0 ? '윗니' : '아랫니'} ${i + 1}번`);
      // upper teeth: middle hangs lower / lower teeth: middle rises higher
      const offset = arcOffset(i) * (row === 0 ? 1 : -1);
      btn.style.setProperty('--arc', `${offset}px`);
      btn.addEventListener('click', () => onToothClick(index));
      rowEl.appendChild(btn);
    }
  });
}

// ── Screen Switching ──
function showScreen(name) {
  document.body.className = `screen-${name}`;
}

// ── Character State ──
function setCharacterState(stateName) {
  document.querySelectorAll('.character').forEach(el => {
    el.setAttribute('class', stateName ? `character state-${stateName}` : 'character');
  });
  document.getElementById('mouth-panel').dataset.state = stateName || '';
  setSpeech(randomFrom(SPEECH[stateName || 'idle']));
}

// ── Speech bubble ──
function setSpeech(text) {
  const el = document.getElementById('speech');
  el.textContent = text;
  // restart the pop-in animation
  el.classList.add('bump');
  void el.offsetWidth;
  el.classList.remove('bump');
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
  state.laminateSet = new Set();
  while (state.laminateSet.size < LAMINATE_COUNT) {
    state.laminateSet.add(Math.floor(Math.random() * TOOTH_COUNT * 2));
  }
  state.clicksLeft = 3;
  state.clickedTeeth = new Set();
  state.locked = false;
  setCharacterState(null);
  updateHud();
  showScreen('game');
  buildMouthPanel();
}

// ── Wire start button ──
document.getElementById('btn-start').addEventListener('click', () => {
  sfx.start();
  startGame();
});

// ── Sound toggle ──
const soundBtn = document.getElementById('btn-sound');
function renderSoundBtn() {
  const muted = sfx.isMuted();
  soundBtn.textContent = muted ? '🔇' : '🔊';
  soundBtn.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
}
soundBtn.addEventListener('click', () => {
  sfx.toggleMute();
  renderSoundBtn();
  sfx.tap();
});
renderSoundBtn();

// ── Tooth Click Handler ──
function onToothClick(index) {
  if (state.locked) return;
  if (state.clickedTeeth.has(index)) return;

  state.locked = true;
  state.clickedTeeth.add(index);

  const btn = document.querySelector(`.tooth[data-index="${index}"]`);

  if (state.laminateSet.has(index)) {
    // ── FAIL PATH ──
    btn.classList.add('laminate-fail');
    // show where the other laminates were
    state.laminateSet.forEach(i => {
      if (i !== index) document.querySelector(`.tooth[data-index="${i}"]`).classList.add('laminate-reveal');
    });
    setCharacterState('angry');
    sfx.pop();
    sfx.fail();
    flashScreen();
    setTimeout(() => {
      document.getElementById('fail-text').textContent = randomFrom(FAIL_TEXTS);
      showScreen('fail');
      state.locked = false;
    }, 1100);
  } else {
    // ── SAFE PATH ──
    btn.classList.add('clicked');
    state.clicksLeft -= 1;
    updateHud();

    shakeBtn(btn);
    const isLastClick = state.clicksLeft === 0;
    if (isLastClick) {
      setCharacterState('smirk');
      sfx.success();
      setTimeout(() => {
        document.getElementById('success-text').textContent = randomFrom(SUCCESS_TEXTS);
        showScreen('success');
        state.locked = false;
      }, 400);
    } else {
      setCharacterState('chewing');
      sfx.chew();
      setTimeout(() => {
        setCharacterState(null);
        state.locked = false;
      }, 600);
    }
  }
}

// ── Replay ──
document.querySelectorAll('.btn-replay').forEach(btn => {
  btn.addEventListener('click', () => {
    sfx.tap();
    startGame();
  });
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
