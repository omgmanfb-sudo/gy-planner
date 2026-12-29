// The night card at the top of Today: what is on now, or the focus timer while it runs, with the day drawn as an orbit beside it.
// Behind it is space: the trip while the timer runs, or the place your ship is parked at.

const nightCard = (d, bl, small, big, more, acts, mid, part) =>
  `<div class="hero night space"><div><div class="small">${small}</div><div class="big">${big}</div>${more ? `<div class="small mute">${more}</div>` : ''}</div>${dayDial(d, bl, mid, part)}${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;

// Mark done, for the block that is on now. Once done it says so, and pressing it again takes the tick back.
const isTicked = (d, id) => !!(peekDay(d).ticks || {})[id];
const doneButton = (d, b) =>
  isTicked(d, b.id)
    ? `<button class="btn did" data-act="tickNow" data-b="${b.id}" aria-label="Done. Press again to undo" title="Press again to undo">${ico('check')} Done</button>`
    : `<button class="btn" data-act="tickNow" data-b="${b.id}">Mark done</button>`;
ACT.tickNow = ds => {
  const d = today();
  ACT.tick({ d, b: ds.b }, { checked: !isTicked(d, ds.b) });
};

// ---------- While the focus timer runs ----------
const focusState = T => {
  const brk = T.phase === 'break';
  if (focusClock(T).over) return brk ? 'Break over' : 'Time’s up';
  return T.paused ? 'Paused' : brk ? 'On a break' : 'In focus';
};
// Was the timer started from this block of this day?
const focusOn = (d, b) => !!S.logs.timer && S.logs.timer.day === d && S.logs.timer.block === b.id;
function focusCard(d, bl, cur, after) {
  const T = S.logs.timer,
    c = focusClock(T);
  const as = cur && (peekDay(d).assign || {})[cur.id];
  const times = cur ? `${fT(cur.start)}–${fT(cur.end)}` : '';
  const more = !cur
    ? ''
    : focusOn(d, cur)
      ? `${as ? esc(cur.title) + ' · ' : ''}${times}`
      : `Timetable now: ${esc(as ? as.label : cur.title)} · ${times}`;
  const pause = c.over
    ? ''
    : T.paused
      ? `<button class="btn" data-act="tResume">${ico('play', 1)} Resume</button>`
      : `<button class="btn" data-act="tPause">${ico('pause', 1)} Pause</button>`;
  return nightCard(
    d,
    bl,
    `<span class="live${T.paused || c.over ? '' : ' on'}"></span>${focusState(T)}`,
    esc(T.label),
    more,
    `<button class="btn pri" data-act="tStop">${T.phase === 'break' ? 'End break' : 'Stop & log'}</button>${pause}<a class="btn" href="#focus">Open timer</a>${after}`,
    [c.text, T.len || T.phase === 'break' ? 'left' : 'focused'],
    Math.min(1, c.part),
  );
}
// Today only shows the timer. Finishing a block and moving on to a break stay on the Focus page,
// so two devices left open on Today never both log the same sitting.
MOUNT.today = () => {
  const card = document.querySelector('#main .hero.night');
  showSpace(card);
  if (!S.logs.timer || (tView && tView !== today()) || !card) return stopTick();
  const el = card.querySelector('.dial .mid b');
  const wasOver = focusClock(S.logs.timer).over;
  everySecond(() => {
    const T = S.logs.timer;
    if (!T || !el.isConnected) return stopTick();
    const c = focusClock(T);
    el.textContent = c.text;
    el.classList.toggle('long', c.text.length > 5);
    if (c.over && !wasOver) {
      stopTick();
      notify(T.phase === 'break' ? 'Break over — back to it' : 'Time’s up — log what you got through');
      softRender();
    }
  });
};
