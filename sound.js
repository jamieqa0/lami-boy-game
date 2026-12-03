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

  // Sticky "찌걱" when the yeot lands on a tooth
  function stick() {
    const c = ready();
    if (!c) return;
    const t = now(c);
    noise(c, { t0: t, dur: 0.12, filter: 'bandpass', freq: 900, freqEnd: 350, q: 6, vol: 0.8, attack: 0.004 });
    tone(c, { type: 'sine', freq: 180, freqEnd: 90, t0: t, dur: 0.12, vol: 0.4 });
    tone(c, { type: 'triangle', freq: 600, freqEnd: 260, t0: t + 0.04, dur: 0.1, vol: 0.15 });
  }

  // Sparkly "띵띵" for the glinting laminates
  function glint() {
    const c = ready();
    if (!c) return;
    const t = now(c);
    [2093, 2637, 3136, 2637].forEach((f, i) => {
      tone(c, { type: 'sine', freq: f, t0: t + i * 0.07, dur: 0.22, vol: 0.18, attack: 0.002 });
    });
  }

  // Big comic boom for the rage explosion
  function boom() {
    const c = ready();
    if (!c) return;
    const t = now(c);
    tone(c, { type: 'sine', freq: 120, freqEnd: 35, t0: t, dur: 0.6, vol: 0.9, attack: 0.003 });
    noise(c, { t0: t, dur: 0.5, freq: 1800, freqEnd: 120, q: 0.7, vol: 0.8, attack: 0.003 });
    noise(c, { t0: t + 0.02, dur: 0.15, filter: 'highpass', freq: 3000, vol: 0.4, attack: 0.002 });
  }

  // Richer win: arpeggio + chord + sparkles
  function fanfare() {
    const c = ready();
    if (!c) return;
    const t = now(c) + 0.35;
    [523.25, 659.25, 783.99].forEach((f) => {
      tone(c, { type: 'triangle', freq: f, t0: t, dur: 0.7, vol: 0.25, attack: 0.02 });
      tone(c, { type: 'sine', freq: f * 2, t0: t, dur: 0.6, vol: 0.08, attack: 0.02 });
    });
    [3136, 2637, 3520, 4186].forEach((f, i) => {
      tone(c, { type: 'sine', freq: f, t0: t + 0.1 + i * 0.09, dur: 0.18, vol: 0.12, attack: 0.002 });
    });
  }

  // ── Vibration (Android browsers; iOS Safari has no vibration API) ──
  const VIBES = {
    tap: 8,
    stick: 25,
    chew: [30, 70, 30, 70, 30],
    pop: [70],
    rage: [250, 60, 250, 60, 500],
    success: [40, 60, 40, 60, 40, 60, 160],
  };
  function buzz(name) {
    if (muted || !navigator.vibrate) return;
    try { navigator.vibrate(VIBES[name] || 0); } catch (e) { /* ignore */ }
  }

  // ── Voice: one short, punchy word per moment (voice/*.mp3, male neural voice) ──
  // The bubbles keep the long text; the voice never reads it. VOICE_LINES (voice/voice.js)
  // is { mood: [{ src, text }] }. Played through Web Audio so timer-started clips work on iOS.
  const clipCache = {};
  let clipSource = null;
  let clipToken = 0;
  function loadClip(src) {
    const c = getCtx();
    if (!c) return Promise.reject(new Error('no audio'));
    if (!clipCache[src]) {
      clipCache[src] = fetch(src)
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then((b) => new Promise((res, rej) => c.decodeAudioData(b, res, rej)))
        .catch((e) => { delete clipCache[src]; throw e; });
    }
    return clipCache[src];
  }
  const LEAD_SILENCE = 0.25; // the TTS clips start with ~0.3s of silence; skip most of it
  let clipEl = null;         // <audio> fallback (file:// blocks fetch, but <audio> still plays)
  function stopVoice() {
    clipToken++;
    if (clipSource) { try { clipSource.stop(); } catch (e) { /* already stopped */ } clipSource = null; }
    if (clipEl) { clipEl.pause(); clipEl = null; }
  }
  function voice(mood) {
    if (muted || typeof VOICE_LINES === 'undefined' || !VOICE_LINES[mood]) return;
    const pick = VOICE_LINES[mood][Math.floor(Math.random() * VOICE_LINES[mood].length)];
    stopVoice();
    const my = clipToken;
    loadClip(pick.src).then((buf) => {
      if (my !== clipToken || muted) return;
      const c = getCtx();
      const s = c.createBufferSource();
      s.buffer = buf;
      s.connect(c.destination);
      s.onended = () => { s.disconnect(); if (clipSource === s) clipSource = null; };
      if (mood === 'puzzled') { // 으응↗: slide the pitch up as he says it
        s.playbackRate.setValueAtTime(0.92, c.currentTime);
        s.playbackRate.linearRampToValueAtTime(1.35, c.currentTime + 0.7);
      }
      s.start(0, LEAD_SILENCE);
      clipSource = s;
    }).catch(() => {
      // fetch failed (e.g. opened from file://): play it as a plain <audio> instead
      if (my !== clipToken || muted) return;
      const a = new Audio(pick.src);
      a.currentTime = LEAD_SILENCE;
      a.play().catch(() => {});
      clipEl = a;
    });
  }
  // warm the cache (call from a click so the AudioContext exists)
  function preloadVoices() {
    if (muted || typeof VOICE_LINES === 'undefined') return;
    Object.values(VOICE_LINES).flat().forEach((v) => loadClip(v.src).catch(() => {}));
  }

  // ── Background music: tiny synthesized loops (intro / win / lose) ──
  const N = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note -> Hz
  const SONGS = {
    // cheeky, bouncy intro (F major, staccato)
    intro: { bpm: 132, wave: 'square', vol: 0.06, bassVol: 0.09,
      melody: [72, 0, 69, 72, 74, 0, 72, 0, 77, 76, 74, 72, 74, 0, 0, 0,
               72, 0, 69, 72, 74, 0, 77, 0, 79, 77, 76, 74, 72, 0, 0, 0],
      bass:   [53, 60, 53, 60, 58, 65, 58, 65, 53, 60, 53, 60, 48, 55, 48, 55] },
    // sweet, light win loop (C major)
    win:   { bpm: 116, wave: 'triangle', vol: 0.11, bassVol: 0.08,
      melody: [76, 79, 84, 79, 81, 79, 76, 0, 77, 81, 84, 81, 79, 0, 0, 0,
               76, 79, 84, 86, 88, 86, 84, 81, 79, 77, 76, 74, 72, 0, 0, 0],
      bass:   [48, 55, 52, 55, 53, 57, 53, 57, 48, 55, 52, 55, 43, 50, 47, 50] },
    // sulky tuba-ish lose loop (A minor, slow)
    lose:  { bpm: 92, wave: 'sawtooth', vol: 0.05, bassVol: 0.1, lowpass: 900,
      melody: [69, 0, 68, 0, 67, 0, 66, 65, 64, 0, 0, 0, 65, 64, 63, 0],
      bass:   [45, 0, 44, 0, 43, 0, 42, 0] },
  };
  let musicTimer = null;
  let musicBus = null;
  let musicName = null;
  function stopMusic() {
    musicName = null;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (musicBus && ctx) {
      const bus = musicBus;
      bus.gain.setTargetAtTime(FLOOR, ctx.currentTime, 0.08);
      setTimeout(() => bus.disconnect(), 400);
    }
    musicBus = null;
  }
  // level: 1 = full, lower to duck it under the game sounds
  function music(name, level = 1) {
    if (name === musicName && musicBus && ctx) { // same song: just change the level
      musicBus.gain.setTargetAtTime(level, ctx.currentTime, 0.2);
      return;
    }
    stopMusic();
    const c = ready();
    const song = SONGS[name];
    if (!c || !song) return;
    musicName = name;
    musicBus = c.createGain();
    musicBus.gain.value = level;
    musicBus.connect(master);
    const bus = musicBus;
    const step = 60 / song.bpm / 2; // eighth notes
    let i = 0;
    let next = c.currentTime + 0.05;
    const note = (midi, t, vol, wave, len) => {
      if (!midi) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = wave;
      o.frequency.value = N(midi);
      g.gain.setValueAtTime(FLOOR, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(FLOOR, t + len);
      let tail = o;
      if (song.lowpass) {
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = song.lowpass;
        o.connect(f);
        tail = f;
      }
      tail.connect(g);
      g.connect(bus);
      o.start(t);
      o.stop(t + len + 0.02);
      o.onended = () => { o.disconnect(); g.disconnect(); if (tail !== o) tail.disconnect(); };
    };
    // schedule a little ahead, the usual Web Audio look-ahead pattern
    musicTimer = setInterval(() => {
      if (muted) return stopMusic();
      while (next < c.currentTime + 0.3) {
        note(song.melody[i % song.melody.length], next, song.vol, song.wave, step * 0.9);
        if (i % 2 === 0) note(song.bass[(i / 2) % song.bass.length], next, song.bassVol, 'triangle', step * 1.8);
        next += step;
        i++;
      }
    }, 60);
  }

  // browsers start audio suspended until the first tap/key; call from any gesture
  function unlock() {
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function toggleMute() {
    muted = !muted;
    writeMuted(muted);
    if (muted) { stopVoice(); stopMusic(); }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { tap, start, chew, pop, fail, success, stick, glint, boom, fanfare, buzz, voice, stopVoice, preloadVoices, music, stopMusic, unlock, toggleMute, isMuted };
})();
