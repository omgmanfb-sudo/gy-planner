// Projects when each subject will be finished at your current pace.

// ---------- 5. Will I finish? ----------
function followThrough() {
  let p = 0,
    a = 0;
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today(), -i);
    const pl = plannedStudy(d);
    if (!pl) continue;
    p += pl;
    a += actualStudy(d);
  }
  return p >= 120 ? Math.max(0.25, Math.min(1.1, a / p)) : null;
}
function projection(full) {
  const q = queue();
  const need = q.reduce((x, i) => x + i.est, 0);
  const needStem = q.filter(i => !subj(i.subj)?.low).reduce((x, i) => x + i.est, 0);
  const ft = followThrough();
  const rate = full || ft == null ? 1 : ft;
  const end = S.settings.holidayEnd || addDays(today(), 30);
  const t = today(),
    nm = nowMin();
  let have = 0,
    cum = 0,
    finish = null,
    finishStem = null;
  for (let d = t, i = 0; i < 400; i++, d = addDays(d, 1)) {
    let pl = 0;
    for (const b of dayBlocks(d))
      if (b.kind === 'study') {
        const s = tmin(b.start),
          L = dur(b.start, b.end);
        pl += d === t ? Math.max(0, Math.min(L, s + L - nm)) : L;
      }
    const got = pl * rate;
    if (d <= end) have += got;
    cum += got;
    if (!finishStem && cum >= needStem) finishStem = d;
    if (!finish && cum >= need) {
      finish = d;
      break;
    }
  }
  return { need, needStem, have, rate, ft, end, finish, finishStem, items: q.length };
}
let projMode = 'real';
