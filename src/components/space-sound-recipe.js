// Makes the focus timer's sounds from scratch: the launch, the landing and the hum. There are no sound files.

// Each sound is worked out once and kept, then played from the right second. The times come from logic/flight.js.
// Small speakers can't play deep bass, so every sound has a higher layer too.
const RATE = 44100;
// Noise that is stronger in the bass, like an engine. White noise is even, like steam.
function noise(ctx, secs, white) {
  const b = ctx.createBuffer(2, Math.ceil(secs * RATE), RATE);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let y = 0;
    for (let i = 0; i < d.length; i++) {
      const r = Math.random() * 2 - 1;
      y = (y + 0.02 * r) / 1.02;
      d[i] = white ? r : y * 3.2;
    }
  }
  return b;
}
// Moves a setting through a list of [second, value].
function along(param, points) {
  param.setValueAtTime(points[0][1], 0);
  for (const [t, v] of points) param.linearRampToValueAtTime(v, t);
}
// A small mixer: each call adds one layer to the sound. vol, freq and pan are lists of [second, value].
function mixer(ctx) {
  const out = ctx.createDynamicsCompressor();
  Object.assign(out.threshold, { value: -14 });
  Object.assign(out.ratio, { value: 5 });
  out.connect(ctx.destination);
  const finish = (node, vol, pan) => {
    const g = ctx.createGain();
    along(g.gain, vol);
    node.connect(g);
    if (!pan) return g.connect(out);
    const p = ctx.createStereoPanner();
    along(p.pan, pan);
    g.connect(p);
    p.connect(out);
  };
  return {
    // Noise through a filter. rough adds the tearing edge of a rocket.
    air({ white, type = 'lowpass', freq, q = 0.7, vol, pan, rough }) {
      const src = ctx.createBufferSource(),
        f = ctx.createBiquadFilter();
      src.buffer = noise(ctx, ctx.length / RATE, white);
      f.type = type;
      f.Q.value = q;
      along(f.frequency, freq);
      src.connect(f);
      src.start();
      if (!rough) return finish(f, vol, pan);
      const w = ctx.createWaveShaper();
      w.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * rough));
      f.connect(w);
      finish(w, vol, pan);
    },
    tone({ type = 'sine', freq, vol, pan }) {
      const o = ctx.createOscillator();
      o.type = type;
      along(o.frequency, freq);
      o.start();
      finish(o, vol, pan);
    },
    // Hundreds of tiny random cracks, like a rocket heard from close by.
    crackle(from, to, vol) {
      const b = ctx.createBuffer(2, ctx.length, RATE);
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c);
        for (let t = from; t < to; t += Math.random() * 0.05 * (1 + (2 * (t - from)) / (to - from))) {
          const a = (0.3 + 0.7 * Math.random()) * (1 - (t - from) / (to - from));
          for (let i = 0, k = Math.floor(t * RATE); i < 380 && k + i < d.length; i++) d[k + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / 70);
        }
      }
      const src = ctx.createBufferSource();
      src.buffer = b;
      src.start();
      finish(src, [[0, vol]]);
    },
  };
}
// loud: how loud each one plays, up to 1. gy found the first versions (0.8, with sharp cracks) too loud, so these are
// about half as loud and nothing starts with a crack.
const SOUNDS = {
  // The engines start up and swell into the blast: a deep boom, a long tearing roar and a rush of air past you.
  launch: {
    secs: LAUNCH + 1,
    loud: 0.3,
    make(m) {
      const B = BLAST;
      m.air({ freq: [[0, 90], [B, 420]], vol: [[0, 0], [0.4, 1.3], [B, 2.4], [B + 0.8, 0]] });
      m.air({ white: 1, type: 'bandpass', freq: [[0, 220], [B, 1100]], q: 2, vol: [[0, 0], [0.4, 0.35], [B, 0.9], [B + 0.6, 0]] });
      m.tone({ type: 'triangle', freq: [[0, 38], [B, 96]], vol: [[0, 0], [0.3, 0.2], [B, 0.4], [B + 0.5, 0]] });
      m.air({ white: 1, type: 'highpass', freq: [[0, 700]], vol: [[B - 0.3, 0], [B + 0.7, 0.24], [B + 1.4, 0.2], [6, 0.06], [8.6, 0]] });
      m.tone({ freq: [[B, 120], [B + 0.35, 52], [B + 1.6, 28]], vol: [[B, 0], [B + 0.2, 1.1], [B + 0.6, 0.9], [B + 2.4, 0]] });
      m.air({ freq: [[B, 1500], [B + 0.8, 950], [8.6, 300]], rough: 6, vol: [[B - 0.2, 0], [B + 0.4, 1.05], [B + 1.4, 0.85], [5.5, 0.5], [7.4, 0.3], [8.9, 0]] });
      m.air({ white: 1, type: 'bandpass', freq: [[B, 260], [B + 1.5, 2300], [B + 3.4, 300]], q: 1.1, vol: [[B + 0.2, 0], [B + 1.4, 0.5], [B + 3.4, 0]], pan: [[B, -0.8], [B + 3, 0.8]] });
      m.crackle(B + 0.5, 7.6, 0.15);
    },
  },
  // Falling in, the braking burn, engines off, two puffs from the small thrusters, the hull ticking as it cools, and a soft signal.
  landing: {
    secs: LANDING + 1,
    loud: 0.25,
    make(m) {
      const on = RETRO,
        off = CUTOFF;
      m.air({ white: 1, type: 'bandpass', freq: [[0, 180], [on, 900], [on + 0.6, 400]], q: 1.4, vol: [[0, 0], [on - 0.2, 0.62], [on + 0.6, 0]], pan: [[0, 0.5], [on, -0.3]] });
      m.tone({ type: 'triangle', freq: [[0, 58], [on, 116]], vol: [[0, 0], [on, 0.2], [on + 0.3, 0]] });
      m.air({ white: 1, type: 'highpass', freq: [[0, 900]], vol: [[on, 0], [on + 0.6, 0.14], [on + 1.5, 0.12], [off - 0.1, 0.06], [off, 0]] });
      m.tone({ freq: [[on, 92], [on + 0.5, 38]], vol: [[on, 0], [on + 0.25, 0.45], [on + 1.2, 0]] });
      m.air({ freq: [[on, 1050], [on + 2, 720], [off, 380]], rough: 4, vol: [[on, 0], [on + 0.7, 0.7], [on + 2, 0.62], [off - 0.1, 0.4], [off + 0.12, 0]] });
      m.tone({ type: 'triangle', freq: [[on, 74], [off, 52], [off + 0.9, 24]], vol: [[on, 0], [on + 0.5, 0.2], [off, 0.16], [off + 0.9, 0]] });
      m.crackle(on + 0.6, off - 0.6, 0.08);
      PUFFS.forEach((t, i) => m.air({ white: 1, type: 'bandpass', freq: [[t, 2600], [t + 0.35, 1500]], q: 0.6, vol: [[t, 0], [t + 0.02, 0.55], [t + 0.2, 0.36], [t + 0.42, 0]], pan: [[0, i ? 0.6 : -0.6]] }));
      [[0.25, 2900], [0.6, 2100], [1.35, 3300], [2.4, 2450]].forEach(([t, hz], i) => m.tone({ freq: [[0, hz]], vol: [[off + t, 0], [off + t + 0.002, 0.16], [off + t + 0.05, 0]], pan: [[0, i % 2 ? 0.4 : -0.4]] }));
      [[LANDING - 0.4, 659], [LANDING - 0.12, 988]].forEach(([t, hz]) => m.tone({ freq: [[0, hz]], vol: [[t, 0], [t + 0.02, 0.4], [t + 0.7, 0]] }));
    },
  },
  // The ship at cruising speed. It repeats without a gap.
  hum: {
    secs: 9,
    loud: 0.8,
    make(m) {
      m.air({ freq: [[0, 230]], vol: [[0, 0.5]] });
      m.air({ type: 'bandpass', freq: [[0, 620]], vol: [[0, 0.08]] });
      [[55, 0.1], [82.5, 0.05], [110, 0.035]].forEach(([hz, v]) => m.tone({ freq: [[0, hz]], vol: [[0, v]] }));
    },
  },
};
async function makeSound(name, recipe = SOUNDS[name]) {
  const { secs, loud, make } = recipe;
  const ctx = new OfflineAudioContext(2, secs * RATE, RATE);
  make(mixer(ctx));
  const b = await ctx.startRendering();
  // Rounds off the loudest peaks, so nothing crackles.
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = loud * Math.tanh(d[i] * 1.3);
  }
  return b;
}
