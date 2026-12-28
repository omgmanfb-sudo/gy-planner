// Revision › Mistakes tab: the mistake log and its review schedule.

const INTV = [1, 3, 7, 14, 30];
STUDY.errors = () => {
  const t = today();
  const es = S.study.errors.slice().sort((a, b) => (a.next || '').localeCompare(b.next || ''));
  const due = es.filter(e => !e.done && e.next <= t);
  return `<div class="grid g2"><div class="card" style="align-self:start"><h2>Re-test today (${due.length})</h2><p class="small mute" style="margin-top:0">Spaced re-tests at 1, 3, 7, 14 and 30 days. Get it right five times and it retires.</p>
 <div class="list">${due.map(e => `<div><div class="row"><span class="dot" style="background:${scol(e.subj)}"></span><b style="flex:1">${esc(sname(e.subj))}${e.ch ? ' Ch ' + esc(e.ch) : ''}: ${esc(e.topic)}</b></div><div class="small">${esc(e.mistake)}</div>${e.fix ? `<div class="small mute">Fix: ${esc(e.fix)}</div>` : ''}<div class="row" style="margin-top:6px"><button class="btn sm" data-act="errRes" data-id="${e.id}" data-v="1">Got it</button><button class="btn sm" data-act="errRes" data-id="${e.id}" data-v="0">Missed it</button></div></div>`).join('') || '<div class="mute">Nothing due.</div>'}</div></div>
 <div class="grid" style="align-content:start"><form class="card grid" data-form="errAdd" style="gap:8px"><h2>Log a mistake</h2><div class="fg">${sel('subj', subjOpts(), 'chem')}<input name="ch" placeholder="Chapter no." inputmode="numeric"></div><input name="topic" placeholder="Topic or question, e.g. 2019 P2 Q3" required><textarea name="mistake" placeholder="What went wrong" required></textarea><input name="fix" placeholder="The right method, in one line"><button class="btn sm pri">Save</button></form>
 <div class="card"><h2>All mistakes (${es.length})</h2><div class="list">${es.map(e => `<div class="row"><span class="dot" style="background:${scol(e.subj)}"></span><span style="flex:1">${esc(e.topic)} <span class="small mute">· ${e.done ? 'retired' : 'next ' + fD(e.next)}</span></span><button class="btn sm ghost danger" data-act="errDel" data-id="${e.id}" aria-label="Delete">✕</button></div>`).join('') || '<div class="mute">None yet. Add them as you mark TYS and papers.</div>'}</div></div></div></div>`;
};
ACT.errRes = ds => {
  const e = S.study.errors.find(x => x.id === ds.id);
  if (!e) return;
  if (ds.v === '1') {
    e.stage = (e.stage || 0) + 1;
    if (e.stage >= INTV.length) e.done = true;
    else e.next = addDays(today(), INTV[e.stage]);
  } else {
    e.stage = 0;
    e.next = addDays(today(), 1);
  }
  save('study');
};
ACT.errDel = ds => {
  keepCopy('study', S.study, 'before deleting a mistake');
  S.study.errors = S.study.errors.filter(x => x.id !== ds.id);
  save('study');
};
FORM.errAdd = o => {
  S.study.errors.push({
    id: 'x' + uid(),
    date: today(),
    subj: o.subj,
    ch: o.ch,
    topic: o.topic,
    mistake: o.mistake,
    fix: o.fix,
    stage: 0,
    next: addDays(today(), 1),
    done: false,
  });
  save('study');
  toast('Saved. First re-test tomorrow');
};
// ---------- Mistakes: linked to chapter, paper and skill, with a follow-up and a corrected state ----------
let mf = (() => {
  try {
    return JSON.parse(localStorage.getItem('gyplanner:mf')) || {};
  } catch (e) {
    return {};
  }
})();
mf = Object.assign({ subj: 'all', state: 'open', q: '' }, mf);
function errForm(pre = {}) {
  const papers = S.study.papers
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 40);
  return `<form class="grid" data-form="errAdd" style="gap:8px"><div class="fg">${sel('subj', subjOpts(), pre.subj || 'chem')}<input name="ch" placeholder="Chapter no." inputmode="numeric" value="${esc(pre.ch || '')}">${sel('paper', [['', 'Not from a paper']].concat(papers.map(p => [p.id, (p.title || '').slice(0, 50)])), pre.paper || '')}</div>
 <input name="topic" placeholder="Question or topic, e.g. 2019 P2 Q3" required value="${esc(pre.topic || '')}"><textarea name="mistake" placeholder="What went wrong" required></textarea><input name="fix" placeholder="The right method, in one line">
 <div class="fg">${sel('skill', [['', 'Type of mistake']].concat(SKILLS), '')}${sel('follow', [['', 'Follow-up']].concat(FOLLOW), 'redo')}</div><button class="btn sm pri">Save</button></form>`;
}
ACT.errNew = ds => {
  const p = ds.p && S.study.papers.find(x => x.id === ds.p);
  openModal(
    `<h2>Log a mistake</h2>${errForm({ subj: ds.s || p?.subj, ch: ds.n || p?.ch, paper: p?.id, topic: p ? p.title + ' Q' : '' })}`,
  );
};
FORM.errAdd = o => {
  if (!o.topic || !o.mistake) return;
  S.study.errors.push({
    id: 'x' + uid(),
    date: today(),
    subj: o.subj,
    ch: o.ch,
    paper: o.paper || '',
    skill: o.skill || '',
    follow: o.follow || '',
    topic: o.topic,
    mistake: o.mistake,
    fix: o.fix,
    stage: 0,
    next: addDays(today(), 1),
    done: false,
    corrected: false,
    tries: [],
  });
  closeModal();
  save('study');
  toast('Saved. First re-test tomorrow');
};
ACT.errRes = ds => {
  const e = S.study.errors.find(x => x.id === ds.id);
  if (!e) return;
  e.tries = e.tries || [];
  e.tries.push({ d: today(), ok: ds.v === '1' });
  if (ds.v === '1') {
    if (e.date && e.date < today()) e.corrected = true;
    e.stage = (e.stage || 0) + 1;
    if (e.stage >= INTV.length) e.done = true;
    else e.next = addDays(today(), INTV[e.stage]);
  } else {
    e.stage = 0;
    e.corrected = false;
    e.next = addDays(today(), 1);
  }
  save('study');
};
ACT.mFilt = ds => {
  mf[ds.k] = ds.v;
  localStorage.setItem('gyplanner:mf', JSON.stringify(mf));
  render();
};
CHG.mSearch = el => {
  mf.q = el.value;
  localStorage.setItem('gyplanner:mf', JSON.stringify(mf));
  render();
  const i = document.querySelector('[data-ch=mSearch]');
  if (i) {
    i.focus();
    i.setSelectionRange(i.value.length, i.value.length);
  }
};
STUDY.errors = () => {
  const t = today();
  const all = S.study.errors;
  const due = all
    .filter(e => !e.done && e.next <= t)
    .sort((a, b) => (a.next || '').localeCompare(b.next || ''));
  const q = (mf.q || '').toLowerCase();
  const list = all
    .filter(
      e =>
        (mf.subj === 'all' || e.subj === mf.subj) &&
        (mf.state === 'all' || errState(e) === mf.state) &&
        (!q || [e.topic, e.mistake, e.fix].join(' ').toLowerCase().includes(q)),
    )
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const by = {};
  for (const e of all.filter(errOpen)) if (e.skill) by[e.skill] = (by[e.skill] || 0) + 1;
  const tot = Object.values(by).reduce((a, v) => a + v, 0);
  const fb = (k, v, l) =>
    `<button class="${mf[k] === v ? 'on' : ''}" aria-pressed="${mf[k] === v}" data-act="mFilt" data-k="${k}" data-v="${v}">${l}</button>`;
  const pName = id => {
    const p = S.study.papers.find(x => x.id === id);
    return p ? p.title : '';
  };
  return `<div class="grid g2"><div class="grid" style="align-content:start"><div class="card"><h2>Re-test today (${due.length})</h2><p class="small mute" style="margin-top:0">Re-tests at 1, 3, 7, 14 and 30 days. A mistake counts as corrected only when you get it right on a later day, and retires after five correct re-tests.</p>
 <div class="list">${due.map(e => `<div><div class="row"><span class="dot" style="background:${scol(e.subj)}"></span><b style="flex:1">${esc(sname(e.subj))}${e.ch ? ' Ch ' + esc(e.ch) : ''}: ${esc(e.topic)}</b>${e.follow ? `<span class="pill">${esc((FOLLOW.find(f => f[0] === e.follow) || [, ''])[1])}</span>` : ''}</div><div class="small">${esc(e.mistake)}</div>${e.fix ? `<div class="small mute">Fix: ${esc(e.fix)}</div>` : ''}<div class="row" style="margin-top:6px"><button class="btn sm" data-act="errRes" data-id="${e.id}" data-v="1">Got it right</button><button class="btn sm" data-act="errRes" data-id="${e.id}" data-v="0">Still wrong</button></div></div>`).join('') || '<div class="mute">Nothing due.</div>'}</div></div>
 ${
   tot
     ? `<div class="card"><h2>What kind of mistakes</h2>${SKILLS.filter(([k]) => by[k])
         .map(
           ([k, l]) =>
             `<div class="row small"><span style="width:150px">${l}</span><div style="flex:1">${bar((by[k] / tot) * 100, 'var(--warn)')}</div><span class="num">${by[k]}</span></div>`,
         )
         .join(
           '',
         )}<p class="small mute">Unresolved mistakes only. Each type needs a different fix: concept gaps need the lecture again; careless slips need a checking routine; time needs timed practice.</p></div>`
     : ''
 }
 <div class="card"><h2>Log a mistake</h2>${errForm()}</div></div>
 <div class="card" style="align-self:start"><h2>All mistakes (${all.length})</h2><input data-ch="mSearch" placeholder="Search mistakes" value="${esc(mf.q || '')}" aria-label="Search mistakes" style="margin-bottom:8px">
 <div class="seg" style="width:100%;margin-bottom:10px">${fb('state', 'open', 'Unresolved')}${fb('state', 'corrected', 'Corrected')}${fb('state', 'retired', 'Retired')}${fb('state', 'all', 'All')}</div>
 <div class="chips" style="margin-bottom:10px">${chip(mf.subj === 'all', 'data-act="mFilt" data-k="subj" data-v="all"', 'All subjects')}${S.study.subjects.map(s => subjChip(mf.subj === s.id, `data-act="mFilt" data-k="subj" data-v="${s.id}"`, s)).join('')}</div>
 <div class="list">${list.map(e => `<div><div class="row"><span class="dot" style="background:${scol(e.subj)}"></span><span style="flex:1"><b>${esc(e.topic)}</b> <span class="small mute">· ${esc(sname(e.subj))}${e.ch ? ' Ch ' + esc(e.ch) : ''}${e.skill ? ' · ' + esc(skName(e.skill)) : ''}${e.paper && pName(e.paper) ? ' · ' + esc(pName(e.paper)) : ''}</span></span><span class="pill">${errState(e)}</span><button class="btn sm ghost danger" data-act="errDel" data-id="${e.id}" aria-label="Delete mistake">✕</button></div><div class="small">${esc(e.mistake)}</div>${e.tries && e.tries.length ? `<div class="small mute">Re-tests: ${e.tries.map(x => (x.ok ? '✓' : '✗')).join(' ')}</div>` : ''}</div>`).join('') || '<div class="mute">No mistakes match.</div>'}</div></div></div>`;
};
