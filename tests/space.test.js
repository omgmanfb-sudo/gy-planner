// Tests for the focus timer's space trip: where it goes, the log of places, the sound button and filling the screen.
const { test, boot, assert, eq, fixture } = require('./harness');
const NOW = '2026-12-07T13:00:00';
const HOUR = 3600e3;
const open = async (o = {}) => { const a = await boot({ data: fixture(), now: NOW, extra: { 'gyplanner:x': 1 }, ...o }); await go(a, 'focus'); return a; };
const go = async (a, h) => { await a.page.evaluate(h => { location.hash = h; }, h); await a.page.waitForTimeout(80); };
const phase = a => a.page.textContent('#tphase');
const skip = async (a, ms) => { await a.page.clock.fastForward(ms); await a.page.clock.runFor(1100); };
const log = a => a.ev('reachedLog().map(x=>x.k)');
const start = async (a, k) => { if (k) await a.page.click(`[data-act=tab][data-k=${k}]`); await a.page.click('[data-act=tStart]'); };

test('space: a finished session reaches a place, the break is spent there, and the next trip starts from it', async () => {
  const a = await open();
  eq(await phase(a), 'Ready in orbit around Earth'); eq(await a.page.textContent('.route'), 'Earth?', 'the destination is a surprise');
  await start(a, 'p25');
  const to = await a.ev('S.logs.timer.trip.route[0]');
  eq(await phase(a), 'Leaving Earth');
  await skip(a, 12 * 60e3); assert(/ to go$/.test(await phase(a)), await phase(a));
  await skip(a, 12 * 60e3 + 50e3); eq(await phase(a), 'Slowing down', 'still a surprise');
  eq(await a.page.textContent('.route'), 'Earth' + await a.ev(`PLACES['${to}'].a`), 'only the kind of place is shown');
  eq(await log(a), [], 'nothing reached yet');
  await skip(a, 5e3); eq(await phase(a), 'You’ve arrived'); assert((await a.page.textContent('.found')).includes(await a.ev(`PLACES['${to}'].what`)), 'the name and the fact are revealed');
  await skip(a, 4e3);
  eq(await log(a), [to]); assert((await a.page.textContent('#mbox .arrived')).includes(await a.ev(`placeName('${to}')`)), 'named in the log dialog'); assert(/^Break/.test(await phase(a)), 'break: ' + await phase(a));
  assert((await a.page.textContent('#main')).includes('1 of 311 places explored'), 'the count');
  await a.page.click('#mbox [data-act=modalClose]');
  await skip(a, 5 * 60e3);
  const t = await a.ev('S.logs.timer.trip'); eq(t.from, to, 'carries on from there'); assert(t.route[0] !== to, 'somewhere new');
  await a.page.click('[data-act=tCancel]'); eq(await log(a), [to], 'a discarded session reaches nothing');
  eq(await a.ev('hereNow()'), to); eq(a.errors, [], 'errors'); await a.close();
});

test('space: stopping before 10 minutes reaches nothing; the stopwatch reaches a place every hour', async () => {
  const a = await open();
  await start(a, 'p25'); await skip(a, 9 * 60e3); await a.page.click('[data-act=tStop]'); eq(await log(a), []); assert(/Trips count from 10 focused minutes/.test(await a.page.textContent('#toast')), 'says why');
  await a.page.click('#mbox [data-act=modalClose]');
  await start(a, 'sw'); const r = await a.ev('S.logs.timer.trip.route');
  await skip(a, HOUR - 5e3); eq(await phase(a), 'Slowing down');
  await skip(a, 5e3); eq(await phase(a), 'Leaving ' + await a.ev(`placeName('${r[0]}')`), 'flies on');
  await skip(a, HOUR * 1.5); eq(await a.ev('tripNow(S.logs.timer).to'), r[2]);
  await a.page.click('[data-act=tStop]'); eq(await log(a), r.slice(0, 2), 'two whole hours, two places');
  eq(a.errors, [], 'errors'); await a.close();
});

