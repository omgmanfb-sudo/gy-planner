// School term: term dates, breaks, A/B weeks, timetable lessons and clashes.

// ---------- Stage 4: school term — timetable, CCA and travel, homework and assessments, term breaks ----------
// Data: S.sched.term = {weekly:[{id,day,start,end,title,subj,kind:'lesson'|'cca'|'travel'|'other',weeks:'all'|'A'|'B',hol}], changes:[{id,date,type:'cancel'|'extra'|'noschool',ref,start,end,title}], breaks:[{id,from,to,title}], weekA:'YYYY-MM-DD'}
//       S.study.hw = [{id,kind:'hw'|'test',subj,ch,title,due,est,spent,status:'todo'|'doing'|'done',done,note}]
const TK = { lesson: 'Lesson', cca: 'CCA', travel: 'Travel', other: 'Other' };
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function termCfg() {
  const t = S.sched.term || (S.sched.term = {});
  t.weekly = t.weekly || [];
  t.changes = t.changes || [];
  t.breaks = t.breaks || [];
  return t;
}
const hwAll = () => S.study.hw || (S.study.hw = []);
const inBreak = d => termCfg().breaks.find(b => b.from && b.to && d >= b.from && d <= b.to);
// Term breaks (e.g. June holidays) use the holiday template even in auto mode.
// A one-off "no school" day (public holiday, school event) also uses the holiday template.
const noSchool = d => termCfg().changes.some(c => c.date === d && c.type === 'noschool');
{
  const _mf = modeFor;
  modeFor = function (d) {
    const st = S.settings;
    if (st.mode && st.mode !== 'auto') return _mf(d);
    if (st.termStart && d >= st.termStart && (inBreak(d) || noSchool(d))) return 'holiday';
    return _mf(d);
  };
}
// A/B week: weekA is any date in an "A" week; weeks alternate from there.
function weekAB(d) {
  const a = termCfg().weekA;
  if (!a) return '';
  const m = x => {
    const p = pYmd(x),
      k = (p.getDay() + 6) % 7;
    return addDays(x, -k);
  };
  return Math.round(diffDays(m(a), m(d)) / 7) % 2 === 0 ? 'A' : 'B';
}
// Fixed commitments that apply on a date (after one-off changes).
function commitmentsOn(d) {
  const T = termCfg(),
    dow = pYmd(d).getDay(),
    term = modeFor(d) === 'term',
    ab = weekAB(d);
  const ch = T.changes.filter(c => c.date === d);
  const noSchool = ch.some(c => c.type === 'noschool');
  const cancelled = new Set(ch.filter(c => c.type === 'cancel').map(c => c.ref));
  const out = T.weekly
    .filter(
      w =>
        +w.day === dow &&
        w.start &&
        w.end &&
        (term || w.hol) &&
        (!w.weeks || w.weeks === 'all' || !ab || w.weeks === ab) &&
        !cancelled.has(w.id) &&
        !(noSchool && w.kind === 'lesson'),
    )
    .map(w => ({
      id: 'tt' + w.id,
      start: w.start,
      end: w.end,
      title: w.title || sname(w.subj) || TK[w.kind],
      kind: w.kind === 'lesson' ? 'school' : 'other',
      tt: w.id,
      tk: w.kind,
    }));
  for (const c of ch)
    if (c.type === 'extra' && c.start && c.end)
      out.push({
        id: 'tx' + c.id,
        start: c.start,
        end: c.end,
        title: c.title || 'Extra lesson',
        kind: 'school',
        tt: c.id,
        tk: 'lesson',
        extra: 1,
      });
  return out.sort((a, b) => tmin(a.start) - tmin(b.start));
}
// Commitments take over their time: clashing template blocks are trimmed or skipped. Events are never removed by a commitment
// (both stay, and the clash is reported). On a day with timetabled lessons, the template's placeholder "School" block is replaced
// by the real lessons, with gaps of up to 2 hours between lessons shown as free periods. Without a timetable nothing is invented:
// the template's school block stays and is marked as an estimate.
const hasTimetable = () => termCfg().weekly.some(w => w.kind === 'lesson');
{
  const _db = dayBlocks;
  dayBlocks = function (d) {
    let bl = _db(d);
    const cs = commitmentsOn(d);
    const les = cs.filter(c => c.tk === 'lesson');
    if (modeFor(d) === 'term' && !les.length)
      bl = bl.map(b => (b.kind === 'school' && !b.tt ? { ...b, est: 1 } : b));
    if (!cs.length) return bl;
    if (les.length) {
      bl = bl.filter(b => b.kind !== 'school' || b.tt || b.ev);
      les.forEach((c, i) => {
        if (i > 0) c.quiet = 1;
      });
      for (let i = 1; i < les.length; i++) {
        const a = tmin(les[i - 1].start) + dur(les[i - 1].start, les[i - 1].end),
          b = tmin(les[i].start);
        if (b > a && b - a <= 120)
          cs.push({
            id: 'tf' + i,
            start: hhmm(a),
            end: les[i].start,
            title: 'Free period',
            kind: 'school',
            tt: 'free',
            tk: 'free',
            quiet: 1,
          });
      }
    }
    for (const c of cs) {
      const cs0 = tmin(c.start),
        ce = cs0 + Math.max(1, dur(c.start, c.end));
      const out = [];
      for (const b of bl) {
        const bs = tmin(b.start),
          be = bs + dur(b.start, b.end);
        if (be <= cs0 || bs >= ce || b.tt || b.ev) {
          out.push(b);
          continue;
        }
        if (bs < cs0) out.push({ ...b, end: hhmm(cs0), moved: c.title });
        if (be > ce)
          out.push({ ...b, id: bs < cs0 ? b.id + '~t' : b.id, start: hhmm(ce), moved: c.title });
      }
      out.push(c);
      bl = out;
    }
    return bl.sort((a, b) => tmin(a.start) - tmin(b.start));
  };
}
// Overlapping fixed commitments and timed events on a day (e.g. CCA during a lesson, appointment in school hours).
function clashesOn(d) {
  const xs = commitmentsOn(d)
    .map(c => ({ t: c.title, s: tmin(c.start), e: tmin(c.start) + dur(c.start, c.end) }))
    .concat(
      S.sched.events
        .filter(e => e.date === d && e.start && e.end && e.end !== e.start)
        .map(e => ({ t: e.title, s: tmin(e.start), e: tmin(e.start) + dur(e.start, e.end) })),
    );
  const out = [];
  for (let i = 0; i < xs.length; i++)
    for (let j = i + 1; j < xs.length; j++)
      if (xs[i].s < xs[j].e && xs[j].s < xs[i].e)
        out.push({ d, a: xs[i].t, b: xs[j].t, at: hhmm(Math.max(xs[i].s, xs[j].s)) });
  return out;
}
const clashesAhead = (n = 14) =>
  Array.from({ length: n }, (_, i) => clashesOn(addDays(today(), i))).flat();
// Is a day's free time based on a confirmed timetable, or estimated from the template?
function timeBasis(d) {
  if (modeFor(d) !== 'term') return { k: 'holiday', t: 'Holiday plan' };
  return commitmentsOn(d).some(c => c.tk === 'lesson')
    ? { k: 'confirmed', t: 'From your timetable' }
    : {
        k: 'est',
        t: hasTimetable()
          ? 'No lessons entered for this day: estimated'
          : 'Estimated: no timetable yet',
      };
}
