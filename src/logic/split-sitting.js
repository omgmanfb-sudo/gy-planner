// Divides one sitting between chapters: how many minutes each gets, and the clock times that go with them.

const sumOf = xs => xs.reduce((a, b) => a + b, 0);
// Gives part i its new minutes. The parts after it make up the difference, then the ones before it, so the total stays the same.
function shareMins(mins, i, want) {
  const out = mins.slice(),
    most = sumOf(mins) - (mins.length - 1); // every other part keeps at least a minute
  out[i] = Math.min(most, Math.max(1, Math.round(want) || 1));
  let more = out[i] - mins[i];
  for (const j of [...mins.keys()].filter(j => j > i).concat([...mins.keys()].filter(j => j < i).reverse())) {
    const take = Math.min(more, out[j] - 1);
    out[j] -= take;
    more -= take;
  }
  return out;
}
// The same shares of a new total, for when the sitting itself was longer or shorter. Every part keeps at least a minute.
function fitMins(mins, total) {
  const all = sumOf(mins),
    spare = total - mins.length;
  let sum = 0,
    given = 0;
  return mins.map(m => {
    sum += m;
    const upTo = Math.round((spare * sum) / all),
      n = 1 + upTo - given;
    given = upTo;
    return n;
  });
}
// Leaves out the first so many seconds of focused time.
function afterSecs(segs, secs) {
  let skip = secs * 1000;
  const out = [];
  for (const [a, b] of segs) {
    if (b - a > skip) out.push([a + skip, b]);
    skip = Math.max(0, skip - (b - a));
  }
  return out;
}
// Cuts a sitting into parts of so many focused minutes, one after the other: [{ start, end, active, segs }].
// With the timer's own stretches the cuts fall where that much focus was reached. Without them the parts share the time evenly.
function cutSitting(p, mins) {
  const total = sumOf(mins),
    span = dur(p.start, p.end),
    segs = p.segs || [],
    secs = sumOf(segs.map(([a, b]) => b - a)) / 1000,
    // Not when the times or the minutes were corrected by hand: then the stretches no longer tell the truth.
    fits = segs.length && clockNow(segs[0][0]) === p.start && clockNow(segs.at(-1)[1]) === p.end && Math.abs(secs / 60 - total) < 1;
  const at = m => hhmm(tmin(p.start) + Math.round((span * m) / total));
  const even = (from, to) => ({ start: at(from), end: at(to), ...(total < span && { active: to - from }) });
  let from = 0;
  const parts = mins.map((m, i) => {
    const to = from + m,
      own = fits ? afterSecs(i === mins.length - 1 ? segs : firstSecs(segs, (secs * to) / total), (secs * from) / total) : [];
    const x = own.length ? { start: clockNow(own[0][0]), end: clockNow(own.at(-1)[1]), active: m, segs: own } : even(from, to);
    if (x.start === x.end) x.end = hhmm(tmin(x.end) + 1);
    from = to;
    return x;
  });
  return parts;
}
