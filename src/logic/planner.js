// The planner: scores what to study next, respects pins, targets and buffers, and plans days.

// ---------- Stage 2: explainable priority scoring, weekly targets, capacity and missed-day recovery ----------
// Scores replace the old fixed ordering. Each item carries the reasons behind its score so the app can say why.
const PL_DEF = { buffer: 10, interleave: true, targets: {} }; // buffer = % of a day's study time kept free; targets = hours per subject per week
const plc = () => Object.assign({}, PL_DEF, S.settings.planner || {});
const pins = () => S.study.pins || (S.study.pins = {});
const subjPri = s => (S.settings.planner?.pri || {})[s.id] || (s.low ? 'low' : 'normal');
function weekDays(d) {
  const x = pYmd(d);
  const m = addDays(d, -((x.getDay() + 6) % 7)); // Monday-start week
  return Array.from({ length: 7 }, (_, i) => addDays(m, i));
}
// Focused minutes per subject on a day: logged sittings, plus ticked study blocks that have no sitting overlapping them
function studyBySubj(d) {
  const out = {};
  const ss = S.study.sessions.filter(x => x.date === d);
  for (const x of ss) if (x.subj) out[x.subj] = (out[x.subj] || 0) + sitMins(x);
  const r = peekDay(d);
  for (const b of dayBlocks(d)) {
    if (b.kind !== 'study' || !(r.ticks || {})[b.id]) continue;
    const a = (r.assign || {})[b.id];
    if (!a || !a.subj) continue;
    const bs = tmin(b.start),
      be = bs + dur(b.start, b.end);
    if (
      ss.some(x => {
        const xs = tmin(x.start),
          xe = xs + dur(x.start, x.end);
        return xs < be && xe > bs;
      })
    )
      continue;
    out[a.subj] = (out[a.subj] || 0) + dur(b.start, b.end);
  }
  return out;
}
function plannedBySubj(d) {
  const out = {};
  const r = peekDay(d);
  for (const b of dayBlocks(d)) {
    if (b.kind !== 'study' || (r.ticks || {})[b.id]) continue;
    const a = (r.assign || {})[b.id];
    if (a && a.subj) out[a.subj] = (out[a.subj] || 0) + dur(b.start, b.end);
  }
  return out;
}
function weekStats(d) {
  const t = today(),
    days = weekDays(d || t);
  const done = {},
    plan = {};
  for (const x of days) {
    const a = studyBySubj(x);
    for (const k in a) done[k] = (done[k] || 0) + a[k];
    if (x >= t) {
      const p = plannedBySubj(x);
      for (const k in p) plan[k] = (plan[k] || 0) + p[k];
    }
  }
  return { days, done, plan };
}
function capacity(d) {
  const st = dayBlocks(d).filter(b => b.kind === 'study');
  let m = st.reduce((a, b) => a + dur(b.start, b.end), 0);
  if (d === today())
    m = st.reduce((a, b) => {
      const s = tmin(b.start),
        e = s + dur(b.start, b.end);
      return a + Math.max(0, e - Math.max(s, nowMin()));
    }, 0);
  return { total: m, usable: Math.round(m * (1 - plc().buffer / 100)) };
}
function nearExam() {
  const t = today(),
    near = {};
  for (const e of S.settings.exams || [])
    if (e.date >= t) {
      const d = diffDays(t, e.date);
      if (near[e.subj] == null || d < near[e.subj]) near[e.subj] = d;
    }
  return near;
}
function scoreItems(items) {
  const near = nearExam(),
    P = pins(),
    o = plc(),
    ws = weekStats();
  const stemBacklog = items.some(
    i => (i.kind === 'lec' || i.kind === 'ws') && subjPri(subj(i.subj) || {}) !== 'low',
  );
  const lastSeen = {};
  for (const x of S.study.sessions)
    if (x.subj && x.ch != null) {
      const k = x.subj + ':' + x.ch;
      if (!lastSeen[k] || x.date > lastSeen[k]) lastSeen[k] = x.date;
    }
  for (const i of items) {
    const R = [];
    let s = 0;
    const sb = subj(i.subj) || {};
    const stage = { lec: 40, ws: 30, tys: 15 }[i.kind] || 10;
    s += stage;
    s -= Math.min(20, (i.rank - 1) * 2); // keep chapters roughly in order
    if (i.part) {
      const left = i.est;
      const v = left <= 20 ? 6 : 15;
      s += v;
      R.push(left <= 20 ? 'small unfinished piece' : 'already started');
    }
    const pr = subjPri(sb);
    if (pr === 'low' && stemBacklog) {
      s -= 30;
      R.push('lower priority while other subjects have lectures or worksheets left');
    } else if (pr === 'high') {
      s += 12;
      R.push('subject set to high priority');
    }
    const ex = near[i.subj];
    if (ex != null && ex <= 28) {
      const v = Math.round((28 - ex) * 1.6);
      s += v;
      R.push(`exam in ${ex} day${ex === 1 ? '' : 's'}`);
      if (i.c && i.c.conf > 0 && i.c.conf <= 3) {
        s += 10;
        R.push('low confidence');
      }
    } else if (S.settings.examMode && i.c && i.c.conf > 0 && i.c.conf <= 3) {
      s += 8;
      R.push('low confidence');
    }
    const ev = typeof chapterEvidence === 'function' ? chapterEvidence(i.subj, i.ch) : null;
    if (ev && ev.n >= 2 && ev.pct < 55) {
      s += 10;
      R.push(`recent papers ${Math.round(ev.pct)}%`);
    }
    const tgt = +(o.targets || {})[i.subj] || 0;
    if (tgt > 0) {
      const got = (ws.done[i.subj] || 0) + (ws.plan[i.subj] || 0),
        short = tgt * 60 - got;
      if (short > 0) {
        const v = Math.min(15, Math.round((short / 60) * 3));
        s += v;
        R.push(`${fM(short)} short of this week’s target`);
      }
    }
    if (P[i.key] === 'pin') {
      s += 1000;
      R.unshift('pinned by you');
    }
    i.score = s;
    i.why = R.length
      ? R.slice(0, 3).join(' · ')
      : { lec: 'next lecture in order', ws: 'next worksheet in order', tys: 'TYS practice' }[
          i.kind
        ] || 'next in order';
    i.estNote =
      i.c && i.c[i.kind] && i.c[i.kind].t > 0
        ? pace(i.subj, i.kind).n
          ? 'from your past sittings'
          : 'from your sittings in other subjects'
        : 'rough default until you log a sitting';
  }
  return items;
}
queue = function () {
  const P = pins();
  const q = _queue().filter(i => P[i.key] !== 'skip');
  scoreItems(q);
  return q.sort((a, b) => b.score - a.score || a.stage - b.stage || a.rank - b.rank || a.si - b.si);
};
let skippedItems = () => {
  const P = pins();
  return _queue().filter(i => P[i.key] === 'skip');
};

