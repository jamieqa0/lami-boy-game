// ── Game State ──
const state = {
  laminateSet: new Set(), // LAMINATE_COUNT indexes (0-23), set on game start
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
  upper: { central: [1.25, 1.1], lateral: [0.95, 1.0], canine: [0.95, 1.08], premolar: [0.92, 0.9], molar: [1.05, 0.82] },
  lower: { central: [0.9, 1.0], lateral: [0.92, 1.0], canine: [0.95, 1.08], premolar: [0.98, 0.9], molar: [1.15, 0.82] },
};
const LAMINATE_COUNT = 6; // 24 teeth, 3 tries → ~40% to win
const ARC_DEPTH = 11;     // px, how far the middle teeth stick out
// the 3 yeots, used right → left in the HUD
const YEOTS = [
  { name: '쌀엿',    light: '#fdf8e2', base: '#f6eab0', dark: '#cdb86c',
    lines: ['쌀엿이네. 탄수화물 오늘 할당량 초과야', '쌀엿... 가성비는 인정', '쌀엿이면 밥 먹은 걸로 칠게'] },
  { name: '고구마엿', light: '#f6ecf3', base: '#e6cfe0', dark: '#b08fa8',
    lines: ['고구마엿? 목 막혀... 사이다 없어?', '보라색 엿... 원산지 어디야?', '고구마엿. 식이섬유는 좋네'] },
  { name: '호박엿',   light: '#fdf0c4', base: '#f6d56f', dark: '#c9a23f',
    lines: ['울릉도 호박엿? 영수증 있어?', '호박엿 주고 뒤에서 호박씨 까는 거 아니지?', '호박엿... 끈적해. 치실 어딨어'] },
];
// success: the bored boyfriend melts into a sweet one
const SUCCESS_TEXTS = [
  '자기야, 나 주려고 엿 사 온 거야? 고마워 💕',
  '자기야... 요즘 내가 공감을 너무 못 했지? 노력할게',
  '자기야, 주말 데이트 코스 엑셀로 짜놨어. 맛집 예약도 했어',
  '엿 먹으라는 게 이런 뜻이었어? 감동이야 😭',
  '권태기? 그게 뭔데? 일정에 없는데?',
  '분석해 봤는데... 엿보다 우리 자기가 더 달아',
  '자기야, 우리 연애 KPI 이번 달 초과 달성이다 💕',
  '오늘을 엿의 날로 지정할게. 캘린더에 매년 반복 등록함',
  '내가 차가웠던 건... 에어컨 때문이었어. 미안해 자기야'
];
const SPEECH = {
  idle:    ['그래서 결론이 뭔데?', '용건만 말해', '...(엑셀 보는 중)', '이거 계획에 없던 건데', '엿? 갑자기? 왜?', '왜 쳐다봐. 안건 있어?', 'ㅇㅇ'],
  chewing: ['우물우물...', '이거 몇 칼로리야?', '쩝쩝... 효율적이진 않네'],
  angry:   ['야!!!!!!!', '내 120만원!!!!', '이게 얼마짜린데!!!', '견적 다시 내야 돼!!!', '이 엿 누가 샀어!!!', '치과 몇 시까지 해!!!'],
  smirk:   ['흥.', '이게 다야?'],
  puzzled: ['...어? 뭔가 쑥 빠지는 느낌이...', '...잠깐. 이 식감 뭐지?', '...어? 이가 좀 가벼워졌는데?'],
  happy:   ['...인정. 맛있다', '달달하네 ㅎㅎ'],
};
const FAIL_TEXTS = [
  '라미네이트 120만원. 할부 8개월 남았어. 정산해',
  '치과 예약부터 잡을게. 경위서 써서 보내줘',
  '엿 먹으라는 게 진짜 그 뜻이었냐?!',
  '내 라미네이트... 엿이랑 같이 떠났어...',
  '감정 말고 사실만 말해. 이 엿 누가 샀어?',
  '이거... 실비 되냐...?',
  '엿 판 사장님 연락처 줘. 지금 당장'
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
  const crowded = [0, 1].map(() => (Math.random() < 0.5 ? [pick()] : []));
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
      const jitter = Math.round((Math.random() - 0.5) * 3);
      const offset = (arcOffset(i) + jitter) * (row === 0 ? 1 : -1);
      btn.style.setProperty('--arc', `${offset}px`);
      btn.style.setProperty('--tilt', `${((Math.random() - 0.5) * 7).toFixed(1)}deg`);
      const type = TOOTH_TYPES[i];
      const [w, h] = TOOTH_SHAPE[row === 0 ? 'upper' : 'lower'][type];
      btn.classList.add(`t-${type}`);
      btn.style.setProperty('--w', w);
      btn.style.setProperty('--h', (h * (0.93 + Math.random() * 0.12)).toFixed(2));
      if (crowded[row].includes(i)) btn.classList.add('crowded');           // snaggletooth overlapping its neighbors
      btn.addEventListener('click', () => onToothClick(index));
      rowEl.appendChild(btn);
    }
  });
}

