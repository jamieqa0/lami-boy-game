// ── Game State ──
const state = {
  laminateSet: new Set(), // 3 indexes (0-27), set on game start
  clicksLeft: 3,
  clickedTeeth: new Set(),
  locked: false,         // true during animations
};

// ── Constants ──
const TOOTH_COUNT = 12;  // per row
// real dental layout, 6 per side from the middle out:
// central incisor, lateral incisor, canine, premolar ×2, molar
const SIDE_TYPES = ['central', 'lateral', 'canine', 'premolar', 'premolar', 'molar'];
const TOOTH_TYPES = [...SIDE_TYPES].reverse().concat(SIDE_TYPES);
// width / length factors per type; lower incisors are narrower than upper ones
const TOOTH_SHAPE = {
  upper: { central: [1.3, 1.1], lateral: [0.92, 1.0], canine: [0.95, 1.15], premolar: [0.88, 0.85], molar: [1.12, 0.72] },
  lower: { central: [0.82, 1.0], lateral: [0.88, 1.0], canine: [0.95, 1.15], premolar: [0.95, 0.85], molar: [1.25, 0.72] },
};
const LAMINATE_COUNT = 3;
const ARC_DEPTH = 16;     // px, how far the middle teeth stick out
// the 3 yeots, used right → left in the HUD
const YEOTS = [
  { name: '쌀엿',    light: '#fffaf0', base: '#ecdcb8', dark: '#b9a271',
    lines: ['쌀엿이네... 밥 먹은 느낌', '이건 그냥 쌀엿이잖아', '쌀엿... 담백하네 (무표정)'] },
  { name: '고구마엿', light: '#d6aee3', base: '#9a62b5', dark: '#5e3a72',
    lines: ['고구마엿? 목 막혀... 사이다 없어?', '보라색 엿은 처음 봐', '고구마엿... 달긴 하네'] },
  { name: '호박엿',   light: '#ffe08a', base: '#f5a524', dark: '#b8690d',
    lines: ['울릉도 호박엿이야?', '호박엿 주고 뒤에서 호박씨 까는 거 아니지?', '호박엿... 끈적해'] },
];
// success: the bored boyfriend melts into a sweet one
const SUCCESS_TEXTS = [
  '자기야, 나 주려고 엿 사 온 거야? 고마워 💕',
  '자기야... 요즘 내가 너무 무심했지? 미안해',
  '자기야, 주말에 맛있는 거 먹으러 가자. 내가 쏠게',
  '역시 우리 자기밖에 없다. 사랑해',
  '엿 먹으라는 게 이런 뜻이었어? 감동이야 😭',
  '앞으로 엿은 자기한테서만 받을게',
  '권태기? 그게 뭔데? 먹는 거야?',
  '이상하다... 엿보다 우리 자기가 더 달아 보여'
];
const SPEECH = {
  idle:    ['...뭐', '...그래서?', '하아...', '어 그래', '...(폰 보는 중)', '엿? 갑자기?'],
  chewing: ['우물우물...', '...끈적해', '이거 엿이야?', '쩝쩝'],
  angry:   ['야!!!!!!!', '내 라미네이트!!!!', '으아아악!!!', '이게 얼마짜린데!!!', '이 엿 누가 샀어!!!'],
  smirk:   ['흥.', '이게 다야?'],
  happy:   ['헤헤... 맛있다', '달달하네 ㅎㅎ'],
};
const FAIL_TEXTS = [
  '야!!! 100만원짜리라고!!!!',
  '이거 할부도 아직 안 끝났다고!!!',
  '치과 선생님한테 뭐라고 설명하냐...',
  '엿 먹으라는 게 진짜 그 뜻이었냐?!',
  '내 라미네이트... 엿이랑 같이 떠났어...',
  '씨— 치과 또 가야 해?!'
];

// ── Mouth Panel ──
// Arc offset: 0 in the middle, ARC_DEPTH at both ends (teeth follow the oval mouth)
function arcOffset(i) {
  const t = (i / (TOOTH_COUNT - 1)) * 2 - 1; // -1 ~ 1
  return Math.round(t * t * ARC_DEPTH);
}

