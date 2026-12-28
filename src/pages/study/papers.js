// Revision › Papers tab: practice papers, scores, grades and redo dates.

STUDY.papers = () => {
  const ps = S.study.papers.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  return `<div class="grid">${ps
    .map(
      p => `<div class="card subj" style="--c:${scol(p.subj)}"><div class="row"><span class="pill">${esc(sname(p.subj))}</span><span class="b">${fD(p.date)}</span><span class="sp"></span>${sel(
        'st',
        [
          ['todo', 'Not attempted'],
          ['done', 'Done'],
          ['marked', 'Marked'],
        ],
        p.status,
        `data-ch="paper" data-id="${p.id}" data-f="status" style="width:auto"`,
      )}</div>
 <h3 style="margin-top:8px">${esc(p.title)}</h3><div class="row">${(p.links || []).map(l => (safeUrl(l.url) ? `<a class="btn sm" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>` : '')).join('')}</div>
 <div class="row" style="margin-top:8px"><label class="f" style="width:110px"><span>Score</span><input type="number" value="${p.score ?? ''}" data-ch="paper" data-id="${p.id}" data-f="score" inputmode="decimal"></label><label class="f" style="width:110px"><span>Out of</span><input type="number" value="${p.marks ?? ''}" data-ch="paper" data-id="${p.id}" data-f="marks" inputmode="decimal"></label>${p.score != null && p.marks ? `<div class="kpi" style="margin-left:8px">${Math.round((p.score / p.marks) * 100)}%</div>` : ''}</div>
 <label class="f" style="margin-top:8px"><span>Notes</span><textarea data-ch="paper" data-id="${p.id}" data-f="note">${esc(p.note)}</textarea></label></div>`,
    )
    .join('')}
 <form class="card grid" data-form="paperAdd" style="gap:8px"><h2>Add a paper</h2><div class="fg">${sel('subj', subjOpts(), 'chem')}<input type="date" name="date" required><input name="title" placeholder="School, year, paper" required><input name="url" placeholder="https:// link" type="url"><input name="marks" placeholder="Total marks" type="number"></div><button class="btn sm pri">Add paper</button></form></div>`;
};
CHG.paper = el => {
  const p = S.study.papers.find(x => x.id === el.dataset.id);
  const f = el.dataset.f;
  p[f] = f === 'score' || f === 'marks' ? num(el.value) : el.value;
  save('study', f === 'note');
};
FORM.paperAdd = o => {
  S.study.papers.push({
    id: 'p' + uid(),
    subj: o.subj,
    title: o.title,
    date: o.date,
    links: o.url && safeUrl(o.url) ? [{ label: 'Paper', url: o.url }] : [],
    marks: num(o.marks),
    score: null,
    status: 'todo',
    note: '',
  });
  save('study');
};
CHG.paperTarget = el => {
  (S.study.targets = S.study.targets || {})[el.dataset.s] = el.value;
  save('study');
};
const _papers = STUDY.papers;
STUDY.papers = () =>
  `<div class="card" style="margin-bottom:16px"><h2>Scores and targets</h2><div class="list">${paperSummary() || '<span class="mute">Add subjects first.</span>'}</div><p class="small mute">Grades use rough cut-offs (A 70%, B 60%, C 55%, D 50%, E 45%). Real promo boundaries vary by school and paper, so treat them as a guide.</p></div>` +
  _papers();
