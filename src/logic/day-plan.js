// Builds each day's timetable from your templates, events and ticks, and fills empty study blocks.

// ---------- schedule model ----------
function modeFor(d) {
  const st = S.settings;
  if (st.mode && st.mode !== 'auto') return st.mode;
  return !st.termStart || d < st.termStart ? 'holiday' : 'term'; // no term date set: still the holiday
}
function tplBlocks(d) {
  const t = S.sched.templates[modeFor(d)] || S.sched.templates.holiday;
  return t[pYmd(d).getDay()] || t[0] || [];
}
const dayRec = d => S.sched.days[d] || (S.sched.days[d] = { assign: {}, ticks: {}, note: '' });
const peekDay = d => S.sched.days[d] || { assign: {}, ticks: {} };
function baseBlocks(d) {
  const r = S.sched.days[d];
  return ((r && r.blocks) || tplBlocks(d)).slice().sort((a, b) => tmin(a.start) - tmin(b.start));
}
const hhmm = m => {
  m = ((Math.round(m) % 1440) + 1440) % 1440;
  return pad(Math.floor(m / 60)) + ':' + pad(m % 60);
};
// Events can change the day: "block" frees the clashing time (blocks trimmed or skipped), "push" moves later blocks back by the event's length.
const EFFECTS = {
  none: 'Doesn’t change my blocks',
  block: 'Takes over that time (clashing blocks skipped)',
  push: 'Pushes later blocks back',
};
function dayBlocks(d) {
  let bl = baseBlocks(d).map(b => ({ ...b }));
  const evs = S.sched.events
    .filter(e => e.date === d && e.start && e.end && e.effect && e.effect !== 'none')
    .sort((a, b) => tmin(a.start) - tmin(b.start));
  for (const e of evs) {
    const es = tmin(e.start),
      ee = es + Math.max(1, dur(e.start, e.end));
    const out = [];
    for (const b of bl) {
      const bs = tmin(b.start),
        be = bs + dur(b.start, b.end);
      if (e.effect === 'block') {
        if (be <= es || bs >= ee) {
          out.push(b);
          continue;
        }
        if (bs < es) out.push({ ...b, end: hhmm(es), moved: e.title });
        if (be > ee)
          out.push({ ...b, id: bs < es ? b.id + '~2' : b.id, start: hhmm(ee), moved: e.title });
      } else {
        // push
        if (be <= es) {
          out.push(b);
          continue;
        }
        const D = ee - es;
        if (bs < es) {
          out.push({ ...b, end: hhmm(es), moved: e.title });
          out.push({
            ...b,
            id: b.id + '~2',
            start: hhmm(ee),
            end: hhmm(ee + be - es),
            moved: e.title,
          });
        } else out.push({ ...b, start: hhmm(bs + D), end: hhmm(be + D), moved: e.title });
      }
    }
    out.push({
      id: 'ev' + e.id,
      start: e.start,
      end: e.end,
      title: e.title,
      kind: 'other',
      ev: e.id,
    });
    bl = out;
  }
  return bl.sort((a, b) => tmin(a.start) - tmin(b.start));
}
// Where a queue item is placed in the schedule, from today on
function slotsFor(key) {
  const out = [];
  const t = today();
  for (const d of Object.keys(S.sched.days)
    .filter(x => x >= t)
    .sort()) {
    const r = S.sched.days[d];
    if (!r.assign) continue;
    let bl = null;
    for (const id in r.assign) {
      const a = r.assign[id];
      if (a.key !== key || (r.ticks || {})[id]) continue;
      bl = bl || dayBlocks(d);
      const b = bl.find(x => x.id === id);
      if (!b) continue;
      out.push({ d, id, start: b.start, end: b.end, cont: /\(continue\)/.test(a.label || '') });
    }
  }
  return out.sort((a, b) => a.d.localeCompare(b.d) || tmin(a.start) - tmin(b.start));
}
function dayEvents(d) {
  return S.sched.events
    .filter(e => e.date === d)
    .sort((a, b) => (tmin(a.start) ?? 1e9) - (tmin(b.start) ?? 1e9))
    .concat(
      S.study.papers
        .filter(p => p.date === d)
        .map(p => ({
          id: 'pp' + p.id,
          date: d,
          start: '',
          end: '',
          title: ({ promo: 'Promo paper', other: 'Paper' }[pType(p)] || ptName(pType(p))) + ': ' + sname(p.subj) + ' — ' + p.title,
          kind: 'study',
          paper: p.id,
        })),
    );
}
function plannedStudy(d) {
  return dayBlocks(d)
    .filter(b => b.kind === 'study')
    .reduce((a, b) => a + dur(b.start, b.end), 0);
}
function actualStudy(d) {
  const ss = S.study.sessions.filter(x => x.date === d);
  let m = ss.reduce((a, x) => a + sitMins(x), 0);
  const r = peekDay(d);
  for (const b of dayBlocks(d))
    if (b.kind === 'study' && r.ticks && r.ticks[b.id]) {
      const bs = tmin(b.start),
        be = bs + dur(b.start, b.end);
      const over = ss.some(x => {
        const xs = tmin(x.start),
          xe = xs + dur(x.start, x.end);
        return xs < be && xe > bs;
      });
      if (!over) m += dur(b.start, b.end);
    }
  return m;
}
function planDay(d, force) {
  const r = dayRec(d);
  r.assign = r.assign || {};
  const taken = new Set();
  for (let i = 0, x = today(); x < d && i < 60; i++, x = addDays(x, 1)) {
    const o = peekDay(x);
    for (const id in o.assign || {})
      if (!(o.ticks || {})[id] && o.assign[id].key) taken.add(o.assign[id].key);
  }
  for (const id in r.assign) if (r.assign[id].key) taken.add(r.assign[id].key);
  const q = queue().filter(i => !taken.has(i.key));
  let qi = 0,
    left = 0,
    cur = null,
    n = 0;
  for (const b of dayBlocks(d).filter(b => b.kind === 'study')) {
    if (r.assign[b.id] && !force) continue;
    if (d === today() && tmin(b.start) + dur(b.start, b.end) <= nowMin()) continue;
    const len = dur(b.start, b.end);
    if (!cur || left <= 30) {
      cur = q[qi++];
      left = cur ? cur.est : 0;
    }
    if (!cur) break;
    r.assign[b.id] = {
      key: cur.key,
      label: cur.label + (left < cur.est ? ' (continue)' : ''),
      subj: cur.subj,
    };
    left -= len;
    n++;
  }
  return n;
}
function missed() {
  const out = [];
  const t = today();
  const seen = {};
  for (let i = 14; i >= 1; i--) {
    const d = addDays(t, -i),
      r = S.sched.days[d];
    if (!r || !r.assign) continue;
    for (const id in r.assign) {
      const a = r.assign[id];
      if (!a || (r.ticks || {})[id] || a.dismissed) continue;
      // The task may be one Orbit doesn't know (a slot filled in from outside the app): then it just isn't done yet.
      const [s, n, k] = String(a.key || '').split(':');
      const st = chap(s, n)?.[k]?.s;
      const done = st === 'done' || st === 'check';
      if (done) continue;
      seen[a.key || a.label] = (seen[a.key || a.label] || 0) + 1;
      out.push({ d, id, a, carry: 0 });
    }
  }
  for (const o of out) o.carry = seen[o.a.key || o.a.label];
  return out;
}
function curBlock() {
  const d = today(),
    nm = nowMin();
  return dayBlocks(d).find(b => {
    const s = tmin(b.start);
    return nm >= s && nm < s + dur(b.start, b.end);
  });
}
function nextBlock() {
  const d = today(),
    nm = nowMin();
  return dayBlocks(d).find(b => tmin(b.start) > nm);
}
const dayOv = d => {
  const r = dayRec(d);
  if (!r.blocks) r.blocks = clone(tplBlocks(d));
  return r;
};
const tplArr = () => {
  const m = tabs.tpl || 'holiday',
    w = +(tabs.tplDay ?? 1);
  const t = S.sched.templates[m];
  t[w] = clone(t[w] || []);
  return t[w];
};
