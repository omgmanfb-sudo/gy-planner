const { test, boot, assert, eq, fixture } = require('./harness');
const mock = require('./scriptable-mock');
// Clock: Mon 7 Dec 2026, Singapore. The widget code is the text the Settings button copies.
const CFG = { 'gyplanner:supabase': { url: 'https://abcdefghijklmnop.supabase.co', key: 'anon-key-for-tests-only-000000000000' } };
const plan = () => {
  const d = fixture();
  d.sched.days['2026-12-07'] = { assign: { b2: { key: 'chem:2:ws', subj: 'chem', label: 'Chemistry Ch 2 Bonding — tutorial worksheet' }, b4: { key: 'phys:2:lec', subj: 'phys', label: 'Physics Ch 2 Forces — lectures' } }, ticks: {} };
  d.sched.events = [{ id: 'e1', date: '2026-12-07', start: '16:00', end: '17:00', title: 'Dentist', effect: 'none' }, { id: 'e2', date: '2026-12-07', start: '', end: '', title: 'Library books due' }];
  return d;
};
async function open(now, data = plan()) {
  const a = await boot({ data, now, extra: CFG, block: /supabase\.co|jsdelivr|googleapis/ });
  await a.page.evaluate(mock);
  await a.page.evaluate(() => {
    // A pretend Supabase: one account, sign-ins that can be renewed, and the planner table.
    window.cloud = { password: 'right', refresh: 'r1', n: 1, online: true, status: 200 };
    window.answer = async r => {
      const c = window.cloud, path = r.url.replace('https://abcdefghijklmnop.supabase.co', ''), b = r.body && JSON.parse(r.body);
      if (!c.online) return null;
      const grant = () => { c.n++; c.refresh = 'r' + c.n; return [200, { access_token: 'a' + c.n, refresh_token: c.refresh, expires_in: 3600 }]; };
      if (path.includes('grant_type=password')) return b.password === c.password ? grant() : [400, { msg: 'Invalid login credentials' }];
      if (path.includes('grant_type=refresh_token')) return b.refresh_token === c.refresh ? grant() : [400, { msg: 'Invalid Refresh Token' }];
      if (r.headers.Authorization !== 'Bearer a' + c.n) return [401, { message: 'JWT expired' }];
      if (c.status !== 200) return [c.status, { message: 'busy' }];
      return [200, ['settings', 'study', 'sched'].map(s => ({ section: s, json: localStorage.getItem('gyplanner:' + s) }))];
    };
    window.phone = { keychain: {}, files: {} };
    window.go = o => window.runWidget(window.__orbitEval('widgetCode()'), { ...window.phone, cloud: window.answer, ...o }).then(({ widget, ...r }) => JSON.parse(JSON.stringify(r)));
  });
  a.go = o => a.page.evaluate(x => window.go(x), o || {});
  a.signIn = () => a.go({ inApp: true, answers: [['me@example.com', 'right']] });
  return a;
}

test('widget: signs in once, never stores the password, then shows now and next', async () => {
  const a = await open('2026-12-07T09:00:00');
  let r = await a.go({ size: 'small' });
  assert(r.texts.join().includes('Sign in to Orbit') && r.tap === 'scriptable:///run/Orbit', 'asks to sign in: ' + r.texts);
  r = await a.go({ inApp: true, answers: [['me@example.com', 'wrong'], ['me@example.com', 'right']] });
  assert(/Invalid login credentials/.test(r.alerts[1]), 'says why the first try failed');
  assert(r.presented && r.done, 'shows the day after signing in');
  assert(!/right|wrong/.test(JSON.stringify([r.keychain, r.files])), 'password not stored');
  r = await a.go({ size: 'small' });
  eq(r.texts, ['Now, until 10:30am', 'Chemistry Ch 2 Bonding — tutorial worksheet', 'Next, 10:30am', 'Break'], 'small');
  r = await a.go({ size: 'medium' });
  eq(r.texts, ['Now, until 10:30am', '0m of 7h 30m studied', 'Chemistry Ch 2 Bonding — tutorial worksheet', '10:30am', 'Break', '11am', 'Physics Ch 2 Forces — lectures', '1pm', 'Lunch'], 'medium');
  r = await a.go({ size: 'large' });
  assert(r.texts.includes('Today: Library books due') && r.texts.includes('Dentist'), 'large has events: ' + r.texts);
  for (const size of ['accessoryRectangular', 'accessoryInline', 'accessoryCircular']) {
    r = await a.go({ size });
    assert(r.texts.join().includes('10:30am'), size + ': ' + r.texts);
  }
  assert(r.requests.every(q => q.method === 'GET'), 'only reads the plan');
  await a.close();
});

