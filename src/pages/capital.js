// Capital page: monthly money tracker towards the goal.

VIEWS.capital = () => {
  const C = S.capital;
  const ms = C.months.slice().sort((a, b) => a.m.localeCompare(b.m));
  const tot = x => (+x.cash || 0) + (+x.inv || 0);
  const s0 = tot(ms[0] || {}),
    last = ms[ms.length - 1] || {};
  const L = tot(last);
  const N = mDiff(C.startMonth, C.endMonth) || 12;
  const req = (C.target - s0) / N;
  const el = last.m ? mDiff(C.startMonth, last.m) : 0;
  const pace = s0 + req * el;
  const left = Math.max(0, mDiff(last.m || C.startMonth, C.endMonth));
  const need = left ? (C.target - L) / left : 0;
  const deps = ms.reduce((a, x) => a + (+x.dep || 0), 0);
  const mk = L - s0 - deps;
  const nextM = mAdd(last.m || C.startMonth, 1);
  return (
    top(
      'Capital to $10k',
      `Goal: ${money(C.target)} by ${fMon(C.endMonth)} · started ${fMon(C.startMonth)} at ${money(s0)}`,
    ) +
    `<div class="grid g4" style="margin-bottom:16px"><div class="card"><div class="small mute">Latest total · ${last.m ? fMon(last.m) : ''}</div><div class="kpi">${money(L)}</div>${bar((L / C.target) * 100, 'var(--ok)')}<div class="small mute">${((L / C.target) * 100).toFixed(1)}% of goal</div></div>
 <div class="card"><div class="small mute">Vs on-pace target</div><div class="kpi ${L >= pace ? 'okc' : 'badc'}">${L >= pace ? '+' : ''}${money(L - pace)}</div><div class="small mute">${L >= pace ? 'On track' : 'Behind'} (target ${money(pace)})</div></div>
 <div class="card"><div class="small mute">Needed per month from here</div><div class="kpi">${money(need)}</div><div class="small mute">${left} months left · plan was ${money(req)}</div></div>
 <div class="card"><div class="small mute">Growth so far</div><div class="kpi">${money(L - s0)}</div><div class="small mute">${money(deps)} added · ${money(mk)} from markets</div></div></div>
 <div class="grid g2"><div class="card"><h2>Total vs on-pace line</h2><div class="fig" id="capfig"></div><div class="row small mute" style="margin-top:6px"><span><span class="dot" style="background:var(--ok)"></span> Your total</span><span><span class="dot" style="background:var(--mute)"></span> On pace to ${money(C.target)}</span></div></div>
 <div class="card"><h2>Milestones</h2><div class="list">${[5000, 6500, 8000, 10000].map(v => `<div class="row"><span class="b num">${money(v)}</span><span class="sp"></span>${L >= v ? '<span class="okc b">Reached</span>' : `<span class="mute">${money(v - L)} to go</span>`}</div>`).join('')}</div></div></div>
 <div class="card" style="margin-top:16px"><div class="row" style="margin-bottom:8px"><h2 style="margin:0">Monthly log</h2><span class="sp"></span><button class="btn sm hi" data-act="capAdd" data-m="${nextM}">+ Add ${fMon(nextM)}</button></div><p class="small mute" style="margin-top:0">At the end of each month, enter cash and invested market value. "Added" is new money you put in, so the app can split growth into savings and market moves.</p>
 <div class="scroll"><table class="stack"><thead><tr><th>Month</th><th>Cash</th><th>Invested (market value)</th><th>Added this month</th><th class="r">Total</th><th class="r">Change</th><th></th></tr></thead><tbody>${ms.map((x, i) => `<tr><td class="b">${fMon(x.m)}</td><td><input type="number" step="0.01" value="${x.cash ?? ''}" data-ch="cap" data-m="${x.m}" data-f="cash" inputmode="decimal"></td><td><input type="number" step="0.01" value="${x.inv ?? ''}" data-ch="cap" data-m="${x.m}" data-f="inv" inputmode="decimal"></td><td><input type="number" step="0.01" value="${x.dep ?? ''}" data-ch="cap" data-m="${x.m}" data-f="dep" inputmode="decimal"></td><td class="r num b">${money(tot(x))}</td><td class="r num ${i && tot(x) - tot(ms[i - 1]) < 0 ? 'badc' : 'okc'}">${i ? money(tot(x) - tot(ms[i - 1])) : ''}</td><td>${i ? `<button class="btn sm ghost danger" data-act="capDel" data-m="${x.m}" aria-label="Delete">✕</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`
  );
};
MOUNT.capital = () => {
  const C = S.capital;
  const ms = C.months.slice().sort((a, b) => a.m.localeCompare(b.m));
  const tot = x => (+x.cash || 0) + (+x.inv || 0);
  const N = mDiff(C.startMonth, C.endMonth) || 12;
  const s0 = tot(ms[0] || {});
  lineChart(
    document.getElementById('capfig'),
    [
      {
        pts: [
          [0, s0],
          [N, C.target],
        ],
        c: 'var(--mute)',
        dash: 1,
        w: 2,
      },
      { pts: ms.map(x => [mDiff(C.startMonth, x.m), tot(x)]), c: 'var(--ok)' },
    ],
    {
      ymin: 0,
      fy: v => '$' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : Math.round(v)),
      xl: [
        [0, fMon(C.startMonth)],
        [N / 2, fMon(mAdd(C.startMonth, Math.round(N / 2)))],
        [N, fMon(C.endMonth)],
      ],
    },
  );
};
ACT.capAdd = ds => {
  const ms = S.capital.months;
  const l = ms[ms.length - 1] || {};
  if (!ms.some(x => x.m === ds.m))
    ms.push({ m: ds.m, cash: l.cash ?? 0, inv: l.inv ?? 0, dep: 0, note: '' });
  ms.sort((a, b) => a.m.localeCompare(b.m));
  save('capital');
};
ACT.capDel = ds => {
  S.capital.months = S.capital.months.filter(x => x.m !== ds.m);
  save('capital');
};
CHG.cap = el => {
  const x = S.capital.months.find(m => m.m === el.dataset.m);
  x[el.dataset.f] = num(el.value) ?? 0;
  save('capital');
};

