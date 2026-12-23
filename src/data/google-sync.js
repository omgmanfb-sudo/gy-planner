// Google Calendar and Tasks: sends your plan one way to Google.

// Google Calendar + Google Tasks, one way: Orbit → Google. Done by the orbit-google function in the user's own Supabase,
// which keeps a long-term Google token so every signed-in device can update Google without signing in again.
const GS_DEF = { cal: 'all', days: 14, tasks: true, studyTasks: true };
const gs = () => Object.assign({}, GS_DEF, S.settings.gsync || {});
const gsLS = 'gyplanner:gsync';
let gsInfo = (() => {
  try {
    return JSON.parse(localStorage.getItem(gsLS)) || {};
  } catch (e) {
    return {};
  }
})();
const gsNote = o => {
  Object.assign(gsInfo, o);
  localStorage.setItem(gsLS, JSON.stringify(gsInfo));
  const el = document.getElementById('gsstate');
  if (el) el.innerHTML = gsStateHtml();
};
function gsLocal(d, m) {
  let dd = d;
  while (m >= 1440) {
    m -= 1440;
    dd = addDays(dd, 1);
  }
  return dd + 'T' + pad(Math.floor(m / 60)) + ':' + pad(m % 60) + ':00';
}
function gsStart(d) {
  const [y, m, x] = d.split('-').map(Number);
  return new Date(y, m - 1, x).toISOString();
}
function gsPayload() {
  const o = gs(),
    t = today(),
    events = [],
    taskList = [];
  if (o.cal !== 'off')
    for (let i = 0; i < o.days; i++) {
      const d = addDays(t, i),
        r = peekDay(d);
      for (const b of dayBlocks(d)) {
        if (b.kind === 'sleep' || b.ev) continue;
        if (o.cal === 'study' && b.kind !== 'study') continue;
        const s = tmin(b.start);
        if (s == null) continue;
        const e = s + Math.max(5, dur(b.start, b.end || b.start));
        const a = (r.assign || {})[b.id];
        events.push({
          k: 'b:' + d + ':' + b.id,
          summary: a ? `${a.label}` : b.title,
          description: a ? `${b.title}${(r.ticks || {})[b.id] ? ' · done ✓' : ''}` : '',
          start: gsLocal(d, s),
          end: gsLocal(d, e),
          colorId: b.kind === 'study' ? '9' : '8',
        });
      }
      for (const e of dayEvents(d)) {
        if (!e.start) continue;
        const s = tmin(e.start),
          en = s + Math.max(5, dur(e.start, e.end || e.start));
        events.push({
          k: 'e:' + d + ':' + e.id,
          summary: e.title,
          description: e.note || '',
          start: gsLocal(d, s),
          end: gsLocal(d, en),
          colorId: '5',
        });
      }
    }
  if (o.tasks) {
    const done = S.misc.todos.filter(x => x.done).slice(-50);
    for (const x of S.misc.todos.filter(x => !x.done).concat(done))
      taskList.push({
        k: 't:' + x.id,
        title: x.text,
        notes: x.subj ? sname(x.subj) : '',
        due: x.due || '',
        done: !!x.done,
      });
  }
  if (o.tasks && S.study.hw) {
    const hd = S.study.hw.filter(h => h.status === 'done').slice(-30);
    for (const h of S.study.hw.filter(h => h.status !== 'done').concat(hd))
      taskList.push({
        k: 'h:' + h.id,
        title: (h.kind === 'test' ? 'Test: ' : 'Homework: ') + h.title,
        notes: [
          h.subj ? sname(h.subj) : '',
          h.ch ? 'Ch ' + h.ch : '',
          h.kind !== 'test' && h.est ? 'about ' + fM(h.est) : '',
        ]
          .filter(Boolean)
          .join(' · '),
        due: h.due || '',
        done: h.status === 'done',
      });
  }
  if (o.tasks && o.studyTasks)
    for (let i = 0; i < 2; i++) {
      const d = addDays(t, i),
        r = peekDay(d);
      for (const b of dayBlocks(d)) {
        const a = (r.assign || {})[b.id];
        if (!a || b.kind !== 'study') continue;
        taskList.push({
          k: 's:' + d + ':' + b.id,
          title: a.label,
          notes: `${fT(b.start)} · ${b.title}`,
          due: d,
          done: !!(r.ticks || {})[b.id],
        });
      }
    }
  return {
    op: 'sync',
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Singapore',
    from: gsStart(t),
    to: gsStart(addDays(t, o.days)),
    calendar: o.cal !== 'off',
    events,
    tasks: !!o.tasks,
    taskList,
  };
}
async function gsCall(body) {
  const { sb } = await pushSb();
  const { data, error } = await sb.functions.invoke('orbit-google', { body });
  if (error || data?.error) throw new Error(await fnErr(error, data));
  return data;
}
let gsT = null,
  gsBusy = false,
  gsAgain = false;
