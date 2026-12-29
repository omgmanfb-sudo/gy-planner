// Counts streaks: days in a row for a habit, and for studying.

function streak(h) {
  let n = 0,
    d = today();
  if (!(S.logs.habits[d] || {})[h]) d = addDays(d, -1);
  while ((S.logs.habits[d] || {})[h]) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}
// Studying: a day counts when you do at least 80% of its plan. gy's rules from 30 Dec 2026, so one bad day never costs a streak:
// a day with no study planned passes, and so does one missed day a week (Monday to Sunday). Today only ever adds.
// Returns { now, best, from }: from is the first day of the streak you are on.
function studyStreak() {
  const t = today(),
    first = S.study.sessions.reduce((m, x) => (x.date && x.date < m ? x.date : m), t);
  const ticked = Object.keys(S.sched.days || {}).filter(d => d < first && Object.values(S.sched.days[d].ticks || {}).some(Boolean));
  let d = ticked.reduce((m, x) => (x < m ? x : m), first);
  if (diffDays(d, t) > 800) d = addDays(t, -800);
  // Adding up the sessions once is much faster than searching them all for every day.
  const logged = {};
  for (const x of S.study.sessions) logged[x.date] = (logged[x.date] || 0) + sitMins(x);
  const enough = (d, mins) => (logged[d] || 0) >= mins || (Object.values(peekDay(d).ticks || {}).some(Boolean) && actualStudy(d) >= mins);
  let now = 0,
    best = 0,
    from = '',
    spared = '';
  for (; d <= t; d = addDays(d, 1)) {
    const p = plannedStudy(d);
    if (!p) continue;
    if (enough(d, p * 0.8)) {
      if (!now) from = d;
      best = Math.max(best, ++now);
    } else if (d < t && now) {
      if (spared !== weekStart(d)) spared = weekStart(d);
      else {
        now = 0;
        from = '';
      }
    }
  }
  return { now, best, from };
}
// The days that are celebrated: close together at first, when a habit is easiest to drop.
const isMilestone = n => [3, 7, 14, 30, 50, 100].includes(n) || (n > 100 && n % 50 === 0);
function streakText() {
  const { now, best } = studyStreak(),
    days = n => `${n} day${n === 1 ? '' : 's'}`;
  return `Study streak ${days(now)}, best ${days(best)}. A day counts at 80% of its plan; days with no plan and one missed day a week don’t break it.`;
}
