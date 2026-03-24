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
