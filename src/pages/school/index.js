// School page: the frame, its tabs and the homework form.

// ---------- actions ----------
FORM.hwAdd = o => {
  if (!o.title) return;
  hwAll().push({
    id: 'h' + uid(),
    kind: o.kind || 'hw',
    subj: o.subj || '',
    ch: o.ch || '',
    title: o.title.trim(),
    due: o.due || '',
    est: +o.est || (o.kind === 'test' ? 0 : 30),
    spent: 0,
    status: 'todo',
    note: o.note || '',
  });
  closeModal();
  save('study');
  toast(
    o.kind === 'test'
      ? 'Assessment added: its subject gets more time as the date nears'
      : 'Homework added to your study queue',
  );
};
ACT.hwSet = ds => {
  const h = hwAll().find(x => x.id === ds.id);
  if (!h) return;
  h.status = ds.v;
  if (ds.v === 'done') h.done = today();
  else delete h.done;
  closeModal();
  save('study');
};
ACT.hwDel = ds => {
  const i = hwAll().findIndex(x => x.id === ds.id);
  if (i < 0) return;
  const h = hwAll()[i];
  keepCopy && keepCopy('study', S.study, 'before deleting ' + h.title);
  hwAll().splice(i, 1);
  save('study');
  toast('Deleted. A copy is in History');
};
// ---------- views ----------
function hwForm(kind) {
  return `<form class="grid" data-form="hwAdd" style="gap:8px"><input type="hidden" name="kind" value="${kind}"><input name="title" required placeholder="${kind === 'test' ? 'e.g. Chem class test: Ch 4–6' : 'e.g. Maths tutorial 5 Q1–8'}">
 <div class="fg">${sel('subj', subjOpts([['', 'No subject']]), '')}<input name="ch" placeholder="Chapter (optional)" inputmode="numeric"><label class="small">${kind === 'test' ? 'Date' : 'Due'} <input type="date" name="due" required></label>${kind === 'test' ? '' : '<label class="small">Minutes needed <input name="est" type="number" min="5" step="5" value="30"></label>'}</div>
 <button class="btn sm pri">Save</button></form>`;
}
function hwRow(h) {
  const t = today();
  const dd = h.due ? diffDays(t, h.due) : null;
  const late = h.status !== 'done' && dd != null && dd < 0;
  return `<div><div class="row"><span class="dot" style="background:${h.subj ? scol(h.subj) : 'var(--other)'}"></span><span style="flex:1"><b>${esc(h.title)}</b> <span class="small mute">${h.kind === 'test' ? 'Test · ' : ''}${h.subj ? esc(sname(h.subj)) : ''}${h.ch ? ' Ch ' + esc(h.ch) : ''}</span></span>
 <span class="small num ${late ? 'badc' : ''}">${h.due ? (h.status === 'done' ? 'done' : dd === 0 ? 'today' : dd === 1 ? 'tomorrow' : dd < 0 ? `${-dd}d late` : fD(h.due)) : ''}</span>
 ${h.status === 'done' ? `<button class="btn sm ghost" data-act="hwSet" data-id="${h.id}" data-v="todo">Reopen</button>` : `<button class="btn sm" data-act="hwSet" data-id="${h.id}" data-v="done">Done</button>`}<button class="btn sm ghost danger" data-act="hwDel" data-id="${h.id}" aria-label="Delete">✕</button></div>
 ${
   h.kind !== 'test' && h.status !== 'done'
     ? `<div class="small mute">${fM(hwLeft(h))} left${+h.spent ? ` · ${fM(+h.spent)} spent` : ''}${
         slotsFor('hw:' + h.id).length
           ? ' · planned ' +
             slotsFor('hw:' + h.id)
               .map(s => fD(s.d) + ' ' + fT(s.start))
               .slice(0, 2)
               .join(', ')
           : ''
       }</div>`
     : ''
 }</div>`;
}
tabs.school = tabs.school || 'week';
VIEWS.school = () => {
  const g = tabs.school;
  const head =
    top('School', 'Timetable, homework, tests and term dates') +
    `<div class="tabs">${tab('school', 'week', 'This week')}${tab('school', 'hw', 'Homework & tests')}${tab('school', 'tt', 'Timetable')}${tab('school', 'dates', 'Term dates & changes')}</div>`;
  return (
    head + ({ week: schoolWeek, hw: schoolHw, tt: schoolTT, dates: schoolDates }[g] || schoolWeek)()
  );
};
let hwF = 'open';
