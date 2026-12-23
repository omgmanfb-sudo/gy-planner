const { test, boot, assert, eq, fixture, serve } = require('./harness');
// Term-mode data with a realistic term template (placeholder school hours) and NO timetable.
// Clock: Mon 7 Dec 2026 09:00. Term "starts" 1 Dec so term rules apply.
const termTpl = [
  ['t1', '06:30', '07:10', 'Get ready', 'routine'], ['t3', '07:30', '15:30', 'School (edit with your timetable)', 'school'],
  ['t5', '16:00', '18:00', 'Study block', 'study'], ['t6', '18:00', '19:00', 'Dinner', 'meal'], ['t9', '20:30', '22:30', 'Night study', 'study'],
  ['t11', '23:00', '06:30', 'Sleep', 'sleep']].map(([id, start, end, title, kind]) => ({ id, start, end, title, kind }));
const noTT = () => { const d = fixture(); d.settings.termStart = '2026-12-01'; d.sched.templates.term = { 0: termTpl, 1: termTpl, 2: termTpl, 3: termTpl, 4: termTpl, 5: termTpl, 6: termTpl }; return d; };

test('no timetable: planner works normally, nothing is invented, school hours are marked as an estimate', async () => {
  const a = await boot({ data: noTT() });
  eq(await a.ev(`commitmentsOn('2026-12-08')`), [], 'no commitments invented');
  eq(await a.ev(`S.sched.term?S.sched.term.weekly.length:0`), 0);
  const bl = await a.ev(`dayBlocks('2026-12-08').map(b=>b.id+(b.est?'*':''))`);
  eq(bl, ['t1', 't3*', 't5', 't6', 't9', 't11'], 'template unchanged, school block flagged as estimate');
  eq(await a.ev(`timeBasis('2026-12-08').k`), 'est');
  eq(await a.ev(`capacity('2026-12-08').total`), 240, 'estimated free study time from the template');
  const n = await a.ev(`planDay('2026-12-08',true)`); assert(n >= 1, 'study planned');
  eq(await a.ev(`(()=>{const r=S.sched.days['2026-12-08'];return ['t5','t9'].every(id=>r.assign[id]||(r.buffer||{})[id])})()`), true, 'each study block is planned or kept as buffer');
  await a.ev(`location.hash='#today';render()`);
  assert(/estimated/.test(await a.page.textContent('main')), 'Today labels the estimate');
  assert(/Study time estimated: no timetable yet/.test(await a.page.textContent('.glance')), 'glance explains');
  await a.ev(`location.hash='#school';tabs.school='week';render()`);
  const t = await a.page.textContent('main');
  assert(/Timetable: optional/.test(t) && /Nothing is invented/.test(t) && /estimated/.test(t), 'School explains optional timetable');
  eq(await a.ev(`timeBasis('2026-12-07').k`), 'est'); eq(a.errors.length, 0, a.errors.join('|'));
  await a.close();
});

