// Today page: the current block, the day's timetable, habits, to-dos and day-to-day navigation.

VIEWS.today = () => {
  if (!S.study.subjects.length)
    return (
      top('Welcome', '') +
      `<div class="card" style="max-width:620px"><h2>Load your data</h2><p>This app keeps everything on your device. Import the backup file you were given (or one you exported) to load your subjects, schedule and progress.</p><div class="row"><button class="btn pri" data-act="importClick">Import backup file</button><input type="file" id="impFile" accept=".json,application/json" data-ch="import" hidden><button class="btn" data-act="subjNew">Start by adding a subject</button></div></div>`
    );
  const d = tView || today(),
    isT = d === today(),
    bl = dayBlocks(d),
    r = peekDay(d),
    cur = isT ? curBlock() : null,
    nx = isT ? nextBlock() : null,
    nm = nowMin();
  const st = S.settings;
  const hd = diffDays(st.holidayStart, d) + 1,
    ht = diffDays(st.holidayStart, st.holidayEnd) + 1;
  const mode = modeFor(d);
  const sub =
    fD(d, { weekday: 'long', day: 'numeric', month: 'long' }) +
    ' · ' +
    (mode === 'holiday' && hd > 0 && hd <= ht
      ? `Holiday day ${hd} of ${ht}`
      : mode === 'holiday'
        ? 'Holiday'
        : 'Term time');
  // The night card: what is on now, with the day drawn as an orbit beside it.
  const heroCard = (small, big, more, acts, mid, part) =>
    `<div class="hero night"><div><div class="small">${small}</div><div class="big">${big}</div>${more ? `<div class="small mute">${more}</div>` : ''}</div>${dayDial(d, bl, mid, part)}${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
  const after = nx ? `<span class="next">Next: ${fT(nx.start)} ${esc(nx.title)}</span>` : '';
  let hero;
  if (cur) {
    const s = tmin(cur.start),
      L = dur(cur.start, cur.end),
      as = (r.assign || {})[cur.id];
    const focus = cur.kind === 'study';
    hero = heroCard(
      `Now · ${fT(cur.start)}–${fT(cur.end)}`,
      esc(as ? as.label : cur.title),
      as ? esc(cur.title) : '',
      `${focus ? `<button class="btn pri" data-act="focusBlock" data-b="${cur.id}">${ico('play', 1)} Start focus</button>` : ''}<button class="btn" data-act="tickNow" data-b="${cur.id}">Mark done</button>${after}`,
      [fM(s + L - nm), 'left'],
      (nm - s) / L,
    );
  } else if (!isT) {
    const f = bl.find(b => b.kind !== 'sleep');
    hero = heroCard(
      `${d < today() ? 'Looking back' : 'Looking ahead'} · ${esc(fD(d, { weekday: 'long', day: 'numeric', month: 'short' }))}`,
      f ? 'Starts ' + fT(f.start) + ' with ' + esc(f.title) : 'No blocks',
      '',
      '<button class="btn" data-act="tGo" data-n="0">Back to today</button>',
      [fM(plannedStudy(d)), 'study planned'],
    );
  } else
    hero = heroCard(
      nx ? 'Up next at ' + fT(nx.start) : 'Nothing left today',
      nx ? esc(nx.title) : 'Rest well',
      '',
      '',
      nx ? [fM(Math.max(1, tmin(nx.start) - nm)), 'to go'] : [fM(actualStudy(d)), 'studied'],
    );
  const ps = plannedStudy(d),
    as2 = actualStudy(d);
  const done = bl.filter(b => (r.ticks || {})[b.id]).length;
  const q = queue().slice(0, 4),
    ck = checks().length,
    ms = missed().length;
  const ev = dayEvents(d);
  const sl = S.logs.sleep.find(x => x.date === d);
  const hb = S.logs.habits[d] || {};
  const cds = S.misc.countdowns
    .slice()
    .sort((a, b) => ((a.date || '9') > (b.date || '9') ? 1 : -1))
    .filter(c => !c.date || c.date >= d)
    .slice(0, 4);
  const unassigned = bl.some(b => b.kind === 'study' && !(r.assign || {})[b.id]);
  const lb = lsGet('lastBackup');
  const bkWarn = STANDALONE && !window.PLANNER_DB_ON && (!lb || Date.now() - lb > 7 * 864e5);
  return (
    top(isT ? 'Today' : fD(d, { weekday: 'long' }), esc(sub), tNav(d)) +
    (bkWarn
      ? `<div class="card warn" style="margin-bottom:16px"><div class="row"><span class="b" style="flex:1">${lb ? 'It\u2019s been over a week since your last backup.' : 'You haven\u2019t made a backup yet.'} Sync is off, so this device holds your only copy.</span><button class="btn sm" data-act="export">Back up now</button></div></div>`
      : '') +
    `<div class="grid g2"><div class="grid" style="align-content:start">${hero}
 <div class="card"><div class="row" style="margin-bottom:6px"><h2 style="margin:0">Timetable</h2><span class="sp"></span><span class="small mute num">${done} of ${bl.length} done · ${fM(as2)} of ${fM(ps)} studied</span></div>
 ${unassigned ? `<div class="row" style="margin-bottom:8px"><button class="btn sm hi" data-act="planDay" data-d="${d}">Fill empty study blocks from leftovers</button></div>` : ''}
 <div class="tt">${ev
   .filter(e => !e.start)
   .map(evRow)
   .join('')}${dayRows(d, bl)}${ev
   .filter(e => e.start)
   .map(evRow)
   .join('')}</div>
 <div class="row" style="margin-top:10px"><button class="btn sm hi" data-act="pushAsk" data-d="${d}">${ico('late')} Running late? Push back</button><a class="btn sm ghost" href="#schedule" data-act="tEdit" data-d="${d}">Edit timetable</a><button class="btn sm ghost" data-act="checkin">Evening check-in</button></div></div></div>
 <div class="grid" style="align-content:start">
 <div class="card"><h2>Countdowns</h2><div class="list">${cds.map(c => `<div class="row"><span class="b">${esc(c.title)}</span><span class="sp"></span>${c.date ? `<span class="num b">${diffDays(d, c.date) === 0 ? 'Today' : diffDays(d, c.date) + ' days'}</span>` : '<a class="small" href="#settings">Set date</a>'}</div>`).join('')}</div></div>
 <div class="card"><div class="row"><h2 style="margin:0">Next in your leftovers</h2><span class="sp"></span><a class="small" href="#study" data-act="tab" data-g="study" data-k="left">All</a></div>
 ${ck ? `<p class="small warnc b" style="margin:6px 0">${ck} item${ck > 1 ? 's' : ''} marked "done?" need a quick confirm. <a href="#study" data-act="tab" data-g="study" data-k="left">Confirm</a></p>` : ''}${ms ? `<p class="small badc b" style="margin:6px 0">${ms} study block${ms > 1 ? 's' : ''} from earlier days weren't ticked.</p>` : ''}
 <div class="list">${q.map(i => `<div><div class="row"><span class="dot" style="background:${scol(i.subj)}"></span><span class="b" style="flex:1">${esc(i.label)}</span></div><div class="small mute">${i.part ? 'Partly done · ' : ''}about ${fM(i.est)}${i.why ? ' · ' + esc(i.why) : ''}</div></div>`).join('') || '<div class="mute">All caught up.</div>'}</div></div>
 <div class="card"><h2>Sleep</h2>${sl ? `<div class="row"><span>Bed ${fT(sl.bed) || '—'} · woke ${fT(sl.wake) || '—'}</span><span class="sp"></span><span class="b num">${sl.bed && sl.wake ? fM(dur(sl.bed, sl.wake)) : ''}</span></div>` : '<p class="mute small" style="margin:0 0 8px">Log when you wake to track your 7:30am goal.</p>'}
 <div class="row"><button class="btn sm" data-act="wakeNow">I'm awake</button><button class="btn sm" data-act="bedNow">Going to bed</button><a class="btn sm ghost" href="#sleep">Log</a></div></div>
 <div class="card"><div class="row"><h2 style="margin:0">Habits</h2><span class="sp"></span><a class="small" href="#habits">History</a></div><div class="list">${S.misc.habits.map(h => `<div class="row"><input type="checkbox" data-act="habit" data-d="${d}" data-h="${h.id}" ${hb[h.id] ? 'checked' : ''} id="hb-${h.id}"><label for="hb-${h.id}" style="flex:1">${esc(h.name)}</label><span class="small mute">${streak(h.id)} day streak</span></div>`).join('')}</div></div>
 <div class="card"><div class="row"><h2 style="margin:0">To-dos</h2><span class="sp"></span><a class="small" href="#todo">All</a></div>
 <form class="row" data-form="todoAdd" style="margin:8px 0"><input name="text" placeholder="Quick add…" style="flex:1"><button class="btn sm">Add</button></form>
 <div class="list">${S.misc.todos
   .filter(t => !t.done)
   .slice(0, 5)
   .map(
     t =>
       `<div class="row"><input type="checkbox" data-act="todoDone" data-id="${t.id}"><span style="flex:1">${esc(t.text)}</span>${t.due ? `<span class="small ${t.due < d ? 'badc' : 'mute'}">${fD(t.due)}</span>` : ''}</div>`,
   )
   .join('')}</div></div>${SIDE}
 </div></div>`
  );
};
// Where the cards below add themselves: the end of the side column.
const SIDE = '<!--side-->';
const addSide = (page, card) => (page.includes(SIDE) ? page.replace(SIDE, () => card + SIDE) : page + card);
function streak(h) {
  let n = 0,
    d = today();
  if (!(S.logs.habits[d] || {})[h]) d = addDays(d, -1);
  while ((S.logs.habits[d] || {})[h]) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

// ---------- Schedule ----------
function evNote(b, adj) {
  const parts = adj.filter(x => x.id === b.id || x.id === b.id + '~2');
  if (!parts.length) {
    const e = S.sched.events.find(
      e =>
        e.date === (viewDate || today()) &&
        e.effect === 'block' &&
        tmin(e.start) <= tmin(b.start) &&
        tmin(e.start) + dur(e.start, e.end) >= tmin(b.start) + dur(b.start, b.end),
    );
    const bs = tmin(b.start),
      be = bs + dur(b.start, b.end);
    const ev = S.sched.events
      .filter(
        x =>
          x.date === (viewDate || today()) &&
          x.effect &&
          x.effect !== 'none' &&
          x.start &&
          x.end &&
          tmin(x.start) < be &&
          tmin(x.start) + dur(x.start, x.end) > bs,
      )
      .map(x => x.title);
    return `<div class="small warnc">Skipped today${ev.length ? ': ' + esc([...new Set(ev)].join(' and ')) + (ev.length > 1 ? ' take' : ' takes') + ' this time' : ''}</div>`;
  }
  const m = parts.find(x => x.moved);
  if (!m) return '';
  return `<div class="small warnc">Because of ${esc(m.moved)}: ${parts.map(x => fT(x.start) + '–' + fT(x.end)).join(' and ')}</div>`;
}
ACT.tickNow = ds => {
  const d = today();
  const el = { checked: true };
  ACT.tick({ d, b: ds.b }, el);
};
ACT.planDay = ds => {
  const n = planDay(ds.d);
  save('sched');
  toast(
    n
      ? `Filled ${n} study block${n > 1 ? 's' : ''}`
      : 'No empty study blocks, or the queue is empty',
  );
};
ACT.plan1 = ACT.planDay;
ACT.checkin = () => openCheckin();
ACT.wakeNow = () => {
  const d = today();
  let x = S.logs.sleep.find(s => s.date === d);
  if (!x) {
    x = { date: d };
    S.logs.sleep.push(x);
  }
  x.wake = clockNow();
  save('logs');
  toast('Morning logged at ' + fT(x.wake));
};
ACT.bedNow = () => {
  const d = addDays(today(), 1);
  let x = S.logs.sleep.find(s => s.date === d);
  if (!x) {
    x = { date: d };
    S.logs.sleep.push(x);
  }
  x.bed = clockNow();
  save('logs');
  toast('Good night. Bedtime logged at ' + fT(x.bed));
};
ACT.habit = (ds, el) => {
  const h = (S.logs.habits[ds.d] = S.logs.habits[ds.d] || {});
  h[ds.h] = el.checked;
  save('logs');
};
ACT.todoDone = ds => {
  const t = S.misc.todos.find(x => x.id === ds.id);
  if (t) {
    t.done = !t.done;
    save('misc');
  }
};
FORM.todoAdd = o => {
  if (!o.text) return;
  S.misc.todos.push({
    id: 'td' + uid(),
    text: o.text,
    due: o.due || '',
    subj: o.subj || '',
    done: false,
  });
  save('misc');
};
const _today = VIEWS.today;
VIEWS.today = () => {
  const h = _today();
  const t = today();
  const E = (S.settings.exams || [])
    .filter(e => e.date >= t)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);
  if (!E.length) return h;
  return addSide(
    h,
    `<div class="card"><h2>Next exams</h2><div class="list">${E.map(e => `<div class="row"><span class="dot" style="background:${scol(e.subj)}"></span><span style="flex:1">${esc(sname(e.subj))} ${esc(e.paper)}</span><b class="num">${diffDays(t, e.date)} days</b></div>`).join('')}</div></div>`,
  );
};
// Today: browse other days. Push the schedule later (whole day or from a chosen block). Revision: subject bar.
function tNav(d) {
  const t = today(),
    n = diffDays(t, d);
  const rel =
    n === 0
      ? 'Today'
      : n === 1
        ? 'Tomorrow'
        : n === -1
          ? 'Yesterday'
          : n > 0
            ? `In ${n} days`
            : `${-n} days ago`;
  return `${n !== 0 ? `<span class="small mute">${rel}</span><button class="btn sm" data-act="tGo" data-n="0">Today</button>` : ''}${stepper(`<button class="btn" data-act="tGo" data-n="-1" aria-label="Previous day" title="Previous day (←)">${ico('left')}</button><input type="date" value="${d}" data-ch="tPick"><button class="btn" data-act="tGo" data-n="1" aria-label="Next day" title="Next day (→)">${ico('right')}</button>`)}`;
}
ACT.tGo = ds => {
  const n = +ds.n;
  tView = n === 0 ? null : addDays(tView || today(), n);
  if (tView === today()) tView = null;
  render();
  scrollTo(0, 0);
};
CHG.tPick = el => {
  if (el.value) {
    tView = el.value === today() ? null : el.value;
    render();
  }
};
ACT.tEdit = ds => {
  viewDate = ds.d;
};
document.addEventListener('keydown', e => {
  if (
    route() !== 'today' ||
    e.target.closest('input,textarea,select,[contenteditable]') ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey
  )
    return;
  if (e.key === 'ArrowLeft') ACT.tGo({ n: -1 });
  else if (e.key === 'ArrowRight') ACT.tGo({ n: 1 });
});
// Today: homework due soon and today's timetable changes
{
  const _tv = VIEWS.today;
  VIEWS.today = () => {
    const h = _tv();
    const t = today();
    const due = hwOpen()
      .filter(x => x.kind !== 'test' && x.due && x.due <= addDays(t, 2))
      .sort((a, b) => a.due.localeCompare(b.due));
    const tests = hwOpen().filter(x => x.kind === 'test' && x.due >= t && x.due <= addDays(t, 7));
    const chg = termCfg().changes.filter(c => c.date === t);
    if (!due.length && !tests.length && !chg.length) return h;
    return addSide(
      h,
      `<div class="card"><h2>School</h2>${chg.length ? `<div class="small" style="margin-bottom:6px">${chg.map(c => (c.type === 'noschool' ? 'No school today' : c.type === 'cancel' ? 'A lesson is cancelled today' : 'Extra lesson ' + fT(c.start))).join(' · ')}</div>` : ''}<div class="list">${due.map(hwRow).join('')}${tests.map(x => `<div class="row small"><span class="dot" style="background:${scol(x.subj)}"></span><span style="flex:1">Test: ${esc(x.title)}</span><b class="num">${diffDays(t, x.due) === 0 ? 'today' : diffDays(t, x.due) + ' days'}</b></div>`).join('')}</div><a class="small" href="#school">Open School</a></div>`,
    );
  };
}