// ── Screen Switching ──
// [song, level]: the intro keeps playing, softer, under the game
const SCREEN_MUSIC = { start: ['intro', 1], game: ['intro', 0.45], success: ['win', 1], fail: ['lose', 1] };
function showScreen(name) {
  document.body.className = `screen-${name}`; // also clears .rage
  sfx.music(...SCREEN_MUSIC[name]);
}
// the intro is queued right away; browsers hold all audio until the first tap or key, then it plays
sfx.music('intro');
['pointerdown', 'touchstart', 'keydown'].forEach(ev =>
  document.addEventListener(ev, () => sfx.unlock(), { passive: true }));

// ── Character State ──
const VARIANT_STATES = ['angry', 'happy']; // these have 3 random looks each

function setCharacterState(stateName) {
  let cls = stateName ? `character state-${stateName}` : 'character';
  if (VARIANT_STATES.includes(stateName)) cls += ` v-${1 + Math.floor(Math.random() * 3)}`;
  document.querySelectorAll('.character').forEach(el => el.setAttribute('class', cls));
  document.getElementById('mouth-panel').dataset.state = stateName || '';
  setSpeech(randomFrom(SPEECH[stateName || 'idle']));
  // the voice only says one short, punchy word; the bubble carries the long line
  const VOICE_FOR = { chewing: 'chew', puzzled: 'puzzled', angry: 'rage', happy: 'yay' };
  if (VOICE_FOR[stateName]) sfx.voice(VOICE_FOR[stateName]);
}

// ── Speech bubble ──
// text: the bubble line; mood (optional): also read it aloud in that tone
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

