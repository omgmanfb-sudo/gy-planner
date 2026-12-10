// How sure you are of each chapter: evidence from sessions, papers, mistakes and recall.

// ---------- Stage 3: academic evidence — papers, mistakes, recall checks and chapters connected ----------
const SKILLS = [
  ['concept', 'Concept gap'],
  ['method', 'Method / steps'],
  ['interp', 'Misread the question'],
  ['careless', 'Careless slip'],
  ['time', 'Ran out of time'],
];
const FOLLOW = [
  ['review', 'Review the concept'],
  ['redo', 'Redo this question'],
  ['similar', 'Do a similar question'],
  ['timed', 'Timed mini-set'],
];
const RECALL = [
  ['explain', 'Explain it without notes'],
  ['unfamiliar', 'Solve an unfamiliar question'],
  ['formulae', 'Recall key formulae / definitions'],
  ['timed', 'Apply under time pressure'],
];
const skName = k => (SKILLS.find(x => x[0] === k) || [, ''])[1];
// Mistake state: open → corrected (got it right on a later re-test, at least a day after logging) → retired (5 correct re-tests).
function errState(e) {
  if (e.done) return 'retired';
  if (e.corrected) return 'corrected';
  return 'open';
}
const errOpen = e => errState(e) === 'open';
// Evidence for a chapter, newest weighted most. Never a grade: just what the records show.
function chapterEvidence(sid, n) {
  const t = today();
  const ps = S.study.papers.filter(
    p => p.subj === sid && +p.ch === +n && p.score != null && p.marks,
  );
  let w = 0,
    sum = 0,
    last = '';
  for (const p of ps) {
    const age = Math.max(0, diffDays(p.date || t, t));
    const wt = age <= 14 ? 1 : age <= 45 ? 0.6 : 0.3;
    w += wt;
    sum += wt * ((p.score / p.marks) * 100);
    if ((p.date || '') > last) last = p.date || '';
  }
  const es = S.study.errors.filter(e => e.subj === sid && String(e.ch) === String(n));
  const c = chap(sid, n) || {};
  const rc = c.recall || {};
  const timed = ps.filter(p => p.taken && p.allowed);
  const overTime = timed.filter(p => +p.taken > +p.allowed).length;
  return {
    n: ps.length,
    pct: ps.length ? sum / w : null,
    last,
    open: es.filter(errOpen).length,
    corrected: es.filter(e => errState(e) !== 'open').length,
    mistakes: es.length,
    recall: RECALL.filter(([k]) => rc[k]).length,
    recallOf: RECALL.length,
    conf: c.conf || 0,
    timed: timed.length,
    overTime,
  };
}
function evidenceLabel(ev) {
  if (!ev.n) return { t: 'No paper evidence yet', c: 'mute' };
  const s = ev.n === 1 ? '1 paper' : ev.n + ' papers';
  const p = Math.round(ev.pct);
  return {
    t: `${p}% over ${s}${ev.n < 3 ? ' (small sample)' : ''}`,
    c: p >= 70 ? 'okc' : p >= 55 ? 'warnc' : 'badc',
  };
}
// Best next actions for a subject: short, concrete, from the records.
function nextActions(sid) {
  const s = subj(sid);
  if (!s) return [];
  const out = [];
  const t = today();
  const due = S.study.errors.filter(e => e.subj === sid && !e.done && e.next <= t);
  if (due.length)
    out.push({
      t: `Re-test ${due.length} mistake${due.length > 1 ? 's' : ''} due today`,
      go: 'errors',
    });
  const weak = s.chapters
    .map(c => ({ c, ev: chapterEvidence(sid, c.n) }))
    .filter(x => x.ev.n && x.ev.pct < 55)
    .sort((a, b) => a.ev.pct - b.ev.pct);
  if (weak[0])
    out.push({
      t: `Redo Ch ${weak[0].c.n} ${weak[0].c.title}: ${Math.round(weak[0].ev.pct)}% on recent papers`,
      ch: weak[0].c.n,
    });
  const openM = s.chapters
    .map(c => ({
      c,
      n: S.study.errors.filter(e => e.subj === sid && String(e.ch) === String(c.n) && errOpen(e))
        .length,
    }))
    .filter(x => x.n >= 2)
    .sort((a, b) => b.n - a.n);
  if (openM[0])
    out.push({ t: `Ch ${openM[0].c.n} has ${openM[0].n} unresolved mistakes`, ch: openM[0].c.n });
  const noEv = s.chapters.filter(
    c =>
      (c.lec.s === 'done' || c.lec.s === 'check') &&
      (c.ws.s === 'done' || c.ws.s === 'check') &&
      !chapterEvidence(sid, c.n).n,
  );
  if (noEv.length)
    out.push({
      t: `${noEv.length} finished chapter${noEv.length > 1 ? 's have' : ' has'} no TYS score yet, e.g. Ch ${noEv[0].n} ${noEv[0].title}`,
      ch: noEv[0].n,
    });
  const confGap = s.chapters
    .map(c => ({ c, ev: chapterEvidence(sid, c.n) }))
    .find(x => x.c.conf >= 4 && x.ev.n && x.ev.pct < 55);
  if (confGap)
    out.push({
      t: `Ch ${confGap.c.n}: you rate it ${confGap.c.conf}/5 but papers say ${Math.round(confGap.ev.pct)}%`,
      ch: confGap.c.n,
    });
  const tp = S.study.papers.filter(p => p.subj === sid && p.taken && p.allowed);
  if (tp.length >= 2 && tp.filter(p => +p.taken > +p.allowed).length / tp.length >= 0.5)
    out.push({ t: 'Most timed papers ran over time: practise under timed conditions' });
  return out.slice(0, 4);
}
function readiness(sid) {
  const s = subj(sid);
  const n = s.chapters.length || 1;
  const cov = s.chapters.filter(
    c => (c.lec.s === 'done' || c.lec.s === 'check') && (c.ws.s === 'done' || c.ws.s === 'check'),
  ).length;
  const t = today();
  const recent = S.study.papers.filter(
    p => p.subj === sid && p.score != null && p.marks && diffDays(p.date || t, t) <= 45,
  );
  const acc = recent.length
    ? recent.reduce((a, p) => a + (p.score / p.marks) * 100, 0) / recent.length
    : null;
  const tp = S.study.papers.filter(p => p.subj === sid && p.taken && p.allowed);
  const open = S.study.errors.filter(e => e.subj === sid && errOpen(e)).length;
  return {
    cov,
    n,
    acc,
    recentN: recent.length,
    timedN: tp.length,
    onTime: tp.filter(p => +p.taken <= +p.allowed).length,
    open,
  };
}
