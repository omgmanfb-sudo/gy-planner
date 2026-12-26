// The soft edge at the top of the screen: once you scroll, it shows the page's name.

function applyEdge() {
  document.documentElement.classList.toggle('scrolled', scrollY > 44);
}
addEventListener('scroll', applyEdge, { passive: true });
{
  const _r = render;
  render = function () {
    _r();
    $('#edge').textContent = $('#main h1')?.textContent || '';
    applyEdge();
  };
}
