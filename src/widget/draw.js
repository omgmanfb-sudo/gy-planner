// Draws the widget in each size: small, medium, large and extra large on the Home Screen, and the three Lock Screen shapes.

const two = (light, dark) => {
  const m = ui().mode;
  return m === 'light'
    ? light
    : m === 'dark'
      ? dark
      : Color.dynamic(light, dark);
};
const ink = () => two(new Color('#16171b'), new Color('#ecebe6'));
const mute = () => two(new Color('#62646b'), new Color('#a2a39f'));
const accent = () => ui().accent || null;
// The highlighter stroke is see-through, so text on it stays readable on tinted and clear Home Screens too.
const marker = () => {
  const [l, d] = (PALETTES[ui().palette] || PALETTES.classic).hi;
  return two(new Color(accent() || l, 0.4), new Color(accent() || d, 0.28));
};
const barColor = c =>
  c === 'var(--ink)' ? ink() : /^#/.test(c) ? new Color(c) : new Color('#7b7d85');

function text(to, s, font, color, lines = 1) {
  const t = to.addText(String(s));
  t.font = font;
  if (color) t.textColor = color;
  t.lineLimit = lines;
  return t;
}
function bar(to, color, h) {
  const b = to.addStack();
  b.size = new Size(4, h);
  b.cornerRadius = 2;
  b.backgroundColor = color;
}
const nowText = a =>
  a.now
    ? { title: a.now.title, sub: 'Now, until ' + a.now.until }
    : a.next[0]
      ? { title: 'Free', sub: 'Until ' + a.next[0].time }
      : { title: 'Nothing planned', sub: 'Plan your day in Orbit' };
const studyText = a => (a.planned ? `${fM(a.studied)} of ${fM(a.planned)} studied` : '');
const oldText = st =>
  st.problem && Date.now() - st.at > 3600000
    ? 'Offline, from ' + new Date(st.at).toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' })
    : '';

