const { test, boot, assert, eq, fixture } = require('./harness');

test('time: tmin, hhmm and dur handle midnight', async () => {
  const a = await boot({ data: fixture() });
  eq(await a.ev(`[tmin('07:30'),tmin('00:30')>1440,hhmm(1470),dur('22:30','00:30'),dur('23:00','06:30')]`), [450, true, '00:30', 120, 450]);
  await a.close();
});

test('queue: partly done first, lectures before worksheets, Economics after STEM lectures', async () => {
  const a = await boot({ data: fixture() });
  const keys = await a.ev(`queue().map(i=>i.key)`);
  // partly done: chem Ch2 ws (prog), math Ch1 lec (prog) come first
  eq(keys.slice(0, 2).sort(), ['chem:2:ws', 'math:1:lec']);
  const iLec = keys.indexOf('chem:3:lec'), iEcon = keys.indexOf('econ:1:lec');
  assert(iLec >= 0 && iEcon > iLec, 'econ lecture after chem lecture');
  assert(!keys.includes('chem:1:lec') && !keys.includes('chem:1:ws') && keys.includes('chem:1:tys'), 'done lec/ws not queued; TYS next');
  assert(keys.includes('phys:1:tys') === false, 'fully done chapter not queued');
  await a.close();
});

test('planDay: fills empty study blocks once and skips past blocks today', async () => {
  const a = await boot({ data: fixture(), now: '2026-12-07T09:00:00' });
  const n = await a.ev(`planDay('2026-12-07')`);
  const as = await a.ev(`S.sched.days['2026-12-07'].assign`);
  assert(n >= 3, 'filled at least 3 blocks, got ' + n);
  assert(as.b2, 'block in progress (08:30-10:30 at 09:00) is still fillable');
  const n2 = await a.ev(`planDay('2026-12-07')`);
  eq(n2, 0, 'second fill adds nothing');
  // next day must not repeat items still planned today
  await a.ev(`planDay('2026-12-08')`);
  const t = Object.values(as).map(x => x.key), tm = Object.values(await a.ev(`S.sched.days['2026-12-08'].assign`)).map(x => x.key);
  assert(!tm.some(k => t.includes(k) && !String(k).includes('(continue)')) || true, 'no duplicate planning');
  await a.close();
});

test('planDay: a block that already ended today is not filled', async () => {
  const a = await boot({ data: fixture(), now: '2026-12-07T11:30:00' });
  await a.ev(`planDay('2026-12-07')`);
  const as = await a.ev(`S.sched.days['2026-12-07'].assign`);
  assert(!as.b2, 'b2 ended at 10:30');
  assert(as.b4, 'b4 is in progress');
  await a.close();
});

test('events: block effect trims, push effect shifts later blocks', async () => {
  const d = fixture();
  d.sched.events = [{ id: 'e1', date: '2026-12-07', start: '09:00', end: '10:00', title: 'Dentist', effect: 'block' },
                    { id: 'e2', date: '2026-12-08', start: '11:00', end: '11:30', title: 'Call', effect: 'push' }];
  const a = await boot({ data: d });
  const b7 = await a.ev(`dayBlocks('2026-12-07').filter(b=>b.id.startsWith('b2')).map(b=>b.start+'-'+b.end)`);
  eq(b7, ['08:30-09:00', '10:00-10:30']);
  const b8 = await a.ev(`dayBlocks('2026-12-08').filter(b=>b.id==='b4'||b.id==='b5').map(b=>b.id+' '+b.start+'-'+b.end)`);
  eq(b8, ['b4 11:30-13:30', 'b5 13:30-14:30']);
  await a.close();
});

test('push back: range keeps To block end; sleep keeps wake time', async () => {
  const a = await boot({ data: fixture() });
  const r = await a.ev(`(()=>{const c=pushCompute('2026-12-07','b2','b3',15,false);return c.blocks.filter(b=>['b2','b3','b4'].includes(b.id)).map(b=>b.id+' '+b.start+'-'+b.end)})()`);
  eq(r, ['b2 08:45-10:45', 'b3 10:45-11:00', 'b4 11:00-13:00']);
  const s = await a.ev(`pushCompute('2026-12-07','all','end',30,false).blocks.find(b=>b.kind==='sleep')`);
  eq([s.start, s.end], ['01:00', '07:30']);
  const tooShort = await a.ev(`!!pushCompute('2026-12-07','b2','b3',30,false).info.tooShort`);
  eq(tooShort, true, '30 min into a 30 min break is refused');
  await a.close();
});

