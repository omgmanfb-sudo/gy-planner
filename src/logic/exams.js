// Exam mode: moves subjects with an exam coming up to the front of the study queue.

const _queue = queue;
queue = function () {
  const q = _queue();
  if (!S.settings.examMode) return q;
  const t = today();
  const near = {};
  for (const e of S.settings.exams || [])
    if (e.date >= t) {
      const d = diffDays(t, e.date);
      if (near[e.subj] == null || d < near[e.subj]) near[e.subj] = d;
    }
  const pri = s => near[s] ?? 9999;
  const weak = i => (i.c && i.c.conf > 0 && i.c.conf <= 3 ? 0 : 1);
  return q.sort(
    (a, b) =>
      a.stage - b.stage || pri(a.subj) - pri(b.subj) || weak(a) - weak(b) || a.rank - b.rank,
  );
};
