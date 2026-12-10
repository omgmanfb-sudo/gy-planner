// Re-plan dialog: previews a fresh plan for the coming days, with Undo.

// Missed-day recovery: re-plan the remaining days of a window from scratch (ticked work is kept), with a preview first.
function replanPreview(from, days) {
  const before = {},
    after = {};
  const keep = JSON.parse(JSON.stringify(S.sched.days));
  const ds = Array.from({ length: days }, (_, i) => addDays(from, i));
  for (const d of ds) {
    const r = peekDay(d);
    before[d] = dayBlocks(d)
      .filter(b => b.kind === 'study')
      .map(b => ({ b, a: (r.assign || {})[b.id], t: !!(r.ticks || {})[b.id] }));
  }
  for (const d of ds) {
    const r = dayRec(d);
    for (const id in r.assign || {}) if (!(r.ticks || {})[id]) delete r.assign[id];
    if (r.buffer) r.buffer = {};
  }
  for (const d of ds) planDay(d);
  for (const d of ds) {
    const r = peekDay(d);
    after[d] = dayBlocks(d)
      .filter(b => b.kind === 'study')
      .map(b => ({
        b,
        a: (r.assign || {})[b.id],
        t: !!(r.ticks || {})[b.id],
        buf: !!(r.buffer || {})[b.id],
      }));
  }
  const placed = new Set();
  for (const d of ds) for (const x of after[d]) if (x.a && x.a.key) placed.add(x.a.key);
  const q = queue();
  const unfit = q.filter(i => !placed.has(i.key)).slice(0, 8);
  const result = JSON.parse(JSON.stringify(S.sched.days));
  S.sched.days = keep; // preview only: put everything back
  let changed = 0;
  for (const d of ds)
    for (let k = 0; k < after[d].length; k++) {
      const A = before[d][k]?.a?.key,
        B = after[d][k]?.a?.key;
      if (A !== B) changed++;
    }
  return { ds, before, after, unfit, result, changed };
}
let replanUndo = null,
  replanPending = null;
ACT.replanAsk = ds => {
  const days = +(ds.n || 7);
  const from = today();
  const p = replanPreview(from, days);
  replanPending = p;
  const row = d =>
    `<div style="margin-bottom:8px"><div class="b small">${esc(fD(d, { weekday: 'short', day: 'numeric', month: 'short' }))}</div>${
      p.after[d]
        .map((x, k) => {
          const old = p.before[d][k]?.a;
          const ch = (old?.key || '') !== (x.a?.key || '');
          return `<div class="small" style="${ch ? '' : 'opacity:.65'}">${fT(x.b.start)} ${x.t ? '✓ ' : ''}${x.a ? esc(x.a.label) : x.buf ? '<span class="mute">Buffer (left free)</span>' : '<span class="mute">Empty</span>'}${ch && old ? ` <span class="mute">(was ${esc(old.label)})</span>` : ''}</div>`;
        })
        .join('') || '<div class="small mute">No study blocks</div>'
    }</div>`;
  openModal(`<h2>Re-plan the next ${days} days</h2><p class="small">Unticked study blocks from today on are filled again using your current priorities, keeping ${plc().buffer}% of each day free as buffer. Ticked work stays. ${p.changed} block${p.changed === 1 ? '' : 's'} change.</p>
 <div style="max-height:46vh;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:10px">${p.ds.map(row).join('')}</div>
 ${p.unfit.length ? `<p class="small"><b>Doesn’t fit in these ${days} days:</b> ${p.unfit.map(i => esc(i.label)).join('; ')}. They stay in your queue for later.</p>` : '<p class="small okc">Everything in your queue fits.</p>'}
 <div class="row"><button class="btn pri" data-act="replanGo">Apply</button><button class="btn" data-act="closeModal">Cancel</button></div>`);
};
ACT.replanGo = () => {
  if (!replanPending) return;
  replanUndo = JSON.parse(JSON.stringify(S.sched.days));
  S.sched.days = replanPending.result;
  replanPending = null;
  closeModal();
  save('sched');
  toast('Re-planned. Undo is in the message below', 9000);
  setTimeout(() => {
    const t = document.querySelector('#toast > div:last-child');
    if (t)
      t.insertAdjacentHTML(
        'beforeend',
        ' <button class="btn sm" data-act="replanUndo" style="margin-left:8px;background:var(--hi);color:var(--hiink);border:0">Undo</button>',
      );
  }, 30);
};
ACT.replanUndo = (ds, el) => {
  el?.closest('#toast > div')?.remove();
  if (!replanUndo) return;
  S.sched.days = replanUndo;
  replanUndo = null;
  save('sched');
  toast('Re-plan undone');
};
