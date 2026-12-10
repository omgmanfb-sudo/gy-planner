// School › Timetable tab.

FORM.ttAdd = o => {
  if (!o.start || !o.end) return;
  const days = [].concat(o.day || []);
  for (const day of days.length ? days : [1])
    termCfg().weekly.push({
      id: 'w' + uid(),
      day: +day,
      start: o.start,
      end: o.end,
      title: o.title || '',
      subj: o.subj || '',
      kind: o.kind || 'lesson',
      weeks: o.weeks || 'all',
      hol: !!o.hol,
    });
  save('sched');
  toast('Added to your weekly timetable');
};
ACT.ttDel = ds => {
  const T = termCfg();
  T.weekly = T.weekly.filter(w => w.id !== ds.id);
  save('sched');
};
CHG.weekA = el => {
  termCfg().weekA = el.value;
  save('sched');
};
ACT.ttCopyDay = ds => {
  const T = termCfg();
  const from = +ds.from,
    to = +ds.to;
  for (const w of T.weekly.filter(w => +w.day === from))
    T.weekly.push({ ...w, id: 'w' + uid(), day: to });
  save('sched');
  toast(`Copied ${DOW[from]} to ${DOW[to]}`);
};
function schoolTT() {
  const T = termCfg();
  const days = [1, 2, 3, 4, 5, 6, 0];
  return `<div class="grid g2"><div class="card"><h2>Weekly timetable</h2><p class="small mute" style="margin-top:0">Applies on term days (from ${fD(S.settings.termStart)}, except term breaks). Each item takes over its time in your day plan, so study is only planned around it.</p>
 ${
   days
     .map(d => {
       const L = T.weekly.filter(w => +w.day === d).sort((a, b) => tmin(a.start) - tmin(b.start));
       return L.length
         ? `<h3>${DOW[d]}</h3><div class="list">${L.map(w => `<div class="row small"><span class="num" style="width:96px">${fT(w.start)}–${fT(w.end)}</span><span class="dot" style="background:${w.subj ? scol(w.subj) : (KIND[w.kind === 'lesson' ? 'school' : 'other'] || KIND.other)[1]}"></span><span style="flex:1">${esc(w.title || sname(w.subj) || TK[w.kind])} <span class="mute">${TK[w.kind]}${w.weeks && w.weeks !== 'all' ? ' · week ' + w.weeks : ''}${w.hol ? ' · also in holidays' : ''}</span></span><button class="btn sm ghost danger" data-act="ttDel" data-id="${w.id}" aria-label="Remove">✕</button></div>`).join('')}</div>`
         : '';
     })
     .join('') || '<div class="small mute">Nothing yet. Add your lessons on the right.</div>'
 }
 ${T.weekly.length ? `<div class="row small" style="margin-top:10px;gap:6px">Copy <select id="cpf" style="width:auto">${days.map(d => `<option value="${d}">${DOW[d]}</option>`).join('')}</select> to <select id="cpt" style="width:auto">${days.map(d => `<option value="${d}">${DOW[d]}</option>`).join('')}</select><button class="btn sm" data-act="ttCopyGo">Copy</button></div>` : ''}</div>
 <div class="grid" style="align-content:start"><div class="card"><h2>Add to timetable</h2><form class="grid" data-form="ttAdd" style="gap:8px">
 <div class="row" style="gap:4px;flex-wrap:wrap">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="pill" style="cursor:pointer"><input type="checkbox" name="day" value="${d}" style="width:auto;min-height:0"> ${DOW[d]}</label>`).join('')}</div>
 <div class="fg">${sel('kind', Object.entries(TK), 'lesson')}${sel('subj', subjOpts([['', 'No subject']]), '')}<input name="title" placeholder="Title (optional), e.g. Chem lecture"></div>
 <div class="fg"><label class="small">Start <input type="time" name="start" required></label><label class="small">End <input type="time" name="end" required></label>${sel(
   'weeks',
   [
     ['all', 'Every week'],
     ['A', 'Week A only'],
     ['B', 'Week B only'],
   ],
   'all',
 )}</div>
 <label class="row small"><input type="checkbox" name="hol" value="1" style="width:auto;min-height:0"> Also during holidays (e.g. CCA training)</label><button class="btn sm pri">Add</button></form>
 <p class="small mute">Tip: add travel to and from school as Travel items, so it’s not counted as study time.</p></div>
 <div class="card"><h2>A/B weeks</h2><p class="small mute" style="margin-top:0">If your timetable alternates, pick any date in a week A.</p><input type="date" data-ch="weekA" value="${esc(T.weekA || '')}">${T.weekA ? `<div class="small">This week is week ${weekAB(today())}.</div>` : ''}</div></div></div>`;
}
ACT.ttCopyGo = () => {
  const f = $('#cpf'),
    t = $('#cpt');
  if (f && t && f.value !== t.value) ACT.ttCopyDay({ from: f.value, to: t.value });
};
