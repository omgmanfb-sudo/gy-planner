// Focus page: the study timer with pauses and pause reasons.

// ---------- Focus timer ----------
const PRESETS = [
  ['p25', 'Pomodoro 25 / 5', 25, 5],
  ['p50', 'Deep 50 / 10', 50, 10],
  ['p90', 'Long 90', 90, 15],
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
    `<div class="grid g2"><div class="card" style="text-align:center;padding:28px 16px">
 <div class="small b mute" id="tphase">${T ? (T.phase === 'break' ? 'Break' : 'Focus') + (T.paused ? ' · paused' : '') : 'Ready'}</div><div class="clock" id="tclock">${T ? '' : pr[2] ? pr[2] + ':00' : '0:00'}</div>${T && T.phase === 'focus' ? '<div id="tsegs" style="max-width:420px;margin:4px auto 10px"></div>' : ''}
 <div class="b" style="margin:8px 0 14px">${esc(T ? T.label : q.find(i => i.key === key)?.label || 'Free study')}</div>
 ${
   T
     ? `<div class="row" style="justify-content:center">${T.paused ? '<button class="btn pri" data-act="tResume">Resume</button>' : '<button class="btn" data-act="tPause">Pause</button>'}<button class="btn hi" data-act="tStop">Stop & log</button><button class="btn ghost danger" data-act="tCancel">Discard</button></div>`
     : `<div class="grid" style="gap:10px;max-width:460px;margin:0 auto;text-align:left">${sel('k', [['', 'Free study (no chapter)']].concat(q.map(i => [i.key, i.label])), key, 'data-ch="fset" data-f="focusKey"')}<div class="row">${PRESETS.map(p => `<button class="btn sm ${p[0] === mode ? 'pri' : ''}" data-act="tab" data-g="focusMode" data-k="${p[0]}">${p[1]}</button>`).join('')}</div><button class="btn hi" data-act="tStart" style="justify-content:center">Start</button></div>`
 }</div>
 <div class="card" style="align-self:start"><h2>Today</h2><div class="kpi">${fM(actualStudy(d))}</div><div class="small mute">studied of ${fM(plannedStudy(d))} planned</div>
 <div class="list" style="margin-top:10px">${ss.map(x => `<div class="row"><span class="dot" style="background:${scol(x.subj)}"></span><span style="flex:1">${esc(sname(x.subj))} ${x.ch ? 'Ch ' + x.ch : '(removed chapter)'} ${KL[x.kind] || ''}</span><span class="num small">${fT(x.start)} · ${fM(dur(x.start, x.end))}</span></div>`).join('') || '<div class="mute small">No sittings logged yet today.</div>'}</div></div></div>`
  );
};
let tickH = null;
MOUNT.focus = () => {
  clearInterval(tickH);
  const f = () => {
    const T = S.logs.timer,
      el = document.getElementById('tclock');
    if (!el) {
      clearInterval(tickH);
      return;
    }
    if (!T) return;
    const el2 = elapsed(T);
    const tgt = (T.phase === 'break' ? T.brk : T.len) * 60;
    let s = tgt ? tgt - el2 : el2;
    if (tgt && s <= 0 && !T.paused) {
      if (T.phase === 'focus' && T.mode === 'block') {
        notify('Block finished — log what you got through');
        const p = fromTimer(T);
        S.logs.timer = null;
        save('logs');
        openLog(p, true);
        return;
      }
      if (T.phase === 'focus') {
        notify('Focus block done — log it and take a break');
        openLog(fromTimer(T), true);
        T.phase = 'break';
        T.at = Date.now();
        T.acc = 0;
        T.fStart = null;
        T.segs = [];
        save('logs');
      } else {
        notify('Break over — back to it');
        T.phase = 'focus';
        T.at = Date.now();
        T.acc = 0;
        T.fStart = clockNow();
        T.segs = [];
        save('logs');
      }
      return;
    }
    const sg = document.getElementById('tsegs');
    if (sg && T.phase === 'focus') {
      const g = timerSegs(T);
      if (T.paused && g.length) g.push([Date.now(), Date.now()]);
      sg.innerHTML = g.length ? segBar({ segs: g }) : '';
    }
    s = Math.max(0, Math.round(s));
    el.textContent =
      (s >= 3600
        ? Math.floor(s / 3600) + ':' + pad(Math.floor((s % 3600) / 60))
        : Math.floor(s / 60)) +
      ':' +
      pad(s % 60);
  };
  f();
  tickH = setInterval(f, 1000);
};
// Timeline bar: focused stretches filled, pauses as gaps, between the sitting's start and end
function segBar(x) {
  const segs = x.segs;
  if (!segs || !segs.length) return '';
  const a = segs[0][0],
    b = segs[segs.length - 1][1],
    span = Math.max(1, b - a);
  const n = segs.length - 1;
  const paused = Math.round((span - segs.reduce((t, g) => t + (g[1] - g[0]), 0)) / 60000);
  return `<div class="tbar" title="${n} pause${n === 1 ? '' : 's'}, ${fM(paused)} paused">${segs.map(g => `<i style="left:${((g[0] - a) / span) * 100}%;width:${Math.max(0.4, ((g[1] - g[0]) / span) * 100)}%"></i>`).join('')}</div><div class="small mute">${n ? `${n} pause${n === 1 ? '' : 's'} · ${fM(paused)} paused` : 'No pauses'}</div>`;
}
const timerSegs = T => {
  const g = (T.segs || []).slice();
  if (!T.paused && T.phase === 'focus') g.push([T.at, Date.now()]);
  return g.filter(z => z[1] - z[0] >= 1000);
};
const elapsed = T => (T.acc || 0) + (T.paused ? 0 : (Date.now() - T.at) / 1000);
function fromTimer(T) {
  const [s, n, k] = (T.key || '::').split(':');
  const c = chap(s, n);
  const mins = Math.max(1, Math.round((T.phase === 'focus' ? elapsed(T) : 0) / 60));
  const end = clockNow();
  const st =
    T.fStart ||
    (() => {
      const d = new Date(Date.now() - mins * 60000);
      return pad(d.getHours()) + ':' + pad(d.getMinutes());
    })();
  const segs = T.phase === 'focus' ? timerSegs(T) : [];
  const r = {
    subj: s || S.study.subjects[0].id,
    ch: n || 1,
    kind: k || 'recap',
    start: st,
    end,
    from: c && k && c[k]?.d ? c[k].d + 1 : '',
    to: '',
  };
  if (segs.length) {
    r.segs = segs;
    r.active = mins;
    const f0 = new Date(segs[0][0]);
    r.start = pad(f0.getHours()) + ':' + pad(f0.getMinutes());
  }
  return r;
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
    at: Date.now(),
    acc: 0,
    fStart: clockNow(),
    paused: false,
    segs: [],
  };
  chime();
  save('logs');
};
ACT.tPause = () => {
  const T = S.logs.timer;
  if (T.phase === 'focus') {
    T.segs = T.segs || [];
    T.segs.push([T.at, Date.now()]);
  }
  T.acc = elapsed(T);
  T.paused = true;
  save('logs');
};
ACT.tResume = () => {
  const T = S.logs.timer;
  T.at = Date.now();
  T.paused = false;
  save('logs');
};
ACT.tStop = () => {
  const T = S.logs.timer;
  const p = fromTimer(T);
  S.logs.timer = null;
  save('logs');
  if (T.phase === 'focus') openLog(p, true);
};
ACT.tCancel = () => {
  S.logs.timer = null;
  save('logs');
};
CHG.fset = el => {
  tabs.focusKey = el.value;
  render();
};

// ---------- 9. Pause reasons ----------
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
const _tPause = ACT.tPause;
ACT.tPause = ds => {
  _tPause(ds);
  const T = S.logs.timer;
  if (!T || T.phase !== 'focus') return;
  openModal(
    `<h2>Why the pause?</h2><p class="small mute" style="margin-top:0">Optional. It helps your weekly review show what interrupts you most.</p><div class="seg">${PAUSE_R.map(r => `<button data-act="pauseWhy" data-r="${r}">${r}</button>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn sm ghost" data-act="modalClose">Skip</button></div>`,
  );
};
ACT.pauseWhy = ds => {
  const T = S.logs.timer;
  if (T) {
    (T.pr = T.pr || []).push(ds.r);
    save('logs', 1);
  }
  closeModal();
};
const _fromTimer = fromTimer;
fromTimer = T => {
  const p = _fromTimer(T);
  if (T.pr && T.pr.length) p.pr = T.pr.slice();
  return p;
};
