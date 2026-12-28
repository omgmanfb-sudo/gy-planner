// Small charts: sparklines, bar charts and heatmap cells.

const hbars = (rows, max, fmt) =>
  `<div class="grid" style="gap:8px">${rows.map(r => `<div><div class="row small"><span>${esc(r.l)}</span><span class="sp"></span><span class="num b">${fmt(r.v)}${r.t != null ? ' / ' + fmt(r.t) : ''}</span></div><div class="bar big"><i style="width:${Math.min(100, (r.v / (max || 1)) * 100)}%;background:${r.c || 'var(--hi)'}"></i>${r.t != null ? `<b style="left:${Math.min(99, (r.t / (max || 1)) * 100)}%"></b>` : ''}</div></div>`).join('')}</div>`;

function heatCells() {
  const t = today();
  const start = addDays(weekStart(t), -15 * 7);
  let o = '';
  for (let i = 0; i < 16 * 7; i++) {
    const d = addDays(start, i);
    if (d > t) {
      o += '<i style="opacity:.25"></i>';
      continue;
    }
    const a = actualStudy(d);
    const lv = a <= 0 ? 0 : a < 120 ? 0.25 : a < 300 ? 0.5 : a < 480 ? 0.75 : 1;
    o += `<i title="${fD(d)}: ${fM(a)}" style="${lv ? `background:color-mix(in srgb,var(--ok) ${lv * 100}%,var(--bg2))` : ''}"></i>`;
  }
  return o;
}
const spark = (vals, c, max) => {
  if (!vals.length) return '';
  const W = 120,
    H = 32,
    mx = max || Math.max(...vals, 1),
    st = W / Math.max(1, vals.length - 1);
  const pts = vals
    .map((v, i) => `${(i * st).toFixed(1)},${(H - 2 - (v / mx) * (H - 4)).toFixed(1)}`)
    .join(' ');
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="overflow:visible"><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${vals.length === 1 ? `<circle cx="2" cy="${H / 2}" r="3" fill="${c}"/>` : ''}</svg>`;
};
