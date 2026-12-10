// The side menu and the bottom tab bar.

const NAV = [
  ['today', 'Today', 'Plan'],
  ['schedule', 'Schedule', 'Plan'],
  ['study', 'Revision', 'Plan'],
  ['focus', 'Focus timer', 'Plan'],
  ['review', 'Weekly review', 'Plan'],
  ['todo', 'To-dos', 'Plan'],
  ['ai', 'AI helper (optional)', 'Plan'],
  ['gp', 'GP & news', 'Logs'],
  ['sleep', 'Sleep & wake', 'Logs'],
  ['habits', 'Habits', 'Logs'],
  ['trading', 'Trading journal', 'Money'],
  ['capital', 'Capital to $10k', 'Money'],
  ['driving', 'Driving test', 'Life'],
  ['settings', 'Settings & backup', 'Life'],
  ['appearance', 'Appearance', 'Life'],
];
const route = () => {
  const h = location.hash.slice(1);
  return VIEWS[h] ? h : 'today';
};
function navHtml() {
  let g = '',
    o = `<div class="brand" style="display:flex;align-items:center;gap:10px"><img src="${ORBIT_ICON}" alt="" width="30" height="30" style="border-radius:8px">Orbit</div>${S.settings.name ? `<div class="small mute" style="margin:-6px 0 10px 2px">${esc(S.settings.name)}’s daily orbit</div>` : ''}`;
  const r = route();
  for (const [k, l, gr] of navShown()) {
    if (gr !== g) {
      g = gr;
      o += `<div class="grp">${gr}</div>`;
    }
    o += `<a href="#${k}" class="${r === k ? 'on' : ''}">${ico(k)}${l}</a>`;
  }
  return o;
}
function bottomHtml() {
  const r = route();
  const ok = new Set(navShown().map(n => n[0]));
  const main = [...new Set(ui().tabs)].filter(k => ok.has(k) && VIEWS[k]).slice(0, 4);
  return (
    main
      .map(
        k =>
          `<a href="#${k}" class="${r === k ? 'on' : ''}">${ico(k)}${(NAV.find(n => n[0] === k) || [, k])[1].split(' ')[0]}</a>`,
      )
      .join('') + `<a href="#more" class="${main.includes(r) ? '' : 'on'}">${ico('more')}More</a>`
  );
}
const navShown = () => {
  const h = new Set(ui().hidden);
  return NAV.filter(n => !h.has(n[0]) || n[0] === 'settings');
};
// Navigation: School sits after Revision
{
  const i = NAV.findIndex(n => n[0] === 'study');
  if (!NAV.some(n => n[0] === 'school')) NAV.splice(i + 1, 0, ['school', 'School', 'Plan']);
  IC.school = 'M3 10l9-6 9 6M5 10v9h14v-9M9 19v-5h6v5';
}
