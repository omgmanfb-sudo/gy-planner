// Spaced recap: works out which finished chapters are due for a quick review.

// ---------- 6. Recap reminders ----------
const RECAP_GAPS = [7, 21, 45, 90];
const recapKey = (s, c) => s.id + ':' + c.n;
const recapReady = c => [c.lec.s, c.ws.s].every(x => x === 'done' || x === 'check');
// First recap dates for finished chapters that have none, as { "chem:2": "2026-12-07" }. A chapter you just finished counts
// from today. Several at once are spread over two weeks, so they don't all come due together.
function firstRecaps() {
  const R = S.study.recap || {};
  const keys = S.study.subjects.flatMap(s =>
    s.chapters.filter(c => recapReady(c) && !R[recapKey(s, c)]).map(c => recapKey(s, c)),
  );
  const t = today();
  return Object.fromEntries(
    keys.map((k, i) => [k, keys.length === 1 ? t : addDays(t, (i % 14) - 7)]),
  );
}
// Writes those dates down. Runs when Revision is saved (see recap-card.js), never while a page is being drawn.
function startRecaps() {
  const R = S.study.recap || (S.study.recap = {});
  const first = firstRecaps();
  for (const k in first) R[k] = { first: first[k], done: [] };
}
function recapList() {
  const R = S.study.recap || {};
  const first = firstRecaps();
  const out = [];
  for (const s of S.study.subjects)
    for (const c of s.chapters) {
      if (!recapReady(c)) continue;
      const k = recapKey(s, c);
      const r = R[k] || { first: first[k], done: [] };
      const last = r.done.length ? r.done[r.done.length - 1] : r.first;
      const gap = RECAP_GAPS[Math.min(r.done.length, RECAP_GAPS.length - 1)];
      const due = addDays(last, gap);
      out.push({ k, s, c, due, n: r.done.length, conf: c.conf || 0 });
    }
  return out.sort((a, b) => a.due.localeCompare(b.due) || (a.conf || 9) - (b.conf || 9));
}
