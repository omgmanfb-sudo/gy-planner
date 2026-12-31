// Works out what the running focus timer's clock reads, and keeps it ticking on whichever page shows it.

// Seconds focused so far, without pauses. T.at is on the shared clock, so every device works out the same number.
const elapsed = T => (T.acc || 0) + (T.paused ? 0 : Math.max(0, sharedNow() - T.at) / 1000);
// A session with an end keeps counting down through a pause, so it ends when you planned. The stopwatch and a break do stop.
const runsOn = T => T.phase === 'focus' && T.len > 0;
const stopped = T => !!T.paused && !runsOn(T);
const beganAt = T => T.segs?.[0]?.[0] ?? (T.paused ? null : T.at);
// Seconds on the clock so far. In a session with an end that is all the time since it began, pauses too.
const ran = T => (runsOn(T) && beganAt(T) != null ? Math.max(0, sharedNow() - beganAt(T)) / 1000 : elapsed(T));
// text: what the clock shows. part: how far round the ring, 0 to 1. over: the time set has run out.
// extra: a study slot that ran past its planned end, so the clock counts up.
function focusClock(T) {
  const el = ran(T);
  const tgt = (T.phase === 'break' ? T.brk : T.len) * 60; // 0 is the stopwatch, which counts up
  const extra = inExtra(T);
  const s = Math.max(0, Math.round(extra ? el - tgt : tgt ? tgt - el : el));
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return {
    text: (extra ? '+' : '') + (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60),
    extra,
    part: tgt ? el / tgt : (el % 3600) / 3600, // the stopwatch goes round once an hour
    over: !!tgt && !extra && !stopped(T) && el >= tgt,
  };
}
// When a timer runs out, the device that last started it moves it on. Another device does that only if nothing has come
// from the first one for 5 seconds (it is asleep or closed). Two open devices would otherwise both do it, and clash.
const movesOn = T => {
  const past = ran(T) - (T.phase === 'break' ? T.brk : T.len) * 60;
  return !T.dev || T.dev === thisDevice() || past >= 5;
};
// Runs f now and then each time the clock shows a new second, so every device changes at the same moment.
// Only one clock ticks at a time: a new one replaces the last.
let tickH = null;
const stopTick = () => clearTimeout(tickH);
function everySecond(f) {
  stopTick();
  const T = S.logs.timer;
  // The clock rounds, so it changes on the half second. The 20 is there to land just after it.
  const wait = !T || stopped(T) ? 1000 : 1000 - ((ran(T) * 1000 + 500) % 1000) + 20;
  tickH = setTimeout(() => everySecond(f), wait);
  f();
}
