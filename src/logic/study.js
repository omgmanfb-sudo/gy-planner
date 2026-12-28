// Subjects and chapters: lookups, status names, time estimates and the queue of what to study next.

const STAT = {
  todo: 'Not started',
  prog: 'In progress',
  done: 'Done',
  check: 'Done? Please confirm',
};
const KIND = {
  study: ['Study', 'var(--ink)'],
  gp: ['GP reading', '#e5484d'],
  trade: ['Trading', '#0891b2'],
  journal: ['Journal', '#0e7490'],
  meal: ['Meal', '#c9a227'],
  routine: ['Routine', '#9a9ca3'],
  break: ['Break', '#b8bac0'],
  exercise: ['Exercise', '#16a34a'],
  sleep: ['Sleep', '#4b4f8a'],
  review: ['Check-in', '#d97706'],
  school: ['School', '#0f766e'],
  other: ['Other', '#7b7d85'],
};
const KL = {
  lec: 'lectures',
  ws: 'tutorial worksheet',
  tys: 'TYS',
  paper: 'promo paper',
  recap: 'recap',
  free: 'Free study',
  hw: 'homework',
};
const UNIT = { lec: 'pages', ws: 'questions', tys: 'questions' };

// ---------- study model ----------
const subj = id => S.study.subjects.find(s => s.id === id);
const chap = (sid, n) => subj(sid)?.chapters.find(c => c.n == n);
const newChapter = (n, title) => ({
  n,
  title,
  lec: { s: 'todo', d: 0, t: 0 },
  ws: { s: 'todo', d: 0, t: 0 },
  tys: { s: 'todo' },
  conf: 0,
  note: '',
});
const scol = id => subj(id)?.color || 'var(--other)';
const sname = id => (subj(id)?.name || S.study.gone?.[id] || id || '').replace(/^H[12] /, '');
// What a logged sitting was, e.g. "Chemistry Ch 2 lectures" or "Free study".
const sitWhat = x =>
  [sname(x.subj), x.ch ? 'Ch ' + x.ch : x.kind === 'free' || x.kind === 'hw' ? '' : '(removed chapter)', KL[x.kind] || x.kind]
    .filter(Boolean)
    .join(' ');
// Focused minutes of a sitting: pauses taken out when known
const sitMins = x => {
  const sp = dur(x.start, x.end);
  return x.active != null && x.active > 0 && x.active <= sp + 1 ? x.active : sp;
};
function pace(sid, kind) {
  const f = x => x.kind === kind && x.to >= x.from && x.from != null;
  let m = 0,
    u = 0;
  for (const x of S.study.sessions.filter(x => f(x) && x.subj === sid)) {
    m += sitMins(x);
    u += x.to - x.from + 1;
  }
  if (u > 0) return { v: m / u, n: true };
  m = 0;
  u = 0;
  for (const x of S.study.sessions.filter(f)) {
    m += sitMins(x);
    u += x.to - x.from + 1;
  }
  return u > 0 ? { v: m / u, n: false } : { v: kind === 'lec' ? 7 : 8, n: false };
}
function estimate(sid, c, kind) {
  if (kind === 'tys' && !(c.tys && c.tys.t > 0 && pace(sid, 'tys').n)) return 120;
  const p = c[kind];
  if (p && p.t > 0) {
    return Math.max(15, Math.round((p.t - (p.d || 0)) * pace(sid, kind).v));
  }
  return kind === 'lec' ? 120 : 90;
}
const itemLabel = (sid, c, kind) => `${sname(sid)} Ch ${c.n} ${c.title} — ${KL[kind]}`;
function queue() {
  const out = [];
  const subs = S.study.subjects;
  subs.forEach((s, si) => {
    const low = s.low ? 1 : 0;
    let rank = {};
    for (const c of s.chapters) {
      const add = (kind, stage) => {
        rank[stage] = (rank[stage] || 0) + 1;
        out.push({
          key: `${s.id}:${c.n}:${kind}`,
          subj: s.id,
          ch: c.n,
          kind,
          stage,
          rank: rank[stage],
          si,
          label: itemLabel(s.id, c, kind),
          part: c[kind]?.s === 'prog',
          est: estimate(s.id, c, kind),
          c,
        });
      };
      const L = c.lec.s,
        W = c.ws.s,
        T = c.tys.s;
      if (L === 'prog') add('lec', low ? 3 : 0);
      else if (L === 'todo') add('lec', low ? 4 : 1);
      else {
        if (W === 'prog') add('ws', low ? 3 : 0);
        else if (W === 'todo') add('ws', low ? 5 : 2);
        else if (T === 'prog') add('tys', low ? 3 : 0);
        else if (T === 'todo') add('tys', low ? 7 : 6);
      }
    }
  });
  // partly done first, then lectures, then worksheets; chapters in order; subjects take turns; lowest-priority subjects last
  return out.sort((a, b) => a.stage - b.stage || a.rank - b.rank || a.si - b.si);
}
const checks = () => {
  const r = [];
  for (const s of S.study.subjects)
    for (const c of s.chapters)
      for (const k of ['lec', 'ws', 'tys'])
        if (c[k].s === 'check') r.push({ subj: s.id, c, kind: k });
  return r;
};
// Remove, reorder chapters: renumber 1..n and carry every reference (sittings, mistakes, schedule slots) with the chapter
function chRenum(sub, order) {
  const map = {};
  order.forEach((c, i) => {
    map[c.n] = i + 1;
  });
  const gone = new Set(sub.chapters.filter(c => !order.includes(c)).map(c => c.n));
  for (const x of S.study.sessions)
    if (x.subj === sub.id) {
      if (gone.has(+x.ch)) x.ch = null;
      else if (map[x.ch]) x.ch = map[x.ch];
    }
  for (const e of S.study.errors || [])
    if (e.subj === sub.id && e.ch && map[e.ch]) e.ch = map[e.ch];
  for (const d in S.sched.days) {
    const r = S.sched.days[d];
    for (const id in r.assign || {}) {
      const a = r.assign[id];
      if (!a.key) continue;
      const m = a.key.split(':');
      if (m[0] !== sub.id) continue;
      if (gone.has(+m[1])) delete r.assign[id];
      else if (map[m[1]]) {
        const nn = map[m[1]];
        a.key = `${m[0]}:${nn}:${m[2]}`;
        a.label = String(a.label || '').replace(/Ch \d+/, 'Ch ' + nn);
      }
    }
  }
  order.forEach((c, i) => {
    c.n = i + 1;
  });
  sub.chapters = order;
  save('study');
  save('sched');
}
