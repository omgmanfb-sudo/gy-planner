// Homework and class tests: when they are due and how they join the study queue.

// ---------- homework and assessments in the planner ----------
const hwOpen = () => hwAll().filter(h => h.status !== 'done');
const hwLeft = h => Math.max(15, (+h.est || 30) - (+h.spent || 0));
// Adds minutes to a homework's own time, or takes them back.
function hwSpend(h, mins) {
  h.spent = Math.max(0, (+h.spent || 0) + mins);
  if (mins > 0 && h.status === 'todo') h.status = 'doing';
}
// Keeps a homework's time in step with its sittings: was = the sitting before (if any), now = the sitting that replaces it (if any).
function hwSitting(was, now) {
  for (const [x, sign] of [[was, -1], [now, 1]]) {
    const h = x?.hw && hwAll().find(y => y.id === x.hw);
    if (h) hwSpend(h, sign * sitMins(x));
  }
}
function hwScore(h) {
  const t = today(),
    dd = diffDays(t, h.due || addDays(t, 14));
  let s, w;
  if (dd < 0) {
    s = 130;
    w = `overdue by ${-dd} day${dd === -1 ? '' : 's'}`;
  } else if (dd === 0) {
    s = 110;
    w = 'due today';
  } else if (dd === 1) {
    s = 95;
    w = 'due tomorrow';
  } else {
    s = Math.max(20, 85 - dd * 6);
    w = `due in ${dd} days`;
  }
  if (+h.spent > 0) {
    s += 5;
    w += ' · already started';
  }
  return { s, w };
}
{
  const _q = queue;
  queue = function () {
    const q = _q();
    const P = pins();
    for (const h of hwOpen().filter(h => h.kind !== 'test')) {
      const key = 'hw:' + h.id;
      if (P[key] === 'skip') continue;
      const { s, w } = hwScore(h);
      q.push({
        key,
        subj: h.subj,
        ch: h.ch || '',
        kind: 'hw',
        stage: 0,
        rank: 1,
        si: 0,
        label: `${h.subj ? sname(h.subj) + ' ' : ''}Homework — ${h.title}`,
        part: +h.spent > 0,
        est: hwLeft(h),
        c: null,
        hw: h.id,
        score: s + (P[key] === 'pin' ? 1000 : 0),
        why: (P[key] === 'pin' ? 'pinned by you · ' : '') + w,
        estNote: 'your estimate',
      });
    }
    return q.sort(
      (a, b) => b.score - a.score || a.stage - b.stage || a.rank - b.rank || a.si - b.si,
    );
  };
}
{
  const _sk = skippedItems;
  skippedItems = function () {
    const P = pins();
    return _sk().concat(
      hwOpen()
        .filter(h => h.kind !== 'test' && P['hw:' + h.id] === 'skip')
        .map(h => ({
          key: 'hw:' + h.id,
          subj: h.subj,
          kind: 'hw',
          label: `Homework — ${h.title}`,
          est: hwLeft(h),
        })),
    );
  };
}
// Class tests and assessments count like exams for their subject (they lift its chapters as the date nears).
{
  const _ne = nearExam;
  nearExam = function () {
    const n = _ne(),
      t = today();
    for (const h of hwOpen().filter(h => h.kind === 'test' && h.subj && h.due >= t)) {
      const d = diffDays(t, h.due);
      if (n[h.subj] == null || d < n[h.subj]) n[h.subj] = d;
    }
    return n;
  };
}
{
  const _m = missed;
  missed = function () {
    return _m().filter(o => {
      if (!o.a.key || !o.a.key.startsWith('hw:')) return true;
      const h = hwAll().find(x => 'hw:' + x.id === o.a.key);
      return h && h.status !== 'done';
    });
  };
}
// Will open homework fit before it's due? Walk due dates in order, using usable study time from today up to the day before.
function hwRisk() {
  const t = today();
  const L = hwOpen()
    .filter(h => h.kind !== 'test' && h.due)
    .sort((a, b) => a.due.localeCompare(b.due));
  let need = 0,
    have = 0,
    x = t;
  const out = [];
  for (const h of L) {
    need += hwLeft(h);
    if (h.due <= t) have = Math.max(have, capacity(t).usable);
    else for (let i = 0; x < h.due && i < 60; i++, x = addDays(x, 1)) have += capacity(x).usable;
    if (need > have) out.push({ h, need, have });
  }
  return out;
}
// Free study time per day this week, after school, CCA and travel.
function termWeek(d) {
  return weekDays(d || today()).map(x => ({
    d: x,
    mode: modeFor(x),
    brk: inBreak(x),
    c: commitmentsOn(x),
    cap: capacity(x),
    due: hwAll().filter(h => h.due === x && h.status !== 'done'),
  }));
}