test('adding a timetable later keeps all saved data and only re-plans clashing future blocks', async () => {
  const d = noTT();
  d.settings.planner = { targets: { math: 6 } };
  d.study.sessions = [{ id: 's1', date: '2026-12-05', subj: 'chem', ch: 2, kind: 'ws', start: '09:00', end: '10:00' }];
  d.study.papers = [{ id: 'p1', subj: 'phys', ch: 1, date: '2026-12-01', title: 'TYS', type: 'topical', score: 30, marks: 40 }];
  d.study.errors = [{ id: 'e1', date: '2026-12-01', subj: 'chem', ch: '1', topic: 'Q', mistake: 'm', stage: 1, next: '2026-12-09', done: false }];
  d.study.hw = [{ id: 'h1', kind: 'hw', subj: 'math', title: 'Tut', due: '2026-12-12', est: 60, spent: 0, status: 'todo' }];
  const a = await boot({ data: d });
  for (const x of ['2026-12-08', '2026-12-09']) await a.ev(`planDay('${x}',true)`);
  await a.ev(`const r=dayRec('2026-12-07');r.ticks={t5:true};save('sched',1)`);
  const before = await a.ev(`JSON.stringify({study:S.study,targets:S.settings.planner,ticks:S.sched.days['2026-12-07'].ticks,events:S.sched.events})`);
  const lost = await a.ev(`S.sched.days['2026-12-08'].assign.t5.key`);
  // timetable released: Tuesday lessons run late into the afternoon study block
  await a.ev(`FORM.ttAdd({day:['2'],start:'08:00',end:'12:00',kind:'lesson',title:'Lessons AM'});FORM.ttAdd({day:['2'],start:'13:00',end:'17:00',kind:'lesson',title:'Lessons PM'})`);
  eq(await a.ev(`JSON.stringify({study:S.study,targets:S.settings.planner,ticks:S.sched.days['2026-12-07'].ticks,events:S.sched.events})`), before, 'revision records, homework, targets, ticks and events untouched');
  const bl = await a.ev(`dayBlocks('2026-12-08').map(b=>b.id+'@'+b.start)`);
  assert(!bl.some(x => x.startsWith('t3@')), 'placeholder school block replaced: ' + bl.join(' '));
  assert(bl.includes('tf1@12:00'), 'free period between lessons: ' + bl.join(' '));
  assert(bl.includes('t5@17:00'), 'study block trimmed to after school, same id keeps its plan');
  eq(await a.ev(`timeBasis('2026-12-08').k`), 'confirmed'); eq(await a.ev(`timeBasis('2026-12-09').k`), 'est', 'other days still estimated');
  eq(await a.ev(`capacity('2026-12-08').total`), 180, '1h after school + 2h night');
  // A planned block removed entirely frees its item for planning again
  await a.ev(`FORM.ttAdd({day:['3'],start:'15:30',end:'18:30',kind:'cca',title:'CCA'})`);
  const freed = await a.ev(`S.sched.days['2026-12-09'].assign.t5.key`);
  await a.ev(`planDay('2026-12-10',true)`);
  const placed = await a.ev(`Object.values(S.sched.days['2026-12-10'].assign).map(x=>x.key)`);
  assert(placed.includes(freed), `item from removed block (${freed}) is planned again: ${placed}`);
  assert(lost, 'had a plan');
  eq(a.errors.length, 0, a.errors.join('|'));
  await a.close();
});

test('clashes: an event during a lesson is kept and reported; no-school days use the holiday template', async () => {
  const d = noTT();
  d.sched.term = { weekly: [{ id: 'L1', day: 2, start: '08:00', end: '14:00', title: 'Lessons', kind: 'lesson' }], changes: [{ id: 'c1', date: '2026-12-15', type: 'noschool' }], breaks: [] };
  d.sched.events = [{ id: 'x1', date: '2026-12-08', start: '10:00', end: '11:00', title: 'Dentist', kind: 'other', effect: 'block' }];
  const a = await boot({ data: d });
  const bl = await a.ev(`dayBlocks('2026-12-08').map(b=>b.id)`);
  assert(bl.includes('evx1') && bl.includes('ttL1'), 'both kept: ' + bl.join(' '));
  eq(await a.ev(`clashesOn('2026-12-08').map(c=>c.a+'/'+c.b)`), ['Lessons/Dentist']);
  eq(await a.ev(`modeFor('2026-12-15')`), 'holiday');
  assert(!(await a.ev(`dayBlocks('2026-12-15').some(b=>b.kind==='school')`)), 'no school block on a no-school day');
  await a.ev(`location.hash='#school';tabs.school='week';render()`);
  assert(/Clashes in the next 2 weeks/.test(await a.page.textContent('main')));
  await a.close();
});

