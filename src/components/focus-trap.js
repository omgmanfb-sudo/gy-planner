// Keeps the Tab key inside an open dialog (for keyboard users).

// Keep Tab inside an open dialog
document.addEventListener('keydown', e => {
  if (e.key !== 'Tab' || !$('#modal').classList.contains('on')) return;
  const f = [
    ...$('#mbox').querySelectorAll(
      'a[href],button,input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])',
    ),
  ].filter(x => !x.disabled && x.offsetParent !== null);
  if (!f.length) return;
  const a = f[0],
    z = f[f.length - 1];
  if (e.shiftKey && (document.activeElement === a || document.activeElement === $('#mbox'))) {
    e.preventDefault();
    z.focus();
  } else if (!e.shiftKey && document.activeElement === z) {
    e.preventDefault();
    a.focus();
  }
});
