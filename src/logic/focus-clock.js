// Works out what the running focus timer's clock reads, and keeps it ticking on whichever page shows it.

// Seconds focused so far, without pauses.
const elapsed = T => (T.acc || 0) + (T.paused ? 0 : (Date.now() - T.at) / 1000);
// text: what the clock shows. part: how far round the ring, 0 to 1. over: the time set has run out.
function focusClock(T) {
  const el = elapsed(T);
  const tgt = (T.phase === 'break' ? T.brk : T.len) * 60; // 0 is the stopwatch, which counts up
  const s = Math.max(0, Math.round(tgt ? tgt - el : el));
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return {
    text: (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60),
    part: tgt ? el / tgt : (el % 3600) / 3600, // the stopwatch goes round once an hour
    over: !!tgt && !T.paused && el >= tgt,
  };
}
// Runs f now and then every second. Only one clock ticks at a time: a new one replaces the last.
let tickH = null;
const stopTick = () => clearInterval(tickH);
function everySecond(f) {
  stopTick();
  tickH = setInterval(f, 1000);
  f();
}
