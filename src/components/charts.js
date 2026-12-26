// Small charts: sparklines, line charts, bar charts and heatmap cells.

function lineChart(el, series, o) {
  if (!el) return;
  const draw = () => {
    const W = el.clientWidth,
      H = el.clientHeight;
    if (!W) return;
    const pl = W < 520 ? 40 : 56,
      pr = 12,
      pt = 12,
      pb = 26;
    const xs = series.flatMap(s => s.pts.map(p => p[0])),
      ys = series.flatMap(s => s.pts.map(p => p[1])).concat(o.ymin != null ? [o.ymin] : []);
    if (!xs.length) {
      el.innerHTML = '';
      return;
    }
    const x0 = Math.min(...xs),
      x1 = Math.max(...xs) || 1,
      y0 = Math.min(...ys),
      y1 = Math.max(...ys);
    const ry = y1 - y0 || 1;
    const X = v => pl + ((v - x0) / (x1 - x0 || 1)) * (W - pl - pr),
      Y = v => pt + (1 - (v - y0) / ry) * (H - pt - pb);
    let g = '';
    for (let i = 0; i <= 3; i++) {
      const v = y0 + (ry * i) / 3;
      g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".12"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" opacity=".6">${esc(o.fy ? o.fy(v) : Math.round(v))}</text>`;
    }
    (o.xl || []).forEach(([v, l], i, a) => {
      g += `<text x="${X(v)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === a.length - 1 ? 'end' : 'middle'}" font-size="11" fill="currentColor" opacity=".6">${esc(l)}</text>`;
    });
    for (const s of series) {
      const d = s.pts
        .map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1))
        .join('');
      if (!s.dash && s.pts.length > 1)
        g += `<path d="${d}L${X(s.pts[s.pts.length - 1][0])} ${H - pb}L${X(s.pts[0][0])} ${H - pb}Z" fill="${s.c}" opacity=".1"/>`;
      g += `<path d="${d}" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke="${s.c}" stroke-width="${s.w || 2.5}" ${s.dash ? 'stroke-dasharray="5 5"' : ''}/>`;
      if (!s.dash)
        g += s.pts
          .map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.5" fill="${s.c}"/>`)
          .join('');
    }
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="color:var(--ink)">${g}</svg>`;
  };
  draw();
  const ro = new ResizeObserver(draw);
  ro.observe(el);
  ROS.push(ro);
}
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