function buildMouthPanel() {
  const rows = [
    document.querySelector('.teeth-upper'),
    document.querySelector('.teeth-lower'),
  ];
  // 1-2 crowded teeth per row (never the very ends)
  const pick = () => 1 + Math.floor(Math.random() * (TOOTH_COUNT - 2));
  const crowded = [0, 1].map(() => (Math.random() < 0.5 ? [pick()] : [pick(), pick()]));
  rows.forEach((rowEl, row) => {
    rowEl.innerHTML = '';
    for (let i = 0; i < TOOTH_COUNT; i++) {
      const index = row * TOOTH_COUNT + i;
      const btn = document.createElement('button');
      btn.className = 'tooth';
      btn.dataset.index = index;
      btn.setAttribute('aria-label', `${row === 0 ? '윗니' : '아랫니'} ${i + 1}번`);
      // upper teeth: ∩ curve (ends drop) / lower teeth: ∪ curve (ends rise)
      // human teeth are a bit crooked: random tilt, length and height per game
      const jitter = Math.round((Math.random() - 0.5) * 6);
      const offset = (arcOffset(i) + jitter) * (row === 0 ? 1 : -1);
      btn.style.setProperty('--arc', `${offset}px`);
      btn.style.setProperty('--tilt', `${((Math.random() - 0.5) * 16).toFixed(1)}deg`);
      const type = TOOTH_TYPES[i];
      const [w, h] = TOOTH_SHAPE[row === 0 ? 'upper' : 'lower'][type];
      btn.classList.add(`t-${type}`);
      btn.style.setProperty('--w', w);
      btn.style.setProperty('--h', (h * (0.85 + Math.random() * 0.25)).toFixed(2));
      if (Math.random() < 0.25) btn.classList.add('ivory');                  // slightly yellow tooth
      if (crowded[row].includes(i)) btn.classList.add('crowded');           // snaggletooth overlapping its neighbors
      btn.addEventListener('click', () => onToothClick(index));
      rowEl.appendChild(btn);
    }
  });
}

// ── Screen Switching ──
function showScreen(name) {
  document.body.className = `screen-${name}`; // also clears .rage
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
  const next = YEOTS[state.clicksLeft - 1];
  document.getElementById('next-yeot').textContent = next ? `다음: ${next.name}` : '엿 소진';
}

// ── Yeot colors as CSS variables ──
function paintYeot(el, yeot) {
  el.style.setProperty('--y-light', yeot.light);
  el.style.setProperty('--y-base', yeot.base);
  el.style.setProperty('--y-dark', yeot.dark);
}
document.querySelectorAll('.chance').forEach((el, i) => paintYeot(el, YEOTS[i]));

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
    // the yeot sticks to the laminate and rips the shell off, leaving the small ground-down tooth
    paintYeot(btn, YEOTS[state.clicksLeft - 1]);
    pullTooth(btn);
    // show where the other laminates were
    state.laminateSet.forEach(i => {
      if (i !== index) document.querySelector(`.tooth[data-index="${i}"]`).classList.add('laminate-reveal');
    });
    setCharacterState('angry');
    document.body.classList.add('rage');
    sfx.pop();
    sfx.fail();
    flashScreen();
    setTimeout(() => {
      document.getElementById('fail-text').textContent = randomFrom(FAIL_TEXTS);
      showScreen('fail');
      state.locked = false;
    }, 1700); // let the rage play out
  } else {
    // ── SAFE PATH ──
    const yeot = YEOTS[state.clicksLeft - 1];
    paintYeot(btn, yeot);
    btn.classList.add('clicked');
    state.clicksLeft -= 1;
    updateHud();

    shakeBtn(btn);
    const isLastClick = state.clicksLeft === 0;
    if (isLastClick) {
      // chew the last yeot, then beam and move on
      setCharacterState('chewing');
      setSpeech(randomFrom(yeot.lines));
      sfx.chew();
      setTimeout(() => {
        setCharacterState('happy');
        sfx.success();
      }, 950);
      setTimeout(() => {
        document.getElementById('success-text').textContent = randomFrom(SUCCESS_TEXTS);
        showScreen('success');
        state.locked = false;
      }, 1600);
    } else {
      setCharacterState('chewing');
      setSpeech(randomFrom(yeot.lines));
      sfx.chew();
      setTimeout(() => {
        setCharacterState(null);
        state.locked = false;
      }, 950); // three chews (3 × 300ms)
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

// clone the tooth as the laminate shell, fly it away with the yeot on it; the slot shows the ground-down tooth
function pullTooth(btn) {
  const rect = btn.getBoundingClientRect();
  const flying = btn.cloneNode(false);
  flying.className = `${btn.className} flying-tooth`;
  flying.removeAttribute('data-index');
  flying.setAttribute('aria-hidden', 'true');
  flying.tabIndex = -1;
  Object.assign(flying.style, {
    left: `${rect.left}px`, top: `${rect.top}px`,
    width: `${rect.width}px`, height: `${rect.height}px`,
  });
  document.body.appendChild(flying);
  flying.addEventListener('animationend', () => flying.remove(), { once: true });
  btn.classList.add('laminate-fail');
}

function flashScreen() {
  const overlay = document.getElementById('flash-overlay');
  overlay.classList.remove('active');
  void overlay.offsetWidth;
  overlay.classList.add('active');
  overlay.addEventListener('animationend', () => overlay.classList.remove('active'), { once: true });
}