test('space: every place comes up once before any repeats, and one arrival is never counted twice', async () => {
  const a = await open();
  const seen = await a.ev(`(()=>{const out=[];for(let i=0;i<622;i++){const T={phase:'focus',len:25,acc:1500,paused:true,trip:newTrip()};logArrivals(T);logArrivals(T);out.push(hereNow())}return out})()`);
  eq(await a.ev('S.logs.places.length'), 622);
  eq(new Set(seen.slice(0, 311)).size, 311, 'first round'); eq(new Set(seen.slice(311)).size, 311, 'second round');
  assert(seen.every((k, i) => !i || k !== seen[i - 1]), 'never twice in a row');
  eq(await a.ev('exploredText()'), '311 of 311 places explored'); eq(await a.ev('openSets().length'), 0);
  eq(await a.ev(`Object.keys(PLACES).filter(k=>!LOOKS[k])`), [], 'every place has a look');
  // two devices that both saw the same arrival, and a different one each
  eq(await a.ev(`mergeSection({places:[{id:'a-0',k:'mars',t:1},{id:'b-0',k:'io',t:2}]},{places:[{id:'a-0',k:'mars',t:1},{id:'c-0',k:'moon',t:3}]},null).places.map(x=>x.k)`), ['mars', 'io', 'moon']);
  await a.close();
});

test('space: a timer started before this update keeps running and logs nothing', async () => {
  const d = fixture(); d.logs.timer = { mode: 'p50', key: '', label: 'Old', len: 50, brk: 10, phase: 'focus', at: Date.parse(NOW + '+08:00') - 600e3, acc: 0, fStart: '12:50', paused: false, segs: [] };
  const a = await open({ data: d });
  eq(await a.page.textContent('.route'), 'EarthA rocky planet'); await skip(a, 41 * 60e3); eq(await log(a), []); eq(await a.ev('S.logs.timer.phase'), 'break');
  eq(a.errors, [], 'errors'); await a.close();
});

test('space: a trip to a place only a newer version knows still works, and is kept in the log', async () => {
  const d = fixture(); d.logs.timer = { mode: 'p25', key: '', label: 'New', len: 25, brk: 5, phase: 'focus', at: Date.parse(NOW + '+08:00') - 600e3, acc: 0, fStart: '12:50', paused: false, segs: [], trip: { id: 'n', from: 'planetx', route: ['constructor', 'moon'] } };
  d.logs.places = [{ id: 'z-0', k: 'planetx', t: 1 }, { id: 'y-0', k: 'io', t: 0 }];
  const a = await open({ data: d, gl: true });
  eq(await a.page.textContent('.route'), 'EarthA rocky planet'); await go(a, 'today'); eq(await a.page.locator('.hero.space').count(), 1);
  await go(a, 'focus'); await skip(a, 16 * 60e3); assert(/^Break/.test(await phase(a)), await phase(a));
  eq(await a.ev(`S.logs.places.at(-1).k`), 'constructor', 'the newer version can still read it'); eq(await a.ev('hereNow()'), 'io');
  await a.ev(`(()=>{S.logs.timer.trip={};render()})()`); eq(a.errors, [], 'errors'); await a.close();
});

test('space: on Today the planet never sits behind the words', async () => {
  const d = fixture(); d.logs.timer = { mode: 'p50', key: '', label: 'Chapter 2 Bonding and structure worksheet', len: 50, brk: 10, phase: 'focus', at: Date.parse(NOW + '+08:00') - 2700e3, acc: 0, fStart: '12:15', paused: false, segs: [], trip: { id: 'n', from: 'earth', route: ['cancri55e', 'moon'] } };
  const a = await boot({ data: d, now: NOW, gl: true });
  for (const width of [390, 820, 1280, 1440, 1920]) for (const size of ['m', 'l', 'xl']) for (const to of ['cancri55e', 'saturn', 'andromeda', 'blackhole']) {
    await a.page.setViewportSize({ width, height: 900 });
    const r = await a.ev(`(()=>{setTextSize('${size}');S.logs.timer.trip.route[0]='${to}';render();const w=tripNow(S.logs.timer),b=measure($('.hero')),p=spacePlaces(w,viewMoment(w),b)[0];return p&&{left:p.c[0]-p.c[2]*reach(LOOKS['${to}'])/(DEEP[LOOKS['${to}'].kind]?.size[0]||1),words:b.words}})()`);
    assert(!r || r.left >= r.words, [width, size, to, JSON.stringify(r)].join(' '));
  }
  eq(a.errors, [], 'errors'); await a.close();
});

