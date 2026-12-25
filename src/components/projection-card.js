// Card showing when each subject should be finished.

function projCard() {
  const P = projection(projMode === 'full');
  const ok = P.finish && P.finish <= P.end;
  const low = S.study.subjects
    .filter(s => s.low)
    .map(s => esc(sname(s.id)))
    .join(' and '); // e.g. "Economics"
  const okS = low && P.finishStem && P.finishStem <= P.end;
  return `<div class="card" style="border-color:${ok ? 'var(--ok)' : 'var(--warn)'}"><div class="row"><h2 style="margin:0;flex:1">Will I finish by ${fD(P.end)}?</h2><div class="seg"><button class="${projMode !== 'full' ? 'on' : ''}" data-act="projMode" data-v="real">At my real pace</button><button class="${projMode === 'full' ? 'on' : ''}" data-act="projMode" data-v="full">If I follow the plan</button></div></div>
 <div class="kpi ${ok ? 'okc' : 'warnc'}" style="margin-top:8px">${P.items ? (ok ? 'Yes, around ' + fD(P.finish) : okS ? `Yes for the rest, ${low} tight` : 'Not at this pace') : 'Nothing left'}</div>
 <div class="small">${fM(P.need)} of work left${low ? ` (${fM(P.needStem)} without ${low})` : ''}. ${fM(Math.round(P.have))} of study ${projMode === 'full' ? 'is planned' : 'likely'} before ${fD(P.end)}${projMode !== 'full' ? (P.ft != null ? ` at your last 7 days' follow-through of <b>${Math.round(P.rate * 100)}%</b>` : ' (not enough history yet, so assuming 100%)') : ''}.${low && P.finishStem ? ` Everything except ${low} done around <b>${fD(P.finishStem)}</b>.` : ''}${!ok && P.items ? ` About <b>${fM(Math.max(0, Math.round(P.need - P.have)))}</b> short: add study blocks${low ? `, cut TYS, or start ${low} in term` : ' or cut TYS'}.` : ''}</div>
 <div class="row" style="margin-top:10px"><button class="btn sm hi" data-act="fillRange" data-to="week">Fill study blocks for this week</button><button class="btn sm" data-act="fillRange" data-to="end">Fill until ${fD(P.end)}</button></div></div>`;
}
ACT.projMode = ds => {
  projMode = ds.v;
  render();
};
ACT.fillRange = ds => {
  const t = today();
  const to = ds.to === 'week' ? addDays(weekStart(t), 6) : S.settings.holidayEnd || addDays(t, 14);
  let n = 0;
  for (let d = t, i = 0; d <= to && i < 70; i++, d = addDays(d, 1)) n += planDay(d);
  save('sched');
  toast(n ? `Filled ${n} study blocks up to ${fD(to)}` : 'Everything up to then is already filled');
};
