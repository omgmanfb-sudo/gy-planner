// Starts the app: draws the first page, starts sync, offline support and timers. Runs last.

// ---------- start ----------
if (!location.hash) {
  const st = ui().start;
  if (st && st !== 'today' && VIEWS[st])
    try {
      history.replaceState(null, '', '#' + st);
    } catch (e) {}
}
// If saved data ever stops the first page from being drawn, sync still starts, so corrected data can arrive.
try {
  render();
} catch (e) {
  console.error(e);
  $('#main').innerHTML =
    '<div class="card" role="alert"><h2>This page couldn’t be drawn</h2><p>Something in your saved data stopped it. Your data is still on this device. If sync is on, Orbit is checking for a corrected copy now. You can also undo recent changes in <a href="#settings">Settings</a>.</p></div>';
}
startSync();
if (
  STANDALONE &&
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))
) {
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker
    .register('sw.js')
    .then(r => r.update())
    .catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (had) location.reload();
    had = true;
  });
}
if (STANDALONE && navigator.storage?.persist) navigator.storage.persist().catch(() => {});
setInterval(checkAlerts, 20000);
setInterval(() => {
  if (route() === 'today' && !$('#modal').classList.contains('on')) softRender();
}, 60000);
(async () => {
  try {
    desk = await window.claude?.use?.('desktop');
    if (desk?.app?.dock) {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#ffe14a';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#16171b';
      g.font = '800 120px Figtree, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('gy', 128, 136);
      g.fillRect(48, 196, 160, 14);
      desk.app.dock.setIcon(c.toDataURL('image/png')).catch(() => {});
      tray();
    }
  } catch (e) {}
})();
// Test hook: lets the automated tests read app state (same page, no extra access).
if (location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname))
  window.__orbitEval = c => eval(c); // test hook: never on the live site