test('space: distances in words', async () => {
  const a = await open(); const g = (x, y, p = 1) => a.ev(`gapText(placeGap('${x}','${y}'),${p})`);
  eq(await g('earth', 'moon'), '384,000 km'); eq(await g('earth', 'neptune'), '4.5 billion km'); eq(await g('earth', 'proximab'), '4.24 light-years');
  eq(await g('jupiter', 'andromeda'), '2.5 million light-years'); eq(await g('earth', 'mars', 0.5), '127 million km');
  await a.close();
});

test('space: sound starts off, is kept on this device, and is not synced', async () => {
  const a = await open(); const b = '[data-act=timerSound]';
  eq(await a.page.getAttribute(b, 'aria-label'), 'Turn spaceship sound on');
  await a.page.click(b); eq(await a.page.getAttribute(b, 'aria-label'), 'Turn spaceship sound off');
  eq(await a.ev(`document.activeElement.dataset.act`), 'timerSound', 'focus stays on the button');
  eq(await a.ev(`JSON.stringify(S).includes('spacesound')`), false);
  await a.page.reload(); await a.page.waitForFunction(() => window.__orbitEval); await a.page.waitForTimeout(80);
  eq(await a.page.getAttribute(b, 'aria-label'), 'Turn spaceship sound off', 'remembered');
  eq(a.errors, [], 'errors'); await a.close();
});

test('space: launch and landing sounds are loud where they should be and never clip', async () => {
  const a = await open();
  const r = await a.page.evaluate(async () => {
    const out = {};
    for (const n of ['launch', 'landing', 'hum']) {
      const b = await window.__orbitEval(`makeSound('${n}')`), d = b.getChannelData(0), sec = Array(Math.floor(b.duration)).fill(0); let peak = 0;
      for (let i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); const s = Math.floor(i / 44100); if (s < sec.length) sec[s] += d[i] * d[i] / 44100; }
      out[n] = { peak, sec: sec.map(Math.sqrt) };
    }
    return out;
  });
  assert(Object.values(r).every(x => x.peak + 0.42 * r.hum.peak <= 1), 'peaks ' + JSON.stringify(r));
  assert(r.launch.peak <= 0.3 && r.landing.peak <= 0.25, "never startling: " + r.launch.peak);
  const hum = Math.max(...r.hum.sec) * 0.42;
  assert(r.launch.sec[2] > 2.5 * hum && r.launch.sec[3] > 1.4 * r.launch.sec[0], 'the blast: ' + JSON.stringify(r));
  assert(r.landing.sec[5] > 2 * r.landing.sec[2] && r.landing.sec[5] > 3 * r.landing.sec[12], 'the braking burn: ' + JSON.stringify(r.landing));
  await a.close();
});

test('space: the timer fills the screen, and Escape or another page leaves it', async () => {
  const a = await open(); const full = () => a.page.locator('.timer.full').count();
  await a.page.click('[data-act=timerFull]'); await a.page.waitForTimeout(150); eq(await full(), 1);
  const r = await a.page.locator('.timer').boundingBox(); const v = await a.ev('({w:innerWidth,h:innerHeight})');
  assert(r.x <= 0 && r.y <= 0 && r.width >= v.w && r.height >= v.h, 'covers it all');
  eq(await a.page.locator('#side').isVisible(), false, 'nothing behind it can be reached');
  await a.page.click('[data-act=tStart]'); eq(await full(), 1, 'stays full while the timer starts');
  await a.page.click('[data-act=tPause]'); await a.page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  eq([await full(), await a.page.locator('#modal.on').count()], [1, 0], 'Escape closes only the dialog');
  await a.page.keyboard.press('Escape'); await a.page.waitForTimeout(150); eq(await full(), 0);
  await a.page.click('[data-act=timerFull]'); await a.page.waitForTimeout(150); await go(a, 'today');
  eq(await a.ev(`[timerFull,document.documentElement.classList.contains('timerfull')]`), [false, false]);
  eq(a.errors, [], 'errors'); await a.close();
});

