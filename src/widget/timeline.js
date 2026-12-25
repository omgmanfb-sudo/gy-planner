// Draws your day like a calendar: two columns of hours, each block as tall as it is long, and a red line at the current time.

const GUTTER = 30; // room for the hour labels
const EDGE = 6; // half an hour label sticks out above the first line and below the last
const RED = '#ff453a';
const GREY = '#85868c'; // readable on both light and dark
const hexOf = c => (/^#[0-9a-f]{6}$/i.test(c) ? c : GREY);

// The large widget's size on this device, in points (Apple's published sizes, rounded down where unsure).
function largeSize() {
  if (Device.isPad()) return [305, 305];
  const h = Device.screenSize().height;
  return h >= 926 ? [364, 382] : h >= 896 ? [360, 379] : h >= 844 ? [338, 354] : h >= 812 ? [329, 345] : [321, 324];
}
// Which hours to show: from the first block to the last (sleep left out), or a part of that around now.
function hoursShown(day, most) {
  const awake = day.filter(x => x.kind !== 'sleep');
  const first = awake.length ? Math.floor(Math.min(...awake.map(x => x.from)) / 60) : 8;
  const last = awake.length ? Math.ceil(Math.max(...awake.map(x => x.to)) / 60) : 22;
  const n = Math.min(most, Math.max(2, last - first));
  const start = Math.max(first, Math.min(Math.floor((nowMin() - 30) / 60), last - n));
  return { start, each: Math.ceil(n / 2) };
}
// The part of each block that falls in one column. Blocks that overlap are put side by side.
function columnGroups(day, from, to) {
  const xs = day
    .map(x => ({ x, a: Math.max(from, x.from), b: Math.min(to, Math.max(x.to, x.from + 15)) }))
    .filter(p => p.b > p.a)
    .sort((p, q) => p.a - q.a);
  const groups = [];
  for (const p of xs) {
    let g = groups[groups.length - 1];
    if (!g || p.a >= g.b) groups.push((g = { a: p.a, b: p.b, lanes: [] }));
    g.b = Math.max(g.b, p.b);
    const lane = g.lanes.find(l => l[l.length - 1].b <= p.a);
    if (lane) lane.push(p);
    else g.lanes.push([p]);
  }
  return groups;
}
// The picture behind the words: hour lines, coloured blocks and the red line. Its colours are see-through or
// mid-toned, so one picture suits light, dark and tinted Home Screens.
function columnPicture(groups, from, each, width, perHour) {
  const c = new DrawContext();
  c.size = new Size(width, each * perHour + EDGE * 2);
  c.opaque = false;
  c.respectScreenScale = true;
  const y = m => EDGE + ((m - from) / 60) * perHour;
  const now = nowMin();
  const showNow = now >= from && now < from + each * 60;
  const label = (s, m, color, font) => {
    c.setFont(font);
    c.setTextColor(color);
    c.drawTextInRect(s, new Rect(0, y(m) - 6, GUTTER - 4, 13));
  };
  c.setTextAlignedRight();
  for (let i = 0; i <= each; i++) {
    const m = from + i * 60;
    c.setFillColor(new Color(GREY, 0.35));
    c.fillRect(new Rect(GUTTER, y(m), width - GUTTER, 0.5));
    if (!showNow || Math.abs(y(m) - y(now)) > 11)
      label(fT(hhmm(m)), m, new Color(GREY), Font.mediumSystemFont(10));
  }
  for (const g of groups) {
    const w = (width - GUTTER) / g.lanes.length;
    g.lanes.forEach((lane, i) => {
      for (const p of lane) {
        const left = GUTTER + i * w,
          h = y(p.b) - y(p.a) - 1.5;
        const shape = new Path();
        shape.addRoundedRect(new Rect(left, y(p.a) + 0.75, w - 1.5, h), Math.min(4, h / 2), Math.min(4, h / 2));
        c.addPath(shape);
        c.setFillColor(new Color(hexOf(p.x.color), p.x.done ? 0.16 : 0.32));
        c.fillPath();
        const inset = Math.min(3, h / 5);
        c.setFillColor(new Color(hexOf(p.x.color), p.x.done ? 0.5 : 1));
        c.fillRect(new Rect(left + 3, y(p.a) + 0.75 + inset, 2.5, h - inset * 2));
      }
    });
  }
  if (showNow) {
    c.setFillColor(new Color(RED));
    c.fillRect(new Rect(GUTTER, y(now) - 0.75, width - GUTTER, 1.5));
    c.fillEllipse(new Rect(GUTTER - 3, y(now) - 3, 6, 6));
    label(fT(clockNow()).replace(/[ap]m/, ''), now, new Color(RED), Font.boldSystemFont(10));
  }
  return c.getImage();
}
// The words of one block, in a box exactly as tall as the block. An empty addSpacer() takes at least 8 points on a real
// iPhone, so it is only used where there is room; shorter blocks have their words centred instead.
function blockWords(to, p, w, h) {
  const box = to.addStack();
  box.size = new Size(w, h);
  if (h < 7) return; // under about 8 minutes: colour only
  box.addSpacer(9);
  const b = box.addStack();
  b.size = new Size(w - 12, h);
  b.layoutVertically();
  const wide = b.addStack(); // keeps short words on the left
  wide.size = new Size(w - 12, 1);
  const color = p.x.done ? mute() : ink();
  const tiny = h < 16;
  const font = tiny ? Math.max(8, Math.floor(h * 0.75)) : 12;
  const roomy = h >= 40;
  const lines = Math.max(1, Math.floor((h - (roomy ? 24 : 2)) / 15));
  text(b, (p.x.done ? '✓ ' : '') + p.x.title, Font.semiboldSystemFont(font), color, lines);
  if (!roomy) return;
  text(b, p.x.time, Font.systemFont(11), mute());
  b.addSpacer();
}
function column(to, day, from, each, width, perHour) {
  const groups = columnGroups(day, from, from + each * 60);
  const tall = m => (m / 60) * perHour;
  const c = to.addStack();
  c.size = new Size(width, each * perHour + EDGE * 2);
  c.backgroundImage = columnPicture(groups, from, each, width, perHour);
  c.addSpacer(GUTTER);
  const words = c.addStack();
  words.size = new Size(width - GUTTER, each * perHour + EDGE * 2);
  words.layoutVertically();
  words.addSpacer(EDGE);
  let at = from;
  for (const g of groups) {
    if (g.a > at) words.addSpacer(tall(g.a - at));
    const row = words.addStack();
    row.size = new Size(width - GUTTER, tall(g.b - g.a));
    const w = (width - GUTTER) / g.lanes.length;
    for (const lane of g.lanes) {
      const l = row.addStack();
      l.size = new Size(w, tall(g.b - g.a));
      l.layoutVertically();
      let y = g.a;
      for (const p of lane) {
        if (p.a > y) l.addSpacer(tall(p.a - y));
        blockWords(l, p, w, tall(p.b - p.a));
        y = p.b;
      }
      if (g.b > y) l.addSpacer(tall(g.b - y));
    }
    at = g.b;
  }
  words.addSpacer(tall(from + each * 60 - at) + EDGE);
}
// A clock that iOS keeps ticking by itself, unlike the red line, which only moves when the widget is redrawn.
// It is really a timer counting up from midnight (or from noon the day before, so 12:45am doesn't read as 45 minutes).
function liveClock(to) {
  const n = new Date();
  const from = new Date(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours() ? 0 : -12);
  const box = to.addStack();
  box.size = new Size(66, 0);
  const t = box.addDate(from);
  t.applyTimerStyle();
  t.font = Font.semiboldSystemFont(13);
  t.textColor = new Color(RED);
  t.lineLimit = 1;
}
// The whole widget: date, clock, study time, then the two columns.
function dayTimeline(w, a, st, taller, most) {
  const [width, large] = largeSize();
  let room = large * taller - 24 - 26;
  const h = w.addStack();
  h.centerAlignContent();
  text(h, fD(today(), { weekday: 'short', day: 'numeric', month: 'short' }), Font.boldSystemFont(16), ink());
  h.addSpacer(8);
  liveClock(h);
  h.addSpacer();
  const side = h.addStack();
  text(side, (oldText(st) || studyText(a)) + '  ↻', Font.systemFont(12), mute());
  if (side.setAction) side.setAction('Update', { id: 'update' }); // newer Scriptable: a tap here redraws the widget
  if (a.allDay.length) {
    w.addSpacer(2);
    text(w, 'Today: ' + a.allDay.join(', '), Font.mediumSystemFont(12), mute());
    room -= 17;
  }
  w.addSpacer(6);
  const { start, each } = hoursShown(a.day, most);
  const perHour = (room - EDGE * 2) / each;
  const colWidth = (width - 24 - 10) / 2;
  const cols = w.addStack();
  column(cols, a.day, start * 60, each, colWidth, perHour);
  cols.addSpacer();
  column(cols, a.day, (start + each) * 60, each, colWidth, perHour);
}
