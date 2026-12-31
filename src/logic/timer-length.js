// Changes how long the running focus timer lasts: more or less time, an exact end, finishing early, and the extra time after a study slot.

const TRIP_MIN = 10, // minutes you need to focus for a trip to count, and the shortest a timer can be made
  LEN_MAX = 720,
  ASK_AFTER = 30; // minutes of extra time after which stopping asks how much of it was study

// ---------- extra time ----------
// A study slot from your timetable keeps counting after its planned end. The other timers go to their break.
// T.fin is set when you finish early: the seconds you had really focused. The ship then only needs its last moments to land.
const extraSecs = T => (T.mode === 'block' && T.phase === 'focus' && T.len && !T.fin ? Math.max(0, ran(T) - T.len * 60) : 0);
const inExtra = T => extraSecs(T) > 0;

// Which buttons the timer needs now. early: too soon to land. mid: you can finish early. landing: it is on its way down.
// extra: past the end of a study slot. over: the time ran out and nothing has moved it on yet.
function timerStage(T) {
  if (T.phase === 'break') return 'break';
  if (!T.len) return 'stopwatch';
  if (T.fin) return 'landing';
  if (inExtra(T)) return 'extra';
  if (secsLeft(T) <= 0) return 'over'; // its break is about to start
  return elapsed(T) >= TRIP_MIN * 60 ? 'mid' : 'early';
}
const canChange = T => ['early', 'mid'].includes(timerStage(T));
const secsLeft = T => T.len * 60 - ran(T);

// ---------- changing the end ----------
const timerEnds = T => clockNow(sharedNow() + secsLeft(T) * 1000);
// Can this many minutes be added? Taking time off stops while there is still some left to run; Finished early does the rest.
const canAdd = (T, mins) => canChange(T) && (mins > 0 ? T.len + mins <= LEN_MAX : T.len + mins >= TRIP_MIN && secsLeft(T) > -mins * 60 + LANDING);
function addTime(T, mins) {
  if (!canAdd(T, mins)) return false;
  T.len += mins;
  T.dev = thisDevice(); // this device now looks after the end
  return true;
}
// Makes the timer end at a time of day like '16:30'. Returns what is wrong with it, or '' once it is done.
function endAt(T, time) {
  if (!canChange(T)) return 'This timer has already ended.';
  const at = tmin(time);
  if (at == null) return 'Choose a time.';
  const now = new Date(sharedNow()),
    mins = (at - (now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60) + 2880) % 1440,
    len = ran(T) / 60 + mins;
  if (mins > LEN_MAX) return 'That time has passed. To stop now, use the button under the clock.';
  if (len < TRIP_MIN) return `A trip needs at least ${TRIP_MIN} minutes. Choose a later time.`;
  if (len > LEN_MAX) return 'That is more than 12 hours. Choose an earlier time.';
  T.len = len;
  T.dev = thisDevice();
  return '';
}
// Ends the session now and lets the ship land. Only the time up to this moment is logged.
function finishEarly(T) {
  T.fin = Math.max(1, elapsed(T));
  T.len = (ran(T) + Math.min(LANDING, secsLeft(T))) / 60;
  if (T.paused) Object.assign(T, { paused: false, at: sharedNow() });
  T.dev = thisDevice();
}

// ---------- what to log ----------
// Focused seconds up to the planned end, and after it.
function focusedInTime(T) {
  const end = (beganAt(T) ?? 0) + T.len * 60e3;
  return timerSegs(T).reduce((s, [a, b]) => s + Math.max(0, Math.min(b, end) - a), 0) / 1000;
}
// Whether stopping asks how much to log: a lot of focus after the planned end, and some before it to choose instead.
const asksExtra = T => inExtra(T) && focusedInTime(T) >= 60 && elapsed(T) - focusedInTime(T) > ASK_AFTER * 60;
// Keeps only the first so many seconds of focused time. segs: [start, end] pairs in milliseconds.
function firstSecs(segs, secs) {
  const out = [];
  let left = secs * 1000;
  for (const [a, b] of segs) {
    if (left < 1000) break;
    out.push([a, Math.min(b, a + left)]);
    left -= b - a;
  }
  return out;
}
