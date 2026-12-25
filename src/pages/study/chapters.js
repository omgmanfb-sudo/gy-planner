// Revision › Chapters tab: every chapter with lecture, worksheet and TYS status.

let chFilter = localStorage.getItem('gyplanner:chf') || 'all';
const chDone = c => ['lec', 'ws'].every(k => c[k].s === 'done' || c[k].s === 'check');
STUDY.chapters =
  () => `<div class="grid"><div class="row"><span class="small mute">Show</span><button class="btn sm ${chFilter === 'all' ? 'hi' : ''}" data-act="chFilt" data-v="all">All chapters</button><button class="btn sm ${chFilter === 'open' ? 'hi' : ''}" data-act="chFilt" data-v="open">Lectures or worksheet left</button><button class="btn sm ${chFilter === 'weak' ? 'hi' : ''}" data-act="chFilt" data-v="weak">Low confidence (1–3)</button></div>${S.study.subjects
    .map(s => {
      const n = s.chapters.length,
        ld = s.chapters.filter(c => c.lec.s === 'done' || c.lec.s === 'check').length,
        wd = s.chapters.filter(c => c.ws.s === 'done' || c.ws.s === 'check').length,
        td = s.chapters.filter(c => c.tys.s === 'done' || c.tys.s === 'check').length;
      return `<div class="card subj" style="--c:${s.color}"><div class="row" style="margin-bottom:8px"><h2 style="margin:0">${esc(s.name)} <span class="mute small">${esc(s.code)}</span></h2><span class="sp"></span>${s.low ? '<span class="pill">Lowest priority</span>' : ''}<button class="btn sm" data-act="chAdd" data-s="${s.id}">+ Chapter</button><button class="btn sm" data-act="subjEdit" data-s="${s.id}" aria-label="Edit ${esc(s.name)}">Edit</button></div>
 <div class="grid g3" style="margin-bottom:10px"><div><div class="small mute">Lectures ${ld}/${n}</div>${bar((ld / n) * 100, s.color)}</div><div><div class="small mute">Worksheets ${wd}/${n}</div>${bar((wd / n) * 100, s.color)}</div><div><div class="small mute">TYS ${td}/${n}</div>${bar((td / n) * 100, s.color)}</div></div>
 ${n ? '' : '<p class="small mute">No chapters yet. Press Edit to paste a whole list, or + Chapter to add one.</p>'}<div class="scroll"${n ? '' : ' hidden'}><table class="stack"><thead><tr><th>Chapter</th><th>Lectures</th><th>Worksheet</th><th>TYS</th><th>Confidence</th></tr></thead><tbody>${s.chapters
   .filter(c =>
     chFilter === 'open' ? !chDone(c) : chFilter === 'weak' ? c.conf > 0 && c.conf <= 3 : true,
   )
   .map(
     c => `<tr>
 <td><b>Ch ${c.n}</b> <input class="plain" value="${esc(c.title)}" data-ch="chTitle" data-s="${s.id}" data-n="${c.n}" aria-label="Chapter title"><span class="chtools"><button class="btn sm ghost" title="Move up" aria-label="Move up" data-act="chMove" data-s="${s.id}" data-n="${c.n}" data-d="-1">↑</button><button class="btn sm ghost" title="Move down" aria-label="Move down" data-act="chMove" data-s="${s.id}" data-n="${c.n}" data-d="1">↓</button><button class="btn sm ghost" title="Remove chapter" aria-label="Remove chapter" data-act="chDelAsk" data-s="${s.id}" data-n="${c.n}">✕</button></span>${c.lec.s === 'prog' && c.lec.t ? `<div class="small mute">p. ${c.lec.d || 0}/${c.lec.t}</div>` : ''}</td>
 <td>${stSel(s, c, 'lec')}</td><td>${stSel(s, c, 'ws')}${c.ws.t ? `<div class="small mute">${c.ws.d || 0}/${c.ws.t} questions</div>` : ''}</td><td>${stSel(s, c, 'tys')}</td>
 <td>${sel(
   'conf',
   [
     ['0', '—'],
     ['1', '1 lost'],
     ['2', '2'],
     ['3', '3 shaky'],
     ['4', '4'],
     ['5', '5 could teach'],
   ],
   c.conf,
   `data-ch="chConf" data-s="${s.id}" data-n="${c.n}" style="min-height:36px;padding:5px 8px;font-size:14px"`,
 )}</td></tr>`,
   )
   .join('')}</tbody></table></div></div>`;
    })
    .join('')}
 <div class="card flat small">"Done? Please confirm" marks chapters your old planner assumed were finished but you haven't confirmed. Confirm them in Leftovers so free slots go to TYS instead.</div></div>`;