test('space: nothing shakes, zooms or streaks with animations off, and a clock running ahead does no harm', async () => {
  const a = await open();
  const worst = () => a.ev(`[0.5,2.3,3,5,9].map(t=>viewMoment({at:'flying',t,left:900})).concat([13,8,4,2].map(left=>viewMoment({at:'flying',t:900,left}))).map(f=>[f.zoom-1,f.shake,f.rush,f.roll].map(Math.abs)).reduce((a,b)=>a.map((v,i)=>Math.max(v,b[i])))`);
  const on = await worst(); assert(on[0] > 0.2 && on[1] > 5 && on[2] > 2, 'lively: ' + on);
  await a.ev(`(()=>{S.settings.ui.motion='off';applyUI()})()`); eq(await worst(), [0, 0, 0, 0]);
  const w = await a.ev(`tripNow({len:0,phase:'focus',at:Date.now()+4000,acc:0,trip:{from:'mars',route:['io','moon']}})`);
  eq([w.from, w.to, w.t], ['mars', 'io', 0]);
  await a.close();
});

test('space: the scene is drawn behind the timer and Today, stands still when the stopwatch is paused, and rests when nobody is there', async () => {
  const a = await open({ gl: true }); const skies = s => a.page.locator(s + '>.sky').count();
  const pic = () => a.ev(`(()=>{const d=new Uint8Array(4*90000);Space.gl.readPixels(0,0,300,300,Space.gl.RGBA,Space.gl.UNSIGNED_BYTE,d);return d.reduce((t,v,i)=>(t*31+v)%1000003,7)})()`);
  if (await a.ev('Space.failed')) { console.log('       (no WebGL here, skipped)'); return a.close(); }
  // the drawing programs are made in the background, so wait until they are ready
  const drawn = async s => { for (let i = 0; i < 100 && !(await skies(s) && await a.ev('!SpaceView.again')); i++) { await a.page.waitForTimeout(30); await a.page.clock.runFor(70); } eq(await skies(s), 1, 'drawn on ' + s); };
  await drawn('.timer'); await start(a, 'sw'); await a.page.clock.runFor(300); await drawn('.timer');
  const p1 = await pic(); await a.page.clock.runFor(300); assert(p1 !== await pic(), 'moves');
  await go(a, 'today'); await drawn('.hero.space'); eq(await a.page.locator('.sky').count(), 1); eq(await a.page.locator('.glance').count(), 1, 'what needs attention is still listed');
  await a.page.click('.hero [data-act=tPause]'); await a.page.clock.runFor(200);
  const p2 = await pic(); await a.page.clock.runFor(1500); eq(await pic(), p2, 'still while paused');
  await a.page.click('#mbox [data-act=modalClose]'); await a.page.click('.hero [data-act=tStop]'); await a.page.keyboard.press('Escape');
  // no timer: the place the ship is parked at
  await drawn('.hero.space'); assert(!/left.*In focus/.test(await a.page.textContent('.hero')), 'no timer');
  const p3 = await pic(); await a.page.clock.runFor(400); assert(p3 !== await pic(), 'moves with no timer too');
  await a.ev('SpaceView.touched-=61000'); await a.page.clock.runFor(200); const p4 = await pic(); await a.page.clock.runFor(2000); eq(await pic(), p4, 'rests after a minute');
  await a.page.mouse.move(300, 300); await a.page.mouse.move(340, 320); await a.page.clock.runFor(400); assert(p4 !== await pic(), 'and wakes when touched');
  await go(a, 'habits'); await a.page.clock.runFor(200); eq(await a.ev('SpaceView.card'), null, 'drawing stops on other pages');
  eq(a.errors, [], 'errors'); await a.close();
});
