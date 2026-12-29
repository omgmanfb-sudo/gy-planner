// Tests for the Sky page: which sessions are stars, when a constellation joins up, going closer, tapping, the replay and what is new.
const { test, boot, assert, eq, fixture } = require('./harness');
const NOW = '2026-12-07T14:00:00';
const sit = (id, date, start, end, o = {}) => ({ id, date, start, end, subj: 'chem', ch: 2, kind: 'ws', ...o });
const data = f => {
  const d = fixture();
  d.study.sessions = [sit('a', '2026-12-05', '09:00', '10:00'), sit('b', '2026-12-06', '09:00', '12:00'), sit('c', '2026-12-06', '13:00', '13:09'), sit('d', '2026-12-06', '14:00', '15:00', { subj: '', ch: null, kind: 'free' })];
  d.study.papers = [{ id: 'p', subj: 'phys', title: 'Paper 2', status: 'marked', score: 60, marks: 80, date: '2026-12-04' }, { id: 'q', subj: 'phys', title: 'Paper 3', status: 'todo' }];
  f && f(d);
  return d;
};
// Seen before, unless a test asks: then the page opens without the replay.
const open = async (f, o = {}) => { const a = await boot({ data: data(f), now: NOW, extra: { 'gyplanner:x': 1, ...(o.first ? {} : { 'gyplanner:skyseen': ['x'] }) }, ...o }); await a.page.evaluate(() => { location.hash = 'sky'; }); await a.page.clock.runFor(200); return a; };
const say = a => a.page.evaluate(() => { const e = document.querySelector('#skysay'); return e.classList.contains('on') ? [...e.children].map(x => x.textContent) : null; });
const tapAt = async (a, code) => { const [x, y] = await a.ev(`(()=>{const r=Sky.cv.getBoundingClientRect(),p=${code};return [r.left+p[0],r.top+p[1]]})()`); await a.page.mouse.click(x, y); await a.page.clock.runFor(100); };

test('sky: sessions of 10 minutes or more are stars, longer ones brighter, and finished work has its own', async () => {
  const a = await open();
  const s = await a.ev(`skyMap(1).stars.filter(s=>s.kind!=='rest').map(s=>[s.id,s.kind,s.subj,+s.big.toFixed(2)])`);
  eq(s.map(x => x[0]).sort(), ['a', 'b', 'd', 'paper:p'], 'not the 9-minute one, nor the paper to do');
  assert(s.find(x => x[0] === 'b')[3] > s.find(x => x[0] === 'a')[3], 'longer is brighter');
  eq(await a.ev('JSON.stringify(skyMap(1.4))===JSON.stringify(skyMap(1.4))'), true, 'always the same sky');
  assert((await a.page.textContent('.top .sub')).startsWith('4 stars · 2 constellations'), await a.page.textContent('.top .sub'));
  await a.ev(`S.study.sessions.splice(0,1) && save('study')`); assert((await a.page.textContent('.top .sub')).startsWith('3 stars'), 'deleting a log takes its star away');
  eq(a.errors, [], 'errors'); await a.close();
});

test('sky: a constellation joins when lectures and worksheet are done, and finished chapters start complete', async () => {
  const a = await open();
  const ch = (s, n) => a.ev(`(()=>{const m=skyMap(1),c=m.chapters.find(c=>c.subj==='${s}'&&c.n===${n});return [c.done,m.stars.filter(s=>s.subj==='${s}'&&s.ch===${n}).length,c.fig.at.length]})()`);
  let [done, n, all] = await ch('chem', 1); eq([done, n], [true, all], 'no session was ever logged for it, and it is whole');
  [done, n] = await ch('chem', 2); eq([done, n], [false, 2]);
  await a.ev(`(chap('chem',2).ws.s='done') && save('study')`); [done, n, all] = await ch('chem', 2); eq([done, n], [true, all], 'two sessions and the rest filled in');
  eq(await a.ev(`skyMap(1).chapters.every(c=>c.at.flat().every(v=>v>=-0.02&&v<=1.02))`), true, 'all inside the picture');
  eq(await a.ev(`new Set(FIGURES.map(f=>f.name)).size===FIGURES.length&&FIGURES.every(f=>f.lines.flat().every(i=>f.at[i])&&f.at.every((p,i)=>f.lines.flat().includes(i)))`), true, 'every figure is sound');
  eq(a.errors, [], 'errors'); await a.close();
});

