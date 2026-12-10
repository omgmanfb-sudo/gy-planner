// Quick add: one sheet to add a to-do, event, session, paper, mistake or trade.

ACT.quickAdd = () =>
  openModal(`<h2>Quick add</h2><div class="grid" style="gap:14px">
 <form data-form="qa" class="grid" style="gap:8px"><input type="hidden" name="t" value="todo"><label class="f"><span>To-do</span><input name="text" placeholder="e.g. Buy calculator batteries" required></label><div class="row"><input type="date" name="due" style="flex:1"><button class="btn sm pri">Add to-do</button></div></form>
 <form data-form="qa" class="grid" style="gap:8px"><input type="hidden" name="t" value="left"><label class="f"><span>Study leftover</span><input name="text" placeholder="e.g. Redo Maths Ch 4 Q7" required></label><button class="btn sm">Add leftover</button></form>
 <form data-form="qa" class="grid" style="gap:8px"><input type="hidden" name="t" value="event"><label class="f"><span>Event</span><input name="text" placeholder="e.g. Tuition, outing, appointment" required></label><div class="row"><input type="date" name="due" value="${today()}" style="flex:1"><input type="time" name="time" style="flex:1" required><button class="btn sm">Add event</button></div></form>
 <div class="row"><a class="btn sm" href="#gp" data-act="modalClose">Log GP article</a><a class="btn sm" href="#study" data-act="qaErr">Log a mistake</a><button class="btn sm" data-act="logNew">Log a study sitting</button><button class="btn sm" data-act="tradeNew">Log a trade</button></div></div>`);
ACT.qaErr = () => {
  tabs.study = 'errors';
  closeModal();
  if (route() === 'study') render();
};
FORM.qa = o => {
  if (o.t === 'todo')
    (S.misc.todos.push({ id: 'td' + uid(), text: o.text, due: o.due || '', done: false }),
      save('misc'));
  else if (o.t === 'left')
    (S.misc.leftovers.push({ id: 'l' + uid(), text: o.text, date: today(), done: false }),
      save('misc'));
  else
    (S.sched.events.push({
      id: 'e' + uid(),
      date: o.due || today(),
      start: o.time,
      end: o.time,
      title: o.text,
      kind: 'other',
    }),
      save('sched'));
  closeModal();
  toast('Added');
};
// --- Quick add: one sheet for to-dos, homework, tests, events, mistakes, paper scores and leftovers ---
let qaKind = (() => {
  try {
    return localStorage.getItem('gyplanner:qa') || 'todo';
  } catch (e) {
    return 'todo';
  }
})();
const QA = [
  ['todo', 'To-do'],
  ['hw', 'Homework'],
  ['test', 'Test'],
  ['event', 'Event'],
  ['mistake', 'Mistake'],
  ['paper', 'Paper score'],
  ['left', 'Leftover'],
];
function qaBody(k) {
  const t = today();
  if (k === 'todo')
    return `<form data-form="qa" class="grid" style="gap:8px"><input type="hidden" name="t" value="todo"><input name="text" placeholder="e.g. Buy calculator batteries" required aria-label="To-do"><div class="row"><label class="small" style="flex:1">Due (optional) <input type="date" name="due"></label><button class="btn sm pri">Add to-do</button></div></form>`;
  if (k === 'hw') return hwForm('hw');
  if (k === 'test') return hwForm('test');
  if (k === 'event')
    return `<form data-form="qaEv" class="grid" style="gap:8px"><input name="title" placeholder="e.g. Tuition, dentist, outing" required aria-label="Event"><div class="fg"><label class="small">Date <input type="date" name="date" value="${t}" required></label><label class="small">Start <input type="time" name="start" required></label><label class="small">End <input type="time" name="end"></label></div>
  <label class="small">How it affects your day ${sel('effect', Object.entries(EFFECTS), 'block')}</label><button class="btn sm pri">Add event</button></form>`;
  if (k === 'mistake') return errForm();
  if (k === 'paper')
    return `<form data-form="qaPaper" class="grid" style="gap:8px"><input name="title" placeholder="e.g. 2021 Paper 1 or Topical: Kinematics" required aria-label="Paper"><div class="fg">${sel('subj', subjOpts(), S.study.subjects[0]?.id)}${sel(
      'type',
      [
        ['topical', 'Topical TYS'],
        ['yearly', 'Yearly TYS'],
        ['promo', 'Promo paper'],
        ['other', 'Other'],
      ],
      'topical',
    )}<input name="ch" placeholder="Chapter (topical)" inputmode="numeric"></div>
  <div class="fg"><label class="small">Score <input name="score" type="number" step="0.5" min="0" required></label><label class="small">Out of <input name="marks" type="number" min="1" required></label><label class="small">Date <input type="date" name="date" value="${t}"></label><label class="small">Minutes taken <input name="taken" type="number" min="0"></label></div><button class="btn sm pri">Save score</button></form>`;
  return `<form data-form="qa" class="grid" style="gap:8px"><input type="hidden" name="t" value="left"><input name="text" placeholder="e.g. Redo Maths Ch 4 Q7" required aria-label="Leftover"><button class="btn sm pri">Add leftover</button></form>`;
}
function qaSheet() {
  return `<h2>Quick add</h2><div class="row" role="tablist" aria-label="What to add" style="gap:6px;flex-wrap:wrap;margin-bottom:12px">${QA.map(([k, l]) => `<button class="btn sm ${qaKind === k ? 'hi' : ''}" role="tab" aria-selected="${qaKind === k}" data-act="qaPick" data-k="${k}">${l}</button>`).join('')}</div>
 <div id="qabody">${qaBody(qaKind)}</div><div class="row small" style="margin-top:12px;gap:6px"><button class="btn sm ghost" data-act="logNew">Log a study sitting</button><a class="btn sm ghost" href="#gp" data-act="modalClose">Log GP article</a><button class="btn sm ghost" data-act="tradeNew">Log a paper trade</button></div>`;
}
ACT.quickAdd = () => openModal(qaSheet());
ACT.qaPick = ds => {
  qaKind = ds.k;
  try {
    localStorage.setItem('gyplanner:qa', qaKind);
  } catch (e) {}
  openModal(qaSheet());
  const f = $('#qabody input:not([type=hidden]),#qabody select');
  if (f) f.focus();
};
FORM.qaEv = o => {
  if (!o.title || !o.date || !o.start) return;
  const end = o.end && o.end !== o.start ? o.end : o.start;
  S.sched.events.push({
    id: 'e' + uid(),
    date: o.date,
    start: o.start,
    end,
    title: o.title,
    kind: 'other',
    effect: end === o.start ? 'none' : o.effect || 'block',
  });
  closeModal();
  save('sched');
  toast(end === o.start ? 'Event added' : 'Event added: your blocks around it are adjusted');
};
FORM.qaPaper = o => {
  const sc = +o.score,
    mk = +o.marks;
  if (!o.title || !(mk > 0) || !(sc >= 0)) return toast('Add a score and the total marks');
  if (sc > mk) return toast('The score is higher than the total');
  S.study.papers.push({
    id: 'p' + uid(),
    subj: o.subj,
    type: o.type || 'topical',
    title: o.title,
    ch: o.ch ? +o.ch : null,
    date: o.date || today(),
    score: sc,
    marks: mk,
    taken: o.taken ? +o.taken : null,
    allowed: null,
    links: [],
    status: 'done',
    note: '',
  });
  closeModal();
  save('study');
  toast(`Saved: ${Math.round((sc / mk) * 100)}%`);
};
