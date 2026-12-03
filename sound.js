// Synthesized sound effects (Web Audio API, no audio files).
// Exposes a single global `sfx`. Load via a classic <script> before main.js.
const sfx = (() => {
  const MUTE_KEY = 'lami-muted';
  const MASTER_VOLUME = 0.25;
  const FLOOR = 0.0001; // exponential ramps cannot reach 0

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let muted = readMuted();

  function readMuted() {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function writeMuted(value) {
    try {
      localStorage.setItem(MUTE_KEY, value ? '1' : '0');
    } catch (e) {
      // storage unavailable (private mode etc.) — ignore
    }
  }

  // Lazily create the context on first play (needs a user gesture).
  function getCtx() {
    if (!AudioCtx) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = MASTER_VOLUME;
        master.connect(ctx.destination);
      } catch (e) {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Returns a ready context, or null when muted / unsupported.
  function ready() {
    if (muted) return null;
    return getCtx();
  }

  // Gain node with fast attack and exponential release.
  function envelope(c, t0, dur, peak, attack) {
    const g = c.createGain();
    const a = attack || 0.005;
    g.gain.setValueAtTime(FLOOR, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(FLOOR, t0 + dur);
    return g;
  }

  // Disconnect every node once the source has ended.
  function cleanupOnEnd(source, nodes) {
    source.onended = () => {
      source.disconnect();
      nodes.forEach((n) => n.disconnect());
    };
  }

  // Oscillator note with optional pitch sweep.
  function tone(c, opts) {
    const t0 = opts.t0;
    const dur = opts.dur;
    const osc = c.createOscillator();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freq, t0);
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + dur);
    }
    const g = envelope(c, t0, dur, opts.vol || 0.5, opts.attack);
    const nodes = [g];
    let tail = osc;
    if (opts.lowpass) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = opts.lowpass;
      osc.connect(f);
      tail = f;
      nodes.push(f);
    }
    tail.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
    cleanupOnEnd(osc, nodes);
    return osc;
  }

  // Shared 1s white-noise buffer.
  function getNoiseBuffer(c) {
    if (!noiseBuffer) {
      const len = c.sampleRate;
      noiseBuffer = c.createBuffer(1, len, c.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  // Filtered noise burst.
  function noise(c, opts) {
    const t0 = opts.t0;
    const dur = opts.dur;
    const src = c.createBufferSource();
    src.buffer = getNoiseBuffer(c);
    const f = c.createBiquadFilter();
    f.type = opts.filter || 'lowpass';
    f.frequency.setValueAtTime(opts.freq || 1000, t0);
    if (opts.freqEnd) {
      f.frequency.exponentialRampToValueAtTime(opts.freqEnd, t0 + dur);
    }
    f.Q.value = opts.q || 1;
    const g = envelope(c, t0, dur, opts.vol || 0.5, opts.attack);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    // Random offset so repeated bursts don't sound identical.
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + dur + 0.02);
    cleanupOnEnd(src, [f, g]);
  }

  function now(c) {
    return c.currentTime + 0.01;
  }

  // --- Public sounds ---

  function tap() {
    const c = ready();
    if (!c) return;
    tone(c, { type: 'sine', freq: 880, freqEnd: 1100, t0: now(c), dur: 0.05, vol: 0.25, attack: 0.003 });
  }

  function start() {
    const c = ready();
    if (!c) return;
    const t = now(c);
    tone(c, { type: 'square', freq: 520, freqEnd: 1040, t0: t, dur: 0.15, vol: 0.2, lowpass: 3000 });
    tone(c, { type: 'triangle', freq: 780, freqEnd: 1560, t0: t + 0.03, dur: 0.12, vol: 0.3 });
  }

  function chew() {
    const c = ready();
    if (!c) return;
    const t = now(c);
    // "우물우물": three soft, muffled squishes
    const offsets = [0, 0.14, 0.27];
    offsets.forEach((o, i) => {
      noise(c, { t0: t + o, dur: 0.11, freq: 700 - i * 80, freqEnd: 250, q: 4, vol: 0.7, attack: 0.015 });
      tone(c, { type: 'sine', freq: 140 - i * 10, freqEnd: 90, t0: t + o, dur: 0.1, vol: 0.35, attack: 0.01 });
    });
  }

  function pop() {
    const c = ready();
    if (!c) return;
    const t = now(c);
    noise(c, { t0: t, dur: 0.04, filter: 'highpass', freq: 2000, vol: 0.6, attack: 0.002 });
    tone(c, { type: 'sine', freq: 300, freqEnd: 1600, t0: t, dur: 0.25, vol: 0.5, attack: 0.004 });
  }

  function fail() {
    const c = ready();
    if (!c) return;
    const t = now(c);
    // Descending "wah-wah": three short steps then a long droop
    const steps = [
      { f: 392, end: 370, at: 0, dur: 0.14 },
      { f: 370, end: 349, at: 0.15, dur: 0.14 },
      { f: 349, end: 330, at: 0.3, dur: 0.14 },
      { f: 330, end: 220, at: 0.45, dur: 0.16 },
    ];
    steps.forEach((s) => {
      tone(c, { type: 'sawtooth', freq: s.f, freqEnd: s.end, t0: t + s.at, dur: s.dur, vol: 0.35, lowpass: 1400, attack: 0.01 });
      tone(c, { type: 'square', freq: s.f / 2, freqEnd: s.end / 2, t0: t + s.at, dur: s.dur, vol: 0.15, lowpass: 800, attack: 0.01 });
    });
  }

  function success() {
    const c = ready();
    if (!c) return;
    const t = now(c);
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((f, i) => {
      const last = i === notes.length - 1;
      tone(c, { type: 'triangle', freq: f, t0: t + i * 0.08, dur: last ? 0.26 : 0.12, vol: 0.45 });
    });
  }

  function toggleMute() {
    muted = !muted;
    writeMuted(muted);
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { tap, start, chew, pop, fail, success, toggleMute, isMuted };
})();
