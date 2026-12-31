// Focus page: the study timer with pauses and pause reasons.

// ---------- Focus timer ----------
const PRESETS = [
  ['p25', '25 / 5', 25, 5],
  ['p50', '50 / 10', 50, 10],
  ['p90', '90 / 15', 90, 15],
  ['sw', 'Stopwatch', 0, 0],
];
VIEWS.focus = () => {
  const T = S.logs.timer;
  const d = today();
  const ss = S.study.sessions.filter(x => x.date === d);
  const q = queue();
  // ?? not ||: '' means Free study, so it must not fall back to the first item.
  const key = T ? T.key || '' : tabs.focusKey ?? (q[0] && q[0].key) ?? '';
  const mode = T?.mode || tabs.focusMode || 'p50';
  const pr = PRESETS.find(p => p[0] === mode) || PRESETS[1];
  return (
    top('Focus timer', 'Runs on every device: start on your Mac, check it on your phone') +
    `<div class="grid g2"><div class="night space timer${timerFull ? ' full' : ''}">
 <div class="dial"><div class="mid"><span id="tphase">${tripText(T)}</span>${timerClock(T, pr[2] ? pr[2] + ':00' : '0:00')}</div></div>
 <h2 style="margin:0">${esc(T ? T.label : q.find(i => i.key === key)?.label || 'Free study')}</h2><div id="troute">${routeLine(T)}</div>${T && T.phase === 'focus' ? '<div id="tsegs" style="width:min(420px,100%)"></div>' : ''}
 ${
   T
     ? `${endRow(T)}<div class="row" style="justify-content:center">${timerButtons(T)}<button class="btn ghost danger" data-act="tCancel">Discard</button></div>`
     : `<div class="set">${sel('k', [['', 'Free study (no chapter)']].concat(q.map(i => [i.key, i.label])), key, 'data-ch="fset" data-f="focusKey"')}<div class="seg">${PRESETS.map(p => `<button class="${p[0] === mode ? 'on' : ''}" aria-pressed="${p[0] === mode}" data-act="tab" data-g="focusMode" data-k="${p[0]}">${p[1]}</button>`).join('')}</div><button class="btn pri" data-act="tStart">${ico('play', 1)} Start</button></div>`
 }${timerCorner()}</div>
 <div class="grid" style="align-content:start"><div class="card"><h2>Today</h2><div class="kpi">${fM(actualStudy(d))}</div><div class="small mute">studied of ${fM(plannedStudy(d))} planned</div>
 <div class="list" style="margin-top:10px">${ss.map(x => `<div class="row"><span class="dot" style="background:${scol(x.subj)}"></span><span style="flex:1">${esc(sitWhat(x))}</span><span class="num small">${fT(x.start)} · ${fM(dur(x.start, x.end))}</span></div>`).join('') || '<div class="mute small">No sittings logged yet today.</div>'}</div></div>${placesCard()}</div></div>`
  );
};
// From here to there: where you left, what kind of place is next, and how far along the ship is. Once you're there, what you found.
function routeLine(T) {
  const w = tripNow(T);
  if ((w.at === 'orbit' || (T && landed(w))) && !tripEarned(T)) return `<div class="found"><span class="small">Trips count from ${TRIP_MIN} focused minutes, so this one hasn’t counted${T.phase === 'break' ? '' : ' yet'}.</span></div>`;
  if (w.at === 'orbit') return foundPlace(T, w.to);
  if (landed(w)) return foundPlace(T, w.to, true);
  if (w.leg && w.t < 60) return foundPlace(T, w.from); // the stopwatch flies on, so its last stop stays up for a minute
  return `<div class="route"><span>${PLACES[w.from].s}</span><i style="--p:${(w.part * 100).toFixed(1)}%"></i><span${w.to ? '' : ' role="img" aria-label="A surprise"'}>${w.to ? PLACES[w.to].a : '?'}</span></div>`;
}
MOUNT.focus = () => {
  showSpace($('#main .timer'));
  drawPlacePics($('#main'));
  everySecond(() => {
    const T = S.logs.timer,
      el = document.getElementById('tclock');
    if (!el) return stopTick();
    if (!T) return;
    const c = focusClock(T);
    if (c.over && movesOn(T)) return timerRanOut(T);
    // The buttons change at 10 minutes, and when a study slot reaches its end.
    if (timerStage(T) !== drawnStage) {
      stopTick();
      if (timerStage(T) === 'extra') sayExtra(T);
      return softRender();
    }
    const sg = document.getElementById('tsegs');
    if (sg && T.phase === 'focus') {
      const g = timerSegs(T);
      if (T.paused && g.length) g.push([sharedNow(), sharedNow()]);
      sg.innerHTML = g.length ? segBar({ segs: g }) : '';
    }
    document.getElementById('tphase').textContent = tripText(T);
    const way = routeLine(T),
      box = document.getElementById('troute');
    if (box._shown !== way) box.innerHTML = box._shown = way; // unchanged words stay as they are, so they fade in only once
    el.textContent = c.text;
    el.classList.toggle('long', c.text.length > 5);
    showTimerEnd(T);
  });
};
// A timer with a break ran out, or an early landing is over.
function timerRanOut(T) {
  const brk = T.phase === 'break';
  // It was paused when the time ran out, so you may have left: the next round doesn't start by itself.
  if (brk && T.away) {
    S.logs.timer = null;
    notify('Break over. Press Start when you’re back.');
    return save('logs');
  }
  if (logOpen()) return; // the clock waits at zero until the open log is saved or skipped
  if (T.fin) return endTimer();
  notify(brk ? 'Break over — back to it' : 'Focus block done — log it and take a break');
  if (!brk) {
    const place = logArrivals(T);
    if (!place && T.trip) sayTooShort();
    openLog({ ...fromTimer(T), place }, true);
  }
  Object.assign(T, { phase: brk ? 'focus' : 'break', at: sharedNow(), dev: thisDevice(), away: !brk && !!T.paused, paused: false, acc: 0, segs: [], fStart: brk ? clockNow(sharedNow()) : null });
  if (brk) {
    T.trip = newTrip();
    T.len = PRESETS.find(p => p[0] === T.mode)?.[2] ?? T.len; // a changed length was only for that session
    delete T.pr;
  }
  save('logs');
}
CHG.fset = el => {
  tabs.focusKey = el.value;
  render();
};
