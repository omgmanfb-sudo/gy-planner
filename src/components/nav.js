// The side menu and the bottom tab bar.

const NAV = [
  ['today', 'Today', 'Plan'],
  ['schedule', 'Schedule', 'Plan'],
  ['study', 'Revision', 'Plan'],
  ['focus', 'Focus timer', 'Plan'],
  ['review', 'Weekly review', 'Plan'],
  ['sky', 'Sky', 'Plan'],
  ['todo', 'To-dos', 'Plan'],
  ['ai', 'AI helper', 'Plan'],
  ['gp', 'GP & news', 'Logs'],
  ['sleep', 'Sleep & wake', 'Logs'],
  ['habits', 'Habits', 'Logs'],
  ['driving', 'Driving test', 'Life'],
  ['settings', 'Settings', 'Life'],
  ['appearance', 'Appearance', 'Life'],
];
const route = () => {
  const h = location.hash.slice(1);
  return VIEWS[h] ? h : 'today';
};
// The Places page belongs to the focus timer, so that is what the menus show there.
const navRoute = () => (route() === 'places' ? 'focus' : route());
// Marks the page you are on, for the eye and for screen readers.
const here = on => (on ? 'class="on" aria-current="page"' : '');
function navHtml() {
  let g = '',
    o = `<div class="brand"><img src="${ORBIT_ICON}" alt=""><span>Orbit${S.settings.name ? `<small>${esc(S.settings.name)}’s daily orbit</small>` : ''}</span></div>`;
  const r = navRoute();
  for (const [k, l, gr] of navShown()) {
    if (gr !== g) {
      g = gr;
      o += `<div class="grp">${gr}</div>`;
    }
    o += `<a href="#${k}" ${here(r === k)}>${ico(k, r === k)}${l}</a>`;
  }
  return o;
}
function bottomHtml() {
  const r = navRoute();
  const ok = new Set(navShown().map(n => n[0]));
  const main = [...new Set(ui().tabs)].filter(k => ok.has(k) && VIEWS[k]).slice(0, 4);
  return (
    main
      .map(
        k =>
          `<a href="#${k}" ${here(r === k)}>${ico(k, r === k)}${(NAV.find(n => n[0] === k) || [, k])[1].split(' ')[0]}</a>`,
      )
      .join('') + `<a href="#more" ${here(!main.includes(r))}>${ico('more', !main.includes(r))}More</a>`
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
}
