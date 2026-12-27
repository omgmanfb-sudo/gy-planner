// Appearance settings: applies your chosen colours, font and dark mode to the page.

const lum = hex => {
  const h = String(hex).replace('#', '');
  const [r, g, b] = [0, 2, 4]
    .map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
// readable text colour on an accent
function inkOn(hex) {
  if (String(hex).length < 7) return '#1b1a12';
  const best = contrast(hex, '#1b1a12') >= contrast(hex, '#ffffff') ? '#1b1a12' : '#ffffff';
  return contrast(hex, best) >= 4.5 ? best : '#000000'; // a middle grey needs true black
}
// The accent as text: darkened (or lightened, in dark mode) until it is easy to read on the page, on cards and on its own tint.
function accentText(hex, dark) {
  if (String(hex).length < 7) return 'var(--ink)';
  const mix = (a, b, p) =>
    '#' +
    [1, 3, 5]
      .map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p))
      .map(v => v.toString(16).padStart(2, '0'))
      .join('');
  const under = mix(dark ? '#2c2c31' : '#eeeef3', hex, 0.2);
  for (let p = 0; p < 1; p += 0.05) {
    const c = mix(hex, dark ? '#ffffff' : '#000000', p);
    if (contrast(c, under) >= 4.6) return c;
  }
  return dark ? '#ffffff' : '#000000';
}
// Figtree is only downloaded if you pick it.
function loadFont(k) {
  if (k !== 'figtree' || document.getElementById('webfont')) return;
  const l = document.createElement('link');
  l.id = 'webfont';
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap';
  document.head.appendChild(l);
}
function applyUI() {
  const u = ui(),
    R = document.documentElement,
    st = R.style;
  if (u.mode === 'system') delete R.dataset.theme;
  else R.dataset.theme = u.mode;
  const p = PALETTES[u.palette] || PALETTES.orbit;
  const hi = u.accent ? [u.accent, u.accent] : p.hi;
  const both = (k, a, b) => st.setProperty('--' + k, `light-dark(${a},${b})`);
  both('hi', hi[0], hi[1]);
  both('hiink', inkOn(hi[0]), inkOn(hi[1]));
  both('acc', accentText(hi[0], false), accentText(hi[1], true));
  const dark =
    u.mode === 'dark' ||
    (u.mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const t = TINTS[u.tint] || TINTS.neutral;
  for (const k of ['bg', 'bg2', 'card', 'line']) both(k, t[k][0], t[k][1]);
  loadFont(u.font);
  document.body.style.fontFamily = (FONTS[u.font] || FONTS.system)[1];
  const zoom = { s: 0.9, m: 1, l: 1.1, xl: 1.22 }[textSize()] || 1;
  document.body.style.zoom = zoom;
  st.setProperty('--zoom', zoom);
  R.classList.toggle('compact', u.density === 'compact');
  R.classList.toggle('square', u.corners === 'square');
  R.classList.toggle('nomotion', u.motion === 'off');
  const mt = document.querySelector('meta[name=theme-color]');
  if (mt) mt.content = t.bg[dark ? 1 : 0];
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyUI());
