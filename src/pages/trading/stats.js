// Trading › Stats tab.

TR.stats = () => {
  const ts = S.trading.trades
    .filter(t => pl(t) != null)
    .sort((a, b) => a.date.localeCompare(b.date));
  const P = ts.map(pl);
  const w = P.filter(p => p > 0),
    l = P.filter(p => p < 0);
  const tot = P.reduce((a, b) => a + b, 0);
  const gw = w.reduce((a, b) => a + b, 0),
    gl = -l.reduce((a, b) => a + b, 0);
  const bySetup = {};
  ts.forEach((t, i) => {
    const k = t.setup || 'Unlabelled';
    (bySetup[k] = bySetup[k] || []).push(P[i]);
  });
  const onPlan = ts.filter(t => t.plan === 'Yes').length;
  return `<div class="grid g4" style="margin-bottom:16px"><div class="card"><div class="small mute">Closed trades</div><div class="kpi">${ts.length}</div></div><div class="card"><div class="small mute">Win rate</div><div class="kpi">${ts.length ? Math.round((w.length / ts.length) * 100) + '%' : '—'}</div></div><div class="card"><div class="small mute">Total paper P/L</div><div class="kpi ${tot > 0 ? 'okc' : tot < 0 ? 'badc' : ''}">${money(tot)}</div></div><div class="card"><div class="small mute">Profit factor</div><div class="kpi">${gl ? (gw / gl).toFixed(2) : '—'}</div><div class="small mute">avg win ${w.length ? money(gw / w.length) : '—'} · avg loss ${l.length ? money(-gl / l.length) : '—'}</div></div></div>
 <div class="grid g2"><div class="card"><h2>Equity curve</h2>${ts.length ? '<div class="fig" id="eq"></div>' : '<div class="empty">Appears after your first closed trade.</div>'}</div><div class="card"><h2>By setup</h2>${
   Object.keys(bySetup).length
     ? `<table><thead><tr><th>Setup</th><th class="r">Trades</th><th class="r">Win %</th><th class="r">P/L</th></tr></thead><tbody>${Object.entries(
         bySetup,
       )
         .map(
           ([k, v]) =>
             `<tr><td>${esc(k)}</td><td class="r">${v.length}</td><td class="r">${Math.round((v.filter(p => p > 0).length / v.length) * 100)}%</td><td class="r num">${money(v.reduce((a, b) => a + b, 0))}</td></tr>`,
         )
         .join(
           '',
         )}</tbody></table><p class="small mute">Followed plan on ${onPlan} of ${ts.length} trades.</p>`
     : '<p class="mute">No data yet.</p>'
 }</div></div>`;
};
const _stats = TR.stats;
TR.stats = () => {
  const ts = S.trading.trades.filter(t => rOf(t) != null);
  const R = ts.map(rOf);
  const by = {};
  ts.forEach((t, i) => {
    (by[t.setup || 'Unlabelled'] = by[t.setup || 'Unlabelled'] || []).push(R[i]);
  });
  return (
    _stats() +
    `<div class="card" style="margin-top:16px"><h2>Risk multiples (R)</h2>${
      ts.length
        ? `<div class="row" style="gap:28px"><div><div class="small mute">Average R</div><div class="kpi">${avg(R).toFixed(2)}R</div></div><div><div class="small mute">Best / worst</div><div class="kpi">${Math.max(...R).toFixed(1)}R / ${Math.min(...R).toFixed(1)}R</div></div></div><table style="margin-top:8px"><thead><tr><th>Setup</th><th class="r">Trades</th><th class="r">Avg R</th></tr></thead><tbody>${Object.entries(
            by,
          )
            .map(
              ([k, v]) =>
                `<tr><td>${esc(k)}</td><td class="r">${v.length}</td><td class="r num ${avg(v) >= 0 ? 'okc' : 'badc'}">${avg(v).toFixed(2)}R</td></tr>`,
            )
            .join('')}</tbody></table>`
        : '<p class="small mute" style="margin:0">Add a <b>stop price</b> when you log trades. R = profit ÷ the amount you risked, so a setup with positive average R is worth keeping even with a low win rate.</p>'
    }</div>`
  );
};
