// School › Dates tab: term changes and breaks.

FORM.chAdd = o => {
  if (!o.date) return;
  termCfg().changes.push({
    id: 'c' + uid(),
    date: o.date,
    type: o.type,
    ref: o.ref || '',
    start: o.start || '',
    end: o.end || '',
    title: o.title || '',
  });
  save('sched');
  toast('Change saved for ' + fD(o.date));
};
ACT.termChangeDel = ds => {
  const T = termCfg();
  T.changes = T.changes.filter(c => c.id !== ds.id);
  save('sched');
};
FORM.brkAdd = o => {
  if (!o.from || !o.to || o.to < o.from) return toast('Pick a start and end date');
  termCfg().breaks.push({ id: 'k' + uid(), from: o.from, to: o.to, title: o.title || 'Break' });
  save('sched');
};
ACT.brkDel = ds => {
  const T = termCfg();
  T.breaks = T.breaks.filter(b => b.id !== ds.id);
  save('sched');
};
function schoolDates() {
  const T = termCfg();
  const t = today();
  const ch = T.changes
    .filter(c => c.date >= addDays(t, -7))
    .sort((a, b) => a.date.localeCompare(b.date));
  return `<div class="grid g2"><div class="card"><h2>Term breaks</h2><p class="small mute" style="margin-top:0">During a break Orbit uses your holiday template and skips lessons.</p>
 <div class="list">${
   T.breaks
     .slice()
     .sort((a, b) => a.from.localeCompare(b.from))
     .map(
       b =>
         `<div class="row small"><span style="flex:1"><b>${esc(b.title)}</b> ${fD(b.from)} – ${fD(b.to)}</span><button class="btn sm ghost danger" data-act="brkDel" data-id="${b.id}" aria-label="Remove">✕</button></div>`,
     )
     .join('') || '<div class="small mute">None added.</div>'
 }</div>
 <form class="fg" data-form="brkAdd" style="margin-top:8px"><input name="title" placeholder="e.g. June holidays"><input type="date" name="from" required><input type="date" name="to" required><button class="btn sm">Add</button></form>
 <p class="small mute">${S.settings.termStart ? `Term starts ${fD(S.settings.termStart)} (change it in Settings).` : 'No term start date yet. Set it in Settings.'}</p></div>
 <div class="card"><h2>One-off changes</h2><p class="small mute" style="margin-top:0">Cancelled lessons, extra lessons, or a day with no school (public holiday, school event).</p>
 <div class="list">${
   ch
     .map(c => {
       const w = T.weekly.find(x => x.id === c.ref);
       return `<div class="row small"><span style="flex:1"><b>${fD(c.date)}</b> ${c.type === 'noschool' ? 'No school' : c.type === 'cancel' ? 'Cancelled: ' + esc(w ? (w.title || sname(w.subj)) + ' ' + fT(w.start) : 'lesson') : 'Extra: ' + esc(c.title || 'lesson') + ' ' + fT(c.start) + '–' + fT(c.end)}</span><button class="btn sm ghost danger" data-act="termChangeDel" data-id="${c.id}" aria-label="Remove">✕</button></div>`;
     })
     .join('') || '<div class="small mute">None.</div>'
 }</div>
 <form class="grid" data-form="chAdd" style="gap:8px;margin-top:8px"><div class="fg"><input type="date" name="date" required>${sel(
   'type',
   [
     ['noschool', 'No school that day'],
     ['cancel', 'Cancel a lesson'],
     ['extra', 'Extra lesson'],
   ],
   'noschool',
 )}</div>
 <div class="fg">${sel('ref', [['', 'Lesson to cancel']].concat(T.weekly.filter(w => w.kind === 'lesson').map(w => [w.id, `${DOW[w.day]} ${fT(w.start)} ${w.title || sname(w.subj)}`])), '')}<input name="title" placeholder="Extra lesson title"><input type="time" name="start" aria-label="Extra start"><input type="time" name="end" aria-label="Extra end"></div><button class="btn sm">Save change</button></form></div></div>`;
}
