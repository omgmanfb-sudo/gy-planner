// Weekly review page: charts and notes for the week.

// ---------- charts ----------
const ROS = [];

// ---------- Weekly review ----------
VIEWS.review = () => {
  const ws = reviewWeek || weekStart(today());
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const t = today();
  const P = days.map(plannedStudy),
    A = days.map(d => (d <= t ? actualStudy(d) : 0));
  const tp = P.reduce((a, b) => a + b, 0),
    ta = A.reduce((a, b) => a + b, 0);
  const max = Math.max(...P, ...A, 60);
  const bySub = {};
  for (const x of S.study.sessions)
    if (x.date >= ws && x.date <= days[6]) bySub[x.subj] = (bySub[x.subj] || 0) + sitMins(x);
  const sl = S.logs.sleep.filter(x => x.date >= ws && x.date <= days[6] && x.bed && x.wake);
  const avgS = sl.length ? sl.reduce((a, x) => a + dur(x.bed, x.wake), 0) / sl.length : 0;
  const gp = S.logs.gp
    .filter(x => x.date >= ws && x.date <= days[6] && x.status === 'read')
    .reduce((a, x) => a + (+x.mins || 0), 0);
  const nj = S.trading.nightly.filter(x => x.date >= ws && x.date <= days[6]).length;
  const ntr = S.trading.trades.filter(x => x.date >= ws && x.date <= days[6]).length;
  const R = S.logs.reviews[ws] || {};
  return (
    top(
      'Weekly review',
      `${fD(ws, { day: 'numeric', month: 'short' })} – ${fD(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}`,
      stepper(`<button class="btn" data-act="wk" data-n="-7" aria-label="Previous week">${ico('left')}</button><button class="btn" data-act="wk" data-n="0">This week</button><button class="btn" data-act="wk" data-n="7" aria-label="Next week">${ico('right')}</button>`),
    ) +
    `<div class="grid g4" style="margin-bottom:16px"><div class="card"><div class="small mute">Studied vs plan</div><div class="kpi">${fM(ta)}</div><div class="small mute">of ${fM(tp)} · ${tp ? Math.round((ta / tp) * 100) : 0}%</div></div><div class="card"><div class="small mute">Average sleep</div><div class="kpi">${avgS ? fM(avgS) : '—'}</div><div class="small mute">${sl.length} nights logged</div></div><div class="card"><div class="small mute">GP reading</div><div class="kpi">${fM(gp)}</div><div class="small mute">target ${fM(S.settings.gpTargetMins * 7)}</div></div><div class="card"><div class="small mute">Trading</div><div class="kpi">${nj}</div><div class="small mute">journal nights · ${ntr} trades</div></div></div>
 <div class="card" style="margin-bottom:16px"><h2 style="margin:0">Last 16 weeks</h2><div class="small mute" style="margin-top:2px">Darker = more hours studied · ${studyStreak()} day streak of hitting 80% of plan</div><div class="yheat" style="margin-top:12px">${heatCells()}</div></div>
 <div class="grid g2"><div class="card"><h2>Hours studied each day</h2><p class="small mute" style="margin-top:0">Bar = studied (logged sittings, plus ticked study blocks with no sitting). The line = planned.</p>${hbars(
   days.map((d, i) => ({
     l: fD(d),
     v: A[i],
     t: P[i],
     c: A[i] >= P[i] ? 'var(--ok)' : 'var(--hi)',
   })),
   max,
   fM,
 )}</div>
 <div class="grid" style="align-content:start"><div class="card"><h2>By subject</h2>${
   Object.keys(bySub).length
     ? hbars(
         Object.entries(bySub).map(([k, v]) => ({ l: subj(k)?.name || k || 'Free study', v, c: scol(k) })),
         Math.max(...Object.values(bySub)),
         fM,
       )
     : '<p class="mute">No sittings logged this week. Use the focus timer or "Log a sitting" to fill this in.</p>'
 }</div>
 <div class="card"><h2>Reflection</h2><div class="grid" style="gap:8px">${[
   ['wins', 'What went well'],
   ['hard', 'What got in the way'],
   ['next', 'One change for next week'],
 ]
   .map(
     ([k, l]) =>
       `<label class="f"><span>${l}</span><textarea data-ch="review" data-w="${ws}" data-f="${k}">${esc(R[k] || '')}</textarea></label>`,
   )
   .join('')}</div></div></div></div>`
  );
};
function studyStreak() {
  let n = 0,
    d = addDays(today(), -1);
  if (actualStudy(today()) >= plannedStudy(today()) * 0.8) n++;
  for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
    const p = plannedStudy(d);
    if (p && actualStudy(d) >= p * 0.8) n++;
    else break;
  }
  return n;
}
ACT.wk = ds => {
  reviewWeek = +ds.n ? addDays(reviewWeek || weekStart(today()), +ds.n) : weekStart(today());
  render();
};
CHG.review = el => {
  const w = el.dataset.w;
  (S.logs.reviews[w] = S.logs.reviews[w] || {})[el.dataset.f] = el.value;
  save('logs', 1);
};
const _review = VIEWS.review;
VIEWS.review = () => {
  const ws = reviewWeek || weekStart(today());
  const ps = pauseStats(ws, addDays(ws, 6));
  const mx = Math.max(1, ...ps.map(p => p[1]));
  return (
    _review() +
    `<div class="grid g2" style="margin-top:16px">${patternsCard()}<div class="card"><h2>What interrupted you</h2>${
      ps.length
        ? hbars(
            ps.map(([l, v]) => ({ l, v, c: 'var(--warn)' })),
            mx,
            v => v + '×',
          )
        : '<p class="small mute" style="margin:0">When you pause the focus timer, tap a reason. They add up here each week.</p>'
    }</div></div>`
  );
};
