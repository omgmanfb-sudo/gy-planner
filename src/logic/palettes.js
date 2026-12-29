// The colour, tint and font choices for Appearance, and which ones you have picked.

// ---------- Appearance & customisation (synced in S.settings.ui; text size is per device, in data/text-size.js) ----------
const PALETTES = {
  orbit: { n: 'Orbit', hi: ['#5a55d6', '#a9b4ff'] },
  classic: { n: 'Highlighter', hi: ['#ffe14a', '#e9c419'] },
  ocean: { n: 'Ocean', hi: ['#4aa8ff', '#3b8eea'] },
  mint: { n: 'Mint', hi: ['#5ee0a8', '#34c38a'] },
  sunset: { n: 'Sunset', hi: ['#ff9a5a', '#f07a3a'] },
  rose: { n: 'Rose', hi: ['#ff8fb1', '#f06292'] },
  lavender: { n: 'Lavender', hi: ['#b79cff', '#9b7bff'] },
  lime: { n: 'Lime', hi: ['#c6f04a', '#a8d62e'] },
  mono: { n: 'Mono', hi: ['#d9d9d9', '#5b5d63'] },
};
// bg = the page, bg2 = fields and buttons inside a card, card, line. Light first, then dark.
const TINTS = {
  neutral: {
    n: 'Neutral',
    bg: ['#f2f2f7', '#101014'],
    bg2: ['#eeeef3', '#2c2c31'],
    card: ['#ffffff', '#1c1c20'],
    line: ['#dcdce2', '#36363c'],
  },
  warm: {
    n: 'Warm paper',
    bg: ['#f4eee2', '#14110c'],
    bg2: ['#f0e9db', '#2d271e'],
    card: ['#fffdf8', '#201b14'],
    line: ['#e2d8c4', '#3a3328'],
  },
  cool: {
    n: 'Cool',
    bg: ['#ebf1f7', '#0c1016'],
    bg2: ['#e8eef5', '#242d39'],
    card: ['#ffffff', '#171e27'],
    line: ['#d5dfe9', '#303b4a'],
  },
  green: {
    n: 'Sage',
    bg: ['#ecf3ec', '#0c110d'],
    bg2: ['#e8f0e8', '#232e26'],
    card: ['#ffffff', '#161d18'],
    line: ['#d4e0d4', '#2f3c32'],
  },
  black: {
    n: 'Pure black (dark)',
    bg: ['#f2f2f7', '#000000'],
    bg2: ['#eeeef3', '#29292d'],
    card: ['#ffffff', '#151517'],
    line: ['#dcdce2', '#323237'],
  },
};
const FONTS = {
  system: ['System', '-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif'],
  figtree: ['Figtree', 'Figtree,system-ui,-apple-system,Segoe UI,sans-serif'],
  rounded: ['Rounded', 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif'],
  serif: ['Serif', 'ui-serif,Georgia,"Times New Roman",serif'],
  mono: ['Mono', 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'],
};
const UI_DEF = {
  mode: 'system',
  palette: 'orbit',
  accent: '',
  tint: 'neutral',
  density: 'comfy',
  corners: 'round',
  font: 'system',
  hidden: [],
  tabs: ['today', 'schedule', 'study', 'focus'],
  start: 'today',
  motion: 'on',
  rewards: 'all', // 'all', 'small' or 'none'
  look: 2, // 2 = the v2 design
};
// Pages taken out of the app. If one was your start page or a phone tab, ui() puts a standard page in its place.
const GONE = ['trading', 'capital'];
const ui = () => {
  const u = S.settings.ui || (S.settings.ui = {});
  // Saved before v2: the old default colour and font move to the new ones, once. Anything you chose yourself stays.
  if (u.look == null) {
    if (u.palette === 'classic' && !u.accent) u.palette = UI_DEF.palette;
    if (u.font === 'figtree') u.font = UI_DEF.font;
  }
  for (const k in UI_DEF) if (u[k] == null) u[k] = JSON.parse(JSON.stringify(UI_DEF[k]));
  if (GONE.includes(u.start)) u.start = UI_DEF.start;
  u.tabs.forEach((k, i) => {
    if (GONE.includes(k)) u.tabs[i] = UI_DEF.tabs.find(d => !u.tabs.includes(d));
  });
  return u;
};