test('widget: same blocks as the app, including timetable lessons and events that move blocks', async () => {
  const d = plan();
  d.settings.termStart = '2026-12-01';
  d.sched.term = { weekly: [{ id: 'l1', day: 1, start: '11:30', end: '12:30', title: 'Maths lecture', kind: 'lesson', weeks: 'all' }], changes: [], breaks: [] };
  d.sched.events.push({ id: 'e3', date: '2026-12-07', start: '14:30', end: '15:00', title: 'Call', effect: 'block' });
  const a = await open('2026-12-07T09:00:00', d);
  await a.signIn();
  const r = await a.go({ size: 'large' });
  const app = await a.ev(`dayBlocks('2026-12-07').filter(b=>tmin(b.start)>nowMin()).map(b=>fT(b.start)+' '+(peekDay('2026-12-07').assign[b.id]?.label||b.title))`);
  const t = r.texts.slice(r.texts.indexOf('10:30am'));
  const shown = t.filter((_, i) => i % 2 === 0).map((x, i) => x + ' ' + t[i * 2 + 1]);
  assert(shown.some(x => x === '11:30am Maths lecture') && shown.some(x => x === '2:30pm Call'), 'lesson and event shown: ' + shown);
  eq(shown.filter(x => !/Dentist/.test(x)), app.slice(0, shown.filter(x => !/Dentist/.test(x)).length), 'matches the app');
  await a.close();
});

test('widget: right after midnight, during sleep and when the day turns over', async () => {
  let a = await open('2026-12-08T00:10:00');
  await a.signIn();
  let r = await a.go({ size: 'medium' });
  eq(r.texts.slice(0, 3), ['Now, until 12:30am', '0m of 7h 30m studied', 'Night study'], 'still the night before');
  assert(r.texts.includes('Tomorrow') && r.texts.includes('Breakfast'), 'then tomorrow: ' + r.texts);
  eq(r.refresh, new Date('2026-12-08T00:30:00+08:00').getTime(), 'redraws when the block ends');
  await a.close();
  a = await open('2026-12-08T05:00:00');
  await a.signIn();
  r = await a.go({ size: 'small' });
  eq(r.texts, ['Now, until 7:30am', 'Sleep', 'Next, 8am', 'Breakfast'], 'sleep block from the evening before');
  await a.close();
  a = await open('2026-12-08T07:45:00');
  await a.signIn();
  r = await a.go({ size: 'small' });
  eq(r.texts.slice(0, 2), ['Free', 'Until 8am'].reverse(), 'gap between blocks');
  await a.close();
});

test('widget: renews its sign-in, survives two widgets at once, and works offline', async () => {
  const a = await open('2026-12-07T09:00:00');
  await a.signIn();
  await a.page.clock.setFixedTime(new Date('2026-12-07T11:00:00+08:00'));
  let r = await a.go({ size: 'small' });
  assert(r.requests[0].url.includes('refresh_token') && r.texts[1].startsWith('Physics'), 'renewed: ' + r.texts);
  // another widget renewed first: ours holds the old one when it asks, then finds the newer one saved
  await a.page.clock.setFixedTime(new Date('2026-12-07T12:30:00+08:00'));
  r = await a.page.evaluate(() => {
    const real = window.answer;
    let raced = false;
    window.answer = async q => {
      if (!raced && q.url.includes('refresh_token')) {
        raced = true;
        const j = (await real(q))[1];
        window.phone.keychain['orbit-widget-session'] = JSON.stringify({ url: 'https://abcdefghijklmnop.supabase.co', access: j.access_token, refresh: j.refresh_token, until: Date.now() + 3600000 });
      }
      return real(q);
    };
    return window.go({ size: 'small', cloud: window.answer }).finally(() => { window.answer = real; });
  });
  assert(r.texts[1].startsWith('Physics'), 'uses the other widget’s sign-in: ' + r.texts);
  await a.page.evaluate(() => { window.cloud.online = false; });
  await a.page.clock.setFixedTime(new Date('2026-12-07T14:10:00+08:00'));
  r = await a.go({ size: 'medium' });
  eq(r.texts.slice(0, 3).map(x => x.replace(/\u202f/g, ' ')), ['Now, until 3:30pm', 'Offline, from 12:30 pm', 'Study C'], 'offline copy, still at the right block');
  await a.page.evaluate(() => { window.cloud.online = true; window.cloud.status = 503; });
  r = await a.go({ size: 'small' });
  assert(r.texts.includes('Study C') && r.keychain['orbit-widget-session'], 'a server problem does not sign you out');
  await a.close();
});

