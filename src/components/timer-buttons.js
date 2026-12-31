// The running timer's buttons and what they do: start, pause and why, finish early, stop, go on to the next slot, discard.

// The main button says what will happen now: the trip can only be finished once you have focused for 10 minutes.
// drawnStage: the stage the buttons on the screen were made for, so the page knows when to draw them again.
let drawnStage = '';
function timerButtons(T) {
  const stage = (drawnStage = timerStage(T)),
    next = stage === 'extra' && nextSlot(T);
  const main = (act, l, more = '') => `<button class="btn pri" data-act="${act}"${more}>${l}</button>`;
  const stop =
    stage === 'break' ? main('tStop', 'End break') : stage === 'mid' ? main('tFinish', 'Finished early') : stage === 'landing' ? main('tStop', 'Log now') : next ? main('tNext', 'Log & start next', ` data-b="${next.id}"`) : main('tStop', 'Stop & log');
  const pause = stage === 'landing' || focusClock(T).over ? '' : T.paused ? `<button class="btn" data-act="tResume">${ico('play', 1)} Resume</button>` : `<button class="btn" data-act="tPause">${ico('pause', 1)} Pause</button>`;
  return stop + (next ? '<button class="btn" data-act="tStop">Stop & log</button>' : '') + pause;
}
// The study slot that is on now, when the timer still runs from an earlier one.
function nextSlot(T) {
  const b = curBlock();
  return b && b.kind === 'study' && !focusOn(today(), b) && T.mode === 'block' ? b : null;
}
ACT.tStart = () => {
  const q = queue();
  const key = tabs.focusKey ?? (q[0] && q[0].key) ?? '';
  const it = q.find(i => i.key === key);
  const pr = PRESETS.find(p => p[0] === (tabs.focusMode || 'p50'));
  S.logs.timer = {
    mode: pr[0],
    key,
    label: it ? it.label : 'Free study',
    len: pr[2],
    brk: pr[3],
    phase: 'focus',
    at: sharedNow(),
    dev: thisDevice(),
    acc: 0,
    fStart: clockNow(sharedNow()),
    paused: false,
    segs: [],
    trip: newTrip(),
  };
  if (!spaceSoundOn()) chime(); // the ship's engines say it instead
  save('logs');
};
ACT.tPause = () => {
  const T = S.logs.timer;
  if (T.phase === 'focus') {
    T.segs = T.segs || [];
    T.segs.push([T.at, sharedNow()]);
  }
  T.acc = elapsed(T);
  T.paused = true;
  save('logs');
  if (T.phase === 'focus') askPause();
};
ACT.tResume = () => {
  const T = S.logs.timer;
  T.at = sharedNow();
  T.dev = thisDevice();
  T.paused = false;
  save('logs');
};
// Lands now. The scene shows the landing first; without the scene there is nothing to wait for.
ACT.tFinish = () => {
  const T = S.logs.timer;
  if (!T || timerStage(T) !== 'mid') return;
  finishEarly(T);
  if (spaceStill() || Space.failed) endTimer();
  else save('logs');
};
ACT.tStop = () => {
  const T = S.logs.timer;
  if (!T) return;
  if (focusedAfter(T) > ASK_AFTER * 60) return askExtra(T);
  if (timerStage(T) === 'early') sayTooShort();
  endTimer();
};
const sayTooShort = () => toast(`Trips count from ${TRIP_MIN} focused minutes, so you’re still ${parked(hereNow())}`, 5000);
ACT.tNext = ds => {
  const T = S.logs.timer;
  if (T && focusedAfter(T) > ASK_AFTER * 60) return askExtra(T, ds.b);
  if (T) endTimer(undefined, ds.b);
};
// Ends the timer and logs it: the place it reached, then the sitting. secs: log only so many focused seconds.
// next: a study slot to start right away, in which case the sitting is saved without asking for pages.
function endTimer(secs, next) {
  const T = S.logs.timer,
    p = fromTimer(T, secs),
    place = logArrivals(T);
  S.logs.timer = null;
  save('logs');
  if (T.phase !== 'focus') return;
  if (!next) return openLog({ ...p, place }, true);
  logQuietly(p);
  ACT.focusBlock({ b: next });
}
// After a lot of extra time, the timer may simply have been forgotten.
function askExtra(T, next = '') {
  const plan = focusedInTime(T),
    end = firstSecs(timerSegs(T), plan).at(-1)[1],
    b = (k, secs, l, sub) => `<button class="btn choice" data-act="tExtra" data-k="${k}" data-b="${next}"><b>${l}</b><span>${sub} · ${fM(secs / 60)}</span></button>`;
  openModal(
    `<h2>How long did you study?</h2><p class="small mute" style="margin-top:0">The timer ran ${fM(extraSecs(T) / 60)} past its end.</p><div class="grid" style="gap:8px">${b('plan', plan, 'Until the planned end', fT(clockNow(end)))}${b('now', elapsed(T), 'Until now', fT(clockNow(sharedNow())))}</div>`,
  );
}
ACT.tExtra = ds => {
  const T = S.logs.timer;
  closeModal();
  if (T) endTimer(ds.k === 'plan' ? focusedInTime(T) : undefined, ds.b);
};
const sayExtra = T => T.dev === thisDevice() && notify('Your slot is over. The clock keeps counting until you stop it.');
ACT.tCancel = () => {
  S.logs.timer = null;
  save('logs');
};

// ---------- pause reasons ----------
const PAUSE_R = [
  'Phone',
  'Tired',
  'Food / drink',
  'Toilet',
  'Someone needed me',
  'Lost focus',
  'Planned break',
  'Other',
];
const askPause = () =>
  openModal(
    `<h2>Why the pause?</h2><p class="small mute" style="margin-top:0">${runsOn(S.logs.timer) ? 'The countdown keeps going, but only focused time is logged. ' : ''}Optional: a reason helps your weekly review show what interrupts you most.</p><div class="chips">${PAUSE_R.map(r => chip(false, `data-act="pauseWhy" data-r="${r}"`, r)).join('')}</div><div class="row" style="margin-top:12px"><button class="btn sm ghost" data-act="modalClose">Skip</button></div>`,
  );
ACT.pauseWhy = ds => {
  const T = S.logs.timer;
  if (T) {
    (T.pr = T.pr || []).push(ds.r);
    save('logs', 1);
  }
  closeModal();
};
