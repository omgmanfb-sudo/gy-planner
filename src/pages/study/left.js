// Revision › What's left tab: the study queue, items to confirm and leftovers.

function slotLine(i) {
  const sl = slotsFor(i.key);
  if (!sl.length) return '<div class="small mute">Not scheduled yet</div>';
  const starts = sl.filter(x => !x.cont).length;
  const rep = starts > 1;
  const mins = sl.reduce((a, x) => a + dur(x.start, x.end), 0);
  const txt = sl
    .map(
      x =>
        `${fD(x.d, { weekday: 'short', day: 'numeric', month: 'short' })} ${fT(x.start)}–${fT(x.end)}${x.cont ? ' (cont.)' : ''}`,
    )
    .join(' · ');
  return `<div class="small"><span class="okc b">Scheduled</span> ${esc(txt)}${rep ? ` <span class="warnc b">· Repeated ${starts}×</span> <button class="btn sm ghost" style="min-height:26px;padding:1px 8px" data-act="dedupe" data-key="${i.key}">Keep first only</button>` : ''}${!rep && mins > i.est + 60 ? ` <span class="mute">· ${fM(mins)} booked for about ${fM(i.est)}</span>` : ''}</div>`;
}
STUDY.left = () => {
  const ck = checks(),
    q = queue(),
    ms = missed(),
    man = S.misc.leftovers.filter(x => !x.done);
  return `<div class="grid g2"><div class="grid" style="align-content:start">
 ${
   ck.length
     ? `<div class="card" style="border-color:var(--warn)"><h2>Confirm these (${ck.length})</h2><p class="small mute" style="margin-top:0">Your old planner thought these were done. Tap one answer each.</p><div class="list">${ck.map(x => `<div class="row"><span class="dot" style="background:${scol(x.subj)}"></span><span style="flex:1">${esc(itemLabel(x.subj, x.c, x.kind))}</span><button class="btn sm" data-act="confirm" data-s="${x.subj}" data-n="${x.c.n}" data-k="${x.kind}" data-v="done">Done</button><button class="btn sm" data-act="confirm" data-s="${x.subj}" data-n="${x.c.n}" data-k="${x.kind}" data-v="todo">Not yet</button></div>`).join('')}</div>
 <div class="row" style="margin-top:8px"><button class="btn sm" data-act="confirmAll" data-k="ws">All worksheets: done</button><button class="btn sm" data-act="confirmAll" data-k="all">All: done</button></div></div>`
     : ''
 }
 <div class="card"><div class="row"><h2 style="margin:0">Study queue</h2><span class="sp"></span><span class="pill">${q.length} items · ${fM(q.reduce((a, i) => a + i.est, 0))}</span><span class="pill">${q.filter(i => slotsFor(i.key).length).length} scheduled</span></div>
 <p class="small mute">Ordered by priority: exams coming up, weak results, weekly targets, work already started, then lectures before worksheets and chapters in order. Each item says why. Pin to put something first, or hide it from planning.</p>
 <div class="list">${q.map((i, k) => `<div class="row"><span class="num mute" style="width:22px">${k + 1}</span><span class="dot" style="background:${scol(i.subj)}"></span><div style="flex:1"><div class="b">${esc(i.label)}</div><div class="small mute">${i.part ? '<span class="warnc b">Partly done</span> · ' : ''}about ${fM(i.est)}<span title="${esc(i.estNote || '')}">${i.estNote && /default/.test(i.estNote) ? ' (rough)' : ''}</span></div>${i.why ? `<div class="small" style="color:var(--mute)">Why: ${esc(i.why)}</div>` : ''}${slotLine(i)}</div><button class="btn sm ${pins()[i.key] === 'pin' ? 'hi' : ''}" data-act="pin" data-key="${i.key}" aria-pressed="${pins()[i.key] === 'pin'}" title="Pin to the top">${pins()[i.key] === 'pin' ? 'Pinned' : 'Pin'}</button><button class="btn sm" data-act="schedule1" data-key="${i.key}">Schedule</button><button class="btn sm ghost" data-act="logFor" data-key="${i.key}">Log</button><button class="btn sm ghost" data-act="skipItem" data-key="${i.key}" title="Hide from planning" aria-label="Hide from planning">✕</button></div>`).join('') || '<div class="empty">Queue empty — everything is done or confirmed.</div>'}</div>${
   skippedItems().length
     ? `<details style="margin-top:10px"><summary class="small b">Hidden items (${skippedItems().length})</summary><div class="list">${skippedItems()
         .map(
           i =>
             `<div class="row"><span style="flex:1" class="small">${esc(i.label)}</span><button class="btn sm" data-act="unskip" data-key="${i.key}">Bring back</button></div>`,
         )
         .join('')}</div></details>`
     : ''
 }</div></div>
 <div class="grid" style="align-content:start">
 <div class="card"><h2>Missed study blocks</h2>${ms.length ? `<div class="list">${ms.map(m => `<div><div class="b">${esc(m.a.label)}</div><div class="row small mute"><span>${fD(m.d)}${m.carry > 1 ? ` · carried ${m.carry}×` : ''}</span><span class="sp"></span><button class="btn sm" data-act="dismiss" data-d="${m.d}" data-b="${m.id}">Dismiss</button></div></div>`).join('')}</div><p class="small mute">The task stays in your queue until its chapter is marked done.</p>` : '<p class="mute">None in the last two weeks.</p>'}</div>
 <div class="card"><h2>Other leftovers</h2><form class="grid" data-form="leftAdd" style="gap:8px"><input name="text" placeholder="e.g. Redo Physics Ch 9 Q4" required><div class="row">${sel('subj', subjOpts([['', 'No subject']]), '', 'style="flex:1"')}<button class="btn sm">Add</button></div></form>
 <div class="list" style="margin-top:8px">${man.map(x => `<div class="row"><input type="checkbox" data-act="leftDone" data-id="${x.id}"><span style="flex:1">${esc(x.text)}${x.subj ? ` <span class="small mute">· ${esc(sname(x.subj))}</span>` : ''}</span><span class="small mute">carried ${Math.max(0, diffDays(x.date, today()))} day${diffDays(x.date, today()) === 1 ? '' : 's'}</span></div>`).join('')}</div></div></div></div>`;
};
ACT.dedupe = ds => {
  const sl = slotsFor(ds.key);
  let kept = false,
    inFirst = false,
    n = 0;
  for (const x of sl) {
    if (!x.cont) {
      if (!kept) {
        kept = true;
        inFirst = true;
        continue;
      }
      inFirst = false;
    }
    if (inFirst) continue;
    const r = dayRec(x.d);
    delete r.assign[x.id];
    n++;
  }
  save('sched');
  toast(n ? `Removed ${n} repeated slot${n > 1 ? 's' : ''}` : 'Nothing to remove');
};
ACT.confirm = ds => {
  const c = chap(ds.s, ds.n);
  if (c) {
    c[ds.k].s = ds.v;
    save('study');
  }
};
ACT.confirmAll = ds => {
  for (const x of checks()) if (ds.k === 'all' || x.kind === ds.k) x.c[x.kind].s = 'done';
  save('study');
  toast('Confirmed');
};
ACT.schedule1 = ds => {
  const it = queue().find(i => i.key === ds.key);
  if (!it) return;
  let d = today();
  for (let i = 0; i < 21; i++, d = addDays(d, 1)) {
    const r = peekDay(d);
    for (const b of dayBlocks(d)) {
      if (b.kind !== 'study' || (r.assign || {})[b.id]) continue;
      if (i === 0 && tmin(b.start) + dur(b.start, b.end) <= nowMin()) continue;
      const R = dayRec(d);
      R.assign = R.assign || {};
      R.assign[b.id] = { key: it.key, label: it.label, subj: it.subj };
      save('sched');
      toast(`Scheduled: ${fD(d)} ${fT(b.start)}`);
      return;
    }
  }
  toast('No free study block in the next 3 weeks');
};
ACT.logFor = ds => {
  const [s, n, k] = ds.key.split(':');
  const c = chap(s, n);
  openLog({ subj: s, ch: n, kind: k, from: c && c[k] && c[k].d ? c[k].d + 1 : '' });
};
ACT.dismiss = ds => {
  const a = S.sched.days[ds.d]?.assign?.[ds.b];
  if (a) {
    a.dismissed = true;
    save('sched');
  }
};
ACT.leftDone = ds => {
  const x = S.misc.leftovers.find(l => l.id === ds.id);
  if (x) {
    x.done = true;
    save('misc');
  }
};
FORM.leftAdd = o => {
  S.misc.leftovers.push({
    id: 'l' + uid(),
    text: o.text,
    subj: o.subj,
    date: today(),
    done: false,
  });
  save('misc');
};
const _left = STUDY.left;
STUDY.left = () =>
  `<div class="grid" style="margin-bottom:16px">${projCard()}${recapCard()}</div>` + _left();
ACT.pin = ds => {
  const P = pins();
  P[ds.key] = P[ds.key] === 'pin' ? undefined : 'pin';
  if (!P[ds.key]) delete P[ds.key];
  save('study');
};
ACT.skipItem = ds => {
  const P = pins();
  P[ds.key] = 'skip';
  save('study');
  toast('Hidden from planning. Find it under “Hidden items” to bring it back');
};
ACT.unskip = ds => {
  delete pins()[ds.key];
  save('study');
};
{
  const _left2 = STUDY.left;
  STUDY.left = () => `<div style="margin-bottom:16px">${weekCard()}</div>` + _left2();
}
