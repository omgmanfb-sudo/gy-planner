// Small pop-up messages at the bottom of the screen, with optional Undo.

function toast(msg, ms) {
  const d = document.createElement('div');
  d.textContent = msg;
  $('#toast').appendChild(d);
  setTimeout(() => d.remove(), ms || 3500);
}
// act = the action its Undo button runs.
function toastUndo(msg, act = 'pushUndoGo') {
  toast(msg, 9000);
  setTimeout(() => {
    const t = document.querySelector('#toast > div:last-child');
    if (t && !t.querySelector(`[data-act=${act}]`))
      t.insertAdjacentHTML(
        'beforeend',
        ` <button class="btn sm" data-act="${act}">Undo</button>`,
      );
  }, 30);
}
