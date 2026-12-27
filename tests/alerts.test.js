// Tests for slot alerts: which times are picked, and that the open app and the phone queue both follow them.
const { test, boot, assert, eq, fixture } = require('./harness');
const settings = x => { const d = fixture(); Object.assign(d.settings, x); return d; };
const toasts = a => a.page.locator('#toast > div').allTextContents();

test('alerts: by default a slot alerts at the old "minutes before" and again at its start', async () => {
  const a = await boot({ data: settings({}), now: '2026-12-07T08:19:50' }); // Study A starts 8:30
  eq(await a.ev('alertTimes()'), [10, 0]);
  await a.page.clock.runFor(60000);
  eq((await toasts(a)).filter(t => /Study A/.test(t)).length, 0, 'the 8-second message has gone');
  const heard = await a.ev(`[...alerted].filter(k=>k.includes('08:30'))`);
  eq(heard.map(k => k.split('|')[1]), ['10'], 'only the first so far');
  await a.page.clock.runFor(10 * 60000);
  eq(await a.ev(`[...alerted].filter(k=>k.includes('08:30')).map(k=>k.split('|')[1])`), ['10', '0'], 'then the start, each once');
  const q = await a.ev(`upcomingAlerts().filter(x=>x.tag.includes('10:30')).slice(0,2).map(x=>[x.at,x.body.replace(/^.* · /,'')])`);
  eq(q, [['2026-12-07T02:20:00.000Z', 'starts in 10 min'], ['2026-12-07T02:30:00.000Z', 'starts now']], 'phone queue');
  eq(a.errors, [], 'errors'); await a.close();
  const b = await boot({ data: settings({ alertMins: 7 }) });
  eq(await b.ev('alertTimes()'), [7, 0], 'a different old setting is kept'); await b.close();
});

test('alerts: Settings picks several times, adds another, and can turn all of them off', async () => {
  const a = await boot({ data: settings({}) });
  await a.page.evaluate(() => { location.hash = 'settings'; }); await a.page.waitForTimeout(80);
  const on = () => a.page.locator('[data-act=alertTime][aria-pressed=true]').allTextContents();
  eq(await on(), ['At the start', '10 min before']);
  await a.page.click('[data-act=alertTime][data-m="30"]');
  await a.page.fill('[data-form=alertTime] input', '45'); await a.page.click('[data-form=alertTime] button');
  eq(await on(), ['At the start', '10 min before', '30 min before', '45 min before']);
  await a.page.fill('[data-form=alertTime] input', '3'); await a.page.click('[data-form=alertTime] button');
  await a.page.click('[data-act=alertTime][data-m="15"]');
  eq(await a.ev('S.settings.alertTimes'), [45, 30, 10, 3, 0], 'a sixth is refused');
  await a.page.reload(); await a.page.waitForFunction(() => typeof window.__orbitEval === 'function');
  eq(await a.ev('alertTimes()'), [45, 30, 10, 3, 0], 'kept after a reload');
  for (const m of [45, 30, 10, 3, 0]) await a.page.click(`[data-act=alertTime][data-m="${m}"]`);
  eq(await a.ev('[alertTimes(), upcomingAlerts()]'), [[], []], 'none picked means no alerts');
  assert(/No alerts/.test(await a.page.textContent('main')), 'and the page says so');
  eq(a.errors, [], 'errors'); await a.close();
});

test('alerts: with phone alerts on, the open app shows its message without a second banner', async () => {
  const a = await boot({ data: settings({}), extra: { 'gyplanner:push': '1' },
    init: `window.banners=[];window.Notification=class{static permission='granted'};ServiceWorkerContainer.prototype.getRegistration=async()=>({showNotification:(t,o)=>banners.push(o.body)})` });
  await a.ev(`(notify('Now (10:30am): Break'),1)`);
  await a.ev(`(notify('In 10 min (10:30am): Break'),1)`);
  eq(await toasts(a), ['Now (10:30am): Break', 'In 10 min (10:30am): Break']);
  await a.ev(`(notify('Test alert'),1)`); await a.page.waitForTimeout(80);
  eq(await a.page.evaluate('banners'), ['Test alert'], 'only the test makes a banner');
  await a.close();
});
