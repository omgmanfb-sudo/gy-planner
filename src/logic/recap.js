// Spaced recap: works out which finished chapters are due for a quick review.

// ---------- 6. Recap reminders ----------
const RECAP_GAPS = [7, 21, 45, 90];
function recapList() {
  const R = S.study.recap || (S.study.recap = {});
  const t = today();
  const out = [];
  let i = 0;
  let dirty = false;
  for (const s of S.study.subjects)
    for (const c of s.chapters) {
      const dn = x => x === 'done' || x === 'check';
      if (!dn(c.lec.s) || !dn(c.ws.s)) continue;
      const k = s.id + ':' + c.n;
      if (!R[k]) {
        R[k] = { first: addDays(t, (i++ % 14) - 7), done: [] };
        dirty = true;
      }
      const r = R[k];
      const last = r.done.length ? r.done[r.done.length - 1] : r.first;
      const gap = RECAP_GAPS[Math.min(r.done.length, RECAP_GAPS.length - 1)];
      const due = addDays(last, gap);
      out.push({ k, s, c, due, n: r.done.length, conf: c.conf || 0 });
    }
  if (dirty) {
    S.study._u = Date.now();
    lsSet('study', S.study);
    push('study');
  }
  return out.sort((a, b) => a.due.localeCompare(b.due) || (a.conf || 9) - (b.conf || 9));
}