ACT.chAdd = ds => {
  const s = subj(ds.s);
  s.chapters.push(newChapter(s.chapters.length + 1, 'New chapter'));
  save('study');
  toast('Chapter added at the end — rename it on the Revision page');
};
ACT.chDelAsk = ds => {
  const sub = subj(ds.s),
    c = chap(ds.s, ds.n);
  if (!c) return;
  const logs = S.study.sessions.filter(x => x.subj === sub.id && x.ch == c.n).length;
  openModal(
    `<h2>Remove Ch ${c.n} ${esc(c.title)}?</h2><p class="small">This removes the chapter from ${esc(sub.name)} and renumbers the chapters after it.${logs ? ` Its ${logs} logged sitting${logs > 1 ? 's stay' : ' stays'} in your timings, without a chapter.` : ''} Export a backup first if you're unsure.</p><div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" style="background:var(--bad);border-color:var(--bad)" data-act="chDel" data-s="${sub.id}" data-n="${c.n}">Remove chapter</button></div>`,
  );
};
ACT.chDel = ds => {
  const sub = subj(ds.s);
  chRenum(
    sub,
    sub.chapters.filter(c => c.n != ds.n),
  );
  closeModal();
  toast('Chapter removed');
};
ACT.chMove = ds => {
  const sub = subj(ds.s);
  const a = sub.chapters.slice();
  const i = a.findIndex(c => c.n == ds.n),
    j = i + +ds.d;
  if (i < 0 || j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]];
  chRenum(sub, a);
};
ACT.chFilt = ds => {
  chFilter = ds.v;
  localStorage.setItem('gyplanner:chf', ds.v);
  render();
};
CHG.chTitle = el => {
  chap(el.dataset.s, el.dataset.n).title = el.value;
  save('study', 1);
};
CHG.chConf = el => {
  chap(el.dataset.s, el.dataset.n).conf = +el.value;
  save('study', 1);
};

// Revision: subject bar
let chSubj = localStorage.getItem('gyplanner:chs') || 'all';
const _chapters = STUDY.chapters;
STUDY.chapters = () => {
  const all = S.study.subjects;
  if (chSubj !== 'all' && !all.some(s => s.id === chSubj)) chSubj = 'all';
  const bar = `<div class="row subjbar" style="gap:6px;margin-bottom:12px"><button class="btn sm ${chSubj === 'all' ? 'hi' : ''}" data-act="chSubj" data-v="all">All subjects</button>${all
    .map(s => {
      const left = s.chapters.filter(c => !chDone(c)).length;
      return `<button class="btn sm ${chSubj === s.id ? 'hi' : ''}" data-act="chSubj" data-v="${s.id}"><span class="dot" style="background:${s.color}"></span>${esc(s.name.replace(/^H[12]\s+/, ''))}${left ? ` <span class="small mute">${left}</span>` : ''}</button>`;
    })
    .join('')}<button class="btn sm" data-act="subjNew">+ Subject</button></div>`;
  if (chSubj === 'all') return bar + _chapters();
  S.study.subjects = all.filter(s => s.id === chSubj);
  try {
    return bar + _chapters();
  } finally {
    S.study.subjects = all;
  }
};
// Makes the tab show one subject, with all its chapters.
function showSubject(id) {
  chSubj = id;
  localStorage.setItem('gyplanner:chs', id);
  if (chFilter !== 'all') ACT.chFilt({ v: 'all' });
}
ACT.chSubj = ds => {
  chSubj = ds.v;
  localStorage.setItem('gyplanner:chs', ds.v);
  render();
  scrollTo(0, 0);
};
function chTitle(subj, n) {
  const s = subj && S.study.subjects.find(x => x.id === subj);
  const c = s && s.chapters.find(c => +c.n === +n);
  return c ? `Ch ${c.n} ${c.title}` : n ? `Ch ${n}` : '';
}
// Chapters table: an evidence button on each chapter
{
  const _ch = STUDY.chapters;
  STUDY.chapters = () =>
    _ch().replace(
      /<span class="chtools">(<button[^>]*data-act="chMove"[^>]*data-s="([^"]+)" data-n="([^"]+)")/g,
      (m, b, s, n) =>
        `<span class="chtools"><button class="btn sm ghost" data-act="chPanel" data-s="${s}" data-n="${n}" title="Evidence" aria-label="Chapter evidence">ⓘ</button>${b}`,
    );
}
