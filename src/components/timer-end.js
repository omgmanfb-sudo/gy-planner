// Changing when the running timer ends: the 5-minute buttons, the clock you can press, and the dialog for an exact time.

const FIVE = 5; // minutes added or taken off by one press
// The row under the trip. On Today's card it sits between the other buttons.
function endRow(T) {
  if (!canChange(T)) return '';
  const b = (n, l, say) => `<button class="btn" data-act="tAdd" data-n="${n}" aria-label="${say}" title="${say}"${canAdd(T, n) ? '' : ' disabled'}>${l}</button>`;
  return `<div class="stepper ends" role="group" aria-label="When the timer ends">${b(-FIVE, `−${FIVE}`, `${FIVE} minutes less`)}<button class="btn" data-act="tEnd" title="Choose the end time">Ends <span id="tends">${fT(timerEnds(T))}</span></button>${b(FIVE, `+${FIVE}`, `${FIVE} minutes more`)}</div>`;
}
const timerClock = (T, idle) => {
  const text = T ? focusClock(T).text : idle,
    cls = `clock${text.length > 5 ? ' long' : ''}`;
  return T && canChange(T) ? `<button class="${cls}" id="tclock" data-act="tEnd" title="Choose the end time">${text}</button>` : `<span class="${cls}" id="tclock">${text}</span>`;
};
// Called every second: a pause moves the end, and near the end no more time can be taken off.
function showTimerEnd(T) {
  const el = document.getElementById('tends');
  if (!el) return;
  el.textContent = fT(timerEnds(T));
  for (const b of el.closest('.ends').querySelectorAll('[data-act=tAdd]')) b.disabled = !canAdd(T, +b.dataset.n);
}
ACT.tAdd = ds => {
  if (!S.logs.timer || !addTime(S.logs.timer, +ds.n)) return;
  save('logs');
  document.querySelector(`#main [data-act=tAdd][data-n="${ds.n}"]`)?.focus();
};
ACT.tEnd = () => {
  const T = S.logs.timer;
  if (!T || !canChange(T)) return;
  openModal(
    `<h2>When will you finish?</h2><form data-form="timerEnd" class="grid" style="gap:12px"><label class="f"><span>End time</span><input type="time" name="end" value="${timerEnds(T)}" required aria-describedby="endWrong"></label><p class="small mute" style="margin:0">Your trip stretches or shrinks to fit. Your timetable stays as it is.</p><p class="small badc b" id="endWrong" role="alert" style="margin:0" hidden></p><div class="row"><button class="btn pri">Set end time</button><button type="button" class="btn" data-act="modalClose">Cancel</button></div></form>`,
  );
};
FORM.timerEnd = (o, f) => {
  const T = S.logs.timer,
    wrong = T ? endAt(T, o.end) : 'This timer has already ended.';
  if (wrong) {
    const p = f.querySelector('#endWrong');
    p.hidden = false;
    return void (p.textContent = wrong);
  }
  closeModal();
  save('logs');
};
