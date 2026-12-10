// Warns when this device's storage is nearly full.

// Storage use, and a lasting warning if a save could not be stored
function storageUse() {
  let n = 0,
    h = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith('gyplanner:')) continue;
    const l = (localStorage.getItem(k) || '').length;
    n += l;
    if (k === 'gyplanner:hist') h = l;
  }
  return { n, h };
}
{
  const _r2 = render;
  render = function () {
    _r2();
    if (storeFull) {
      const m = $('#main'),
        w = document.createElement('div');
      w.className = 'card';
      w.setAttribute('role', 'alert');
      w.style.cssText = 'border-color:var(--bad);margin-bottom:16px';
      w.innerHTML = `<b>Storage on this device is full.</b> Your latest changes may not be saved here. <a href="#settings">Export a backup</a>${sync.state === 'ok' ? ' (your synced copy is still safe in the cloud)' : ''}.`;
      m.prepend(w);
    }
  };
}
