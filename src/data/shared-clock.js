// Works out the time on the sync server's clock, so the focus timer reads the same on every device even when the devices' own clocks differ.

// add: milliseconds to add to this device's clock. It is remembered, so a timer started offline is right too.
// lo and hi: the true difference lies between these two. at: when that was last checked. asks: extra questions sent to narrow it down.
const SharedClock = { add: +lsGet('clock') || 0, lo: 0, hi: 0, at: 0, asks: 0, wait: 0 };
const sharedNow = () => Date.now() + SharedClock.add;

// Every answer from the server names the second it was written in, which was between sending the question and getting the answer.
// One answer gives the difference to about a second. Several together narrow it to about a tenth of a second.
function clockHeard(sent, got, stamp) {
  if (!stamp || got < sent) return;
  const C = SharedClock,
    drift = Math.abs(got - C.at) / 10000; // clocks slowly run apart
  let lo = stamp - got,
    hi = stamp + 1000 - sent;
  if (C.at && lo <= C.hi + drift && hi >= C.lo - drift) {
    lo = Math.max(lo, C.lo - drift);
    hi = Math.min(hi, C.hi + drift);
  } else C.asks = 0; // the first answer, or this device's clock was changed: start again
  const add = Math.round((lo + hi) / 2);
  if (add !== C.add) lsSet('clock', add);
  Object.assign(C, { lo, hi, add, at: got });
  clockNarrow();
}
// Asks again just as the server's clock should turn to a new second. Which side of it the answer falls on halves what is unknown.
function clockNarrow() {
  const C = SharedClock;
  clearTimeout(C.wait);
  if (C.hi - C.lo <= 250) return (C.asks = 0);
  if (C.asks >= 5) return; // a slow connection can't do better
  C.wait = setTimeout(
    () => {
      C.asks++;
      window.PlannerSB?.askTime();
    },
    1000 - (((sharedNow() % 1000) + 1000) % 1000),
  );
}
if (window.PlannerSB) PlannerSB.onReply = clockHeard;
