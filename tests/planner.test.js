const { test, boot, assert, eq, fixture } = require('./harness');
const idx = (keys, k) => keys.indexOf(k);

test('planner: Economics lower while STEM backlog, lifted by a near exam', async () => {
  const d = fixture();
  let a = await boot({ data: d });
  let k = await a.ev(`queue().map(i=>i.key)`);
  assert(idx(k, 'econ:1:lec') > idx(k, 'chem:3:lec'), 'econ after chem lecture normally');
  await a.close();
  d.settings.exams = [{ id: 'x1', subj: 'econ', title: 'Econ promo', date: '2026-12-10' }];
  a = await boot({ data: d });
  k = await a.ev(`queue().map(i=>i.key)`);
  assert(idx(k, 'econ:1:lec') < idx(k, 'chem:3:lec'), 'exam in 3 days lifts econ above chem lecture: ' + k.join(','));
  const why = await a.ev(`queue().find(i=>i.key==='econ:1:lec').why`);
  assert(/exam in 3 days/.test(why), 'reason mentions exam: ' + why);
  await a.close();
});

test('planner: a tiny unfinished piece does not outrank an urgent exam subject', async () => {
  const d = fixture();
  d.study.subjects[0].chapters[1].ws = { s: 'prog', d: 9, t: 10 }; // chem ws nearly done
  d.settings.exams = [{ id: 'x1', subj: 'phys', title: 'Phys', date: '2026-12-09' }];
  const a = await boot({ data: d });
  const k = await a.ev(`queue().map(i=>i.key)`);
  assert(idx(k, 'phys:2:lec') < idx(k, 'chem:2:ws'), 'urgent physics first: ' + k.slice(0, 4).join(','));
  await a.close();
});

test('planner: weekly target shortfall raises a subject and says why', async () => {
  const d = fixture();
  d.settings.planner = { targets: { phys: 10 } };
  const a = await boot({ data: d });
  const q = await a.ev(`queue().map(i=>({k:i.key,w:i.why}))`);
  const p = q.find(i => i.k === 'phys:2:lec');
  assert(/short of this week/.test(p.w), 'why mentions target: ' + p.w);
  assert(q.every(i => i.w && i.w.length > 3), 'every item has a reason');
  await a.close();
});

test('planner: pin puts an item first; hide removes it from planning and can be undone', async () => {
  const a = await boot({ data: fixture() });
  await a.ev(`ACT.pin({key:'econ:2:lec'})`);
  eq(await a.ev(`queue()[0].key`), 'econ:2:lec');
  await a.ev(`ACT.skipItem({key:'econ:2:lec'})`);
  eq(await a.ev(`queue().some(i=>i.key==='econ:2:lec')`), false);
  await a.ev(`ACT.unskip({key:'econ:2:lec'})`);
  eq(await a.ev(`queue().some(i=>i.key==='econ:2:lec')`), true);
  await a.close();
});

test('planner: fill keeps a buffer and mixes subjects between neighbouring blocks', async () => {
  const d = fixture(); d.settings.planner = { buffer: 10, interleave: true };
  const a = await boot({ data: d, now: '2026-12-07T07:00:00' });
  await a.ev(`planDay('2026-12-08')`);
  const r = await a.ev(`(()=>{const r=S.sched.days['2026-12-08'];const bl=dayBlocks('2026-12-08').filter(b=>b.kind==='study');return{as:bl.map(b=>r.assign[b.id]?r.assign[b.id].subj:null),buf:Object.keys(r.buffer||{}),cap:capacity('2026-12-08')}})()`);
  // 450 min of study blocks, 10% buffer -> 405 usable; blocks 120,120,90,120: last one becomes buffer
  eq(r.cap, { total: 450, usable: 405 });
  eq(r.buf, ['b7'], 'last block kept free');
  for (let i = 1; i < r.as.length; i++) if (r.as[i] && r.as[i - 1]) assert(r.as[i] !== r.as[i - 1], 'neighbouring blocks differ: ' + r.as.join(','));
  await a.close();
});

test('recovery: preview changes nothing until applied, keeps ticked work, undo restores', async () => {
  const d = fixture();
  // yesterday missed, today one block ticked
  d.sched.days['2026-12-06'] = { assign: { b2: { key: 'math:1:lec', label: 'Maths', subj: 'math' } }, ticks: {} };
  d.sched.days['2026-12-07'] = { assign: { b2: { key: 'chem:2:ws', label: 'Chem ws', subj: 'chem' }, b4: { key: 'phys:2:lec', label: 'Phys', subj: 'phys' } }, ticks: { b2: true } };
  const a = await boot({ data: d, now: '2026-12-07T10:45:00' });
  const before = await a.ev(`JSON.stringify(S.sched.days)`);
  const p = await a.ev(`(()=>{const p=replanPreview(today(),3);return{changed:p.changed,unfit:p.unfit.length}})()`);
  eq(await a.ev(`JSON.stringify(S.sched.days)`), before, 'preview did not change data');
  await a.ev(`ACT.replanAsk({n:3})`); await a.ev(`ACT.replanGo()`);
  const after = await a.ev(`S.sched.days`);
  eq(after['2026-12-07'].assign.b2.key, 'chem:2:ws', 'ticked block kept');
  eq(after['2026-12-07'].ticks.b2, true);
  const tomorrowMins = await a.ev(`Object.keys(S.sched.days['2026-12-08'].assign).reduce((m,id)=>{const b=dayBlocks('2026-12-08').find(x=>x.id===id);return m+dur(b.start,b.end)},0)`);
  assert(tomorrowMins <= 405 + 1, 'tomorrow not overloaded: ' + tomorrowMins);
  await a.ev(`ACT.replanUndo({})`);
  eq(await a.ev(`JSON.stringify(S.sched.days)`), before, 'undo restored everything');
  await a.close();
});

test('weekly stats: ticked blocks and sittings count once per subject', async () => {
  const d = fixture();
  d.sched.days['2026-12-07'] = { assign: { b2: { key: 'chem:3:lec', label: 'x', subj: 'chem' }, b4: { key: 'phys:2:lec', label: 'y', subj: 'phys' } }, ticks: { b2: true, b4: true } };
  d.study.sessions = [{ id: 's1', date: '2026-12-07', start: '11:00', end: '12:00', subj: 'phys', ch: 2, kind: 'lec' }];
  const a = await boot({ data: d, now: '2026-12-07T20:00:00' });
  const w = await a.ev(`weekStats().done`);
  eq(w, { phys: 60, chem: 120 }, 'phys block overlaps a 60-min sitting so counts the sitting only');
  eq(await a.ev(`weekStats().days[0]`), '2026-12-07', 'week starts Monday');
  await a.close();
});

test('pages still render with planner changes', async () => {
  const a = await boot({ data: fixture() });
  await a.page.evaluate(() => location.hash = 'study'); await a.page.click('.tabs >> text=Leftovers'); await a.page.waitForTimeout(100);
  const t = await a.page.textContent('#main');
  assert(/This week/.test(t) && /Why:/.test(t), 'week card and reasons shown');
  eq(a.errors, []);
  await a.close();
});
