// Finds patterns in your week: pauses, sleep and when you study best.

function pauseStats(from, to) {
  const c = {};
  for (const x of S.study.sessions)
    if (x.date >= from && x.date <= to) for (const r of x.pr || []) c[r] = (c[r] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1]);
}

// ---------- 13. Patterns ----------
function sleepMins(x) {
  return x.asleep || (x.bed && x.wake ? dur(x.bed, x.wake) : null);
}
// The day you started: your first sitting or ticked study block. Sleep doesn't count, because Apple Health can bring in
// nights from before you used Orbit.
function firstStudyDay() {
  const first = S.study.sessions.reduce((a, x) => (x.date && (!a || x.date < a) ? x.date : a), '');
  const ticked = Object.keys(S.sched.days)
    .sort()
    .find(d => (!first || d < first) && actualStudy(d) > 0);
  return ticked || first;
}
function patterns() {
  const t = today();
  const from = firstStudyDay();
  const rows = [];
  for (let i = 1; i <= 60; i++) {
    const d = addDays(t, -i);
    if (!from || d < from) break; // the plan before you started isn't time you missed
    const sl = S.logs.sleep.find(x => x.date === d);
    const st = actualStudy(d);
    const pl = plannedStudy(d);
    const ci = S.logs.checkins[d];
    rows.push({
      d,
      sleep: sl ? sleepMins(sl) : null,
      bed: sl?.bed,
      energy: sl?.e || null,
      q: sl?.q || null,
      study: st,
      planned: pl,
      rating: ci?.rating || null,
      dow: pYmd(d).getDay(),
    });
  }
  const out = [];
  const has = rows.filter(r => r.sleep != null && r.planned > 0);
  const g7 = has.filter(r => r.sleep >= 420),
    l7 = has.filter(r => r.sleep < 420);
  if (g7.length >= 3 && l7.length >= 3) {
    const a = avg(g7.map(r => r.study)),
      b = avg(l7.map(r => r.study));
    const pct = b ? Math.round(((a - b) / b) * 100) : 0;
    out.push(
      `On days after <b>7h+ sleep</b> you studied <b>${fM(Math.round(a))}</b> on average, against <b>${fM(Math.round(b))}</b> after less sleep${pct ? ` (${pct > 0 ? '+' : ''}${pct}%)` : ''}.`,
    );
  }
  const lb = has.filter(r => r.bed && tmin(r.bed) >= tmin('01:30')),
    eb = has.filter(r => r.bed && tmin(r.bed) < tmin('01:30'));
  if (lb.length >= 3 && eb.length >= 3)
    out.push(
      `Going to bed <b>after 1:30am</b>: ${fM(Math.round(avg(lb.map(r => r.study))))} studied the next day, against ${fM(Math.round(avg(eb.map(r => r.study))))} when earlier.`,
    );
  const en = rows.filter(r => r.energy && r.sleep);
  if (en.length >= 5) {
    const hi = en.filter(r => r.energy >= 4),
      lo = en.filter(r => r.energy <= 2);
    if (hi.length >= 2 && lo.length >= 2)
      out.push(
        `High-energy days followed about <b>${fM(Math.round(avg(hi.map(r => r.sleep))))}</b> of sleep; low-energy days about <b>${fM(Math.round(avg(lo.map(r => r.sleep))))}</b>.`,
      );
  }
  const pd = rows.filter(r => r.planned > 0);
  if (pd.length >= 10) {
    const by = [0, 1, 2, 3, 4, 5, 6]
      .map(w => {
        const x = pd.filter(r => r.dow === w);
        return { w, v: x.length >= 2 ? avg(x.map(r => r.study / r.planned)) : null };
      })
      .filter(x => x.v != null)
      .sort((a, b) => b.v - a.v);
    const pc = x => Math.round(x.v * 100);
    if (by.length >= 3 && pc(by[0]) > pc(by[by.length - 1])) {
      const N = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      out.push(
        `You follow your plan best on <b>${N[by[0].w]}s</b> (${pc(by[0])}%) and least on <b>${N[by[by.length - 1].w]}s</b> (${pc(by[by.length - 1])}%).`,
      );
    }
  }
  const rt = rows.filter(r => r.rating && r.planned > 0);
  if (rt.length >= 5) {
    const good = rt.filter(r => r.rating >= 4),
      bad = rt.filter(r => r.rating <= 2);
    if (good.length >= 2 && bad.length >= 2)
      out.push(
        `Days you rated 4–5 had ${fM(Math.round(avg(good.map(r => r.study))))} of study; days rated 1–2 had ${fM(Math.round(avg(bad.map(r => r.study))))}.`,
      );
  }
  return { out, n: has.length };
}