function nowCard(to, a, side, lines) {
  const n = nowText(a);
  const c = to.addStack();
  c.layoutVertically();
  c.backgroundColor = marker();
  c.cornerRadius = 10;
  c.setPadding(7, 10, 7, 10);
  const top = c.addStack();
  text(top, n.sub, Font.mediumSystemFont(11), ink());
  top.addSpacer();
  if (side) text(top, side, Font.systemFont(11), ink());
  c.addSpacer(2);
  text(c, n.title, Font.boldSystemFont(15), ink(), lines).minimumScaleFactor = 0.85;
}
function row(to, x) {
  const r = to.addStack();
  r.centerAlignContent();
  const t = r.addStack();
  t.size = new Size(66, 0); // wide enough for 10:35am
  text(t, x.time, Font.mediumSystemFont(12), mute());
  t.addSpacer();
  bar(r, barColor(x.color), 15);
  r.addSpacer(8);
  text(r, (x.done ? '✓ ' : '') + x.title, Font.mediumSystemFont(13), x.done ? mute() : ink());
  r.addSpacer();
}
// Up to n lines, with a "Tomorrow" line where the day changes.
function rows(to, a, n, gap) {
  let day = today(),
    left = n;
  for (const x of a.next) {
    const turn = x.d !== day;
    if (left < (turn ? 2 : 1)) break;
    to.addSpacer(gap);
    if (turn) {
      text(to, 'Tomorrow', Font.semiboldSystemFont(12), mute());
      to.addSpacer(gap);
      day = x.d;
      left--;
    }
    row(to, x);
    left--;
  }
}
// How tall the large widget is on this device, in points (Apple's published sizes, rounded down where unsure).
function largeHeight() {
  if (Device.isPad()) return 305;
  const h = Device.screenSize().height;
  return h >= 926 ? 382 : h >= 896 ? 379 : h >= 844 ? 354 : h >= 812 ? 345 : 324;
}
// Fits as much of the rest of today as the space allows: rows sit closer together on a busy day, and tomorrow fills
// any room left over. Returns the number of lines and the gap above each.
const LINE = 16;
function fitRows(a, room) {
  const rest = a.next.filter(x => x.d === today()).length;
  const all = a.next.length + (a.next.length > rest ? 1 : 0); // one more line for "Tomorrow"
  const fits = Math.max(Math.floor(room / (LINE + 8)), rest);
  const n = Math.max(1, Math.min(Math.floor(room / (LINE + 4)), fits, all));
  return [n, Math.min(14, Math.floor(room / n - LINE))];
}
// The whole-day list, used by the large and extra large sizes.
function dayList(w, a, st, height) {
  const h = w.addStack();
  text(h, fD(today(), { weekday: 'long', day: 'numeric', month: 'short' }), Font.boldSystemFont(16), ink());
  h.addSpacer();
  text(h, oldText(st) || studyText(a), Font.systemFont(12), mute());
  w.addSpacer(8);
  nowCard(w, a, '', 1);
  let room = height - 102; // the padding, date line and highlighted block
  if (a.allDay.length) {
    w.addSpacer(8);
    text(w, 'Today: ' + a.allDay.join(', '), Font.mediumSystemFont(12), mute());
    room -= 23;
  }
  rows(w, a, ...fitRows(a, room));
  w.addSpacer();
}
const SIZES = {
  small(w, a, st) {
    nowCard(w, a, '', 3);
    w.addSpacer();
    const x = a.next[0];
    if (!x) return;
    text(w, oldText(st) || 'Next, ' + x.time, Font.mediumSystemFont(11), mute());
    w.addSpacer(2);
    text(w, x.title, Font.semiboldSystemFont(13), ink());
  },
  medium(w, a, st) {
    nowCard(w, a, oldText(st) || studyText(a), 1);
    rows(w, a, 3, 8);
    w.addSpacer();
  },
  large(w, a, st) {
    dayList(w, a, st, largeHeight());
  },
  // The tall size that fills a Home Screen page (iOS 27 and later): the same width, a little over 1.5 times as tall.
  extraLargePortrait(w, a, st) {
    dayList(w, a, st, largeHeight() * 1.54);
  },
  accessoryRectangular(w, a) {
    const n = nowText(a);
    text(w, n.sub, Font.systemFont(12));
    text(w, n.title, Font.semiboldSystemFont(14));
    if (a.next[0]) text(w, a.next[0].time + ' ' + a.next[0].title, Font.systemFont(12));
  },
  accessoryInline(w, a) {
    const x = a.next[0];
    w.addText(x ? x.time + ' ' + x.title : 'Nothing planned');
  },
  accessoryCircular(w, a) {
    w.addAccessoryWidgetBackground = true;
    const x = a.next[0];
    text(w, 'Next', Font.systemFont(10)).centerAlignText();
    const t = text(w, x ? x.time : '–', Font.boldSystemFont(14));
    t.minimumScaleFactor = 0.6;
    t.centerAlignText();
  },
};
// Where a tap goes. iOS opens a normal link in the browser, never in the Home Screen app. Typing "app" as the widget's
// Parameter tries webapp://, an undocumented link type that opens the Home Screen app on some iOS versions only.
const orbitLink = () =>
  /^\s*app\s*$/i.test(args.widgetParameter || '')
    ? CONF.app.replace(/^https?:/, 'webapp:')
    : CONF.app;
function newWidget(size, url) {
  const w = new ListWidget();
  w.url = url;
  if (size.startsWith('accessory')) return w;
  const bg = (TINTS[S.settings ? ui().tint : ''] || TINTS.neutral).bg;
  w.setPadding(12, 12, 12, 12);
  w.backgroundColor = S.settings
    ? two(new Color(bg[0]), new Color(bg[1]))
    : Color.dynamic(new Color(bg[0]), new Color(bg[1]));
  return w;
}
// A message needs you to act in Scriptable (sign in, see the error), so a tap runs the script there.
function messageWidget(size, title, body) {
  const w = newWidget(size, URLScheme.forRunningScript());
  text(w, title, Font.boldSystemFont(14), null, 2);
  if (size !== 'accessoryInline' && size !== 'accessoryCircular')
    text(w, body, Font.systemFont(12), null, 4);
  return w;
}
function planWidget(size, st) {
  const a = agenda();
  const w = newWidget(size, orbitLink());
  (SIZES[size] || SIZES.large)(w, a, st);
  // Ask iOS to redraw when the current block changes, or in 30 minutes. iOS decides the exact moment.
  const turn = a.now ? Math.min(a.now.end, a.next[0]?.at ?? Infinity) : (a.next[0]?.at ?? Infinity);
  w.refreshAfterDate = new Date(Math.min(turn, Date.now() + 30 * 60000));
  return w;
}