test('sky: a tap goes closer to a subject, then tells about a star or a chapter; Escape goes back', async () => {
  const a = await open(); await a.page.clock.runFor(5000); await a.ev('skyStop()');
  await tapAt(a, `skyAt(...(r=>[r.x+r.w/2,r.y+r.h/2])(Sky.map.regions.find(r=>r.id==='chem')))`); eq(await a.ev('skyView'), 'chem'); await a.page.clock.runFor(1500);
  eq(await a.ev('Sky.to'), null, 'arrived'); assert((await a.ev('Sky.cam.z')) > 1.5, 'closer');
  await tapAt(a, `(s=>skyAt(s.x,s.y))(Sky.map.stars.find(s=>s.id==='b'))`); eq(await say(a), ['Chemistry Ch 2 tutorial worksheet', 'Sun, 6 Dec, 9am–12pm · 3h']);
  await a.page.click('[data-act=skyCh][data-n="1"]'); const w = await say(a); eq(w[0], 'Ch 1 Atoms'); assert(/^Joined up as the /.test(w[1]), w[1]);
  await a.page.keyboard.press('Escape'); eq(await a.ev('skyView'), ''); eq(await say(a), null);
  assert((await a.page.textContent('.skyrow')).includes('2 stars · 4h'), 'the same in words');
  eq(a.errors, [], 'errors'); await a.close();
});

test('sky: the first visit plays the whole sky, later ones light up only what is new', async () => {
  const a = await open(null, { first: true });
  eq((await say(a))[0].replace(/\d/, 'n'), 'n stars', 'the replay counts them'); await a.page.clock.runFor(9000); eq(await say(a), null); eq(await a.ev('Object.keys(Sky.born).length'), 0, 'finished');
  await a.page.evaluate(() => { location.hash = 'today'; }); await a.ev(`S.study.sessions.push(${JSON.stringify(sit('n', '2026-12-07', '09:00', '10:00'))}) && save('study')`);
  await a.page.evaluate(() => { location.hash = 'sky'; }); await a.page.clock.runFor(100); eq(await say(a), ['1 new star', 'Chemistry Ch 2 tutorial worksheet']); eq(await a.ev('Object.keys(Sky.born)'), ['n']);
  await a.page.clock.runFor(3000); await a.ev(`(chap('chem',2).ws.s='done') && save('study')`); eq((await say(a))[0], 'Ch 2 Bonding', 'a constellation joined');
  await a.page.clock.runFor(4000); await a.page.click('[data-act=skyReplay]'); await a.page.clock.runFor(200); assert(await say(a), 'and it plays again when asked');
  eq(a.errors, [], 'errors'); await a.close();
});

test('sky: empty, with no subjects, and with animations off', async () => {
  let a = await open(d => { d.study.sessions = []; d.study.papers = []; d.study.subjects = []; }, { first: true }); assert((await a.page.textContent('.top .sub')).startsWith('0 stars'), 'empty'); eq(a.errors, [], 'errors'); await a.close();
  a = await open(d => { d.settings.ui = { motion: 'off' }; }, { first: true }); eq(await a.ev('Object.keys(Sky.born).length'), 0); eq(await a.page.$('[data-act=skyReplay]'), null, 'no replay');
  await a.page.click('.chips [data-s=chem]'); await a.page.clock.runFor(100); eq(await a.ev('Sky.to'), null, 'there at once'); eq(a.errors, [], 'errors'); await a.close();
});

test('sky: taps land on the right star at every text size', async () => {
  for (const [size, w, h] of [['normal', 1440, 900], ['l', 1440, 900], ['xl', 1440, 900], ['l', 430, 932], ['xl', 430, 932]]) {
    const a = await open(null, { extra: { 'gyplanner:skyseen': ['x'], 'gyplanner:textsize': JSON.stringify(size) } });
    await a.page.setViewportSize({ width: w, height: h }); await a.page.clock.runFor(200);
    await a.page.click('.chips [data-s=chem]'); await a.page.clock.runFor(8000);
    for (const id of ['a', 'b']) {
      const [x, y] = await a.ev(`(()=>{const r=Sky.cv.getBoundingClientRect(),s=Sky.map.stars.find(s=>s.id==='${id}'),p=skyAt(s.x,s.y);return [r.left+p[0]*r.width/Sky.w,r.top+p[1]*r.height/Sky.h]})()`);
      await a.page.mouse.click(x, y); eq(await a.ev('Sky.pick?.id'), id, `${size} at ${w}`);
    }
    eq(a.errors, [], 'errors'); await a.close();
  }
});

test('sky: leaving during the replay is fine', async () => {
  const a = await open(null, { first: true });
  await a.page.evaluate(() => { location.hash = 'today'; }); await a.page.clock.runFor(9000);
  eq(a.errors, [], 'errors'); eq(await a.ev('skyPlay'), 0, 'it ended'); await a.close();
});
