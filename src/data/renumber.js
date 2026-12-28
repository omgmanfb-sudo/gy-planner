// Renumbers a subject's chapters after one is removed or moved, and carries everything stored under a chapter number.

// Where chapter numbers are stored: sittings, mistakes, papers and homework (their ch), pins ("chem:2:tys"),
// recaps ("chem:2"), timetable slots (key and label) and a running timer (key and label).
const CH_SECS = ['study', 'sched', 'logs'];
let chUndo = null; // the last removal, so one Undo can put every section back together

// order = the chapters that stay, in their new order. why = set when a chapter is being removed: a copy of each
// changed section is kept in Undo and history first.
function chRenum(sub, order, why) {
  const before = Object.fromEntries(CH_SECS.map(x => [x, JSON.stringify(S[x])]));
  const map = {};
  order.forEach((c, i) => {
    map[c.n] = i + 1;
  });
  const gone = new Set(sub.chapters.filter(c => !order.includes(c)).map(c => c.n));

  // Records keep their place in the lists. Those of a removed chapter stay, without a chapter.
  const carry = (list, none) => {
    for (const x of list || []) {
      if (x.subj !== sub.id || !x.ch) continue;
      if (gone.has(+x.ch)) x.ch = none;
      else if (map[x.ch]) x.ch = typeof x.ch === 'string' ? String(map[x.ch]) : map[x.ch];
    }
  };
  carry(S.study.sessions, null);
  carry(S.study.papers, null);
  carry(S.study.errors, '');
  carry(S.study.hw, '');

  // Pins and recaps are rebuilt in one go, so two chapters that swap places don't overwrite each other.
  const rekey = obj => {
    const out = {};
    for (const k in obj) {
      const [s, n, ...rest] = k.split(':');
      if (s !== sub.id) out[k] = obj[k];
      else if (!gone.has(+n)) out[[s, map[n] || n, ...rest].join(':')] = obj[k];
    }
    return out;
  };
  if (S.study.pins) S.study.pins = rekey(S.study.pins);
  if (S.study.recap) S.study.recap = rekey(S.study.recap);

  // A slot or timer that points at a chapter which now has another number.
  const point = (a, n, kind) => {
    a.label = String(a.label || '').replace(new RegExp(`\\bCh ${n}\\b`), 'Ch ' + map[n]);
    a.key = `${sub.id}:${map[n]}:${kind}`;
  };
  for (const d in S.sched.days) {
    const r = S.sched.days[d];
    for (const id in r.assign || {}) {
      const a = r.assign[id];
      const [s, n, kind] = String(a.key || '').split(':');
      if (s !== sub.id) continue;
      if (map[n]) point(a, n, kind);
      else if (gone.has(+n)) {
        // Work you ticked stays on its day, with its name and subject. A slot still to do goes.
        if ((r.ticks || {})[id]) {
          delete a.key;
          a.subj = sub.id;
        } else delete r.assign[id];
      }
    }
  }
  const T = S.logs.timer;
  if (T && T.key) {
    const [s, n, kind] = T.key.split(':');
    if (s === sub.id && map[n]) point(T, n, kind);
    else if (s === sub.id && gone.has(+n)) T.key = `${s}::${kind}`; // still logs to the subject
  }
  for (const f of ['focusKey', 'fitKey'])
    if (tabs[f]) tabs[f] = Object.keys(rekey({ [tabs[f]]: 1 }))[0];

  order.forEach((c, i) => {
    c.n = i + 1;
  });
  sub.chapters = order;

  const changed = CH_SECS.filter(x => JSON.stringify(S[x]) !== before[x]);
  if (why) for (const x of changed) keepCopy(x, JSON.parse(before[x]), why);
  saveTogether(changed);
  chUndo = why
    ? { before, after: Object.fromEntries(changed.map(x => [x, JSON.stringify(S[x])])) }
    : null;
}
// Saves several sections, drawing the page once at the end.
const saveTogether = secs => secs.forEach((x, i) => save(x, i < secs.length - 1));

// Puts every section back as it was before the removal. Refused once any of them has changed since, so nothing newer is lost.
function chRestore() {
  const u = chUndo;
  chUndo = null;
  if (!u) return false;
  const secs = Object.keys(u.after);
  if (secs.some(x => JSON.stringify(S[x]) !== u.after[x])) return false;
  for (const x of secs) S[x] = JSON.parse(u.before[x]);
  saveTogether(secs);
  return true;
}
