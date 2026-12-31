// Turns the running focus timer into a sitting to log: when it began and ended, the focused stretches, and what it was about.

const timerSegs = T => {
  const g = (T.segs || []).slice();
  if (!T.paused && T.phase === 'focus') g.push([T.at, sharedNow()]);
  return g.filter(z => z[1] - z[0] >= 1000);
};
// How much of the timer to log, in focused seconds. A timer that goes to its break stops at the time you set, even when Orbit was
// closed and only noticed later. A study slot counts its extra time too.
const timerSecs = T => T.fin || (T.len && T.mode !== 'block' ? Math.min(elapsed(T), T.len * 60) : elapsed(T));
// secs: log only the first so many focused seconds.
function fromTimer(T, secs = timerSecs(T)) {
  const focus = T.phase === 'focus',
    segs = focus ? firstSecs(timerSegs(T), secs) : [];
  const mins = Math.max(1, Math.round((focus ? secs : 0) / 60));
  // No item picked means Free study: no subject, no chapter.
  const r = { ...sitFor(T.key), start: T.fStart || clockNow(sharedNow() - mins * 60000), end: clockNow(segs.at(-1)?.[1] ?? sharedNow()), to: '' };
  if (segs.length) Object.assign(r, { segs, active: mins, start: clockNow(segs[0][0]), date: dayOf(segs[0][0]) }); // the day it began, even if it is stopped the next morning
  if (T.pr?.length) r.pr = T.pr.slice();
  return r;
}
// Logs a sitting without showing the dialog, for when the next slot starts right away.
const logQuietly = p =>
  FORM.logSave({ ...p, date: p.date || today(), ch: p.ch ?? '', from: p.from ?? '', segs: p.segs ? JSON.stringify(p.segs) : '', pr: p.pr ? JSON.stringify(p.pr) : '' });
