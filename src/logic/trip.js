// The focus timer's trip: where it starts, where it goes next, how far along it is, and the log of places reached.

const LEG = 3600; // the stopwatch reaches a new place every hour (seconds)

// The log is a list of { id, k: place, t: when }. Each arrival has its own id, so two devices never count one twice.
const reachedLog = () => (S.logs.places || []).filter(x => Object.hasOwn(PLACES, x.k)).sort((a, b) => a.t - b.t);
// Where you are now: the last place you reached, or Earth at the very start.
const hereNow = () => reachedLog().at(-1)?.k || 'earth';
const placesReached = () => new Set(reachedLog().map(x => x.k));
function reachedText() {
  const all = Object.keys(PLACES).length,
    n = placesReached().size;
  return n === all ? `All ${all} places reached · ${reachedLog().length} trips` : `${n} of ${all} places reached`;
}

const shuffled = xs => {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// A random route from where you are. Every place comes up once before any comes up again.
// A session with an end uses the first stop. The stopwatch uses one more each hour.
function newTrip() {
  const all = Object.keys(PLACES),
    from = hereNow(),
    log = reachedLog();
  const round = new Set(log.slice(log.length - (log.length % all.length)).map(x => x.k));
  let next = shuffled(all.filter(k => k !== from && !round.has(k)));
  if (!next.length) next = shuffled(all.filter(k => k !== from));
  const later = shuffled(all.filter(k => k !== next.at(-1)));
  return { id: uid(), from, route: next.concat(later) };
}
// Timers started before v2.8 have no trip. They fly from Earth to Mars, and that isn't logged.
const tripOf = T => (T.trip?.route?.length ? T.trip : { from: 'earth', route: ['mars'] });
const stopId = (trip, i) => (i < 0 ? trip.from : trip.route[i % trip.route.length]);
// A newer version on another device may know places this one doesn't. Those are shown as Earth or Mars here.
const stopAt = (trip, i) => {
  const k = stopId(trip, i);
  return Object.hasOwn(PLACES, k) ? k : i < 0 ? 'earth' : 'mars';
};

// Where the ship is. at: ready, flying or orbit. t: seconds since this leg began. left: seconds until it ends. part: 0 to 1.
// leg: which hour of the stopwatch, from 0.
function tripNow(T) {
  if (!T) return { at: 'ready', from: hereNow(), to: null, leg: 0, t: 0, left: 0, part: 0 };
  const trip = tripOf(T),
    el = Math.max(0, elapsed(T)); // another device's clock can be a little ahead of this one
  if (T.phase === 'break') {
    const here = stopAt(trip, 0);
    return { at: 'orbit', from: here, to: here, leg: 0, t: el, left: 0, part: Math.min(1, el / (T.brk * 60 || 1)) };
  }
  const len = T.len ? T.len * 60 : LEG,
    leg = T.len ? 0 : Math.floor(el / LEG),
    t = Math.min(len, el - leg * LEG);
  return { at: 'flying', from: stopAt(trip, leg - 1), to: stopAt(trip, leg), leg, t, left: len - t, part: t / len };
}
// One line about the trip, for the top of the timer.
function tripText(T) {
  const w = tripNow(T);
  if (w.at === 'ready') return `Ready ${parked(w.from)}`;
  if (w.at === 'orbit') return `Break ${parked(w.to)}${T.paused ? ' · paused' : ''}`;
  if (T.paused) return 'Paused · engines off';
  if (w.t < LAUNCH) return `Leaving ${placeName(w.from)}`;
  if (w.left <= LANDING) return `Slowing down for ${placeName(w.to)}`;
  return `${gapText(placeGap(w.from, w.to), 1 - w.part)} to go`;
}

// Call this when a focus timer ends, before it is cleared: adds the places it reached to the log. The caller saves.
// A session with an end counts only if it ran to the end.
function logArrivals(T) {
  if (T.phase !== 'focus' || !T.trip?.route?.length) return;
  const el = elapsed(T) + 0.5; // the clock shows 0:00 for the last half second
  const n = T.len ? +(el >= T.len * 60) : Math.floor(el / LEG);
  const log = (S.logs.places = S.logs.places || []);
  for (let i = 0; i < n; i++) {
    const id = `${T.trip.id}-${i}`;
    if (!log.some(x => x.id === id)) log.push({ id, k: stopId(T.trip, i), t: Date.now() + i });
  }
}
