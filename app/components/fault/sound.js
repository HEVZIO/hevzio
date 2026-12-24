/** Every sound is made on the spot, so there is nothing to download. Silent until `on(true)`. */
export function makeSound() {
  let ctx = null;
  let out = null;
  let wet = null;
  let hiss = null;
  let hum = null;
  let live = false;

  const setUp = () => {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (ctx || !Audio) return;
    ctx = new Audio();
    const press = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = 0;
    out.connect(press).connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // A big empty room.
    const room = ctx.createBuffer(2, ctx.sampleRate * 2.6, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const r = room.getChannelData(c);
      for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * (1 - i / r.length) ** 3.2;
    }
    const echo = ctx.createConvolver();
    echo.buffer = room;
    wet = ctx.createGain();
    wet.gain.value = 0.3;
    wet.connect(echo).connect(out);
    // The strain: two low notes grinding against each other, closed off until something is held.
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 90;
    filter.Q.value = 7;
    const notes = [41, 41.7, 82.6].map((f) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(filter);
      o.start();
      return o;
    });
    filter.connect(gain).connect(out);
    hum = {gain, filter, notes};
  };
  const t = () => ctx.currentTime;
  const tone = (f, to, vol, long, type = 'sine', when = 0, room = 0.5) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const at = t() + when;
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, at + long);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g);
    g.connect(out);
    if (room) g.connect(wet);
    o.start(at);
    o.stop(at + long + 0.05);
  };
  const grit = (type, f, q, vol, long, when = 0, to = f) => {
    const s = ctx.createBufferSource();
    const b = ctx.createBiquadFilter();
    const g = ctx.createGain();
    const at = t() + when;
    s.buffer = hiss;
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f, at);
    b.frequency.exponentialRampToValueAtTime(to, at + long);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    s.connect(b).connect(g);
    g.connect(out);
    g.connect(wet);
    s.start(at, Math.random());
    s.stop(at + long + 0.05);
  };
  const VOICE = {
    glass: (k) => {
      for (let i = 0; i < 14 * k; i++) tone(1800 + Math.random() * 5200, 1500 + Math.random() * 4000, 0.05, 0.12 + Math.random() * 0.5, 'sine', Math.random() * 0.45 * k);
      grit('highpass', 3800, 0.7, 0.35 * k, 0.4);
    },
    metal: (k) => {
      for (const r of [1, 1.51, 2.32, 2.93, 4.16, 5.43]) tone(176 * r * (0.98 + Math.random() * 0.04), 172 * r, 0.11 * k, 1.5 / Math.sqrt(r), 'triangle', Math.random() * 0.02);
      grit('bandpass', 2400, 1.2, 0.35 * k, 0.16);
    },
    stone: (k) => {
      for (let i = 0; i < 9 * k; i++) grit('lowpass', 300 + Math.random() * 900, 1, 0.42 * k, 0.1 + Math.random() * 0.25, Math.random() * 0.5 * k);
    },
    cloth: (k) => {
      for (let i = 0; i < 16; i++) grit('bandpass', 1300 + i * 110, 1.6, 0.2 * k, 0.045, i * 0.021);
    },
    static: (k) => {
      for (let i = 0; i < 9; i++) grit('bandpass', 400 + Math.random() * 6000, 6, 0.4 * k, 0.05, i * 0.045);
      tone(1200, 60, 0.12 * k, 0.5, 'square');
    },
  };
  const NOTES = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31, 34, 36];
  const safe = (f) => (...a) => {
    if (live && ctx?.state === 'running') f(...a);
  };
  return {
    on(want) {
      live = want;
      if (want) setUp();
      if (!ctx) return;
      if (want) ctx.resume();
      out.gain.cancelScheduledValues(t());
      out.gain.linearRampToValueAtTime(want ? 0.75 : 0, t() + 0.15);
    },
    strain: safe((k) => {
      hum.gain.gain.setTargetAtTime(k * 0.24, t(), 0.05);
      hum.filter.frequency.setTargetAtTime(90 + k * k * 1500, t(), 0.05);
      hum.notes.forEach((o, i) => o.frequency.setTargetAtTime([41, 41.7, 82.6][i] * (1 + k * 0.55), t(), 0.08));
    }),
    tick: safe((kind, k) => {
      if (kind === 'cloth') grit('bandpass', 1500 + k * 1200, 2, 0.16, 0.05);
      else if (kind === 'stone') grit('lowpass', 700 + k * 900, 2, 0.4, 0.06);
      else {
        grit('bandpass', 2200 + Math.random() * 3000, 9, 0.5, 0.03);
        if (kind === 'glass') tone(2600 + Math.random() * 2600, 2200, 0.05, 0.14);
      }
    }),
    crack: safe((kind) => {
      VOICE[kind](0.7);
      tone(95, 40, 0.5, 0.4);
    }),
    burst: safe((kind) => {
      VOICE[kind](1);
      tone(130, 27, 0.95, 1.5, 'sine', 0, 0.2);
      tone(58, 30, 0.5, 2.2);
      grit('lowpass', 2600, 0.6, 0.7, 1.1, 0, 90);
    }),
    pick: safe((n) => tone(196 * 2 ** (NOTES[Math.min(NOTES.length - 1, n)] / 12), 196 * 2 ** (NOTES[Math.min(NOTES.length - 1, n)] / 12), 0.13, 0.55, 'triangle')),
    form: safe(() => {
      grit('bandpass', 240, 1.4, 0.3, 1.2, 0, 2600);
      tone(49, 98, 0.22, 1.2);
    }),
    done: safe(() => [0, 7, 12, 16, 19].forEach((n, i) => tone(196 * 2 ** (n / 12), 196 * 2 ** (n / 12), 0.12, 1.6, 'triangle', i * 0.09))),
    close() {
      ctx?.close();
      ctx = null;
      live = false;
    },
  };
}
