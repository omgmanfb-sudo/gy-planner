// The evening check-in dialog.

function openCheckin() {
  const d = today();
  const r = peekDay(d);
  const open = dayBlocks(d).filter(
    b =>
      !(r.ticks || {})[b.id] && !['sleep', 'break', 'meal', 'routine', 'review'].includes(b.kind),
  );
  const c = S.logs.checkins[d] || {};
  openModal(`<h2>Evening check-in</h2><p class="small mute" style="margin-top:0">Tick what you finished. Anything left stays in your leftovers and gets planned first tomorrow.</p><form data-form="checkinSave" class="grid" style="gap:10px"><div class="list">${
    open
      .map(b => {
        const a = (r.assign || {})[b.id];
        return `<div class="row"><input type="checkbox" name="b_${b.id}" id="ci-${b.id}"><label for="ci-${b.id}" style="flex:1"><b>${fT(b.start)}</b> ${esc(a ? a.label : b.title)}</label></div>`;
      })
      .join('') || '<div class="mute">Everything is ticked. Nice.</div>'
  }</div>
 <label class="f"><span>How did today go? (1–5)</span>${sel('rating', [['', '—'], 1, 2, 3, 4, 5], c.rating ?? '')}</label><label class="f"><span>Notes</span><textarea name="note">${esc(c.note || '')}</textarea></label><label class="row"><input type="checkbox" name="plan" checked> Fill tomorrow's study blocks from leftovers</label>
 <div class="row"><button class="btn pri">Save</button><button type="button" class="btn" data-act="modalClose">Cancel</button></div></form>`);
}
FORM.checkinSave = o => {
  const d = today();
  const r = dayRec(d);
  r.ticks = r.ticks || {};
  for (const k in o) if (k.startsWith('b_')) r.ticks[k.slice(2)] = true;
  S.logs.checkins[d] = { rating: num(o.rating), note: o.note || '' };
  let n = 0;
  if (o.plan) n = planDay(addDays(d, 1));
  closeModal();
  save('logs', 1);
  save('sched');
  toast(n ? `Check-in saved. Tomorrow: ${n} study blocks planned` : 'Check-in saved');
};
