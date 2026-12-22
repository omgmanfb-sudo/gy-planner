// Appearance settings: applies your chosen colours, font and dark mode to the page.

// readable text colour on an accent
function inkOn(hex) {
  const h = String(hex).replace('#', '');
  if (h.length < 6) return '#1b1a12';
  const [r, g, b] = [0, 2, 4]
    .map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.33 ? '#1b1a12' : '#ffffff';
}
function applyUI() {
  const u = ui(),
    R = document.documentElement,
    st = R.style;
  R.dataset.theme = u.mode === 'system' ? '' : u.mode;
  if (u.mode === 'system') delete R.dataset.theme;
  const p = PALETTES[u.palette] || PALETTES.classic;
  const hi = u.accent ? [u.accent, u.accent] : p.hi;
  st.setProperty('--hi', `light-dark(${hi[0]},${hi[1]})`);
  const dark =
    u.mode === 'dark' ||
    (u.mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  st.setProperty('--hiink', inkOn(dark ? hi[1] : hi[0]));
  const t = TINTS[u.tint] || TINTS.neutral;
  for (const k of ['bg', 'bg2', 'card', 'line'])
    st.setProperty('--' + k, `light-dark(${t[k][0]},${t[k][1]})`);
  document.body.style.fontFamily = (FONTS[u.font] || FONTS.figtree)[1];
  document.body.style.zoom = { s: 0.9, m: 1, l: 1.1, xl: 1.22 }[u.size] || 1;
  R.classList.toggle('compact', u.density === 'compact');
  R.classList.toggle('square', u.corners === 'square');
  R.classList.toggle('nomotion', u.motion === 'off');
  const mt = document.querySelector('meta[name=theme-color]');
  if (mt) mt.content = dark ? t.bg[1] : hi[0];
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyUI());