test('alerts: only the first lesson of the day alerts; free periods never do', async () => {
  const d = noTT();
  d.sched.term = { weekly: [{ id: 'L1', day: 2, start: '08:00', end: '10:00', title: 'Chem', kind: 'lesson' }, { id: 'L2', day: 2, start: '10:30', end: '12:00', title: 'Maths', kind: 'lesson' }], changes: [], breaks: [] };
  const a = await boot({ data: d });
  const al = await a.ev(`upcomingAlerts().filter(x=>x.tag.startsWith('2026-12-08')).map(x=>x.title)`);
  assert(al.some(t => /Chem/.test(t)), 'first lesson alerts: ' + al);
  assert(!al.some(t => /Maths|Free period/.test(t)), 'later lessons and free periods are quiet: ' + al);
  await a.close();
});

test('google payload: homework and tests go to Google Tasks; hidden homework can be brought back', async () => {
  const d = noTT();
  d.study.hw = [{ id: 'h1', kind: 'hw', subj: 'math', title: 'Tut 5', due: '2026-12-10', est: 45, spent: 0, status: 'todo' }, { id: 't1', kind: 'test', subj: 'chem', title: 'Class test', due: '2026-12-14', status: 'todo' }];
  d.study.pins = { 'hw:h1': 'skip' };
  const a = await boot({ data: d });
  const tl = await a.ev(`gsPayload().taskList.filter(t=>t.k.startsWith('h:')).map(t=>t.title+'|'+t.due)`);
  eq(tl, ['Homework: Tut 5|2026-12-10', 'Test: Class test|2026-12-14']);
  eq(await a.ev(`skippedItems().map(i=>i.key)`), ['hw:h1'], 'hidden homework listed so it can be restored');
  await a.close();
});

test('iPhone width: no page scrolls sideways', async () => {
  const d = noTT(); d.study.hw = [{ id: 'h1', kind: 'hw', subj: 'math', title: 'A rather long homework title that keeps going', due: '2026-12-08', est: 45, spent: 0, status: 'todo' }];
  const a = await boot({ data: d });
  await a.page.setViewportSize({ width: 375, height: 812 });
  const bad = await a.ev(`(()=>{const out=[];const pages=navShown().map(n=>n[0]).concat(['more']);const sub={study:['chapters','left','time','papers','errors'],school:['week','hw','tt','dates']};
    for(const p of pages)for(const t of (sub[p]||[null])){location.hash='#'+p;if(t)tabs[p]=t;render();const w=document.documentElement.scrollWidth;if(w>window.innerWidth+1)out.push(p+(t?'/'+t:'')+':'+w)}return out})()`);
  eq(bad, [], 'pages wider than the screen');
  await a.close();
});

test('restore: an exported backup fully restores into a brand-new device', async () => {
  const d = noTT(); d.study.hw = [{ id: 'h1', kind: 'hw', subj: 'math', title: 'Tut', due: '2026-12-10', est: 45, spent: 0, status: 'todo' }];
  d.sched.term = { weekly: [{ id: 'L1', day: 2, start: '08:00', end: '14:00', title: 'Lessons', kind: 'lesson' }], changes: [], breaks: [], weekA: '2026-12-07' };
  const a = await boot({ data: d }); await a.ev(`planDay('2026-12-08',true)`);
  const bk = await a.ev(`backupJSON()`); const want = await a.ev(`SECS.map(s=>{const o={...S[s]};delete o._u;return o})`); await a.close();
  const b = await boot({ data: {} });
  const r = await b.ev(`importBackup(${JSON.stringify(bk)})`);
  assert(r.ok, 'import ok: ' + r.error);
  const got = await b.ev(`SECS.map(s=>{const o={...S[s]};delete o._u;return o})`);
  for (let i = 1; i < got.length; i++) eq(got[i], want[i], 'section ' + i + ' identical');
  for (const k in want[0]) eq(got[0][k], want[0][k], 'setting ' + k + ' restored');
  eq(b.errors.length, 0, b.errors.join('|'));
  await b.close();
});

