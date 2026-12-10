// The app's frame: the lists of pages and actions, shared screen state, and drawing the current page.

let deferred = false;
function softRender() {
  const a = document.activeElement;
  if (a && a.closest && a.closest('#main,#mbox') && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) {
    deferred = true;
    return;
  }
  render();
}
document.addEventListener('focusout', () => {
  if (deferred)
    setTimeout(() => {
      const a = document.activeElement;
      if (!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) {
        deferred = false;
        render();
      }
    }, 50);
});

const VIEWS = {},
  MOUNT = {};
let tabs = { study: 'chapters', trading: 'trades' };
let viewDate = null;
let tView = null;
let reviewWeek = null;
let editTpl = false;
function render() {
  applyUI();
  ROS.forEach(r => r.disconnect());
  ROS.length = 0;
  $('#side').innerHTML = navHtml();
  $('#bottom').innerHTML = bottomHtml();
  const y = window.scrollY;
  $('#main').innerHTML = VIEWS[route()]();
  window.scrollTo(0, y);
  (MOUNT[route()] || (() => {}))();
}
window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});

// ---------- actions ----------
const ACT = {},
  CHG = {},
  FORM = {};
