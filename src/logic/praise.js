// Picks the phrase shown with a reward: which moment it is, and one you haven't seen lately.

// Your own phrases and the ones you hid: { mine: { id: { m: moment, text } }, hidden: { text: 1 } }.
const praiseEdits = () => {
  const p = (S.settings.praise ??= {});
  p.mine ??= {};
  p.hidden ??= {};
  return p;
};
const ownPraise = m => Object.entries(praiseEdits().mine).filter(([, x]) => x.m === m);
function praiseLines(m) {
  const all = PRAISE[m].lines.concat(ownPraise(m).map(([, x]) => x.text)),
    { hidden } = praiseEdits();
  return all.filter(l => !hidden[l]);
}
// None comes back until every other one for that moment has been seen on this device.
function praiseFor(m) {
  const lines = praiseLines(m),
    seen = praiseSeen();
  if (!lines.length) return '';
  const had = seen[m] || [];
  let left = lines.filter(l => !had.includes(l));
  if (!left.length) {
    left = lines.length > 1 ? lines.filter(l => l !== had.at(-1)) : lines;
    seen[m] = [];
  }
  const pick = left[Math.floor(Math.random() * left.length)];
  setPraiseSeen({ ...seen, [m]: [...(seen[m] || []), pick] });
  return pick;
}

// Which moments a sitting fits. x: the sitting that was just logged.
function momentsOf(x) {
  const out = [],
    mins = sitMins(x),
    from = tmin(x.start);
  const others = S.study.sessions.filter(s => s.id !== x.id);
  const last = others.reduce((m, s) => (s.date < x.date && s.date > m ? s.date : m), '');
  if (last && diffDays(last, x.date) > 1 && !others.some(s => s.date === x.date)) out.push('back');
  if (mins >= 75) out.push('long');
  if (from != null && from < 9 * 60) out.push('early');
  if (x.date === today()) {
    const study = dayBlocks(x.date).filter(b => b.kind === 'study'),
      end = study.at(-1);
    if (end && study.length > 1 && from + dur(x.start, x.end) > tmin(end.start) + 10) out.push('last');
  }
  if (x.ch) {
    const same = others.filter(s => s.subj === x.subj && s.ch === x.ch).length;
    const wrong = S.study.errors.filter(e => e.subj === x.subj && +e.ch === x.ch && errOpen(e)).length;
    if (same >= 4 || wrong >= 3) out.push('tough');
  }
  return out;
}
// Subjects with phrases of their own. The names in Orbit can be anything, so it goes by the word in the name.
const PRAISE_SUBJECTS = [['chem', /chem/i], ['phys', /phys/i], ['math', /math/i], ['econ', /econ/i]];
function sittingMoment(x) {
  const fits = momentsOf(x),
    own = PRAISE_SUBJECTS.find(([, re]) => re.test(sname(x.subj) || ''))?.[0];
  // A special moment most of the time, so it is noticed, and now and then a line about the subject.
  if (fits.length && Math.random() < 0.75) return fits[Math.floor(Math.random() * fits.length)];
  return own && Math.random() < 0.3 ? own : 'log';
}
