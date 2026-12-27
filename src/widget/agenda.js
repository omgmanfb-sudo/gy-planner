// Turns your plan into one list of what's on now and what's next, running past midnight into tomorrow.

const atTime = (d, mins) => {
  const p = pYmd(d);
  return new Date(p.getFullYear(), p.getMonth(), p.getDate(), 0, mins).getTime();
};
function dayItems(d) {
  const r = peekDay(d);
  return dayBlocks(d)
    .concat(dayEvents(d).filter(e => e.start && !(e.effect && e.effect !== 'none')))
    .map(b => {
      const as = (r.assign || {})[b.id];
      const s = tmin(b.start);
      return {
        d,
        from: s, // minutes after midnight on day d, past 1440 for the small hours
        to: s + dur(b.start, b.end),
        kind: b.kind,
        at: atTime(d, s),
        end: atTime(d, s + dur(b.start, b.end)),
        time: fT(b.start),
        until: fT(b.end),
        span: fR(b.start, b.end), // 9:25–11:20am
        title: as?.label || b.title,
        color: as?.subj ? scol(as.subj) : (KIND[b.kind] || KIND.other)[1],
        done: !!(r.ticks || {})[b.id],
      };
    });
}
// Yesterday is included because its last block (sleep) runs into this morning.
function agenda() {
  const t = today(),
    now = Date.now();
  const all = [addDays(t, -1), t, addDays(t, 1)].flatMap(dayItems).sort((a, b) => a.at - b.at);
  return {
    now: all.filter(x => x.at <= now && x.end > now).pop() || null,
    next: all.filter(x => x.at > now),
    day: all.filter(x => x.d === t),
    allDay: dayEvents(t)
      .filter(e => !e.start)
      .map(e => e.title),
    studied: actualStudy(t),
    planned: plannedStudy(t),
  };
}
