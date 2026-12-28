// Driving page: lessons, checklist, mock tests and practical skills.

// ---------- Driving ----------
VIEWS.driving = () => {
  const D = S.misc.driving;
  const t = today();
  const dd = diffDays(t, D.date);
  const groups = [...new Set(D.checklist.map(c => c.g))];
  const done = D.checklist.filter(c => c.d).length;
  const evs = S.sched.events
    .filter(e => D.date && e.date === D.date)
    .sort((a, b) => tmin(a.start) - tmin(b.start));
  return (
    top(
      'Driving test',
      D.date
        ? `${fD(D.date, { weekday: 'long', day: 'numeric', month: 'long' })} · ${dd > 0 ? dd + ' days to go' : dd === 0 ? 'Today' : 'Done'}`
        : 'No test date set',
    ) +
    `<div class="grid g2"><div class="grid" style="align-content:start">
 <div class="card"><h2>The day</h2><div class="tt">${evs.map(e => `<div class="blk" style="--c:var(--gp)"><div class="t">${fT(e.start)}</div><div class="k"></div><div class="ttl">${esc(e.title)}</div><span></span></div>`).join('')}</div><p class="small mute">${D.date ? `Edit these on the Schedule page for ${fD(D.date)}.` : 'Set your test date in Settings to see that day here.'}</p></div>
 <div class="card"><div class="row"><h2 style="margin:0">Checklist</h2><span class="sp"></span><span class="pill">${done}/${D.checklist.length}</span></div>${groups
   .map(
     g =>
       `<h3 style="margin-top:12px">${esc(g)}</h3><div class="list">${D.checklist
         .filter(c => c.g === g)
         .map(
           c =>
             `<div class="row"><input type="checkbox" id="dc-${c.id}" data-act="dcTick" data-id="${c.id}" ${c.d ? 'checked' : ''}><label for="dc-${c.id}" style="flex:1">${esc(c.t)}</label><button class="btn sm ghost danger" data-act="dcDel" data-id="${c.id}" aria-label="Delete">✕</button></div>`,
         )
         .join('')}</div>`,
   )
   .join('')}
 <form class="row" data-form="dcAdd" style="margin-top:10px">${sel('g', groups, groups[0], 'style="width:auto"')}<input name="t" placeholder="Add an item" style="flex:1" required><button class="btn sm">Add</button></form></div></div>
 <div class="grid" style="align-content:start"><div class="card"><h2>Mock test scores</h2><p class="small mute" style="margin-top:0">Pass mark ${D.passMark}/${D.outOf}. Check this against your school's guide.</p>
 ${
   D.mocks.length
     ? hbars(
         D.mocks
           .slice(-10)
           .map(m => ({
             l: fD(m.date) + ' · ' + (m.type || ''),
             v: +m.score,
             t: D.passMark,
             c: +m.score >= D.passMark ? 'var(--ok)' : 'var(--bad)',
           })),
         D.outOf,
         v => v,
       )
     : '<div class="empty">No mocks logged yet.</div>'
 }
 <form class="row" data-form="mockAdd" style="margin-top:10px">${sel('type', ['Basic theory', 'Final theory'], 'Basic theory', 'style="flex:1"')}<input name="score" type="number" placeholder="Score" style="width:90px" required inputmode="numeric"><button class="btn sm">Add</button></form></div>
 <div class="card flat small">When you book your next test, change the date above in Settings.</div></div></div>`
  );
};
ACT.dcTick = (ds, el) => {
  const c = S.misc.driving.checklist.find(x => x.id === ds.id);
  if (c) {
    c.d = el.checked;
    save('misc');
  }
};
ACT.dcDel = ds => {
  S.misc.driving.checklist = S.misc.driving.checklist.filter(x => x.id !== ds.id);
  save('misc');
};
FORM.dcAdd = o => {
  S.misc.driving.checklist.push({ id: 'dc' + uid(), g: o.g, t: o.t, d: false });
  save('misc');
};
FORM.mockAdd = o => {
  S.misc.driving.mocks.push({ date: today(), type: o.type, score: num(o.score) });
  save('misc');
};

// ---------- 14. Driving lessons ----------
const PRACTICAL = [
  'Book practical lessons with the school',
  'Circuit: moving off & stopping smoothly',
  'Circuit: slope (hill start)',
  'Circuit: S-course and crank course',
  'Circuit: parallel and vertical parking',
  'Circuit: emergency brake',
  'Road: lane changes and mirror checks',
  'Road: junctions, turning and right of way',
  'Road: expressway and traffic light timing',
  'Mock practical test passed',
  'Book practical test',
];
const _drv = VIEWS.driving;
VIEWS.driving = () => {
  const D = S.misc.driving;
  const Ls = (D.lessons || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const hasPr = D.checklist.some(c => c.g === 'Practical');
  return (
    _drv() +
    `<div class="grid g2" style="margin-top:16px"><div class="card"><h2>Lesson log (${Ls.length})</h2><div class="list">${Ls.map(l => `<div><div class="row"><b>${fD(l.date)}</b><span class="pill">${esc(l.type)}</span>${l.rating ? `<span class="small mute">felt ${l.rating}/5</span>` : ''}<span class="sp"></span><button class="btn sm ghost danger" data-act="lessonDel" data-id="${l.id}" aria-label="Delete">✕</button></div>${l.skills ? `<div class="small">${esc(l.skills)}</div>` : ''}${l.notes ? `<div class="small mute">To work on: ${esc(l.notes)}</div>` : ''}</div>`).join('') || '<div class="mute small">No lessons logged yet.</div>'}</div>
 <form data-form="lessonAdd" class="grid" style="gap:8px;margin-top:10px"><div class="fg"><input type="date" name="date" value="${today()}">${sel('type', ['Theory class', 'Circuit lesson', 'Road lesson', 'Mock test', 'Other'], 'Circuit lesson')}${sel('rating', [['', 'How did it go?'], 1, 2, 3, 4, 5], '')}</div><input name="skills" placeholder="What you practised"><input name="notes" placeholder="What to work on next time"><button class="btn sm">Add lesson</button></form></div>
 <div class="card" style="align-self:start"><h2>After the theory tests</h2><p class="small mute" style="margin-top:0">Practical test prep, for after your final theory test.</p>${hasPr ? '<p class="small okc b">Practical checklist added above.</p>' : '<button class="btn sm hi" data-act="addPractical">Add practical test checklist</button>'}</div></div>`
  );
};
FORM.lessonAdd = o => {
  const D = S.misc.driving;
  (D.lessons = D.lessons || []).push({
    id: 'dl' + uid(),
    date: o.date || today(),
    type: o.type,
    rating: num(o.rating),
    skills: o.skills || '',
    notes: o.notes || '',
  });
  save('misc');
};
ACT.lessonDel = ds => {
  const D = S.misc.driving;
  D.lessons = (D.lessons || []).filter(l => l.id !== ds.id);
  save('misc');
};
ACT.addPractical = () => {
  const D = S.misc.driving;
  for (const t of PRACTICAL) D.checklist.push({ id: 'dc' + uid(), g: 'Practical', t, d: false });
  save('misc');
  toast('Practical checklist added');
};
