// Schedule page: any day's timetable, events and the day templates.

VIEWS.schedule = () => {
  const d = viewDate || today();
  const r = peekDay(d);
  const bl = baseBlocks(d);
  const adj = dayBlocks(d);
  const mode = modeFor(d);
  const days = [...Array(7)].map((_, i) => addDays(weekStart(d), i));
  const strip = `<div class="card week">${days
    .map(x => {
      const p = plannedStudy(x),
        a = x <= today() ? actualStudy(x) : 0;
      return `<a href="#" data-act="goDate" data-d="${x}" class="${x === d ? 'on' : ''}${x === today() ? ' tod' : ''}"${x === d ? ' aria-current="date"' : ''} title="${fM(p)} of study planned${x <= today() ? `, ${fM(a)} done` : ''}"><span class="mute">${fD(x, { weekday: 'short' })}</span><b>${pYmd(x).getDate()}</b><span class="num mute">${+(p / 60).toFixed(1)}h</span>${bar(p ? (a / p) * 100 : 0, 'var(--ok)')}</a>`;
    })
    .join('')}</div>`;
  if (editTpl)
    return (
      top('Edit templates', 'The default day used when a date has no changes of its own') +
      tplEditor()
    );
  return (
    top(
      'Schedule',
      esc(fD(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) +
        ' · ' +
        (mode === 'holiday' ? 'Holiday template' : 'Term template') +
        (r.blocks ? ' · changed for this day' : ''),
      `${d !== today() ? `<button class="btn sm" data-act="goDate" data-d="${today()}">Today</button>` : ''}${stepper(`<button class="btn" data-act="shiftDate" data-n="-7" aria-label="Previous week" title="Previous week">${ico('left')}</button><input type="date" value="${d}" data-ch="pickDate"><button class="btn" data-act="shiftDate" data-n="7" aria-label="Next week" title="Next week">${ico('right')}</button>`)}`,
    ) +
    strip +
    `<div class="grid g2"><div class="card"><div class="row" style="margin-bottom:8px"><h2 style="margin:0">Blocks</h2><span class="sp"></span>${d >= today() ? `<button class="btn sm hi" data-act="planDay" data-d="${d}">Fill study blocks</button><button class="btn sm" data-act="replan" data-d="${d}">Re-plan all</button>` : ''}</div>
 <div class="scroll"><table class="blocks"><thead><tr><th>Start</th><th>End</th><th>What</th><th>Type</th><th></th></tr></thead><tbody>${bl
   .map(
     b => `<tr>
 <td><input type="time" value="${b.start}" data-ch="blk" data-d="${d}" data-b="${b.id}" data-f="start"></td>
 <td><input type="time" value="${b.end}" data-ch="blk" data-d="${d}" data-b="${b.id}" data-f="end"></td>
 <td class="w"><input value="${esc(b.title)}" data-ch="blk" data-d="${d}" data-b="${b.id}" data-f="title">${b.kind === 'study' ? assignSel(d, b) : ''}${evNote(b, adj)}</td>
 <td>${sel(
   'kind',
   Object.keys(KIND).map(k => [k, KIND[k][0]]),
   b.kind,
   `data-ch="blk" data-d="${d}" data-b="${b.id}" data-f="kind"`,
 )}</td>
 <td><button class="btn sm ghost danger" data-act="blkDel" data-d="${d}" data-b="${b.id}" aria-label="Delete block">✕</button></td></tr>`,
   )
   .join('')}</tbody></table></div>
 <div class="row" style="margin-top:10px"><button class="btn sm" data-act="blkAdd" data-d="${d}">+ Add block</button>${r.blocks ? `<button class="btn sm" data-act="blkReset" data-d="${d}">Reset to template</button>` : ''}<span class="sp"></span><button class="btn sm ghost" data-act="editTpl">Edit templates</button></div></div>
 <div class="grid" style="align-content:start"><div class="card"><h2>Events this day</h2><div class="list">${
   dayEvents(d)
     .map(
       e =>
         `<div><div class="row"><span class="num b">${e.start ? fT(e.start) + (e.end && e.end !== e.start ? '–' + fT(e.end) : '') : '—'}</span><span style="flex:1">${esc(e.title)}</span>${e.paper ? '' : `<button class="btn sm ghost danger" data-act="evDel" data-id="${e.id}" aria-label="Delete event">✕</button>`}</div>${e.paper ? '' : e.end && e.end !== e.start ? sel('eff', Object.entries(EFFECTS), e.effect || 'none', `data-ch="evEffect" data-id="${e.id}"`) : '<div class="small mute">Add an end time to let this event change your blocks.</div>'}</div>`,
     )
     .join('') || '<div class="mute">No events.</div>'
 }</div>
 <form data-form="evAdd" class="grid" style="margin-top:10px;gap:8px"><input type="hidden" name="date" value="${d}"><input name="title" placeholder="Event, e.g. tuition, outing" required><div class="row"><input type="time" name="start" style="flex:1" required><input type="time" name="end" style="flex:1"></div>${sel('effect', Object.entries(EFFECTS), 'none')}<button class="btn sm">Add event</button></form></div>
 <div class="card"><h2>Notes for this day</h2><textarea data-ch="dayNote" data-d="${d}" placeholder="Anything to remember">${esc(r.note || '')}</textarea></div>
 <div class="card flat">${about('Study blocks are filled from your leftovers in this order: partly done items first, then lectures, then worksheets, then TYS. Chapters go in order, subjects take turns, and subjects marked lowest priority come last.', 'How blocks are filled')}</div></div></div>`
  );
};
function assignSel(d, b) {
  const a = (peekDay(d).assign || {})[b.id];
  const q = queue();
  const opts = [['', '— assign a task —']].concat(
    q.map(i => [i.key, i.label + ' · ~' + fM(i.est)]),
  );
  if (a && !q.some(i => i.key === a.key)) opts.splice(1, 0, [a.key || '__c', a.label]);
  opts.push(['__custom', 'Custom text…']);
  return `<div class="task">${sel('as', opts, a ? a.key || '__c' : '', `data-ch="assign" data-d="${d}" data-b="${b.id}"`)}</div>`;
}
function tplEditor() {
  const t = S.sched.templates;
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const m = tabs.tpl || 'holiday',
    w = +(tabs.tplDay ?? 1);
  const bl = (t[m][w] || []).slice().sort((a, b) => tmin(a.start) - tmin(b.start));
  const m2 = (k, l) => `<button class="${m === k ? 'on' : ''}" aria-pressed="${m === k}" data-act="tab" data-g="tpl" data-k="${k}">${l}</button>`;
  return `<div class="row" style="margin-bottom:16px"><div class="seg" style="width:auto">${m2('holiday', 'Holiday')}${m2('term', 'Term time')}</div><span class="sp"></span><button class="btn sm ghost" data-act="tplCopy">Copy ${names[w]} to all days</button><button class="btn sm pri" data-act="editTpl">Done</button></div>
 <div class="chips" style="margin-bottom:16px">${names.map((n, i) => chip(i === w, `data-act="tab" data-g="tplDay" data-k="${i}"`, n)).join('')}</div>
 <div class="card"><div class="scroll"><table class="blocks"><thead><tr><th>Start</th><th>End</th><th>What</th><th>Type</th><th></th></tr></thead><tbody>${bl
   .map(
     b =>
       `<tr><td><input type="time" value="${b.start}" data-ch="tpl" data-b="${b.id}" data-f="start"></td><td><input type="time" value="${b.end}" data-ch="tpl" data-b="${b.id}" data-f="end"></td><td class="w"><input value="${esc(b.title)}" data-ch="tpl" data-b="${b.id}" data-f="title"></td><td>${sel(
         'k',
         Object.keys(KIND).map(k => [k, KIND[k][0]]),
         b.kind,
         `data-ch="tpl" data-b="${b.id}" data-f="kind"`,
       )}</td><td><button class="btn sm ghost danger" data-act="tplDel" data-b="${b.id}" aria-label="Delete">✕</button></td></tr>`,
   )
   .join('')}</tbody></table></div>
 <div class="row" style="margin-top:10px"><button class="btn sm" data-act="tplAdd">+ Add block</button><span class="small mute">${S.settings.termStart ? `Term time switches on automatically from ${fD(S.settings.termStart)}.` : 'Term time switches on once you set “Term starts” in Settings.'} Put your school timetable in the weekday templates.</span></div></div>`;
}
CHG.evEffect = el => {
  const e = S.sched.events.find(x => x.id === el.dataset.id);
  if (e) {
    e.effect = el.value;
    save('sched');
  }
};
ACT.replan = ds => {
  if (dayIsOver(ds.d)) return;
  const r = dayRec(ds.d);
  for (const id in r.assign || {}) if (!(r.ticks || {})[id]) delete r.assign[id];
  ACT.planDay(ds);
};
ACT.goDate = ds => {
  viewDate = ds.d;
  if (route() !== 'schedule') location.hash = 'schedule';
  else render();
};
ACT.shiftDate = ds => {
  viewDate = addDays(viewDate || today(), +ds.n);
  render();
};
ACT.blkDel = ds => {
  const r = dayOv(ds.d);
  r.blocks = r.blocks.filter(b => b.id !== ds.b);
  save('sched');
};
ACT.blkAdd = ds => {
  const r = dayOv(ds.d);
  r.blocks.push({
    id: 'b' + uid(),
    start: '12:00',
    end: '13:00',
    title: 'New block',
    kind: 'study',
  });
  save('sched');
};
ACT.blkReset = ds => {
  const r = dayRec(ds.d);
  delete r.blocks;
  save('sched');
};
ACT.editTpl = () => {
  editTpl = !editTpl;
  render();
};
ACT.tplCopy = () => {
  const m = tabs.tpl || 'holiday',
    w = +(tabs.tplDay ?? 1);
  const t = S.sched.templates[m];
  for (let i = 0; i < 7; i++) t[i] = clone(t[w]);
  save('sched');
  toast('Copied to every day');
};
ACT.tplDel = ds => {
  const a = tplArr();
  a.splice(
    a.findIndex(b => b.id === ds.b),
    1,
  );
  save('sched');
};
ACT.tplAdd = () => {
  tplArr().push({
    id: 't' + uid(),
    start: '12:00',
    end: '13:00',
    title: 'New block',
    kind: 'study',
  });
  save('sched');
};
ACT.evDel = ds => {
  S.sched.events = S.sched.events.filter(e => e.id !== ds.id);
  save('sched');
};

CHG.pickDate = el => {
  if (el.value) {
    viewDate = el.value;
    render();
  }
};
CHG.blk = el => {
  const ds = el.dataset;
  const r = dayOv(ds.d);
  const b = r.blocks.find(x => x.id === ds.b);
  if (!b) return;
  b[ds.f] = el.value;
  save('sched', ds.f === 'title');
};
CHG.assign = el => {
  const ds = el.dataset;
  const r = dayRec(ds.d);
  r.assign = r.assign || {};
  const v = el.value;
  if (!v) {
    delete r.assign[ds.b];
    save('sched');
    return;
  }
  if (v === '__custom') {
    openModal(
      `<h2>Custom task</h2><form data-form="customAs" class="grid" style="gap:10px"><input type="hidden" name="d" value="${esc(ds.d)}"><input type="hidden" name="b" value="${esc(ds.b)}"><input name="label" placeholder="e.g. Physics Ch 1 TYS 2019–2021" required><div class="fg">${sel('subj', subjOpts([['', 'No subject']]), '')}</div><button class="btn pri">Assign</button></form>`,
    );
    return;
  }
  if (v === '__c') return;
  const it = queue().find(i => i.key === v);
  if (it) {
    r.assign[ds.b] = { key: it.key, label: it.label, subj: it.subj };
    save('sched');
  }
};
CHG.dayNote = el => {
  dayRec(el.dataset.d).note = el.value;
  save('sched', 1);
};
CHG.tpl = el => {
  const a = tplArr();
  const b = a.find(x => x.id === el.dataset.b);
  if (b) {
    b[el.dataset.f] = el.value;
    save('sched', el.dataset.f === 'title');
  }
};
FORM.evAdd = o => {
  S.sched.events.push({
    id: 'e' + uid(),
    date: o.date,
    start: o.start,
    end: o.end || o.start,
    title: o.title,
    kind: 'other',
    effect: o.end && o.end !== o.start ? o.effect || 'none' : 'none',
  });
  save('sched');
  if (o.effect !== 'none' && (!o.end || o.end === o.start))
    toast('Add an end time for an event to change your blocks');
};
FORM.customAs = o => {
  const r = dayRec(o.d);
  r.assign = r.assign || {};
  r.assign[o.b] = { label: o.label, subj: o.subj || '' };
  closeModal();
  save('sched');
};
