// School › This week tab: estimated or confirmed time each school day.

ACT.hwNew = ds =>
  openModal(
    `<h2>${ds.k === 'test' ? 'Add a test or assessment' : 'Add homework'}</h2>${hwForm(ds.k || 'hw')}`,
  );
function schoolWeek() {
  const W = termWeek();
  const risk = hwRisk();
  const t = today();
  const T = termCfg();
  const tests = hwOpen()
    .filter(h => h.kind === 'test' && h.due >= t)
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 5);
  const noTT = !hasTimetable();
  const clash = clashesAhead();
  return `
 ${noTT ? `<div class="card" style="margin-bottom:16px"><h2>Timetable: optional</h2><p class="small">You don’t need a timetable for Orbit to work. Until you add one, term days are planned from your term template, and the school hours in it are treated as an <b>estimate</b> (marked “estimated” below and on Today). Nothing is invented: no lessons, CCA or travel are added for you.</p><p class="small mute">When your school releases the timetable, add it under <a href="#school" data-act="tab" data-g="school" data-k="tt">Timetable</a>. Your chapters, papers, mistakes, targets, homework and ticked blocks stay as they are; only future study blocks that clash with a lesson are re-planned. Term starts ${fD(S.settings.termStart)}.</p></div>` : ''}
 ${
   clash.length
     ? `<div class="card" style="margin-bottom:16px;border-color:var(--warn)"><h2>Clashes in the next 2 weeks</h2>${clash
         .slice(0, 6)
         .map(
           c =>
             `<div class="small">${fD(c.d)} ${fT(c.at)}: <b>${esc(c.a)}</b> overlaps <b>${esc(c.b)}</b></div>`,
         )
         .join(
           '',
         )}<p class="small mute">Both stay in your day. Cancel a lesson for that date or move the event if one of them isn’t happening.</p></div>`
     : ''
 }
 ${risk.length ? `<div class="card" style="margin-bottom:16px;border-color:var(--warn)"><h2>Homework that may not fit</h2>${risk.map(x => `<div class="small">${esc(x.h.title)} (due ${fD(x.h.due)}): needs about ${fM(x.need)} with earlier work, about ${fM(x.have)} of study time free before then.</div>`).join('')}<p class="small mute">Options: start it in a buffer block, shorten the estimate if it’s quicker than you thought, or move a study block.</p></div>` : ''}
 <div class="grid g2"><div class="card"><h2>Free study time this week</h2><p class="small mute" style="margin-top:0">Study blocks left after fixed commitments and events, minus your ${plc().buffer}% buffer.</p>
 <div class="list">${W.map(x => {
   const tb = timeBasis(x.d);
   return `<div class="row"><b style="width:44px">${DOW[pYmd(x.d).getDay()]}</b><span class="small" style="flex:1">${tb.k === 'holiday' ? '' : `<span class="pill" title="${esc(tb.t)}">${tb.k === 'confirmed' ? 'confirmed' : 'estimated'}</span> `}${x.brk ? esc(x.brk.title) : x.mode === 'term' ? (n => (n ? n + (n === 1 ? ' lesson' : ' lessons') : 'school hours from your template'))(x.c.filter(c => c.tk === 'lesson').length) + (x.c.some(c => c.tk === 'cca') ? ' · CCA' : '') : 'holiday'}${x.due.length ? ` · <span class="warnc">${x.due.length} due</span>` : ''}</span><span class="num">${tb.k === 'est' ? '≈ ' : ''}${fM(x.cap.usable)}</span></div>`;
 }).join(
   '',
 )}</div><p class="small mute">“Confirmed” days use your timetable; “estimated” term days use the school hours in your term template until you add a timetable.</p></div>
 <div class="card"><h2>Coming up</h2>${
   hwOpen()
     .filter(h => h.kind !== 'test')
     .sort((a, b) => (a.due || '9').localeCompare(b.due || '9'))
     .slice(0, 6)
     .map(hwRow)
     .join('') || '<div class="small mute">No homework open.</div>'
 }
 ${tests.length ? `<h3>Tests</h3>${tests.map(h => `<div class="row small"><span class="dot" style="background:${scol(h.subj)}"></span><span style="flex:1">${esc(h.title)}</span><b class="num">${diffDays(t, h.due)} days</b></div>`).join('')}` : ''}
 <div class="row" style="margin-top:10px"><button class="btn sm" data-act="hwNew" data-k="hw">Add homework</button><button class="btn sm ghost" data-act="hwNew" data-k="test">Add a test</button></div></div></div>`;
}
