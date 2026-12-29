// The two buttons in the corner of the focus timer: spaceship sound on or off, and fill the screen.

let timerFull = false; // the timer fills the screen; kept while the page is redrawn

function timerCorner() {
  const on = spaceSoundOn(),
    say = on ? 'Turn spaceship sound off' : 'Turn spaceship sound on',
    full = timerFull ? 'Leave full screen' : 'Fill the screen';
  return `<div class="corner"><button class="btn icon" data-act="timerSound" aria-label="${say}" title="${say}">${ico(on ? 'sound' : 'mute')}</button><button class="btn icon" data-act="timerFull" aria-label="${full}" title="${full}">${ico(timerFull ? 'shrink' : 'expand')}</button></div>`;
}
ACT.timerSound = () => {
  setSpaceSound(!spaceSoundOn());
  syncShip();
  render();
  $('#main [data-act=timerSound]')?.focus();
};
ACT.timerFull = () => {
  setTimerFull(!timerFull);
  render();
  $('#main [data-act=timerFull]')?.focus();
};
// The browser's own full screen is used where there is one. An iPhone has none, so there the timer just covers the page.
function setTimerFull(on) {
  timerFull = on;
  document.documentElement.classList.toggle('timerfull', on);
  try {
    const p = on ? document.documentElement.requestFullscreen?.() : document.fullscreenElement && document.exitFullscreen();
    p?.catch?.(() => {});
  } catch (e) {}
}
const leaveTimerFull = () => {
  if (!timerFull) return;
  setTimerFull(false);
  if (route() === 'focus') render();
};
document.addEventListener('fullscreenchange', () => !document.fullscreenElement && leaveTimerFull());
// Checked before the dialog's own Escape (true at the end), so one press closes only the dialog when one is open.
document.addEventListener(
  'keydown',
  e => {
    if (e.key === 'Escape' && !$('#modal').classList.contains('on')) leaveTimerFull();
  },
  true,
);
window.addEventListener('hashchange', () => route() !== 'focus' && leaveTimerFull());