test('widget: signing out of Orbit signs the widget out and removes its copy', async () => {
  const a = await open('2026-12-07T09:00:00');
  await a.signIn();
  await a.page.evaluate(() => { window.cloud.refresh = 'gone'; });
  await a.page.clock.setFixedTime(new Date('2026-12-07T11:00:00+08:00'));
  const r = await a.go({ size: 'medium' });
  assert(r.texts.includes('Sign in to Orbit'), 'asks again: ' + r.texts);
  eq([Object.keys(r.keychain), Object.keys(r.files)], [[], []], 'nothing kept');
  await a.close();
});

test('widget: the list fills the large and extra large sizes without running over', async () => {
  const d = plan();
  // a busy day: 24 half-hour blocks from 8am
  const at = i => String(8 + (i >> 1)).padStart(2, '0') + ':' + (i % 2 ? '30' : '00');
  const busy = Array.from({ length: 24 }, (_, i) => ({ id: 'q' + i, start: at(i), end: at(i + 1), title: 'Block ' + i, kind: 'study' }));
  for (const data of [plan(), { ...d, sched: { ...d.sched, days: { '2026-12-07': { assign: {}, ticks: {}, blocks: busy } } } }]) {
    const a = await open('2026-12-07T08:10:00', data);
    await a.signIn();
    const isBusy = !!data.sched.days['2026-12-07'].blocks;
    for (const [screen, large] of [[667, 324], [874, 354], [932, 382]]) {
      const count = {};
      for (const [size, tall] of [['large', large], ['extraLargePortrait', large * 1.54]]) {
        // Add up what was drawn, top to bottom: gaps, plus 16 points for each line of the list
        const [n, used] = await a.page.evaluate(async o => {
          const w = (await window.runWidget(window.__orbitEval('widgetCode()'), { ...window.phone, cloud: window.answer, ...o })).widget;
          const list = w.kids.slice(3).filter(k => k.type !== 'spacer' || k.len != null);
          const lines = list.filter(k => k.type !== 'spacer').length;
          return [lines, 24 + 20 + 8 + 48 + lines * 16 + list.reduce((t, k) => t + (k.len || 0), 0)];
        }, { size, screen });
        assert(used <= tall, `${size} on ${screen} fits: ${used} of ${tall}`);
        assert(used > tall - 45, `${size} on ${screen} is filled: ${used} of ${tall}`);
        count[size] = n;
      }
      assert(count.extraLargePortrait >= count.large + 7, 'the tall size shows more: ' + JSON.stringify(count));
      if (isBusy && screen === 932) assert(count.large >= 13 && count.extraLargePortrait >= 24, 'busy day packs closer: ' + JSON.stringify(count));
    }
    await a.close();
  }
});

test('widget: a tap opens Orbit, or Scriptable when you need to act there', async () => {
  const a = await open('2026-12-07T09:00:00');
  const app = await a.ev(`new URL('./',location.href).href`);
  eq((await a.go({ size: 'medium' })).tap, 'scriptable:///run/Orbit', 'not signed in: sign in first');
  await a.signIn();
  for (const size of ['small', 'medium', 'large', 'accessoryRectangular', 'accessoryInline', 'accessoryCircular'])
    eq((await a.go({ size })).tap, app, size + ' opens Orbit');
  const live = `widgetCode().replace(JSON.stringify(new URL('./',location.href).href),'"https://example.github.io/planner/"')`;
  const tap = param => a.page.evaluate(([c, p]) => window.runWidget(window.__orbitEval(c), { ...window.phone, cloud: window.answer, param: p }).then(r => r.tap), [live, param]);
  eq(await tap(null), 'https://example.github.io/planner/');
  eq(await tap(' App '), 'webapp://example.github.io/planner/', 'Parameter "app" tries the Home Screen app');
  await a.close();
});

test('widget: Settings card needs sync first, and the published app holds no address or key', async () => {
  let a = await boot({ data: fixture() });
  await a.ev(`location.hash='settings';render()`);
  assert(/Set up Sync between devices above first/.test(await a.page.textContent('main')), 'points to sync');
  assert((await a.ev('WIDGET_JS')).includes("'__ORBIT_CONF__'"), 'placeholder only');
  assert(!/__APP_VERSION__/.test(await a.ev('WIDGET_JS')), 'version filled in');
  await a.close();
  a = await open('2026-12-07T09:00:00');
  await a.ev(`location.hash='settings';render()`);
  assert(await a.page.locator('[data-act=widgetCopy]').count() === 1, 'copy button');
  assert((await a.ev('widgetCode()')).includes('"url":"https://abcdefghijklmnop.supabase.co"'), 'address filled in');
  eq(a.errors, []);
  await a.close();
});
