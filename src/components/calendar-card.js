// Calendar export: builds an .ics file of your plan, and the card that offers it.

// ---------- 4. Calendar export (.ics) ----------
function icsText(days, studyOnly) {
  const L = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Orbit//Study planner//EN',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Orbit',
  ];
  const t = today();
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const dtm = (d, m) => {
    let dd = d;
    while (m >= 1440) {
      m -= 1440;
      dd = addDays(dd, 1);
    }
    return dd.replace(/-/g, '') + 'T' + pad(Math.floor(m / 60)) + pad(m % 60) + '00';
  };
  const esc2 = s =>
    String(s || '')
      .replace(/[\;,]/g, m => '\\' + m)
      .replace(/\n/g, '\\n');
  const ev = (uidv, d, start, end, sum, desc) => {
    const s = tmin(start),
      e = s + Math.max(1, dur(start, end || start));
    L.push(
      'BEGIN:VEVENT',
      'UID:' + uidv + '@orbit',
      'DTSTAMP:' + stamp,
      'DTSTART:' + dtm(d, s),
      'DTEND:' + dtm(d, e),
      'SUMMARY:' + esc2(sum),
    );
    if (desc) L.push('DESCRIPTION:' + esc2(desc));
    L.push('END:VEVENT');
  };
  for (let i = 0; i < days; i++) {
    const d = addDays(t, i);
    const r = peekDay(d);
    for (const b of dayBlocks(d)) {
      if (b.kind === 'sleep') continue;
      if (studyOnly && b.kind !== 'study' && !b.ev) continue;
      const a = (r.assign || {})[b.id];
      ev(d + '-' + b.id, d, b.start, b.end, a ? a.label : b.title, a ? b.title : '');
    }
    for (const e of dayEvents(d))
      if (e.start && !(e.effect && e.effect !== 'none'))
        ev(d + '-' + e.id, d, e.start, e.end, e.title);
  }
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}
function calCard() {
  return `<div class="card"><h2>Calendar export</h2><p class="small mute" style="margin-top:0">Download your next two weeks as a calendar file and open it to add to Apple Calendar, Google Calendar or Outlook. Export again after big changes, or connect Google below to keep a Google calendar updated automatically.</p><div class="row"><button class="btn sm hi" data-act="icsDl" data-o="all">All blocks and events</button><button class="btn sm" data-act="icsDl" data-o="study">Study blocks and events only</button></div></div>`;
}
ACT.icsDl = ds => {
  dl('orbit-' + today() + '.ics', icsText(14, ds.o === 'study'), 'text/calendar');
  toast('Calendar file downloaded');
};
