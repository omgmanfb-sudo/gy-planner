// GP page: articles read and the essay example bank.

// ---------- GP ----------
const THEMES = [
  'Politics & governance',
  'International relations',
  'Economy & work',
  'Science & technology',
  'Environment',
  'Health',
  'Law & society',
  'Education',
  'Media & culture',
  'Ethics',
  'Singapore issues',
  'Sports & arts',
];
VIEWS.gp = () => {
  const t = today(),
    ws = weekStart(t);
  const read = S.logs.gp.filter(x => x.status === 'read');
  const wk = read.filter(x => x.date >= ws).reduce((a, x) => a + (+x.mins || 0), 0);
  const cov = THEMES.map(th => ({ l: th, v: read.filter(x => x.theme === th).length }));
  const mx = Math.max(1, ...cov.map(c => c.v));
  const list = S.logs.gp.slice().sort((a, b) => b.date.localeCompare(a.date));
  return (
    top('GP & news', 'Reading log, essay points and theme coverage') +
    `<div class="grid g2"><div class="grid" style="align-content:start">
 <form class="card grid" data-form="gpAdd" style="gap:8px"><h2>Log an article</h2><input name="title" placeholder="Headline" required><div class="fg"><input name="source" placeholder="Source, e.g. ST, NYT, Reuters"><input type="date" name="date" value="${t}"><input name="mins" type="number" placeholder="Minutes" inputmode="numeric">${sel('theme', THEMES, THEMES[0])}</div><input name="url" type="url" placeholder="https:// link (optional)"><textarea name="points" placeholder="Essay points, examples, stats worth remembering"></textarea><div class="row">${sel(
   'status',
   [
     ['read', 'Read'],
     ['toread', 'To read'],
   ],
   'read',
   'style="width:auto"',
 )}<button class="btn sm pri">Save</button></div></form>
 <div class="card"><h2>Log (${list.length})</h2><div class="list">${list.map(x => `<div><div class="row"><input type="checkbox" data-act="gpRead" data-id="${x.id}" ${x.status === 'read' ? 'checked' : ''} aria-label="Read"><b style="flex:1">${safeUrl(x.url) ? `<a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${esc(x.title)} ↗</a>` : esc(x.title)}</b><button class="btn sm ghost danger" data-act="gpDel" data-id="${x.id}" aria-label="Delete">✕</button></div><div class="small mute">${fD(x.date)} · ${esc(x.source || '')} · ${esc(x.theme || '')}${x.mins ? ' · ' + x.mins + ' min' : ''}</div>${x.points ? `<div class="small" style="margin-top:4px">${esc(x.points)}</div>` : ''}</div>`).join('')}</div></div></div>
 <div class="grid" style="align-content:start"><div class="card"><h2>This week</h2><div class="kpi">${fM(wk)}</div><div class="small mute">of ${fM(S.settings.gpTargetMins * 7)} target (${S.settings.gpTargetMins} min a day)</div>${bar((wk / (S.settings.gpTargetMins * 7)) * 100, 'var(--gp)')}</div>
 <div class="card"><h2>Themes covered</h2><p class="small mute" style="margin-top:0">Read across themes so you have examples for any essay question.</p>${hbars(cov, mx, v => v)}</div>
 <div class="card"><h2>Sources</h2><div class="row">${S.settings.links
   .filter(l => /Times|NYT|CNA|Reuters|BBC/.test(l.label))
   .map(
     l =>
       `<a class="btn sm" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`,
   )
   .join('')}</div></div></div></div>`
  );
};
ACT.gpRead = (ds, el) => {
  const x = S.logs.gp.find(g => g.id === ds.id);
  if (x) {
    x.status = el.checked ? 'read' : 'toread';
    save('logs');
  }
};
ACT.gpDel = ds => {
  S.logs.gp = S.logs.gp.filter(g => g.id !== ds.id);
  save('logs');
};
FORM.gpAdd = o => {
  S.logs.gp.push({
    id: 'g' + uid(),
    date: o.date || today(),
    title: o.title,
    source: o.source,
    url: safeUrl(o.url),
    mins: num(o.mins) || 0,
    theme: o.theme,
    status: o.status,
    points: o.points,
  });
  save('logs');
};

// ---------- 10. GP bank ----------
let gpFilter = '';
const _gp = VIEWS.gp;
VIEWS.gp = () => {
  const B = (S.logs.gpBank || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const f = gpFilter.toLowerCase();
  const list = B.filter(
    x =>
      !f ||
      x.theme === gpFilter ||
      (x.text + ' ' + x.source + ' ' + x.theme).toLowerCase().includes(f),
  );
  return (
    _gp() +
    `<div class="grid g2" style="margin-top:16px"><div class="card"><div class="row"><h2 style="margin:0;flex:1">Examples & quotes bank (${B.length})</h2></div><div class="row" style="margin:8px 0"><input placeholder="Search, e.g. AI, ageing, Singapore" value="${esc(gpFilter)}" data-ch="gpFilt" style="flex:1">${sel('th', [['', 'All themes']].concat(THEMES.map(t => [t, t])), THEMES.includes(gpFilter) ? gpFilter : '', 'data-ch="gpFiltT" style="width:auto"')}</div>
 <div class="list">${
   list
     .slice(0, 60)
     .map(
       x =>
         `<div><div class="row"><span class="pill">${esc(x.kind)}</span><span class="small mute" style="flex:1">${esc(x.theme)}${x.source ? ' · ' + esc(x.source) : ''}</span><button class="btn sm ghost danger" data-act="gpBankDel" data-id="${x.id}" aria-label="Delete">✕</button></div><div class="small">${esc(x.text)}</div></div>`,
     )
     .join('') ||
   '<div class="mute small">Nothing saved yet. Add strong examples, statistics and quotes as you read.</div>'
 }</div></div>
 <form class="card grid" data-form="gpBankAdd" style="gap:8px;align-self:start"><h2>Save to bank</h2><div class="fg">${sel('kind', ['Example', 'Statistic', 'Quote', 'Counter-argument'], 'Example')}${sel('theme', THEMES, THEMES[0])}</div><textarea name="text" placeholder="e.g. Singapore’s Progressive Wage Model raised cleaners’ pay… (what happened, numbers, why it matters)" required></textarea><input name="source" placeholder="Source, e.g. CNA, 4 Dec 2026"><button class="btn sm pri">Save</button><p class="small mute" style="margin:0">Tip: write the point in a way you could drop straight into an essay paragraph.</p></form></div>`
  );
};
FORM.gpBankAdd = o => {
  (S.logs.gpBank = S.logs.gpBank || []).push({
    id: 'gb' + uid(),
    date: today(),
    kind: o.kind,
    theme: o.theme,
    text: o.text,
    source: o.source || '',
  });
  save('logs');
};
ACT.gpBankDel = ds => {
  S.logs.gpBank = (S.logs.gpBank || []).filter(x => x.id !== ds.id);
  save('logs');
};
CHG.gpFilt = el => {
  gpFilter = el.value;
  render();
};
CHG.gpFiltT = el => {
  gpFilter = el.value;
  render();
};