let pf = (() => {
  try {
    return JSON.parse(localStorage.getItem('gyplanner:pf')) || {};
  } catch (e) {
    return {};
  }
})();
pf = Object.assign({ type: 'all', subj: 'all', show: 'all' }, pf);
const pfSave = () => localStorage.setItem('gyplanner:pf', JSON.stringify(pf));
function topicalCard() {
  const rows = S.study.subjects
    .map(s => {
      const ps = S.study.papers.filter(
        p => p.subj === s.id && pType(p) === 'topical' && pPct(p) != null && p.ch,
      );
      if (!ps.length) return '';
      const by = {};
      for (const p of ps) (by[p.ch] = by[p.ch] || []).push(pPct(p));
      const chips = Object.keys(by)
        .sort((a, b) => a - b)
        .map(n => {
          const v = avg(by[n]),
            c = v >= 70 ? 'okc' : v >= 55 ? 'warnc' : 'badc';
          return `<span class="pill" title="${esc(chTitle(s.id, n))}: ${by[n].length} paper${by[n].length > 1 ? 's' : ''}">Ch ${esc(n)} <b class="${c}">${Math.round(v)}%</b></span>`;
        })
        .join(' ');
      const weak = Object.keys(by).filter(n => avg(by[n]) < 55);
      return `<div style="margin-bottom:10px"><div class="row"><span class="dot" style="background:${s.color}"></span><b>${esc(s.name)}</b>${weak.length ? `<span class="small badc">Redo: ${weak.map(n => 'Ch ' + esc(n)).join(', ')}</span>` : ''}</div><div class="row" style="gap:6px;margin-top:4px">${chips}</div></div>`;
    })
    .join('');
  return rows
    ? `<div class="card" style="margin-bottom:16px"><h2>Topical strength</h2><p class="small mute" style="margin-top:0">Average % on topical papers for each chapter. Below 55% is worth redoing; chapters under 55% also go first in exam mode if you set their confidence low.</p>${rows}</div>`
    : '';
}
function typeStats() {
  const m = S.study.papers.filter(p => pPct(p) != null);
  if (!m.length) return '';
  const by = {};
  for (const p of m) (by[pType(p)] = by[pType(p)] || []).push(p);
  const lost = { careless: 0, concept: 0, time: 0 };
  for (const p of m) {
    lost.careless += +p.lostC || 0;
    lost.concept += +p.lostK || 0;
    lost.time += +p.lostT || 0;
  }
  const L = lost.careless + lost.concept + lost.time;
  return `<div class="row" style="gap:8px;margin-top:10px">${Object.keys(by)
    .map(
      t =>
        `<span class="pill">${esc(ptName(t))}: <b>${Math.round(avg(by[t].map(pPct)))}%</b> avg over ${by[t].length}</span>`,
    )
    .join(
      '',
    )}</div>${L ? `<div class="small" style="margin-top:8px">Marks lost: <b>${Math.round((lost.careless / L) * 100)}%</b> careless · <b>${Math.round((lost.concept / L) * 100)}%</b> didn’t know · <b>${Math.round((lost.time / L) * 100)}%</b> ran out of time</div>` : ''}`;
}
function paperCard(p) {
  const pc = pPct(p),
    t = pType(p);
  const over = p.taken && p.allowed && +p.taken > +p.allowed;
  return `<div class="card subj" style="--c:${scol(p.subj)}"><div class="row"><span class="pill">${esc(ptName(t))}</span><span class="pill">${esc(sname(p.subj))}</span>${p.date ? `<span class="b">${fD(p.date)}</span>` : ''}<span class="sp"></span>${sel(
    'st',
    [
      ['todo', 'Not attempted'],
      ['done', 'Done, not marked'],
      ['marked', 'Marked'],
    ],
    p.status,
    `data-ch="paper" data-id="${p.id}" data-f="status" style="width:auto"`,
  )}<button class="btn sm ghost" data-act="paperDel" data-id="${p.id}" title="Delete paper" aria-label="Delete paper">✕</button></div>
 <h3 style="margin:8px 0 4px">${esc(p.title)}</h3>${p.ch ? `<div class="small mute">${esc(chTitle(p.subj, p.ch))}</div>` : ''}<div class="row">${(p.links || []).map(l => (safeUrl(l.url) ? `<a class="btn sm" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>` : '')).join('')}</div>
 <div class="row" style="margin-top:8px;align-items:flex-end"><label class="f" style="width:90px"><span>Score</span><input type="number" value="${p.score ?? ''}" data-ch="paper" data-id="${p.id}" data-f="score" inputmode="decimal"></label><label class="f" style="width:90px"><span>Out of</span><input type="number" value="${p.marks ?? ''}" data-ch="paper" data-id="${p.id}" data-f="marks" inputmode="decimal"></label>
 <label class="f" style="width:110px"><span>Took (min)</span><input type="number" value="${p.taken ?? ''}" data-ch="paper" data-id="${p.id}" data-f="taken" inputmode="numeric"></label><label class="f" style="width:110px"><span>Allowed (min)</span><input type="number" value="${p.allowed ?? ''}" data-ch="paper" data-id="${p.id}" data-f="allowed" inputmode="numeric"></label>
 ${pc != null ? `<div class="kpi" style="margin-left:8px">${Math.round(pc)}%</div><span class="small mute">${grade(pc)}</span>` : ''}${over ? `<span class="small warnc">${+p.taken - +p.allowed} min over time</span>` : ''}</div>
 <details style="margin-top:8px"${p.lostC || p.lostK || p.lostT || p.note ? ' open' : ''}><summary class="small b">Where the marks went, notes</summary>
 <div class="row" style="margin-top:6px"><label class="f" style="width:120px"><span>Careless</span><input type="number" value="${p.lostC ?? ''}" data-ch="paper" data-id="${p.id}" data-f="lostC"></label><label class="f" style="width:120px"><span>Didn’t know</span><input type="number" value="${p.lostK ?? ''}" data-ch="paper" data-id="${p.id}" data-f="lostK"></label><label class="f" style="width:120px"><span>Ran out of time</span><input type="number" value="${p.lostT ?? ''}" data-ch="paper" data-id="${p.id}" data-f="lostT"></label></div>
 <label class="f" style="margin-top:8px"><span>Notes (questions to redo, what went wrong)</span><textarea data-ch="paper" data-id="${p.id}" data-f="note">${esc(p.note || '')}</textarea></label>
 <div class="row" style="margin-top:6px"><button class="btn sm" data-act="paperRedo" data-id="${p.id}">Redo wrong questions in a week</button><a class="btn sm ghost" href="#study" data-act="tab" data-g="study" data-k="errors">Log a mistake</a></div></details></div>`;
}
STUDY.papers = () => {
  const all = S.study.papers;
  const head = `<div class="card" style="margin-bottom:16px"><h2>Scores and targets</h2><div class="list">${paperSummary() || '<span class="mute">Add subjects first.</span>'}</div>${typeStats()}<p class="small mute">Grades use rough cut-offs (A 70%, B 60%, C 55%, D 50%, E 45%). Real boundaries vary by school and paper, so treat them as a guide.</p></div>`;
  const list = all.filter(
    p =>
      (pf.type === 'all' || pType(p) === pf.type) &&
      (pf.subj === 'all' || p.subj === pf.subj) &&
      (pf.show === 'all' || (pf.show === 'todo' ? p.status !== 'marked' : p.status === 'marked')),
  );
  const todo = list
      .filter(p => p.status !== 'marked')
      .sort((a, b) => (a.date || '9').localeCompare(b.date || '9')),
    done = list
      .filter(p => p.status === 'marked')
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const cnt = t => all.filter(p => pType(p) === t).length;
  const at = (k, v) => `data-act="pFilt" data-k="${k}" data-v="${v}"`;
  const fb = (k, v, l) => chip(pf[k] === v, at(k, v), l);
  const ch = S.study.subjects[0];
  return `${head}${topicalCard()}
 <div class="seg" style="margin-bottom:10px">${[['all', 'All'], ['todo', 'To do'], ['marked', 'Marked']].map(([v, l]) => `<button class="${pf.show === v ? 'on' : ''}" aria-pressed="${pf.show === v}" ${at('show', v)}>${l}</button>`).join('')}</div>
 <div class="chips" style="margin-bottom:10px">${fb('type', 'all', 'All types')}${PTYPES.filter(
   t => cnt(t[0]) || t[0] === 'topical' || t[0] === 'yearly' || t[0] === 'promo',
 )
   .map(t => fb('type', t[0], t[1] + (cnt(t[0]) ? ` <span class="mute">${cnt(t[0])}</span>` : '')))
   .join('')}</div>
 <div class="chips" style="margin-bottom:16px">${fb('subj', 'all', 'All subjects')}${S.study.subjects.map(s => subjChip(pf.subj === s.id, at('subj', s.id), s)).join('')}</div>
 <form class="card grid" data-form="paperAdd" style="gap:8px;margin-bottom:16px"><h2>Add a paper</h2><div class="fg">${sel('type', PTYPES, pf.type !== 'all' ? pf.type : 'topical')}${sel('subj', subjOpts(), pf.subj !== 'all' ? pf.subj : ch && ch.id)}<input name="ch" type="number" min="1" placeholder="Chapter no. (topical)"><input type="date" name="date" value="${today()}"><input name="title" placeholder="e.g. TYS 2019 P2 Q3, or RI 2023 Promo P1" required><input name="url" placeholder="https:// link (optional)" type="url"><input name="marks" placeholder="Total marks" type="number"><input name="allowed" placeholder="Time allowed (min)" type="number"></div><button class="btn sm pri">Add paper</button></form>
 <div class="grid">${todo.length ? `<h3 style="margin:0">To do (${todo.length})</h3>` : ''}${todo.map(paperCard).join('')}${done.length ? `<h3 style="margin:8px 0 0">Marked (${done.length})</h3>` : ''}${done.map(paperCard).join('')}${!list.length ? '<div class="mute">No papers match these filters.</div>' : ''}</div>`;
};
ACT.pFilt = ds => {
  pf[ds.k] = ds.v;
  pfSave();
  render();
};
ACT.paperDel = ds => {
  const p = S.study.papers.find(x => x.id === ds.id);
  if (!p) return;
  keepCopy('study', S.study, 'before deleting ' + p.title);
  S.study.papers = S.study.papers.filter(x => x.id !== ds.id);
  save('study');
  toast('Paper deleted. Settings → Undo and history can bring it back');
};
ACT.paperRedo = ds => {
  const p = S.study.papers.find(x => x.id === ds.id);
  if (!p) return;
  S.misc.todos.push({
    id: 'td' + uid(),
    text: `Redo wrong questions: ${p.title}`,
    due: addDays(today(), 7),
    subj: p.subj,
    done: false,
  });
  save('misc');
  toast('Added to your to-dos for next week');
};
FORM.paperAdd = o => {
  if (!o.title) return;
  S.study.papers.push({
    id: 'p' + uid(),
    type: o.type || 'topical',
    subj: o.subj,
    ch: o.ch ? +o.ch : null,
    title: o.title,
    date: o.date || '',
    links: o.url && safeUrl(o.url) ? [{ label: 'Paper', url: o.url }] : [],
    marks: num(o.marks),
    allowed: num(o.allowed),
    score: null,
    status: 'todo',
    note: '',
  });
  save('study');
  toast('Paper added');
};
CHG.paper = el => {
  const p = S.study.papers.find(x => x.id === el.dataset.id);
  if (!p) return;
  const f = el.dataset.f;
  p[f] = ['score', 'marks', 'taken', 'allowed', 'lostC', 'lostK', 'lostT'].includes(f)
    ? num(el.value)
    : el.value;
  if (f === 'score' && p.score != null && p.status !== 'marked') {
    p.status = 'marked';
    save('study');
    return;
  }
  save('study', ['note', 'lostC', 'lostK', 'lostT'].includes(f));
};
// Papers: link straight into logging a mistake for that paper; corrected state for the paper workflow
{
  const _pc = paperCard;
  paperCard = p =>
    _pc(p).replace(
      '<a class="btn sm ghost" href="#study" data-act="tab" data-g="study" data-k="errors">Log a mistake</a>',
      `<button class="btn sm ghost" data-act="errNew" data-p="${p.id}">Log a mistake from this paper</button>${(() => {
        const es = S.study.errors.filter(e => e.paper === p.id);
        return es.length
          ? `<span class="small mute">${es.length} mistake${es.length > 1 ? 's' : ''} logged · ${es.filter(errOpen).length} unresolved</span>`
          : '';
      })()}`,
    );
}
