// One row of the day's timetable, with its tick box and focus button.

// ---------- Today ----------
function blockRow(d, b, opts) {
  const r = peekDay(d),
    done = !!(r.ticks || {})[b.id],
    as = (r.assign || {})[b.id];
  const nm = nowMin(),
    s = tmin(b.start),
    e = s + dur(b.start, b.end);
  const isT = d === today();
  const cls = [
    'blk',
    done ? 'done' : '',
    isT && nm >= s && nm < e ? 'now' : '',
    isT && nm >= e ? 'past' : '',
  ].join(' ');
  const col = b.kind === 'study' && as?.subj ? scol(as.subj) : (KIND[b.kind] || KIND.other)[1];
  const canFocus = b.kind === 'study' && isT && !done;
  const on = canFocus && focusOn(d, b);
  return `<div class="${cls}" style="--c:${col}"><div class="t">${fT(b.start)}<small>${fM(dur(b.start, b.end))}</small></div><div class="k"></div>
 <div><div class="ttl">${esc(b.title)}</div>${as ? `<div class="as${as.subj ? ' s' : ''}"><b>${esc(as.label)}</b></div>` : b.kind === 'study' && opts?.plan ? `<div class="as">Nothing assigned · <a href="#" data-act="plan1" data-d="${d}" data-b="${b.id}">fill from leftovers</a></div>` : ''}</div>
 <div class="end">${on ? `<a class="btn sm infocus" href="#focus" title="Open the focus timer">${ico('focus', 1)}${focusState(S.logs.timer)}</a>` : canFocus ? `<button class="btn sm icon" data-act="focusBlock" data-b="${b.id}" aria-label="Focus on ${esc(as ? as.label : b.title)}" title="Start the focus timer">${ico('focus')}</button>` : ''}<input type="checkbox" aria-label="Done: ${esc(b.title)}" data-act="tick" data-d="${d}" data-b="${b.id}" ${done ? 'checked' : ''}></div></div>`;
}
// The day's rows. Blocks that are over and ticked fold into one line, so the list starts near now.
let earlierOpen = false;
function dayRows(d, bl) {
  const t = peekDay(d).ticks || {};
  let n = 0;
  if (d === today()) while (bl[n] && t[bl[n].id] && tmin(bl[n].start) + dur(bl[n].start, bl[n].end) <= nowMin()) n++;
  const rows = L => L.map(b => blockRow(d, b, { plan: 1 })).join('');
  if (n < 2) return rows(bl);
  return `<details class="earlier"${earlierOpen ? ' open' : ''}><summary>${ico('right')}${n} done earlier</summary>${rows(bl.slice(0, n))}</details>${rows(bl.slice(n))}`;
}
document.addEventListener(
  'toggle',
  e => {
    if (e.target.classList?.contains('earlier')) earlierOpen = e.target.open;
  },
  true,
);
ACT.tick = (ds, el) => {
  const r = dayRec(ds.d);
  r.ticks = r.ticks || {};
  r.ticks[ds.b] = el.checked;
  save('sched');
  const a = (r.assign || {})[ds.b];
  const b = dayBlocks(ds.d).find(x => x.id === ds.b);
  if (el.checked && a && a.key && b) {
    const [s, n, k] = a.key.split(':');
    const c = chap(s, n);
    openLog(
      {
        subj: s,
        ch: n,
        kind: k,
        date: ds.d,
        start: b.start,
        end: b.end,
        from: c && c[k] && c[k].d ? c[k].d + 1 : '',
      },
      true,
    );
  }
};
ACT.focusBlock = ds => {
  const d = today();
  const b = dayBlocks(d).find(x => x.id === ds.b);
  if (!b) return;
  // A timer that is already running is never replaced, or its time would be lost.
  if (S.logs.timer) {
    if (!focusOn(d, b)) toast('A timer is already running. Stop it before starting another.');
    location.hash = 'focus';
    return;
  }
  const a = (peekDay(d).assign || {})[b.id];
  const left = Math.max(5, Math.round(tmin(b.start) + dur(b.start, b.end) - nowMin()));
  S.logs.timer = {
    mode: 'block',
    day: d,
    block: b.id,
    key: a?.key || '',
    label: a ? a.label : b.title,
    len: left,
    brk: 10,
    phase: 'focus',
    at: Date.now(),
    acc: 0,
    fStart: clockNow(),
    paused: false,
    segs: [],
  };
  save('logs', 1);
  location.hash = 'focus';
  render();
};
// Ticking a homework block records the time and asks whether it's finished.
{
  const _tick = ACT.tick;
  ACT.tick = (ds, el) => {
    const r = peekDay(ds.d);
    const a = (r.assign || {})[ds.b];
    if (!a || !a.key || !a.key.startsWith('hw:')) return _tick(ds, el);
    const rr = dayRec(ds.d);
    rr.ticks = rr.ticks || {};
    rr.ticks[ds.b] = el.checked;
    const h = hwAll().find(x => 'hw:' + x.id === a.key);
    const b = dayBlocks(ds.d).find(x => x.id === ds.b);
    if (h && b) {
      const len = dur(b.start, b.end);
      h.spent = Math.max(0, (+h.spent || 0) + (el.checked ? len : -len));
      if (el.checked && h.status === 'todo') h.status = 'doing';
    }
    save('sched', 1);
    save('study');
    if (el.checked && h)
      openModal(
        `<h2>${esc(h.title)}</h2><p>Is this homework finished?</p><div class="row"><button class="btn pri" data-act="hwSet" data-id="${h.id}" data-v="done">Yes, done</button><button class="btn" data-act="closeModal">Not yet</button></div>`,
      );
  };
}
// Estimated blocks are labelled wherever the day is shown
{
  const _br = blockRow;
  blockRow = function (d, b, o) {
    const h = _br(d, b, o);
    return b.est
      ? h.replace(
          `<div class="ttl">${esc(b.title)}</div>`,
          `<div class="ttl">${esc(b.title)} <span class="pill" title="No timetable for this day yet: school hours are an estimate">estimated</span></div>`,
        )
      : h;
  };
}
