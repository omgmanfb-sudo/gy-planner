// Card for adding exam dates and switching exam mode on.

// ---------- 7. Exam mode ----------
function examCard() {
  const E = (S.settings.exams || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  const t = today();
  return `<div class="card"><h2>Exams</h2><p class="small mute" style="margin-top:0">Add promo and A Level papers. Within 4 weeks of an exam its subject gets steadily more time (each item’s “Why” says so); class tests on the School page count too. Exam mode also lifts chapters you rated 1–3 even when no exam is near.</p><label class="row"><input type="checkbox" data-ch="examMode" ${S.settings.examMode ? 'checked' : ''} style="width:auto;min-height:0"> Exam mode</label>
 <div class="list" style="margin-top:8px">${E.map(e => `<div class="row"><span class="dot" style="background:${scol(e.subj)}"></span><span style="flex:1">${esc(sname(e.subj))} ${esc(e.paper || '')}</span><span class="num small">${fD(e.date)} · ${diffDays(t, e.date) >= 0 ? diffDays(t, e.date) + ' days' : 'done'}</span><button class="btn sm ghost danger" data-act="examDel" data-id="${e.id}" aria-label="Delete">✕</button></div>`).join('') || '<div class="small mute">No exams added.</div>'}</div>
 <form class="row" data-form="examAdd" style="margin-top:8px">${sel('subj', subjOpts(), S.study.subjects[0]?.id, 'style="width:auto"')}<input name="paper" placeholder="Paper, e.g. P1" style="width:110px"><input type="date" name="date" required style="width:auto"><button class="btn sm">Add</button></form></div>`;
}
FORM.examAdd = o => {
  (S.settings.exams = S.settings.exams || []).push({
    id: 'x' + uid(),
    subj: o.subj,
    paper: o.paper || '',
    date: o.date,
  });
  save('settings');
};
ACT.examDel = ds => {
  S.settings.exams = (S.settings.exams || []).filter(e => e.id !== ds.id);
  save('settings');
};
CHG.examMode = el => {
  S.settings.examMode = el.checked;
  save('settings');
};
