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
  eq(r.texts, ['Now, until 10:30am', 'Chemistry Ch 2 Bonding — tutorial worksheet', 'Next, 10:30–11am', 'Break'], 'small');
  r = await a.go({ size: 'medium' });
  eq(r.texts, ['Now, until 10:30am', '0m of 7h 30m studied', 'Chemistry Ch 2 Bonding — tutorial worksheet', '10:30–11am', 'Break', '11am–1pm', 'Physics Ch 2 Forces — lectures', '1–2pm', 'Lunch'], 'medium');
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
  const app = await a.ev(`dayBlocks('2026-12-07').map(b=>peekDay('2026-12-07').assign[b.id]?.label||b.title)`);
  const cols = await columns(a, { size: 'extraLargePortrait', screen: 932 });
  const shown = new Set(cols.flatMap(c => c.boxes.map(b => b[0])));
  assert(shown.has('Maths lecture') && shown.has('Call'), 'lesson and event shown: ' + [...shown]);
  eq([...shown].filter(x => x !== 'Dentist').sort(), [...new Set(app)].sort(), 'matches the app');
  await a.close();
});

test('widget: right after midnight, during sleep and when the day turns over', async () => {
  let a = await open('2026-12-08T00:20:00');
  await a.signIn();
  let r = await a.go({ size: 'medium' });
  eq(r.texts.slice(0, 3), ['Now, until 12:30am', '0m of 7h 30m studied', 'Night study'], 'still the night before');
  assert(r.texts.includes('Tomorrow') && r.texts.includes('Breakfast'), 'then tomorrow: ' + r.texts);
  eq(r.refresh, new Date('2026-12-08T00:30:00+08:00').getTime(), 'redraws when the block ends');
  await a.close();
  a = await open('2026-12-08T05:00:00');
  await a.signIn();
  r = await a.go({ size: 'small' });
  eq(r.texts, ['Now, until 7:30am', 'Sleep', 'Next, 8–8:30am', 'Breakfast'], 'sleep block from the evening before');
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

// The two columns of a large or extra large widget: the picture behind each, and the boxes holding the words.
const columns = (a, o) => a.page.evaluate(async o => {
  const { widget } = await window.runWidget(window.__orbitEval('widgetCode()'), { ...window.phone, cloud: window.answer, ...o });
  const cols = widget.kids.find(k => k.kids.some(c => c.backgroundImage)).kids.filter(k => k.backgroundImage);
  const boxes = c => { // [title, top, height, width] of every box, worked out from the gaps and sizes
    const out = [];
    let y = 0;
    for (const g of c.kids[1].kids) {
      if (g.type === 'spacer') { y += g.len || 0; continue; }
      for (const lane of g.kids) {
        let ly = y;
        for (const b of lane.kids) {
          if (b.type === 'spacer') { ly += b.len || 0; continue; }
          out.push([b.kids.flatMap(k => [k, ...k.kids]).find(k => k.type === 'text')?.text || '', ly, b.size.height, b.size.width]);
          ly += b.size.height;
        }
      }
      y += g.size.height;
    }
    return out;
  };
  return JSON.parse(JSON.stringify(cols.map(c => ({ size: c.size, ops: c.backgroundImage.ops, boxes: boxes(c) }))));
}, o);
const near = (x, y, msg) => assert(Math.abs(x - y) < 0.1, `${msg}: ${x}, expected ${y}`);

test('widget: timeline blocks are as tall as they are long, with a red line at the current time', async () => {
  const a = await open('2026-12-07T11:30:00');
  await a.signIn();
  // 8am to 12:30am is 17 hours, so 9 in each column
  const [l, r] = await columns(a, { size: 'extraLargePortrait', screen: 932 });
  const hour = (l.size.height - 12) / 9;
  assert(hour > 50, 'an hour is easy to see: ' + hour);
  const box = Object.fromEntries(l.boxes.concat(r.boxes).map(([t, y, h]) => [t, [y, h]]));
  near(box.Breakfast[0], 6, 'day starts at the top');
  near(box.Breakfast[1], hour / 2, '30 minutes');
  near(box['Physics Ch 2 Forces — lectures'][1], hour * 2, '2 hours');
  near(box['Study C'][1], hour * 1.5, '90 minutes');
  near(box['Physics Ch 2 Forces — lectures'][0], 6 + hour * 3, '11am is 3 hours down');
  near(box['Night study'][0], 6 + hour * 5.5, 'second column starts at 5pm');
  // words and colours line up
  for (const c of [l, r]) {
    const drawn = c.ops.filter(o => o.op === 'block');
    eq(drawn.length, c.boxes.length, 'one coloured block for each box');
    for (const [, y, h] of c.boxes) assert(drawn.some(o => Math.abs(o.y - 0.75 - y) < 0.1 && Math.abs(o.height + 1.5 - h) < 0.1), 'colour behind the words at ' + y);
  }
  const red = c => c.ops.filter(o => o.color.hex === '#ff453a');
  near(red(l).find(o => o.op === 'rect').y + 0.75, 6 + hour * 3.5, 'line at 11:30am');
  eq(red(l).find(o => o.op === 'text').text, '11:30', 'line says its time');
  eq(red(r).length, 0, 'one line only');
  const clock = () => a.page.evaluate(async () => {
    const { widget } = await window.runWidget(window.__orbitEval('widgetCode()'), { ...window.phone, cloud: window.answer, size: 'large' });
    const t = widget.kids[0].kids.flatMap(k => k.kids).find(k => k.type === 'date');
    return [t.style, Math.round((Date.now() - t.from) / 60000)];
  });
  eq(await clock(), ['timer', 11 * 60 + 30], 'live clock reads 11:30');
  await a.page.clock.setFixedTime(new Date('2026-12-08T00:45:00+08:00'));
  eq(await clock(), ['timer', 12 * 60 + 45], 'just after midnight it reads 12:45');
  assert(l.ops.indexOf(red(l)[0]) > l.ops.findLastIndex(o => o.op === 'block'), 'line is over the blocks');
  await a.close();
});

test('widget: timeline fits every size, splits blocks between columns and puts overlaps side by side', async () => {
  const d = plan();
  d.sched.events.push({ id: 'e4', date: '2026-12-07', start: '14:30', end: '15:30', title: 'Call', effect: 'none' }, { id: 'e5', date: '2026-12-07', start: '16:30', end: '17:30', title: 'Errand', effect: 'none' });
  const a = await open('2026-12-07T14:00:00', d);
  await a.signIn();
  for (const [screen, width, large] of [[667, 321, 324], [844, 338, 354], [932, 364, 382]])
    for (const [size, tall] of [['large', large], ['extraLargePortrait', large * 1.54]])
      for (const now of ['08:05', '14:00', '23:50']) {
        await a.page.clock.setFixedTime(new Date(`2026-12-07T${now}:00+08:00`));
        const cols = await columns(a, { size, screen });
        assert(cols.length === 2 && cols[0].size.height <= tall - 24 - 26 - 17 + 0.1, `${size} ${screen} height`);
        assert(cols[0].size.width * 2 + 10 <= width - 24 + 0.1, `${size} ${screen} width`);
        assert(cols.flatMap(c => c.ops).filter(o => o.op === 'dot').length === 1, `${size} ${screen} ${now}: the current time is on screen`);
        for (const c of cols) for (const [t, y, h] of c.boxes) assert(y > 5.9 && y + h < c.size.height - 5.9, `${size} ${screen} ${t} stays inside`);
      }
  await a.page.clock.setFixedTime(new Date('2026-12-07T14:00:00+08:00'));
  const [l, r] = await columns(a, { size: 'extraLargePortrait', screen: 932 });
  const get = (c, t) => c.boxes.find(b => b[0] === t);
  near(get(l, 'Study C')[3], get(l, 'Call')[3], 'overlap: same width');
  near(get(l, 'Study C')[3] * 2 + 38, l.size.width, 'overlap: half each');
  assert(get(l, 'Errand') && get(r, 'Errand'), 'a block across 5pm shows in both columns');
  near(get(l, 'Errand')[2] + get(r, 'Errand')[2], (l.size.height - 12) / 9, 'and its two parts add up to an hour');
  await a.close();
});

test('widget: time labels have room, and a 10-minute break does not squeeze the block after it', async () => {
  const d = plan();
  const mk = (id, start, end, title) => ({ id, start, end, title, kind: 'study' });
  d.sched.days['2026-12-07'] = { assign: {}, ticks: {}, blocks: [mk('x1', '08:00', '10:00', 'One'), mk('x2', '10:00', '10:10', 'Break'), mk('x3', '10:10', '12:40', 'Two'), mk('x4', '12:40', '23:50', 'Three')] };
  const a = await open('2026-12-07T12:48:00', d);
  await a.signIn();
  // Widths a little above Apple's system font at size 10 bold
  const wide = s => [...s].reduce((n, ch) => n + (ch === ':' ? 3.2 : ch === 'm' ? 9.2 : 6.6), 0);
  for (const size of ['large', 'extraLargePortrait']) {
    const cols = await columns(a, { size, screen: 932 });
    const labels = cols.flatMap(c => c.ops.filter(o => o.op === 'text'));
    assert(labels.some(o => o.text === '12:48'), 'time on the line');
    for (const o of labels) assert(o.x >= 0 && wide(o.text) <= o.width, `${o.text} fits in ${o.width}`);
  }
  const [l] = await columns(a, { size: 'extraLargePortrait', screen: 932 });
  const by = Object.fromEntries(l.boxes.map(b => [b[0], b]));
  assert(by.Break && by.Two, 'both shown: ' + Object.keys(by));
  near(by.Two[3], l.size.width - 38, 'full width after a short break');
  near(by.Break[2], by.Two[2] / 15, 'the break is still drawn to scale');
  const { texts } = await a.go({ size: 'extraLargePortrait', screen: 932 });
  for (const s of ['8–10am', '10–10:10', '10:10am–12:40pm', '12:40–11:50pm']) assert(texts.includes(s), `${s} is shown: ${texts}`);
  await a.close();
});

test('widget: the update button turns and goes green on each tap', async () => {
  const a = await open('2026-12-07T09:00:00');
  await a.signIn();
  const draw = tapped => a.page.evaluate(async tapped => {
    const { widget, requests } = await window.runWidget(window.__orbitEval('widgetCode()'), { ...window.phone, cloud: window.answer, size: 'extraLargePortrait', screen: 932, tapped });
    const side = widget.kids[0].kids.find(k => k.action);
    const img = side.kids.find(k => k.type === 'image');
    return JSON.parse(JSON.stringify({ id: side.action[1].id, size: img.imageSize, ops: img.image.ops, asked: requests.length }));
  }, tapped);
  const seen = [await draw(null)];
  for (let i = 0; i < 4; i++) seen.push(await draw(seen[i].id));
  const looks = seen.map(s => JSON.stringify(s.ops));
  for (let i = 1; i < looks.length; i++) assert(looks[i] !== looks[i - 1], `tap ${i} looks different`);
  assert(seen.slice(1).every(s => s.ops[0].color.hex === '#30a852' && s.asked), 'green after a tap, with the latest plan');
  eq((await draw(null)).ops, seen[0].ops, 'back to normal at the next automatic update');
  for (const o of seen.flatMap(s => s.ops)) for (const p of o.points || []) assert(p.x > 0 && p.y > 0 && p.x < 22 && p.y < 22, 'arrow stays inside the button');
  await a.close();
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
