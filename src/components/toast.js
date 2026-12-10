// Small pop-up messages at the bottom of the screen, with optional Undo.

function toast(msg, ms) {
  const d = document.createElement('div');
  d.textContent = msg;
  $('#toast').appendChild(d);
  setTimeout(() => d.remove(), ms || 3500);
}
function toastUndo(msg) {
  toast(msg, 9000);
  setTimeout(() => {
    const t = document.querySelector('#toast > div:last-child');
    if (t && !t.querySelector('[data-act=pushUndoGo]'))
      t.insertAdjacentHTML(
        'beforeend',
        ' <button class="btn sm" data-act="pushUndoGo" style="margin-left:8px;background:var(--hi);color:var(--hiink);border:0">Undo</button>',
      );
  }, 30);
}
