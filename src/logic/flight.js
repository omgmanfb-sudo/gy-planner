// How a launch and a landing move, second by second. The picture and the sound both follow these times.

const LAUNCH = 10, // a launch takes this many seconds
  BLAST = 2.2; // the engines build up until here, then the ship goes
const LANDING = 14, // a landing takes the last seconds of the trip
  RETRO = 4, // it falls towards the place, then fires the engines to slow down
  CUTOFF = 11, // the engines stop: it is in orbit
  PUFFS = [11.9, 12.9]; // two small thruster puffs straighten it up

const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);

// drop: how far the old place has fallen away. near: how far the new one has grown into the horizon. Both 0 to 1.
// zoom: 1 is normal. shake: in pixels. rush: how fast the stars streak past (1 is cruising). burn: engine glow. roll: in radians.
const STEADY = { drop: 1, near: 0, zoom: 1, shake: 0, rush: 1, burn: 0, roll: 0 };
function launchAt(t) {
  if (t < BLAST) {
    const x = t / BLAST;
    return { ...STEADY, drop: 0, zoom: 1 - 0.012 * x, shake: 2.4 * x * x, rush: 0, burn: 0.5 * x };
  }
  const s = t - BLAST;
  const kick = (1 - Math.exp(-s * 5)) * Math.exp(-s / 2.2) * clamp01((LAUNCH - t) / 2);
  return {
    ...STEADY,
    drop: Math.pow(clamp01(s / 5), 2),
    zoom: 1 + 0.42 * kick,
    shake: 7 * Math.exp(-s / 1.7) * clamp01(8.8 - t),
    rush: (1 - Math.exp(-s * 1.6)) * (1 + 3.2 * Math.exp(-s / 2.4)),
    burn: clamp01((8.8 - t) / 1.4),
  };
}
// left: seconds until it is in orbit.
function landingAt(left) {
  const u = LANDING - left;
  const firing = u >= RETRO && u < CUTOFF;
  const done = clamp01((u - RETRO) / (CUTOFF - RETRO)); // how much of the braking is over
  return {
    ...STEADY,
    near: 1 - Math.pow(1 - Math.pow(clamp01(u / 11.5), 1.6), 2.4), // rushes up, then slows as the engines fire
    zoom: 1 + 0.06 * smooth(clamp01((u - RETRO) / 0.8)) * (1 - smooth(clamp01((u - CUTOFF) / 0.7))),
    shake: firing ? 3.4 * clamp01((u - RETRO) * 4) * (1 - 0.45 * done) : 0,
    rush: u < RETRO ? 1 + 0.15 * u : 1.6 * Math.pow(1 - done, 1.5),
    burn: firing ? clamp01((u - RETRO) * 3) * (1 - 0.4 * done) : 0,
    roll: 0.016 * (smooth(clamp01(u - PUFFS[0])) - smooth(clamp01(u - PUFFS[1]))),
  };
}
// w: what tripNow gives.
function flightAt(w) {
  if (w.at === 'ready') return { ...STEADY, drop: 0, rush: 0 };
  if (w.at === 'orbit') return { ...STEADY, near: 1, rush: 0 };
  if (w.t < LAUNCH) return launchAt(w.t);
  return w.left <= LANDING ? landingAt(w.left) : STEADY;
}
