// Shows or hides the sidebar on iPad, Mac and PC. Without it, your tabs sit along the top.

// Wide windows start with the sidebar beside the page. Narrower ones (iPad upright) start with the tabs, and the sidebar opens over the page.
let sideOver = false;
const sideWide = () => innerWidth / (parseFloat(document.body.style.zoom) || 1) >= 1000;
function applySide() {
  const wide = sideWide();
  if (wide) sideOver = false;
  const on = wide && lsGet('side') !== 0;
  const c = document.documentElement.classList;
  c.toggle('side-on', on);
  c.toggle('side-over', !wide && sideOver);
  c.toggle('side-off', !on && !(!wide && sideOver));
  $('#sbtn').setAttribute('aria-expanded', String(on || sideOver));
}
ACT.sideToggle = () => {
  if (sideWide()) localStorage.setItem('gyplanner:side', lsGet('side') === 0 ? '1' : '0');
  else sideOver = !sideOver;
  applySide();
  dispatchEvent(new Event('resize'));
};
$('#sbtn').innerHTML = ico('sidebar');
$('#fab').innerHTML = ico('plus');
addEventListener('resize', applySide);
addEventListener('hashchange', () => {
  sideOver = false;
  applySide();
});
// A tap outside the sidebar closes it when it is open over the page.
document.addEventListener('pointerdown', e => {
  if (!sideOver || e.target.closest('#side,#sbtn')) return;
  sideOver = false;
  applySide();
});
{
  const _r = render;
  render = function () {
    _r();
    applySide();
  };
}