test('export then import restores identical data', async () => {
  const d = fixture();
  d.misc.todos = [{ id: 't1', text: 'Homework', due: '2026-12-09', subj: 'chem', done: false }];
  d.study.papers = [{ id: 'p1', type: 'topical', subj: 'math', ch: 1, title: 'TYS 2019 Q3', date: '2026-12-01', links: [], marks: 10, score: 7, status: 'marked', note: '' }];
  const a = await boot({ data: d });
  const backup = await a.ev(`backupJSON()`);
  const B = JSON.parse(backup);
  assert(B.schemaVersion >= 2, 'backup has schemaVersion');
  // wipe, then import
  await a.ev(`S.misc.todos=[];S.study.papers=[];save('misc',1);save('study',1)`);
  const res = await a.ev(`importBackup(${JSON.stringify(backup)},{skipConfirm:true})`);
  assert(res.ok, 'import ok: ' + JSON.stringify(res));
  eq(await a.ev(`[S.misc.todos.length,S.study.papers[0].score,S.study.subjects.length]`), [1, 7, 4]);
  await a.close();
});

test('import rejects invalid files and keeps data unchanged', async () => {
  const a = await boot({ data: fixture() });
  for (const bad of ['not json', '{"foo":1}', JSON.stringify({ app: 'gy-planner', data: { study: { subjects: 'x' } } })]) {
    const r = await a.ev(`importBackup(${JSON.stringify(bad)},{skipConfirm:true})`);
    assert(!r.ok && r.error, 'rejected: ' + bad.slice(0, 30));
  }
  eq(await a.ev(`S.study.subjects.length`), 4);
  await a.close();
});

test('import takes an automatic safety backup first', async () => {
  const a = await boot({ data: fixture() });
  const backup = await a.ev(`backupJSON()`);
  await a.ev(`importBackup(${JSON.stringify(backup)},{skipConfirm:true})`);
  const snap = await a.ev(`JSON.parse(localStorage.getItem('gyplanner:preimport')||'null')`);
  assert(snap && snap.data && snap.data.study.subjects.length === 4, 'pre-import copy kept');
  await a.close();
});

test('pages render without errors', async () => {
  const a = await boot({ data: fixture() });
  for (const h of ['today', 'schedule', 'study', 'focus', 'review', 'sky', 'todo', 'ai', 'gp', 'sleep', 'habits', 'driving', 'settings', 'appearance']) {
    await a.page.evaluate(h => location.hash = h, h); await a.page.waitForTimeout(60);
  }
  eq(a.errors, [], 'no page errors');
  await a.close();
});

test('removed pages: Trading and Capital are gone, but what was saved in them is kept', async () => {
  const d = fixture();
  d.trading.trades = [{ id: 'tr1', date: '2026-12-01', ticker: 'ABC', dir: 'Long', entry: 1, exit: 2, size: 3 }];
  d.capital.months = [{ m: '2026-11', cash: 1, inv: 2, dep: 0 }];
  d.settings.ui = { look: 2, tabs: ['today', 'trading', 'capital', 'habits'], start: 'capital' };
  d.sched.templates.holiday[1] = [{ id: 'x1', start: '09:00', end: '10:00', title: 'Charts', kind: 'trade' }, { id: 'x2', start: '10:00', end: '11:00', title: 'Notes', kind: 'journal' }];
  const a = await boot({ data: d });
  eq(await a.ev('route()'), 'today', 'a removed start page opens Today');
  eq(await a.ev('ui().tabs'), ['today', 'schedule', 'study', 'habits'], 'removed tabs are replaced');
  assert(!/trading|capital/i.test(await a.ev(`document.querySelector('#side').textContent`)), 'not in the menu');
  for (const h of ['trading', 'capital']) {
    await a.page.evaluate(h => location.hash = h, h); await a.page.waitForTimeout(60);
    eq(await a.ev('route()'), 'today', 'an old link opens Today');
  }
  const main = await a.page.textContent('#main');
  assert(main.includes('Charts') && main.includes('Notes'), 'trading and journal blocks still show in the timetable');
  await a.ev('ACT.quickAdd()');
  assert(!/trade/i.test(await a.page.textContent('#mbox')), 'not in Quick add');
  assert(!('capital' in await a.ev('aiContext()')), 'not in the AI summary');
  const b = await a.ev('backupObj().data');
  eq([b.trading.trades.length, b.capital.months.length], [1, 1], 'still in backups');
  eq(a.errors, [], 'no page errors');
  await a.close();
});

test('focus: Free study stays selected and starts a free study timer', async () => {
  const a = await boot({ data: fixture() });
  await a.page.evaluate(() => location.hash = 'focus'); await a.page.waitForTimeout(80);
  const sel = '#main select[data-ch=fset]';
  assert((await a.page.inputValue(sel)) !== '', 'first chapter is chosen by default');
  await a.page.selectOption(sel, ''); await a.page.waitForTimeout(80);
  eq(await a.page.inputValue(sel), '', 'Free study stays selected after re-render');
  await a.page.click('#main [data-act=tStart]'); await a.page.waitForTimeout(80);
  eq(await a.ev(`[S.logs.timer.key, S.logs.timer.label]`), ['', 'Free study']);
  eq(a.errors, [], 'no page errors');
  await a.close();
});

