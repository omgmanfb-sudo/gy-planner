// Appearance settings: colour palettes, fonts and dark mode, applied to the page.

// ---------- Appearance & customisation (synced in S.settings.ui) ----------
const PALETTES = {
  classic: { n: 'Highlighter', hi: ['#ffe14a', '#e9c419'] },
  ocean: { n: 'Ocean', hi: ['#4aa8ff', '#3b8eea'] },
  mint: { n: 'Mint', hi: ['#5ee0a8', '#34c38a'] },
  sunset: { n: 'Sunset', hi: ['#ff9a5a', '#f07a3a'] },
  rose: { n: 'Rose', hi: ['#ff8fb1', '#f06292'] },
  lavender: { n: 'Lavender', hi: ['#b79cff', '#9b7bff'] },
  lime: { n: 'Lime', hi: ['#c6f04a', '#a8d62e'] },
  mono: { n: 'Mono', hi: ['#d9d9d9', '#5b5d63'] },
};
const TINTS = {
  neutral: {
    n: 'Neutral',
    bg: ['#ffffff', '#121316'],
    bg2: ['#f4f4f1', '#1b1c20'],
    card: ['#ffffff', '#18191d'],
    line: ['#e3e2dc', '#2c2d33'],
  },
  warm: {
    n: 'Warm paper',
    bg: ['#fbf7ef', '#17140f'],
    bg2: ['#f2ebdd', '#201c16'],
    card: ['#fffdf8', '#1d1a14'],
    line: ['#e6dcc8', '#332d24'],
  },
  cool: {
    n: 'Cool',
    bg: ['#f6f9fc', '#0f1319'],
    bg2: ['#e9eff6', '#171d26'],
    card: ['#ffffff', '#141a22'],
    line: ['#d9e2ec', '#263040'],
  },
  green: {
    n: 'Sage',
    bg: ['#f6faf6', '#101511'],
    bg2: ['#e8f0e8', '#18201a'],
    card: ['#ffffff', '#151b16'],
    line: ['#d6e3d6', '#27332a'],
  },
  black: {
    n: 'Pure black (dark)',
    bg: ['#ffffff', '#000000'],
    bg2: ['#f4f4f1', '#0b0b0c'],
    card: ['#ffffff', '#0e0e10'],
    line: ['#e3e2dc', '#222226'],
  },
};
const FONTS = {
  figtree: ['Figtree', 'Figtree,system-ui,-apple-system,Segoe UI,sans-serif'],
  system: ['System', 'system-ui,-apple-system,Segoe UI,Roboto,sans-serif'],
  rounded: ['Rounded', 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif'],
  serif: ['Serif', 'ui-serif,Georgia,"Times New Roman",serif'],
  mono: ['Mono', 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'],
};
const UI_DEF = {
  mode: 'system',
  palette: 'classic',
  accent: '',
  tint: 'neutral',
  size: 'm',
  density: 'comfy',
  corners: 'round',
  font: 'figtree',
  hidden: [],
  tabs: ['today', 'schedule', 'study', 'focus'],
  start: 'today',
  motion: 'on',
};
const ui = () => {
  const u = S.settings.ui || (S.settings.ui = {});
  for (const k in UI_DEF) if (u[k] == null) u[k] = JSON.parse(JSON.stringify(UI_DEF[k]));
  return u;
};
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
