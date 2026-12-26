// The pop-up dialog: open, close, and return focus where it was.

function openModal(html) {
  $('#mbox').innerHTML = html;
  $('#modal').classList.add('on');
  const f = $('#mbox').querySelector('input:not([type=hidden]),select,textarea');
  if (f && matchMedia('(min-width:700px)').matches) f.focus();
}
function closeModal() {
  $('#modal').classList.remove('on');
  $('#mbox').innerHTML = '';
}
$('#modal').addEventListener('click', e => {
  if (e.target.id === 'modal') closeSheetSoftly();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
});
ACT.modalClose = () => closeModal();
ACT.closeModal = () => closeModal();
let modalReturn = null;
{
  const _o = openModal;
  openModal = function (html) {
    const open = $('#modal').classList.contains('on');
    $('#modal').classList.toggle('stay', open); // already open: change what it shows without sliding in again
    if (!open) modalReturn = document.activeElement;
    _o(html);
    sheetDirty = false;
    const m = $('#mbox');
    // The title moves into a bar with the close button, which stays in view while the rest scrolls.
    const t = m.firstElementChild?.tagName === 'H2' ? m.firstElementChild : null;
    const bar = document.createElement('div');
    bar.className = 'shead';
    bar.innerHTML = `<button type="button" class="shx" data-act="closeModal" aria-label="Close">${ico('close')}</button>`;
    if (t) bar.append(t);
    m.prepend(bar);
    m.scrollTop = 0;
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    const h = m.querySelector('h2');
    if (h) {
      h.id = 'mttl';
      m.setAttribute('aria-labelledby', 'mttl');
    }
    nameControls(m);
    if (!m.contains(document.activeElement)) {
      m.tabIndex = -1;
      m.focus({ preventScroll: true });
    }
  };
}
{
  const _c = closeModal;
  closeModal = function () {
    const was = $('#modal').classList.contains('on');
    _c();
    if (was && modalReturn && document.contains(modalReturn))
      try {
        modalReturn.focus({ preventScroll: true });
      } catch (e) {}
    modalReturn = null;
  };
}