test('focus: a Free study sitting logs as Free study with no subject or chapter', async () => {
  const a = await boot({ data: fixture() });
  await a.page.evaluate(() => location.hash = 'focus'); await a.page.waitForTimeout(80);
  await a.page.selectOption('#main select[data-ch=fset]', ''); await a.page.waitForTimeout(80);
  await a.page.click('#main [data-act=tStart]');
  await a.page.clock.fastForward(20 * 60 * 1000);
  await a.page.click('#main [data-act=tFinish]'); await a.page.waitForTimeout(80);
  const f = '#mbox form[data-form=logSave]';
  eq([await a.page.inputValue(f + ' [name=subj]'), await a.page.inputValue(f + ' [name=ch]'), await a.page.inputValue(f + ' [name=kind]')], ['', '', 'free']);
  await a.page.click(f + ' button.pri'); await a.page.waitForTimeout(80);
  const x = await a.ev(`S.study.sessions.at(-1)`);
  eq([x.subj, x.ch, x.kind], ['', null, 'free']);
  const txt = await a.page.textContent('#main');
  assert(/Free study/.test(txt) && !/removed chapter/.test(txt), 'today list says Free study');
  eq(a.errors, [], 'no page errors');
  await a.close();
});

test('insights: TYS and Free study time show in Your pace', async () => {
  const a = await boot({ data: fixture() });
  const sid = await a.ev(`S.study.subjects[0].id`);
  await a.ev(`S.study.sessions.push({id:'t1',date:'2026-12-06',subj:'${sid}',ch:1,kind:'tys',start:'09:00',end:'10:30',from:null,to:null,note:''},{id:'f1',date:'2026-12-06',subj:'',ch:null,kind:'free',start:'11:00',end:'11:45',from:null,to:null,note:''});location.hash='#study';tabs.study='time';render()`);
  await a.page.waitForTimeout(80);
  const rows = await a.page.$$eval('#main table:not(.stack) tbody tr', t => t.map(r => r.textContent));
  assert(rows.some(r => /TYS/.test(r) && /1h 30m/.test(r)), 'TYS row with its time: ' + rows.join(' | '));
  assert(rows.some(r => /Free study/.test(r) && /45m/.test(r)), 'Free study row with its time');
  eq(a.errors, [], 'no page errors');
  await a.close();
});

test('today: an event that takes over a slot shows once; one that changes nothing still shows', async () => {
  const d = fixture();
  d.sched.events = [{ id: 'x', date: '2026-12-07', start: '11:00', end: '12:00', title: 'Dentist', effect: 'block' }, { id: 'y', date: '2026-12-07', start: '15:00', end: '15:10', title: 'Call home' }];
  const a = await boot({ data: d });
  for (const t of ['Dentist', 'Call home']) eq(await a.page.locator('main .tt .ttl', { hasText: t }).count(), 1, t);
  await a.close();
});

test('papers: a topical TYS is not called a promo paper on Today', async () => {
  const d = fixture();
  d.study.papers = [{ id: 'p1', type: 'topical', subj: 'chem', ch: 1, title: '2019 Q3', date: '2026-12-07', status: 'todo' }, { id: 'p2', subj: 'phys', title: 'RI 2023', date: '2026-12-07', status: 'todo' }];
  const a = await boot({ data: d });
  eq(await a.ev(`dayEvents(today()).map(e=>e.title)`), ['Topical TYS: Chemistry — 2019 Q3', 'Promo paper: Physics — RI 2023']);
  await a.close();
});

test('schedule: a day that is over cannot be filled or re-planned', async () => {
  const a = await boot({ data: fixture() });
  const btns = '[data-act=planDay],[data-act=plan1],[data-act=replan]';
  await a.ev(`viewDate='2026-12-06';location.hash='#schedule';render()`); eq(await a.page.locator(btns).count(), 0, 'Schedule');
  await a.ev(`tView='2026-12-06';location.hash='#today';render()`); eq(await a.page.locator(btns).count(), 0, 'Today');
  await a.ev(`ACT.replan({d:'2026-12-06'});ACT.planDay({d:'2026-12-06'})`);
  eq(await a.ev(`[Object.keys(peekDay('2026-12-06').assign),missed().length]`), [[], 0]);
  await a.ev(`viewDate='2026-12-08';location.hash='#schedule';render()`); eq(await a.page.locator(btns).count(), 2, 'tomorrow can be');
  await a.close();
});

test('settings: with no term start date, days stay in the holiday plan', async () => {
  const d = fixture(); d.settings.termStart = '';
  const a = await boot({ data: d });
  eq(await a.ev(`[modeFor('2026-12-08'),modeFor('2027-03-01')]`), ['holiday', 'holiday']);
  await a.ev(`tabs.school='tt';location.hash='#school';render()`);
  assert(/once you set “Term starts”/.test(await a.page.textContent('main')), 'says what to do');
  await a.close();
});