function gsSoon(ms) {
  if (!STANDALONE || !S.settings.gsyncOn) return;
  clearTimeout(gsT);
  gsT = setTimeout(gsSync, ms ?? 12000);
}
async function gsSync() {
  if (!S.settings.gsyncOn) return;
  if (gsBusy) {
    gsAgain = true;
    return;
  }
  gsBusy = true;
  gsNote({ state: 'busy' });
  try {
    const r = await gsCall(gsPayload());
    const c = r.calendar,
      t = r.tasks,
      f = x => (x ? `+${x.added} ~${x.changed} −${x.removed}` : '');
    const errs = [...(c?.errors || []), ...(t?.errors || [])];
    gsNote({
      state: errs.length ? 'err' : 'ok',
      at: Date.now(),
      day: today(),
      msg:
        (c ? `Calendar ${f(c)}` : '') +
        (c && t ? ' · ' : '') +
        (t ? `Tasks ${f(t)}` : '') +
        (errs.length ? ' · Some items failed: ' + errs[0] : ''),
    });
  } catch (e) {
    gsNote({ state: 'err', msg: String(e.message || e) });
  }
  gsBusy = false;
  if (gsAgain) {
    gsAgain = false;
    gsSoon(2000);
  }
}
function gsStateHtml() {
  if (!S.settings.gsyncOn) return '<span class="small mute">Not connected.</span>';
  const when = gsInfo.at
    ? new Date(gsInfo.at).toLocaleString([], {
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';
  if (gsInfo.state === 'busy') return '<span class="small mute">Updating Google…</span>';
  return `<span class="small ${gsInfo.state === 'err' ? 'badc' : 'okc'}">${gsInfo.state === 'err' ? 'Problem: ' : 'Connected' + (S.settings.gsyncEmail ? ' as ' + esc(S.settings.gsyncEmail) : '') + '. '}${esc(gsInfo.msg || '')}${when && gsInfo.state !== 'err' ? ' (last update ' + esc(when) + ')' : ''}</span>`;
}
function gsLoadGIS() {
  return new Promise((res, rej) => {
    if (window.google?.accounts?.oauth2) return res();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => res();
    s.onerror = () => rej(new Error('Couldn’t load Google sign-in (offline?)'));
    document.head.appendChild(s);
  });
}
{
  const _save3 = save;
  save = function (sec, nr) {
    const r = _save3(sec, nr);
    if (sec === 'sched' || sec === 'study' || sec === 'misc') gsSoon();
    return r;
  };
}
// A plan changed elsewhere updates Google too. The random wait keeps two open devices from updating it at the same moment.
{
  const _in = syncedIn;
  syncedIn = function (sec) {
    _in(sec);
    if (sec === 'sched' || sec === 'study' || sec === 'misc') gsSoon(12000 + Math.random() * 15000);
  };
}
if (STANDALONE) {
  setTimeout(() => {
    if (S.settings.gsyncOn && Date.now() - (gsInfo.at || 0) > 3 * 3600000) gsSoon(0);
  }, 10000);
  document.addEventListener('visibilitychange', () => {
    if (
      document.visibilityState === 'visible' &&
      S.settings.gsyncOn &&
      Date.now() - (gsInfo.at || 0) > 3 * 3600000
    )
      gsSoon(1500);
  });
  setInterval(() => {
    if (S.settings.gsyncOn && gsInfo.day !== today()) {
      gsInfo.day = today();
      gsSoon(0);
    }
  }, 600000);
}
