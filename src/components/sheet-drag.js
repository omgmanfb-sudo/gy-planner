// Lets you close a dialog by dragging its top edge down (phones), and keeps you from losing what you typed.

// Something was typed or picked in the open dialog.
let sheetDirty = false;
$('#mbox').addEventListener('input', () => (sheetDirty = true));
// Used by a drag and by a tap outside. The close button and Escape always close.
function closeSheetSoftly() {
  if (!sheetDirty) return closeModal();
  toast('You have unsaved changes. Tap ✕ to close without saving');
}
{
  let y0 = null,
    dy = 0;
  const box = $('#mbox');
  box.addEventListener('pointerdown', e => {
    if (!e.target.closest('.shead') || e.target.closest('button') || innerWidth >= 760) return;
    y0 = e.clientY;
    dy = 0;
    box.setPointerCapture(e.pointerId);
    box.style.transition = 'none';
  });
  box.addEventListener('pointermove', e => {
    if (y0 == null) return;
    dy = Math.max(0, e.clientY - y0);
    box.style.transform = `translateY(${dy}px)`;
  });
  const end = () => {
    if (y0 == null) return;
    y0 = null;
    box.style.transition = 'transform .25s';
    box.style.transform = '';
    if (dy > 90) closeSheetSoftly();
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
}
