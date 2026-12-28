// Card listing chapters due for a quick recap.

function recapCard() {
  const L = recapList();
  const t = today();
  const due = L.filter(x => x.due <= t),
    soon = L.filter(x => x.due > t && x.due <= addDays(t, 7));
  if (!L.length) return '';
  return `<div class="card"><div class="row"><h2 style="margin:0;flex:1">Recap due</h2><span class="pill">${due.length} due · ${soon.length} this week</span></div><p class="small mute" style="margin-top:4px">Finished chapters come back after 1, 3, 6 and 13 weeks so they stick for promos and A Levels. A quick 20–30 min recap is enough.</p>
 <div class="list">${
   due
     .slice(0, 8)
     .map(
       x =>
         `<div class="row"><span class="dot" style="background:${x.s.color}"></span><div style="flex:1"><div class="b">${esc(sname(x.s.id))} Ch ${x.c.n} ${esc(x.c.title)}</div><div class="small mute">Recap ${x.n + 1} · due ${x.due === t ? 'today' : fD(x.due)}${x.conf ? ` · confidence ${x.conf}/5` : ''}</div></div><button class="btn sm" data-act="recapDone" data-k="${x.k}">Done</button><button class="btn sm ghost" data-act="recapLog" data-k="${x.k}">Log</button></div>`,
     )
     .join('') || '<div class="mute small">Nothing due today.</div>'
 }${due.length > 8 ? `<div class="small mute">+${due.length - 8} more</div>` : ''}</div>
 ${
   soon.length
     ? `<div class="small mute" style="margin-top:8px">Coming up: ${soon
         .slice(0, 6)
         .map(x => `${esc(sname(x.s.id))} Ch ${x.c.n} (${fD(x.due, { weekday: 'short' })})`)
         .join(', ')}</div>`
     : ''
 }</div>`;
}
// A chapter's first recap date is set with the change that finishes it.
{
  const _sv = save;
  save = (sec, norender) => {
    try {
      if (sec === 'study' && !importing) startRecaps();
    } catch (e) {} // a damaged chapter must never stop your changes from being saved
    return _sv(sec, norender);
  };
}
ACT.recapDone = ds => {
  const R = S.study.recap || (S.study.recap = {});
  (R[ds.k] = R[ds.k] || { first: today(), done: [] }).done.push(today());
  save('study');
  toast('Recap logged. Next one is scheduled further out');
};
ACT.recapLog = ds => {
  const [s, n] = ds.k.split(':');
  openLog({ subj: s, ch: +n, kind: 'recap' });
};
