// The soft sounds of the rewards, made from scratch with the mixer from space-sound-recipe.js. There are no sound files.

// Soft notes that come in one after another and ring out together until the end. notes in hertz.
const chord = (m, at, notes, end) =>
  notes.forEach((hz, i) => {
    const t = at + i * 0.17,
      v = 0.24 / (1 + i * 0.42);
    m.tone({ freq: [[0, hz * 0.998], [end, hz * 1.002]], vol: [[t, 0], [t + 0.55, v], [t + 1.9, v * 0.7], [end, 0]], pan: [[0, ((i % 3) - 1) * 0.35]] });
  });
const REWARD_SOUNDS = {
  // A breath of air, then two glassy notes as the comet arrives (about 1.05 seconds in).
  comet: { secs: 2.6, loud: 0.42, make(m) {
    m.air({ white: 1, type: 'bandpass', freq: [[0, 500], [0.9, 2600], [1.3, 900]], q: 1.2, vol: [[0, 0], [0.7, 0.28], [1.15, 0]], pan: [[0, -0.5], [1, 0.4]] });
    [[1.02, 784, 0.5], [1.14, 1175, 0.42], [1.14, 2350, 0.07]].forEach(([t, hz, v]) => m.tone({ freq: [[0, hz]], vol: [[t, 0], [t + 0.012, v], [t + 0.3, v * 0.35], [t + 1.3, 0]] }));
  } },
  supernova: { secs: 6, loud: 0.34, make(m) {
    m.air({ freq: [[0, 120], [0.8, 900]], vol: [[0, 0], [0.7, 0.9], [0.82, 0]] });
    m.tone({ freq: [[0.8, 105], [1.2, 46], [2.6, 32]], vol: [[0.78, 0], [0.86, 0.95], [1.5, 0.45], [3.2, 0]] });
    m.air({ freq: [[0.8, 1300], [4, 240]], vol: [[0.78, 0], [0.88, 0.9], [2, 0.35], [4.6, 0]] });
    [[1.1, 262, 0.2], [1.2, 392, 0.2], [1.35, 523, 0.17], [1.55, 659, 0.13], [1.8, 988, 0.07]].forEach(([t, hz, v], i) => m.tone({ freq: [[0, hz]], vol: [[t, 0], [t + 0.5, v], [t + 1.8, v * 0.6], [5.8, 0]], pan: [[0, (i - 2) * 0.25]] }));
  } },
  launch: { secs: 6, loud: 0.32, make(m) {
    m.air({ freq: [[0.4, 260], [1.2, 760], [4.6, 160]], rough: 3, vol: [[0.4, 0], [0.9, 0.85], [2, 0.5], [4.4, 0]] });
    m.tone({ freq: [[0.4, 60], [3, 34]], vol: [[0.4, 0], [0.8, 0.5], [3.4, 0]] });
    m.crackle(1, 3.4, 0.03);
    [[1.9, 294, 0.2], [2.05, 440, 0.19], [2.2, 587, 0.16], [2.45, 740, 0.12], [2.8, 1175, 0.05]].forEach(([t, hz, v], i) => m.tone({ freq: [[0, hz]], vol: [[t, 0], [t + 0.6, v], [t + 1.8, v * 0.6], [5.9, 0]], pan: [[0, (i - 2) * 0.25]] }));
  } },
  // Rare sights: meteors rushing past you, and a deep boom for the fireball, about 3.4 seconds in.
  meteors: { secs: 6.6, loud: 0.34, make(m) {
    // Each one grows louder as it comes, drops in pitch as it passes, and goes by on the left or the right.
    for (let i = 0; i < 20; i++) { const t = 0.15 + i * 0.29 - i * i * 0.002, side = (i % 2 ? 1 : -1) * (0.5 + (i % 3) * 0.25), hi = 2400 + (i % 5) * 420; m.air({ white: 1, type: 'bandpass', freq: [[t, hi], [t + 0.36, hi * 1.25], [t + 0.46, hi * 0.45], [t + 0.75, hi * 0.3]], q: 2.4, vol: [[t, 0], [t + 0.38, 0.26], [t + 0.5, 0.14], [t + 0.78, 0]], pan: [[t, 0], [t + 0.4, side]] }); }
    m.air({ freq: [[2.3, 300], [3.4, 1500], [5.6, 180]], rough: 3, vol: [[2.3, 0], [3.35, 0.8], [3.7, 0.7], [6.2, 0]], pan: [[2.3, -0.7], [3.4, 0.5]] });
    m.tone({ freq: [[3.4, 110], [3.9, 42], [6, 30]], vol: [[3.38, 0], [3.46, 0.9], [4.2, 0.4], [6, 0]] });
    chord(m, 1.3, [220, 330, 494, 659], 6.4);
  } },
  // A low hum, a radio signal, and a warm chord as the sun comes up.
  station: { secs: 6.8, loud: 0.36, make(m) {
    m.air({ freq: [[0, 200], [3, 420], [6.6, 220]], vol: [[0, 0], [1, 0.5], [5, 0.4], [6.6, 0]], pan: [[0, 0.5], [6, -0.5]] });
    [0.5, 0.72, 0.94].forEach((t, i) => m.tone({ freq: [[0, 1320 + i * 220]], vol: [[t, 0], [t + 0.01, 0.1], [t + 0.1, 0.08], [t + 0.13, 0]], pan: [[0, 0.4]] }));
    chord(m, 1.7, [147, 220, 294, 370, 440, 740], 6.6);
  } },
  // Everything grows quiet, then a wide chord opens the moment the sun is covered (2.1 seconds in).
  eclipse: { secs: 6.8, loud: 0.38, make(m) {
    m.air({ freq: [[0, 700], [2, 160]], vol: [[0, 0], [0.4, 0.4], [2, 0.05], [2.4, 0]] });
    m.tone({ freq: [[2, 82], [4, 55]], vol: [[1.9, 0], [2.2, 0.7], [4, 0.35], [6.5, 0]] });
    chord(m, 2.05, [165, 247, 330, 494, 740], 6.6);
    m.tone({ freq: [[0, 2217]], vol: [[2.05, 0], [2.1, 0.12], [3.2, 0]] });
    m.tone({ freq: [[0, 2489]], vol: [[5.35, 0], [5.4, 0.12], [6.6, 0]] });
  } },
  greatcomet: { secs: 6.8, loud: 0.38, make(m) {
    m.air({ white: 1, type: 'bandpass', freq: [[0, 900], [2.6, 3200], [6.6, 1400]], q: 1.6, vol: [[0, 0], [2.4, 0.2], [6.5, 0]], pan: [[0, -0.6], [6, 0.6]] });
    chord(m, 0.4, [196, 294, 392, 587, 880], 6.6);
    [2.4, 2.75, 3.1, 3.6, 4.2].forEach((t, i) => m.tone({ freq: [[0, [1568, 1976, 2349, 1760, 2637][i]]], vol: [[t, 0], [t + 0.01, 0.1], [t + 0.9, 0]], pan: [[0, i % 2 ? 0.6 : -0.5]] }));
  } },
  milkyway: { secs: 6.8, loud: 0.4, make(m) {
    m.air({ freq: [[0, 200], [3, 640], [6.6, 240]], vol: [[0, 0], [2, 0.35], [6.5, 0]] });
    chord(m, 0.2, [110, 165, 220, 277, 415, 554, 831], 6.6);
  } },
  aurora: { secs: 6, loud: 0.38, make(m) {
    m.air({ white: 1, type: 'bandpass', freq: [[0, 700], [2.2, 2400], [5, 900]], q: 3, vol: [[0, 0], [2.1, 0.16], [5, 0]], pan: [[0, -0.7], [4.5, 0.7]] });
    [[0.2, 220, 0.22], [0.7, 330, 0.2], [1.2, 440, 0.17], [1.5, 554, 0.13], [2, 831, 0.08], [2.4, 1109, 0.05]].forEach(([t, hz, v], i) => m.tone({ freq: [[0, hz * 0.997], [6, hz * 1.003]], vol: [[t, 0], [t + 0.9, v], [t + 2, v * 0.7], [5.9, 0]], pan: [[0, (i - 2.5) * 0.24]] }));
  } },
};
const RSound = { ctx: null, made: {}, now: null, turn: 0 };
// Plays one from REWARD_SOUNDS, if they are on. Always called from a tap or a key, or a browser would keep it silent.
async function rewardSound(name, late) {
  if (!rewardSoundOn() || late) return;
  RSound.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  // On iPhone your own music keeps playing, and the silent switch works.
  if (navigator.audioSession) navigator.audioSession.type = 'ambient';
  RSound.ctx.resume();
  hushReward();
  const turn = RSound.turn,
    t0 = performance.now(),
    b = (RSound.made[name] ??= await makeSound(name, REWARD_SOUNDS[name]));
  if (turn !== RSound.turn) return; // closed, or something newer started, while it was being made
  const src = RSound.ctx.createBufferSource();
  src.buffer = b;
  src.connect(RSound.ctx.destination);
  // The first time it takes a moment to make, so it skips that much of the start and stays in step with the picture.
  src.start(0, Math.min(1.5, (performance.now() - t0) / 1000));
  RSound.now = src;
}
function hushReward() {
  RSound.turn++;
  try {
    RSound.now?.stop();
  } catch (e) {} // it had already ended
  RSound.now = null;
}
