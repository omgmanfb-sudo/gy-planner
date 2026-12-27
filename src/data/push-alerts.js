// Phone alerts when the app is closed: sends your upcoming blocks to your Supabase alert function.

// #2 Alerts when the app is closed: Web Push sent by a small function in the user's own Supabase project.
// The app works out the next 3 days of reminders and uploads them; the function sends each one on time.
const PUSH_LS = 'gyplanner:push';
async function fnErr(error, data) {
  if (!error) return data?.error || '';
  let st = '',
    txt = '';
  try {
    const r = error.context;
    if (r && typeof r.status === 'number') {
      st = r.status;
      txt = await r.text();
    }
  } catch (e) {}
  try {
    const j = JSON.parse(txt);
    txt = j.error || j.msg || j.message || txt;
  } catch (e) {}
  const hint =
    st === 404
      ? ' — the function isn\u2019t found: check it is deployed and named exactly orbit-push'
      : st === 401 || st === 403
        ? ' — turn off Verify JWT in the function\u2019s Details'
        : /push_keys|alerts|push_subs|relation|does not exist|schema cache/i.test(txt)
          ? ' — run step 1 (the SQL) first'
          : '';
  return `HTTP ${st || '?'}: ${String(txt || error.message).slice(0, 300)}${hint}`;
}
const pushOn = () => localStorage.getItem(PUSH_LS) === '1';
const pushUp = () => (STANDALONE && pushOn()) || (STANDALONE && !!S.settings.pushAcct); // any signed-in device keeps the account's reminders fresh
const pushOk = () =>
  STANDALONE && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isHome = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const b64u = s => {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
};
let pushInfo = { state: '', msg: '' };
function upcomingAlerts() {
  const times = alertTimes(),
    now = Date.now(),
    out = [],
    seen = new Set();
  for (let i = 0; i < 3; i++) {
    const d = addDays(today(), i),
      r = peekDay(d);
    const items = dayBlocks(d)
      .filter(b => b.kind !== 'sleep')
      .concat(dayEvents(d).filter(e => e.start && !(e.effect && e.effect !== 'none')));
    for (const b of items) {
      const s = tmin(b.start);
      if (s == null || b.quiet) continue;
      const [y, m, dd] = d.split('-').map(Number);
      const slot = d + (b.id || '') + b.start;
      if (seen.has(slot)) continue;
      seen.add(slot);
      const as = (r.assign || {})[b.id];
      for (const a of times) {
        const at = new Date(y, m - 1, dd, 0, s - a).getTime();
        if (at <= now) continue; // already due: the function has sent it, or is about to
        out.push({
          at: new Date(at).toISOString(),
          title: `${fT(b.start)} ${b.title}`.slice(0, 80),
          body: (as ? as.label + ' · ' : '') + (a ? `starts in ${a} min` : 'starts now'),
          tag: slot + '|' + a, // its own tag, so a later alert rings instead of quietly replacing the earlier one
        });
      }
    }
  }
  return out.sort((x, y) => (x.at < y.at ? -1 : 1)).slice(0, 900);
}
async function pushSb() {
  if (!window.PlannerSB)
    throw new Error('Alerts when closed need the installed app with sync set up');
  const sb = await PlannerSB.client();
  if (!sb) throw new Error('Set up sync in Settings first');
  const { data } = await sb.auth.getSession();
  if (!data.session) throw new Error('Sign in under Sync first');
  return { sb, me: data.session.user.id };
}
let pushT = null;
function pushSoon(ms) {
  if (!pushUp()) return;
  clearTimeout(pushT);
  pushT = setTimeout(pushUpload, ms ?? 4000);
}
// Are the reminders waiting in your project already the ones this device would send?
async function pushQueued(sb, me, rows) {
  const now = Date.now();
  const line = x => [new Date(x.at).getTime(), x.title, x.body, x.tag].join('|');
  const list = xs => xs.map(line).filter(l => parseInt(l) > now).sort().join('\n');
  const { data, error } = await sb.from('alerts').select('at,title,body,tag').eq('user_id', me).eq('sent', false);
  return !error && list(data || []) === list(rows);
}
async function pushUpload(onlyIfChanged) {
  if (!pushUp()) return;
  try {
    const { sb, me } = await pushSb();
    const rows = upcomingAlerts().map(x => ({ ...x, user_id: me }));
    if (onlyIfChanged && (await pushQueued(sb, me, rows))) return;
    // Only future ones: one that is due this minute is left for the function to send, once.
    const d1 = await sb
      .from('alerts')
      .delete()
      .eq('user_id', me)
      .eq('sent', false)
      .gt('at', new Date().toISOString());
    if (d1.error) throw d1.error;
    if (rows.length) {
      const r = await sb.from('alerts').insert(rows);
      if (r.error) throw r.error;
    }
    localStorage.setItem(PUSH_LS + ':at', String(Date.now()));
    pushInfo = { state: 'ok', msg: `${rows.length} reminders for the next 3 days are queued` };
  } catch (e) {
    pushInfo = {
      state: 'err',
      msg:
        String(e.message || e) +
        (/does not exist|schema cache|permission/i.test(e.message || '')
          ? ' (run step 1 of the setup)'
          : ''),
    };
  }
  const el = document.getElementById('pushstate');
  if (el) el.innerHTML = pushStateHtml();
}
async function pushEnable() {
  if (!pushOk())
    throw new Error(
      isIOS() && !isHome()
        ? 'On iPhone and iPad, open Orbit from its Home Screen icon first (Share → Add to Home Screen)'
        : 'This browser can’t receive push alerts',
    );
  const { sb, me } = await pushSb();
  const perm = await Notification.requestPermission();
  if (perm !== 'granted')
    throw new Error(
      'Notifications are blocked. Allow them for Orbit in your device settings, then try again',
    );
  const { data, error } = await sb.functions.invoke('orbit-push', { body: { op: 'key' } });
  if (error || !data?.key)
    throw new Error(
      'The orbit-push function said: ' + ((await fnErr(error, data)) || 'no key returned'),
    );
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub) {
    const k = sub.options?.applicationServerKey;
    const cur = k
      ? btoa(String.fromCharCode(...new Uint8Array(k)))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, '')
      : '';
    if (cur && cur !== data.key) {
      await sub.unsubscribe();
      sub = null;
    }
  }
  if (!sub)
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: b64u(data.key),
    });
  const dev =
    (isIOS()
      ? 'iPhone/iPad'
      : /Mac/.test(navigator.userAgent)
        ? 'Mac'
        : /Windows/.test(navigator.userAgent)
          ? 'PC'
          : 'Device') +
    ' · ' +
    new Date().toLocaleDateString();
  const r = await sb
    .from('push_subs')
    .upsert({ endpoint: sub.endpoint, user_id: me, sub: sub.toJSON(), device: dev });
  if (r.error) throw new Error(r.error.message + ' (run step 1 of the setup)');
  localStorage.setItem(PUSH_LS, '1');
  if (!S.settings.pushAcct) {
    S.settings.pushAcct = true;
    save('settings', true);
  }
  await pushUpload();
}
async function pushDisable() {
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      try {
        const { sb } = await pushSb();
        await sb.from('push_subs').delete().eq('endpoint', sub.endpoint);
      } catch (e) {}
      await sub.unsubscribe();
    }
  } catch (e) {}
  localStorage.removeItem(PUSH_LS);
  pushInfo = { state: '', msg: '' };
}
function pushStateHtml() {
  if (!pushOn()) return `<span class="small mute">Off on this device.</span>`;
  const at = +localStorage.getItem(PUSH_LS + ':at') || 0;
  return `<span class="small ${pushInfo.state === 'err' ? 'badc' : 'okc'}">${pushInfo.state === 'err' ? 'Problem: ' + esc(pushInfo.msg) : 'On for this device. ' + esc(pushInfo.msg || '')}${at && pushInfo.state !== 'err' ? ' (updated ' + new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + ')' : ''}</span>`;
}
function sbUrl() {
  try {
    return JSON.parse(localStorage.getItem('gyplanner:supabase')).url;
  } catch (e) {
    return 'https://YOUR-PROJECT.supabase.co';
  }
}
function sbKey() {
  try {
    return JSON.parse(localStorage.getItem('gyplanner:supabase')).key;
  } catch (e) {
    return '';
  }
}
function pushSQL() {
  let s = PUSH_SQL.replace('__URL__', sbUrl());
  const k = sbKey();
  if (/^eyJ/.test(k))
    s = s.replace(
      `'{"Content-Type":"application/json"}'::jsonb`,
      `'{"Content-Type":"application/json","Authorization":"Bearer ${k}"}'::jsonb`,
    );
  return s;
}
// When push is on, the server sends the alert, so the open app only shows its in-app toast (no double banner).
{
  const _notify = notify;
  notify = async function (msg) {
    if (pushOn() && /^(In \d+ min|Now) \(/.test(msg)) {
      toast(msg, 8000);
      try {
        chime();
      } catch (e) {}
      return;
    }
    return _notify(msg);
  };
}
{
  const _save2 = save;
  save = function (sec, nr) {
    const r = _save2(sec, nr);
    if (sec === 'sched' || sec === 'study' || sec === 'settings') pushSoon();
    return r;
  };
}
// A plan changed elsewhere (another device, or a chat that edits your schedule) refreshes the reminders too.
// The random wait lets one open device go first; the others then find nothing left to do.
{
  const _in = syncedIn;
  syncedIn = function (sec) {
    _in(sec);
    if (!pushUp() || !['sched', 'study', 'settings'].includes(sec)) return;
    clearTimeout(pushT);
    pushT = setTimeout(() => pushUpload(true), 5000 + Math.random() * 5000);
  };
}
if (STANDALONE) {
  setTimeout(() => pushSoon(0), 8000);
  setInterval(() => pushSoon(0), 3 * 3600000);
  document.addEventListener('visibilitychange', () => {
    if (
      document.visibilityState === 'visible' &&
      Date.now() - (+localStorage.getItem(PUSH_LS + ':at') || 0) > 3600000
    )
      pushSoon(1000);
  });
}
