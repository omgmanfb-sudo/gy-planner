// The focus timer's trip: where it starts, where it goes next, how far along it is, and the log of places reached.

const LEG = 3600; // the stopwatch reaches a new place every hour (seconds)

// The log is a list of { id, k: place, t: when }. Each arrival has its own id, so two devices never count one twice.
const reachedLog = () => (S.logs.places || []).filter(x => Object.hasOwn(PLACES, x.k)).sort((a, b) => a.t - b.t);
// Where you are now: the last place you reached, or Earth at the very start.
const hereNow = () => reachedLog().at(-1)?.k || 'earth';
const placesReached = () => new Set(reachedLog().map(x => x.k));
const setCount = (set, seen = placesReached()) => set.ks.filter(k => seen.has(k)).length;
const setDone = (set, seen) => setCount(set, seen) === set.ks.length;
// The three sets the next surprise can come from. seen: the places reached so far.
const openSets = (seen = placesReached()) => PLACE_SETS.filter(x => !setDone(x, seen)).slice(0, 3);

const shuffled = xs => {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const ROUTE = 24; // stops planned ahead, one for each hour of the stopwatch
// A random route from where you are. Each stop comes from the sets that will be open by then, so a set is finished before long.
// A session with an end uses the first stop. Once every place is reached, the ones you've seen least often come up again.
function newTrip() {
  const all = Object.keys(PLACES),
    from = hereNow(),
    seen = placesReached(),
    visits = {};
  for (const x of reachedLog()) visits[x.k] = (visits[x.k] || 0) + 1;
  const route = [];
  while (route.length < ROUTE) {
    const last = route.at(-1) || from;
    let next = openSets(seen)
      .flatMap(x => x.ks)
      .filter(k => !seen.has(k) && k !== last);
    if (!next.length) {
      const others = all.filter(k => k !== last),
        least = Math.min(...others.map(k => visits[k] || 0));
      next = others.filter(k => (visits[k] || 0) === least);
    }
    const k = shuffled(next)[0];
    seen.add(k);
    visits[k] = (visits[k] || 0) + 1;
    route.push(k);
  }
  return { id: uid(), from, route };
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
    el = elapsed(T);
  // In orbit during a break, and while a study slot runs past its end (one trip of the sun across the sky an hour).
  if (T.phase === 'break' || inExtra(T)) {
    const here = stopAt(trip, 0),
      t = T.phase === 'break' ? el : extraSecs(T);
    return { at: 'orbit', from: here, to: here, leg: 0, t, left: 0, part: Math.min(1, t / (T.phase === 'break' ? T.brk * 60 || 1 : 3600)) };
  }
  const len = T.len ? T.len * 60 : LEG,
    leg = T.len ? 0 : Math.floor(el / LEG),
    t = Math.min(len, ran(T) - leg * LEG);
  return { at: 'flying', from: stopAt(trip, leg - 1), to: stopAt(trip, leg), leg, t, left: len - t, part: t / len };
}
// The place is a surprise until the engines stop and you are in orbit.
const landed = w => w.at === 'orbit' || (w.at === 'flying' && w.left <= LANDING - CUTOFF);
// One line about the trip, for the top of the timer.
function tripText(T) {
  const w = tripNow(T);
  if (w.at === 'ready') return `Ready ${parked(w.from)}`;
  if (w.at === 'orbit') return `${T.phase === 'break' ? 'Break' : 'Extra time'}${T.paused ? ' · paused' : ''}`;
  if (T.paused) return runsOn(T) ? 'Paused · not counted as focus' : 'Paused · engines off';
  if (landed(w)) return 'You’ve arrived';
  if (w.left <= LANDING) return 'Slowing down';
  if (w.t < LAUNCH) return `Leaving ${placeName(w.from)}`;
  return `${gapText(placeGap(w.from, w.to), 1 - w.part)} to go`;
}

// A trip counts once you have focused for 10 minutes of it, or for all of a shorter one. Pauses don't count.
function tripEarned(T) {
  if (T.phase === 'break') return !T.trip || reachedLog().some(x => x.id === `${T.trip.id}-0`);
  return !!T.fin || !T.len || elapsed(T) + 0.5 >= Math.min(TRIP_MIN, T.len) * 60;
}
// Call this when a focus timer ends, before it is cleared: adds the places it reached to the log. The caller saves.
// Returns the last place it reached, if any. A session with an end counts only if it ran to the end, or was finished early (which makes that moment its end).
function logArrivals(T) {
  if (T.phase !== 'focus' || !T.trip?.route?.length) return null;
  const el = ran(T) + 0.5; // the clock shows 0:00 for the last half second
  const n = T.len ? +(!!T.fin || (el >= T.len * 60 && tripEarned(T))) : Math.floor(el / LEG);
  const log = (S.logs.places = S.logs.places || []);
  for (let i = 0; i < n; i++) {
    const id = `${T.trip.id}-${i}`;
    if (!log.some(x => x.id === id)) log.push({ id, k: stopId(T.trip, i), t: Date.now() + i });
  }
  return n ? stopAt(T.trip, n - 1) : null;
}
