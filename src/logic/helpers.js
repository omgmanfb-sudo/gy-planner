// Small helpers used everywhere: picking page elements, escaping text, dates, times and number formats.

// ---------- helpers ----------
const $ = s => document.querySelector(s);
const esc = s =>
  String(s ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const safeUrl = u => (/^https:\/\//i.test(String(u || '')) ? String(u) : '');
const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5);
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pYmd = s => {
  const [y, m, d] = String(s).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
const addDays = (s, n) => {
  const d = pYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};
const diffDays = (a, b) => Math.round((pYmd(b) - pYmd(a)) / 864e5);
const DS = 240; // the planner day starts at 4am, so 00:40 and 01:30 belong to the evening before
const tmin = t => {
  if (!t) return null;
  const [h, m] = String(t).split(':').map(Number);
  const v = h * 60 + (m || 0);
  return v < DS ? v + 1440 : v;
};
const nowMin = () => {
  const d = new Date();
  const v = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
  return v < DS ? v + 1440 : v;
};
const today = () => ymd(new Date(Date.now() - DS * 60000));
const dur = (a, b) => {
  const x = tmin(a),
    y = tmin(b);
  if (x == null || y == null) return 0;
  let r = y - x;
  if (r < 0) r += 1440;
  return r;
};
const fT = t => {
  if (!t) return '';
  const [h, m] = String(t).split(':').map(Number);
  const ap = h >= 12 ? 'pm' : 'am';
  return (h % 12 || 12) + (m ? ':' + pad(m) : '') + ap;
};
// Start and end as short as they can be: 9:25–11:20am, or 11:30am–12:30pm.
const fR = (a, b) => {
  const x = fT(a),
    y = fT(b);
  return !y ? x : (x.slice(-2) === y.slice(-2) ? x.slice(0, -2) : x) + '–' + y;
};
const fM = m => {
  m = Math.round(m || 0);
  const h = Math.floor(m / 60),
    r = m % 60;
  return h ? h + 'h' + (r ? ' ' + r + 'm' : '') : r + 'm';
};
const fD = (s, o) =>
  s
    ? pYmd(s).toLocaleDateString('en-SG', o || { weekday: 'short', day: 'numeric', month: 'short' })
    : '';
const money = v =>
  '$' +
  (Number(v) || 0).toLocaleString('en-SG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const clockNow = () => {
  const d = new Date();
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
};
const num = v => (v === '' || v == null || isNaN(+v) ? null : +v);
const weekStart = s => {
  const d = pYmd(s);
  const k = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - k);
  return ymd(d);
};

// ---------- modals ----------
const clone = x => JSON.parse(JSON.stringify(x));
// ================= Feature pack (Dec 2026): projection, recaps, pause reasons, paper targets, $10k plan,
// trading checklist & limits, patterns, driving lessons, GP bank, history, exam mode, calendar export =================
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const dl = (name, text, type) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
};
