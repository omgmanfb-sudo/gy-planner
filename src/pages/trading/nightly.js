// Trading › Nightly review tab.

TR.nightly = () => {
  const t = today();
  const n = S.trading.nightly.find(x => x.date === t) || {};
  const list = S.trading.nightly.slice().sort((a, b) => b.date.localeCompare(a.date));
  const F = [
    ['learned', 'What I learned today'],
    ['watched', 'What I paper-traded or watched at the US open, and why'],
    ['well', 'What went well'],
    ['notWell', 'What didn’t go well'],
    ['lesson', 'One lesson for tomorrow'],
    ['watch', 'Tomorrow’s watchlist / focus'],
  ];
  return `<div class="grid g2"><div class="card"><h2>Tonight · ${fD(t)}</h2><div class="grid" style="gap:8px">${F.map(([k, l]) => `<label class="f"><span>${l}</span><textarea data-ch="nightly" data-d="${t}" data-f="${k}" style="min-height:60px">${esc(n[k] || '')}</textarea></label>`).join('')}<label class="f"><span>Focus / energy (1–5)</span>${sel('fo', [['', '—'], 1, 2, 3, 4, 5], n.focus ?? '', `data-ch="nightly" data-d="${t}" data-f="focus"`)}</label></div></div>
 <div class="card" style="align-self:start"><h2>Past reviews</h2><div class="list">${
   list
     .filter(x => x.date !== t)
     .map(
       x =>
         `<div><div class="b">${fD(x.date)}</div>${F.filter(([k]) => x[k])
           .map(([k, l]) => `<div class="small"><span class="mute">${l}:</span> ${esc(x[k])}</div>`)
           .join('')}</div>`,
     )
     .join('') || '<div class="mute">None yet.</div>'
 }</div></div></div>`;
};
CHG.nightly = el => {
  const d = el.dataset.d;
  let n = S.trading.nightly.find(x => x.date === d);
  if (!n) {
    n = { id: 'n' + uid(), date: d };
    S.trading.nightly.push(n);
  }
  n[el.dataset.f] = el.dataset.f === 'focus' ? num(el.value) : el.value;
  save('trading', 1);
};
