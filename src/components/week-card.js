// Card showing this week's study targets, priorities and planner options.

CHG.plTarget = el => {
  const o = Object.assign({}, S.settings.planner || {});
  o.targets = Object.assign({}, o.targets || {});
  const v = parseFloat(el.value);
  if (v > 0) o.targets[el.dataset.s] = v;
  else delete o.targets[el.dataset.s];
  S.settings.planner = o;
  save('settings');
};
CHG.plPri = el => {
  const o = Object.assign({}, S.settings.planner || {});
  o.pri = Object.assign({}, o.pri || {});
  o.pri[el.dataset.s] = el.value;
  S.settings.planner = o;
  save('settings');
};
CHG.plOpt = el => {
  const o = Object.assign({}, S.settings.planner || {});
  o[el.dataset.k] = el.type === 'checkbox' ? el.checked : +el.value;
  S.settings.planner = o;
  save('settings');
};
function weekCard() {
  const w = weekStats(),
    o = plc();
  const t = today();
  const capLeft = w.days.filter(d => d >= t).reduce((a, d) => a + capacity(d).usable, 0);
  const rows = S.study.subjects
    .map(s => {
      const tg = +(o.targets || {})[s.id] || 0,
        dn = w.done[s.id] || 0,
        pn = w.plan[s.id] || 0;
      const pct = tg ? Math.min(100, (dn / (tg * 60)) * 100) : 0;
      return `<div class="row" style="gap:8px;margin-bottom:6px;flex-wrap:nowrap"><span class="dot" style="background:${s.color}"></span><span style="width:110px">${esc(sname(s.id))}</span><div style="flex:1">${tg ? bar(pct, s.color) : '<div class="small mute">No target</div>'}<div class="small mute">${fM(dn)} done${pn ? ` · ${fM(pn)} planned` : ''}${tg ? ` of ${tg}h` : ''}</div></div>
  <input type="number" min="0" max="60" step="0.5" value="${tg || ''}" placeholder="h" aria-label="Weekly target hours for ${esc(s.name)}" data-ch="plTarget" data-s="${s.id}" style="width:64px">${sel(
    'pri',
    [
      ['high', 'High'],
      ['normal', 'Normal'],
      ['low', 'Low'],
    ],
    subjPri(s),
    `data-ch="plPri" data-s="${s.id}" aria-label="Priority for ${esc(s.name)}" style="width:auto"`,
  )}</div>`;
    })
    .join('');
  const tot = Object.values(o.targets || {}).reduce((a, v) => a + +v, 0) * 60,
    doneAll = Object.values(w.done).reduce((a, v) => a + v, 0),
    planAll = Object.values(w.plan).reduce((a, v) => a + v, 0);
  const over = tot && tot - doneAll > capLeft;
  return `<div class="card"><div class="row"><h2 style="margin:0">This week</h2><span class="sp"></span><span class="small mute">${esc(fD(w.days[0], { day: 'numeric', month: 'short' }))}–${esc(fD(w.days[6], { day: 'numeric', month: 'short' }))}</span></div>
 <p class="small mute" style="margin-top:4px">Set weekly hours per subject (optional) and a priority. Subjects behind their target get planned a little sooner; Low only applies while other subjects still have lectures or worksheets left, and a near exam always lifts a subject.</p>${rows}
 <div class="small" style="margin-top:6px">${fM(doneAll)} studied · ${fM(planAll)} planned · ${fM(capLeft)} usable study time left this week${over ? ` <span class="warnc">— your targets need ${fM(tot - doneAll)}, more than the time left</span>` : ''}</div>
 <div class="row" style="margin-top:8px;gap:12px"><label class="small">Keep free as buffer <select data-ch="plOpt" data-k="buffer" style="width:auto">${[0, 5, 10, 15, 20, 25, 30].map(v => `<option value="${v}"${o.buffer === v ? ' selected' : ''}>${v}%</option>`).join('')}</select></label><label class="small"><input type="checkbox" data-ch="plOpt" data-k="interleave"${o.interleave ? ' checked' : ''}> Mix subjects between blocks</label></div>
 <div class="row" style="margin-top:8px"><button class="btn sm hi" data-act="replanAsk" data-n="7">Re-plan the next 7 days</button><button class="btn sm" data-act="replanAsk" data-n="3">Next 3 days</button></div></div>`;
}