test('update: a new version replaces the old one and its cache after reopening', async () => {
  const fs = require('fs'), path = require('path'), os = require('os');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'orbit-sw-')); const root = path.resolve(__dirname, '..');
  for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png']) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  const srv = await serve(dir);
  try {
    const a = await boot({ data: fixture(), url: srv.url });
    await a.page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 8000 }).catch(async () => { await a.page.reload(); await a.page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 8000 }); });
    const v1 = await a.page.evaluate(() => caches.keys());
    // publish "v999"
    fs.writeFileSync(path.join(dir, 'sw.js'), fs.readFileSync(path.join(dir, 'sw.js'), 'utf8').replace(/planner-v\d+/, 'planner-v999'));
    fs.writeFileSync(path.join(dir, 'index.html'), fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace('</body>', '<i id="v999"></i></body>'));
    const go = async () => { try { await a.page.goto(srv.url); } catch (e) { /* the app reloads itself when the new version takes over */ } await a.page.waitForTimeout(1200); };
    await go(); await go();
    await a.page.waitForFunction(() => typeof window.__orbitEval === 'function', null, { timeout: 8000 });
    assert(await a.page.$('#v999'), 'new page shown after reopening');
    await a.page.waitForFunction(() => caches.keys().then(k => k.includes('planner-v999') && k.length === 1), null, { timeout: 8000 });
    assert(v1.length === 1 && v1[0] !== 'planner-v999', 'old cache existed: ' + v1);
    eq(await a.ev(`S.study.subjects.length`), 4, 'data intact after update');
    await a.close();
  } finally { srv.close(); }
});

test('storage full: saving trims undo history first and never fails silently', async () => {
  const a = await boot({ data: fixture() });
  // fill storage with history until nearly full, then save a change
  const r = await a.ev(`(()=>{const big='x'.repeat(400000);const H={};for(const s of SECS)H[s]=[];let i=0;
    try{for(;i<40;i++){H.study.push({t:i,j:big+i});localStorage.setItem('gyplanner:hist',JSON.stringify(H))}}catch(e){}
    S.misc.todos.push({id:'big',text:'y'.repeat(300000),done:false});const ok=lsSet('misc',S.misc);
    return {ok,saved:(localStorage.getItem('gyplanner:misc')||'').includes('yyyy'),hist:(JSON.parse(localStorage.getItem('gyplanner:hist')||'{}').study||[]).length,full:storeFull}})()`);
  eq(r.ok, true, 'the real data was saved'); eq(r.saved, true); eq(r.full, false);
  // now make it impossible: data bigger than the whole quota
  const r2 = await a.ev(`(()=>{const ok=lsSet('misc',{todos:[{text:'z'.repeat(6e6)}]});return {ok,full:storeFull}})()`);
  eq(r2, { ok: false, full: true }, 'reports failure');
  await a.ev(`render()`);
  assert(/Storage on this device is full/.test(await a.page.textContent('main')), 'lasting warning shown');
  await a.close();
});

test('unknown task type or empty slot from outside the app: Orbit still opens the next day', async () => {
  for (const assign of [{ b4: { key: 'phys:2:revision', label: 'Odd', subj: 'phys' } }, { b4: { key: 'phys:2', label: 'Odd', subj: 'phys' } }, { b4: null }]) {
    const f = fixture(); f.sched.days['2026-12-06'] = { assign, ticks: {} };
    const a = await boot({ data: f });
    assert(/Timetable/.test(await a.page.textContent('main')), 'Today drawn for ' + JSON.stringify(assign));
    eq(await a.ev(`missed().length`), assign.b4 ? 1 : 0); eq(a.errors, []);
    await a.close();
  }
});

test('damaged data: the app still starts, says so, and draws again once the data is right', async () => {
  const f = fixture(); f.sched.events = null;
  const a = await boot({ data: f });
  assert(/couldn’t be drawn/.test(await a.page.textContent('main')), 'message shown');
  assert(await a.ev(`sync.state`) !== undefined, 'start-up carried on');
  await a.ev(`S.sched.events=[];render()`);
  assert(/Timetable/.test(await a.page.textContent('main')), 'draws again');
  await a.close();
});
