// Shared building blocks for pages: page title, dropdowns, tabs and progress bars.

const top = (title, sub, right) =>
  `<div class="top"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="row">${right || ''}${syncHtml()}</div></div>` +
  conflictBanner();
const sel = (name, opts, val, attrs) =>
  `<select ${attrs || ''} name="${name}">${opts
    .map(o => {
      const [v, l] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(l)}</option>`;
    })
    .join('')}</select>`;
const subjOpts = extra => (extra || []).concat(S.study.subjects.map(s => [s.id, s.name]));
const tab = (group, k, l) =>
  `<button class="${tabs[group] === k ? 'on' : ''}" aria-pressed="${tabs[group] === k}" data-act="tab" data-g="${group}" data-k="${k}">${l}</button>`;
// A filter chip. attrs say which action it runs.
const chip = (on, attrs, l) =>
  `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${!!on}" ${attrs}>${l}</button>`;
const subjChip = (on, attrs, s, more) =>
  chip(on, attrs, `<span class="dot" style="background:${s.color}"></span>${esc(s.name.replace(/^H[12]\s+/, ''))}${more || ''}`);
// Help text that stays folded away until you want it.
const about = (html, title) =>
  `<details class="about"><summary>${title || 'How this works'}</summary><p>${html}</p></details>`;
// Previous / date / next, as one control.
const stepper = html => `<div class="stepper">${html}</div>`;
const bar = (p, c) =>
  `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p || 0)).toFixed(1)}%;${c ? 'background:' + c : ''}"></i></div>`;
function evRow(e) {
  return `<div class="blk" style="--c:${e.paper ? scol(S.study.papers.find(p => p.id === e.paper)?.subj) : 'var(--gp)'}"><div class="t">${e.start ? fT(e.start) : 'All day'}</div><div class="k"></div><div><div class="ttl">${esc(e.title)}</div><div class="as">${e.paper ? '<a href="#study" data-act="tab" data-g="study" data-k="papers">Open paper links</a>' : 'Event'}</div></div><span></span></div>`;
}

// ---------- Revision ----------
const stSel = (s, c, k) =>
  sel(
    's',
    Object.keys(STAT).map(x => [x, STAT[x]]),
    c[k].s,
    `data-ch="chStat" data-s="${s.id}" data-n="${c.n}" data-k="${k}" class="st" data-v="${c[k].s}"`,
  );
const chOpts = (s, n) =>
  `<option value="" ${n ? '' : 'selected'}>No chapter</option>` +
  (subj(s)?.chapters || [])
    .map(
      c =>
        `<option value="${c.n}" ${c.n == n ? 'selected' : ''}>Ch ${c.n} ${esc(c.title)}</option>`,
    )
    .join('');
ACT.tab = (ds, el) => {
  tabs[ds.g] = ds.g === 'tplDay' ? +ds.k : ds.k;
  if (
    !el.getAttribute('href') ||
    (location.hash === '#' + route() && el.getAttribute('href') === '#' + route())
  )
    render();
};
CHG.chStat = el => {
  const c = chap(el.dataset.s, el.dataset.n);
  const k = el.dataset.k;
  c[k].s = el.value;
  if (el.value === 'done' && c[k].t) c[k].d = c[k].t;
  save('study');
};
