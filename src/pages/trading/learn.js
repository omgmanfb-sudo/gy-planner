// Trading › Learning tab (courses).

TR.learn = () => {
  const cs = S.trading.courses;
  return `<div class="grid g2"><div class="card"><h2>Videos & lessons</h2><div class="list">${cs
    .map(
      c =>
        `<div><div class="row"><span class="pill">${esc(c.source)}</span><b style="flex:1">${esc(c.title)}</b>${sel(
          's',
          [
            ['todo', 'To watch'],
            ['prog', 'In progress'],
            ['done', 'Done'],
            ['check', 'Done? confirm'],
          ],
          c.status,
          `data-ch="course" data-id="${c.id}" data-f="status" style="width:auto;min-height:36px"`,
        )}</div><textarea data-ch="course" data-id="${c.id}" data-f="note" placeholder="Takeaways" style="min-height:50px;margin-top:6px">${esc(c.note || '')}</textarea></div>`,
    )
    .join('')}</div></div>
 <form class="card grid" data-form="courseAdd" style="gap:8px;align-self:start"><h2>Add a lesson</h2>${sel('source', ['Warrior', 'Feroldi', 'Other'], 'Warrior')}<input name="title" placeholder="Video or chapter title" required><button class="btn sm pri">Add</button><div class="row" style="margin-top:6px">${S.settings.links
   .filter(l => /Ross|Feroldi|TradingView/.test(l.label))
   .map(
     l =>
       `<a class="btn sm" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`,
   )
   .join('')}</div></form></div>`;
};
CHG.course = el => {
  const c = S.trading.courses.find(x => x.id === el.dataset.id);
  c[el.dataset.f] = el.value;
  save('trading', el.dataset.f === 'note');
};
FORM.courseAdd = o => {
  S.trading.courses.push({
    id: 'c' + uid(),
    source: o.source,
    title: o.title,
    status: 'todo',
    date: today(),
    note: '',
  });
  save('trading');
};