// ── Start screen: yeot sticks flying around the background ──
(function fillYeotSky() {
  const sky = document.getElementById('yeot-sky');
  const COUNT = 18;
  for (let i = 0; i < COUNT; i++) {
    const el = document.createElement('span');
    el.className = 'yeot';
    randomHoles(el);
    paintYeot(el, YEOTS[i % YEOTS.length]);
    const dur = 7 + Math.random() * 7;
    const spin = Math.random() * 360;
    el.style.setProperty('--x', `${(i + Math.random()) * (100 / COUNT)}vw`);
    el.style.setProperty('--size', `${1.6 + Math.random() * 1.8}rem`);
    el.style.setProperty('--dur', `${dur}s`);
    el.style.setProperty('--delay', `${-Math.random() * dur}s`); // already mid-flight on load
    el.style.setProperty('--drift', `${(Math.random() - 0.5) * 30}vw`);
    el.style.setProperty('--spin-from', `${spin}deg`);
    el.style.setProperty('--spin-to', `${spin + (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 360)}deg`);
    sky.appendChild(el);
  }
})();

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
  sfx.preloadVoices();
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
  if (!sfx.isMuted()) sfx.music(...SCREEN_MUSIC[document.body.classList[0].replace('screen-', '')]);
  sfx.tap();
  sfx.buzz('tap');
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
    // the yeot sticks to the laminate, holds for a beat, then rips the shell off with it
    stickYeot(btn, YEOTS[state.clicksLeft - 1]);
    paintYeot(document.querySelector('#fly-at-you .yeot-blob'), YEOTS[state.clicksLeft - 1]); // flies at the player on the fail screen
    btn.classList.add('stuck');
    sfx.stick();
    sfx.buzz('stick');
    // he chews it like any other yeot first...
    setCharacterState('chewing');
    setSpeech(randomFrom(YEOTS[state.clicksLeft - 1].lines));
    sfx.chew();
    sfx.buzz('chew');
    // ...then something feels off
    setTimeout(() => {
      setCharacterState('puzzled');
      sfx.buzz('stick');
    }, 950);
    setTimeout(() => {
      pullTooth(btn);
      // a couple of the other laminates catch the light and sparkle
      const others = [...state.laminateSet].filter(i => i !== index).sort(() => Math.random() - 0.5);
      others.slice(0, 2).forEach((i, n) => {
        const tooth = document.querySelector(`.tooth[data-index="${i}"]`);
        const glint = document.createElement('span');
        glint.className = 'glint';
        glint.textContent = '✨';
        glint.style.animationDelay = `${n * 0.18}s`;
        tooth.style.setProperty('--glint-delay', `${n * 0.18}s`);
        tooth.appendChild(glint);
        tooth.classList.add('laminate-glint');
      });
      setCharacterState('angry');
      document.body.classList.add('rage');
      sfx.pop();
      sfx.boom();
      sfx.fail();
      sfx.buzz('rage');
      setTimeout(sfx.glint, 250);
      flashScreen();
    }, 2050);
    setTimeout(() => {
      const line = randomFrom(FAIL_TEXTS);
      document.getElementById('fail-text').textContent = line;
      showScreen('fail');
      setTimeout(() => sfx.voice('lose'), 500);
      state.locked = false;
    }, 4150); // chew, puzzled beat, then the rage plays out
  } else {
    // ── SAFE PATH ──
    const yeot = YEOTS[state.clicksLeft - 1];
    stickYeot(btn, yeot);
    sfx.stick();
    sfx.buzz('stick');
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
      sfx.buzz('chew');
      setTimeout(() => {
        setCharacterState('happy');
        sfx.success();
        sfx.fanfare();
        sfx.buzz('success');
      }, 950);
      setTimeout(() => {
        const line = randomFrom(SUCCESS_TEXTS);
        document.getElementById('success-text').textContent = line;
        showScreen('success');
        setTimeout(() => sfx.voice('win'), 500);
        state.locked = false;
      }, 1600);
    } else {
      setCharacterState('chewing');
      setSpeech(randomFrom(yeot.lines));
      sfx.chew();
      sfx.buzz('chew');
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
    sfx.buzz('tap');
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
// put a sticky piece of yeot on the tooth (near the biting edge)
// random hole pattern for a stick end (h3 = the default 3 holes)
function randomHoles(el) {
  const holes = ['h1', 'h2', 'h3', 'h4', 'h5']; // local: also called before this line runs (start-screen sky)
  el.classList.remove(...holes);
  el.classList.add(randomFrom(holes));
}
document.querySelectorAll('.yeot').forEach(randomHoles);

function stickYeot(btn, yeot) {
  const blob = document.createElement('span');
  blob.className = 'yeot-blob';
  randomHoles(blob);
  paintYeot(blob, yeot);
  const lower = btn.closest('.teeth-lower') !== null;
  blob.style[lower ? 'top' : 'bottom'] = '8%';
  btn.appendChild(blob);
}

function pullTooth(btn) {
  const rect = btn.getBoundingClientRect();
  const flying = btn.cloneNode(true); // keeps the yeot stuck to the shell
  flying.className = `${btn.className} flying-tooth`;
  flying.removeAttribute('data-index');
  flying.setAttribute('aria-hidden', 'true');
  flying.tabIndex = -1;
  Object.assign(flying.style, {
    left: `${rect.left}px`, top: `${rect.top}px`,
    width: `${rect.width}px`, height: `${rect.height}px`,
  });
  flying.classList.remove('stuck');
  document.body.appendChild(flying);
  flying.addEventListener('animationend', e => { if (e.target === flying) flying.remove(); });
  btn.classList.remove('stuck');
  btn.querySelector('.yeot-blob')?.remove();
  btn.classList.add('laminate-fail');
}

function flashScreen() {
  const overlay = document.getElementById('flash-overlay');
  overlay.classList.remove('active');
  void overlay.offsetWidth;
  overlay.classList.add('active');
  overlay.addEventListener('animationend', () => overlay.classList.remove('active'), { once: true });
}
