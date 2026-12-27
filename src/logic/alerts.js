// Sounds and notifications before and at the start of each block, plus the menu-bar clock.

// ---------- alerts ----------
let actx = null;
function chime() {
  if (!S.settings.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime;
    [660, 880].forEach((f, i) => {
      const o = actx.createOscillator(),
        g = actx.createGain();
      o.frequency.value = f;
      o.connect(g);
      g.connect(actx.destination);
      g.gain.setValueAtTime(0.0001, t + i * 0.22);
      g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.22 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.22 + 0.5);
      o.start(t + i * 0.22);
      o.stop(t + i * 0.22 + 0.55);
    });
  } catch (e) {}
}
// How many minutes before a block to alert you, earliest alert first; 0 is the start of the block.
// Until you pick your own times: the older single "minutes before" setting, and the start.
const ALERT_MAX_TIMES = 5,
  ALERT_MAX_MINS = 180;
function alertTimes() {
  const t = S.settings.alertTimes;
  const list = Array.isArray(t) ? t : [+S.settings.alertMins || 10, 0];
  return [...new Set(list.map(Number).filter(m => m >= 0))].sort((a, b) => b - a);
}
const alerted = new Set();
let desk = null;
async function notify(msg) {
  toast(msg, 8000);
  chime();
  if (STANDALONE && 'Notification' in window && Notification.permission === 'granted') {
    try {
      const r = await navigator.serviceWorker?.getRegistration();
      if (r) r.showNotification('Planner', { body: msg, icon: 'icon-192.png' });
      else new Notification('Planner', { body: msg });
    } catch (e) {}
  }
  try {
    if (desk?.notification && (await desk.permissions.state('notifications')) === 'granted')
      await desk.notification.show({ body: msg });
  } catch (e) {}
}
function checkAlerts() {
  const d = today(),
    nm = nowMin(),
    times = alertTimes();
  for (const b of dayBlocks(d).concat(
    dayEvents(d).filter(e => e.start && !(e.effect && e.effect !== 'none')),
  )) {
    const s = tmin(b.start);
    if (s == null || b.quiet) continue;
    for (const a of times) {
      const k = d + b.id + b.start + '|' + a;
      if (s - nm > a || s - nm <= a - 1.5 || alerted.has(k)) continue;
      alerted.add(k);
      const as = peekDay(d).assign?.[b.id];
      notify(`${a ? `In ${a} min` : 'Now'} (${fT(b.start)}): ${b.title}${as ? ' — ' + as.label : ''}`);
    }
  }
  tray();
}
async function tray() {
  try {
    if (!desk?.tray || (await desk.permissions.state('menu-bar')) !== 'granted') return;
    const n = nextBlock();
    await desk.tray.set({
      title: n ? (fT(n.start) + ' ' + n.title).slice(0, 30) : 'Planner',
      toolTip: n ? ('Next: ' + n.title).slice(0, 100) : '',
      click: () => desk.window.show(),
    });
  } catch (e) {}
}