// Fill a day's empty study blocks: respects the buffer, avoids back-to-back blocks of one subject when a close alternative exists.
planDay = function (d, force, opt = {}) {
  const r = dayRec(d);
  r.assign = r.assign || {};
  const taken = new Set(opt.taken || []);
  // An assignment only holds its item while its block still exists (a timetable or event can remove a block; the item is then free to plan again).
  const live = x => {
    let ids = null;
    return id => (ids = ids || new Set(dayBlocks(x).map(b => b.id))).has(id);
  };
  for (let i = 0, x = today(); x < d && i < 60; i++, x = addDays(x, 1)) {
    const o = peekDay(x);
    const has = live(x);
    for (const id in o.assign || {})
      if (!(o.ticks || {})[id] && o.assign[id].key && has(id)) taken.add(o.assign[id].key);
  }
  {
    const has = live(d);
    for (const id in r.assign) if (r.assign[id].key && has(id)) taken.add(r.assign[id].key);
  }
  const q = queue().filter(i => !taken.has(i.key));
  const used = new Set();
  const o = plc();
  const blocks = dayBlocks(d).filter(b => b.kind === 'study');
  const cap = capacity(d);
  let assigned = blocks
    .filter(b => r.assign[b.id] && !force)
    .reduce((a, b) => a + dur(b.start, b.end), 0);
  let cur = null,
    left = 0,
    n = 0,
    prevSubj = null;
  for (const b of blocks) {
    if (r.assign[b.id] && !force) {
      prevSubj = r.assign[b.id].subj;
      continue;
    }
    if (d === today() && tmin(b.start) + dur(b.start, b.end) <= nowMin()) continue;
    const len =
      d === today()
        ? Math.max(0, tmin(b.start) + dur(b.start, b.end) - Math.max(tmin(b.start), nowMin()))
        : dur(b.start, b.end);
    if (assigned > 0 && assigned + len > cap.usable + 5 && !(cur && left > 30)) {
      r.buffer = r.buffer || {};
      r.buffer[b.id] = 1;
      continue;
    } // keep as buffer
    if (!cur || left <= 30) {
      const avail = q.filter(i => !used.has(i.key));
      let pick = avail[0];
      if (
        o.interleave &&
        pick &&
        prevSubj &&
        pick.subj === prevSubj &&
        !(pins()[pick.key] === 'pin')
      ) {
        const lowOK = subjPri(subj(pick.subj) || {}) === 'low';
        const alt = avail
          .slice(1, 4)
          .find(
            i =>
              i.subj !== prevSubj &&
              pick.score - i.score <= 15 &&
              (lowOK || subjPri(subj(i.subj) || {}) !== 'low'),
          );
        if (alt) pick = alt;
      }
      cur = pick;
      left = cur ? cur.est : 0;
      if (cur) used.add(cur.key);
    }
    if (!cur) break;
    r.assign[b.id] = {
      key: cur.key,
      label: cur.label + (left < cur.est ? ' (continue)' : ''),
      subj: cur.subj,
      why: cur.why,
    };
    left -= len;
    assigned += len;
    n++;
    prevSubj = cur.subj;
    if (r.buffer) delete r.buffer[b.id];
  }
  return n;
};