// ---------- 12. Path to $10k ----------
const _cap = VIEWS.capital;
VIEWS.capital = () => {
  const C = S.capital;
  const ms = C.months.slice().sort((a, b) => a.m.localeCompare(b.m));
  const tot = x => (+x.cash || 0) + (+x.inv || 0);
  const last = ms[ms.length - 1] || { m: C.startMonth };
  const L = tot(last);
  const left = Math.max(1, mDiff(last.m, C.endMonth));
  const r = (+C.ret || 0) / 100 / 12;
  // monthly saving needed with expected return: FV = L(1+r)^n + P((1+r)^n-1)/r
  const g = Math.pow(1 + r, left);
  const P = r ? ((C.target - L * g) * r) / (g - 1) : (C.target - L) / left;
  const rows = [];
  let bal = L;
  for (let i = 1; i <= left; i++) {
    bal = bal * (1 + r) + P;
    rows.push([mAdd(last.m, i), bal]);
  }
  return (
    _cap() +
    `<div class="card" style="margin-top:16px"><div class="row"><h2 style="margin:0;flex:1">Month-by-month plan</h2><label class="small row">Expected yearly return <input type="number" step="0.5" value="${C.ret ?? 0}" data-ch="capRet" style="width:80px;min-height:34px" inputmode="decimal">%</label></div>
 <p class="small" style="margin:6px 0 10px">To reach <b>${money(C.target)}</b> by ${fMon(C.endMonth)} from ${money(L)}, add about <b>${money(Math.max(0, P))}</b> a month${r ? ` if your investments grow ${C.ret}% a year` : ' (assuming no investment growth)'}.</p>
 <div class="scroll"><table><thead><tr><th>Month</th><th class="r">Target total</th><th class="r">Actual</th></tr></thead><tbody>${rows
   .map(([m, b]) => {
     const a = C.months.find(x => x.m === m);
     return `<tr><td>${fMon(m)}</td><td class="r num">${money(b)}</td><td class="r num ${a ? (tot(a) >= b ? 'okc' : 'badc') : ''}">${a ? money(tot(a)) : ''}</td></tr>`;
   })
   .join(
     '',
   )}</tbody></table></div><p class="small mute">Not financial advice; returns are never guaranteed. Set the return to 0% for the safest plan.</p></div>`
  );
};
CHG.capRet = el => {
  S.capital.ret = num(el.value) || 0;
  save('capital');
};
