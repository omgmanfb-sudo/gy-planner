// Plays the focus timer's spaceship sounds in time with the trip, on whichever page you are.

const Ship = { ctx: null, out: null, hum: null, made: {}, now: null, tick: 0 };

function shipSetup() {
  if (Ship.ctx) return;
  // On iPhone this lets your own music keep playing, and the silent switch works.
  if (navigator.audioSession) navigator.audioSession.type = 'ambient';
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const out = ctx.createGain(),
    hum = ctx.createGain();
  hum.gain.value = 0;
  hum.connect(out);
  out.connect(ctx.destination);
  Object.assign(Ship, { ctx, out, hum });
  for (const name in SOUNDS) makeSound(name).then(b => ((Ship.made[name] = b), name === 'hum' && playHum(b)));
}
function playHum(b) {
  // The end fades into the start, so you can't hear where it repeats.
  const n = RATE;
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = d[i] * Math.sqrt(i / n) + d[d.length - n + i] * Math.sqrt(1 - i / n);
  }
  const src = Ship.ctx.createBufferSource();
  Object.assign(src, { buffer: b, loop: true, loopEnd: b.duration - 1 });
  src.connect(Ship.hum);
  src.start();
}
function stopShip() {
  const s = Ship.now;
  if (!s) return;
  s.vol.gain.setTargetAtTime(0, Ship.ctx.currentTime, 0.12);
  s.src.stop(Ship.ctx.currentTime + 0.8);
  Ship.now = null;
}
// What should be heard now: { name, key, from } with from in seconds into the sound, or null.
function shipCue(T) {
  if (!T || T.paused) return null;
  const w = tripNow(T);
  if (w.at !== 'flying') return null;
  const key = `${T.trip?.id}-${w.leg}`;
  if (w.t < LAUNCH) return { name: 'launch', key: key + 'up', from: w.t };
  if (w.left <= LANDING) return { name: 'landing', key: key + 'down', from: LANDING - w.left };
  return null;
}
function shipSound() {
  if (!Ship.ctx || Ship.ctx.state !== 'running') return;
  const T = S.logs.timer,
    cue = shipCue(T),
    on = T && !T.paused && !focusClock(T).over;
  Ship.hum.gain.setTargetAtTime(!on ? 0 : T.phase === 'break' ? 0.2 : 0.42, Ship.ctx.currentTime, on ? 1.2 : 0.25);
  if (cue?.key === Ship.now?.key) return;
  // A landing that has just reached its end plays out its last second.
  if (Ship.now && (cue || !on) && !(T && focusClock(T).over)) stopShip();
  if (!cue || !Ship.made[cue.name]) return;
  const src = Ship.ctx.createBufferSource(),
    vol = Ship.ctx.createGain();
  src.buffer = Ship.made[cue.name];
  src.connect(vol);
  vol.connect(Ship.out);
  src.start(0, cue.from);
  Ship.now = { key: cue.key, src, vol };
}
// Turns the sound on or off to match this device's setting. A browser only allows sound after a tap, so taps call this too.
function syncShip() {
  clearInterval(Ship.tick);
  if (!spaceSoundOn()) {
    if (Ship.ctx) {
      stopShip();
      Ship.hum.gain.setTargetAtTime(0, Ship.ctx.currentTime, 0.12);
    }
    return;
  }
  if (!S.logs.timer && !Ship.ctx && route() !== 'focus') return; // nothing to hear yet
  shipSetup();
  if (Ship.ctx.state !== 'running') Ship.ctx.resume().then(shipSound);
  Ship.tick = setInterval(shipSound, 250);
  shipSound();
}
document.addEventListener('click', () => spaceSoundOn() && Ship.ctx?.state !== 'running' && syncShip());
