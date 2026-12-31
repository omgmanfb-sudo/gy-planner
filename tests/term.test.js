const { test, boot, assert, eq, fixture } = require('./harness');
// Clock: Mon 7 Dec 2026, 09:00. Fixture study blocks: b2 08:30–10:30, b4 11:00–13:00, b6 14:00–15:30, b7 22:30–00:30.
const termData = () => { const d = fixture(); d.settings.termStart = '2026-12-01'; d.sched.term = { weekly: [
  { id: 'L1', day: 1, start: '08:00', end: '13:30', title: 'School', subj: '', kind: 'lesson', weeks: 'all' },
  { id: 'C1', day: 1, start: '14:00', end: '15:00', title: 'Floorball', kind: 'cca', weeks: 'all', hol: true },
  { id: 'L2', day: 2, start: '09:00', end: '10:00', title: 'Chem A', subj: 'chem', kind: 'lesson', weeks: 'A' },
], changes: [], breaks: [] }; return d; };

test('term: lessons and CCA take over study time and reduce capacity', async () => {
  const a = await boot({ data: termData() });
  const bl = await a.ev(`dayBlocks('2026-12-14').map(b=>b.id+'@'+b.start+'-'+b.end+':'+b.kind)`);
  assert(bl.includes('ttL1@08:00-13:30:school'), 'lesson block: ' + bl.join(' '));
  assert(!bl.some(x => /^b2@|^b4@/.test(x)), 'morning study blocks skipped');
  assert(bl.includes('b6@15:00-15:30:study'), 'afternoon block trimmed after CCA: ' + bl.join(' '));
  eq(await a.ev(`capacity('2026-12-14').total`), 150, 'only 30 + 120 min left');
  await a.close();
});

test('term: breaks, no-school days, cancellations and A/B weeks', async () => {
  const d = termData();
  d.sched.term.breaks = [{ id: 'k1', from: '2026-12-20', to: '2026-12-31', title: 'Year-end' }];
  d.sched.term.changes = [{ id: 'x1', date: '2026-12-14', type: 'noschool' }, { id: 'x2', date: '2026-12-15', type: 'extra', start: '16:00', end: '17:00', title: 'Remedial' }];
  d.sched.term.weekA = '2026-12-08';
  const a = await boot({ data: d });
  eq(await a.ev(`modeFor('2026-12-21')`), 'holiday', 'break uses holiday template');
  eq(await a.ev(`commitmentsOn('2026-12-21').map(c=>c.tt).join()`), 'C1', 'only the holiday CCA in a break');
  eq(await a.ev(`commitmentsOn('2026-12-14').map(c=>c.tt).join()`), 'C1', 'no-school day drops lessons, keeps CCA');
  eq(await a.ev(`commitmentsOn('2026-12-08').map(c=>c.tt).join()`), 'L2', 'week A lesson on 8 Dec');
  eq(await a.ev(`commitmentsOn('2026-12-15').map(c=>c.tt).join()`), 'x2', 'week B: no Chem A, extra lesson shows');
  await a.close();
});

test('term: homework joins the queue by due date and is planned before it is due', async () => {
  const d = termData();
  d.study.hw = [{ id: 'h1', kind: 'hw', subj: 'math', title: 'Tut 5', due: '2026-12-08', est: 60, spent: 0, status: 'todo' },
                { id: 'h2', kind: 'hw', subj: 'phys', title: 'Essay', due: '2026-12-20', est: 30, spent: 0, status: 'todo' }];
  const a = await boot({ data: d });
  const q = await a.ev(`queue().map(i=>i.key+'|'+i.why)`);
  assert(q[0].startsWith('hw:h1|due tomorrow'), 'due tomorrow first: ' + q.slice(0, 3).join(' ; '));
  await a.ev(`planDay(today(),true)`);
  const as = await a.ev(`Object.values(S.sched.days[today()].assign).map(x=>x.key)`);
  assert(as.includes('hw:h1'), 'homework placed today: ' + as.join(','));
  await a.close();
});

test('term: ticking a homework block records time, finishing it removes it from planning', async () => {
  const d = termData();
  d.study.hw = [{ id: 'h1', kind: 'hw', subj: 'math', title: 'Tut 5', due: '2026-12-10', est: 60, spent: 0, status: 'todo' }];
  d.sched.days['2026-12-09'] = { assign: { b2: { key: 'hw:h1', label: 'Tut 5', subj: 'math' } }, ticks: {} };
  const a = await boot({ data: d });
  await a.ev(`ACT.tick({d:'2026-12-09',b:'b2'},{checked:true})`);
  eq(await a.ev(`S.study.hw[0].spent`), 120); eq(await a.ev(`S.study.hw[0].status`), 'doing');
  assert(await a.page.$('[data-act=hwSet][data-v=done]'), 'asks whether finished');
  await a.ev(`ACT.hwSet({id:'h1',v:'done'})`);
  assert(!(await a.ev(`queue().some(i=>i.key==='hw:h1')`)), 'done homework leaves the queue');
  await a.close();
});

test('term: a test lifts its subject like an exam; risk warns when homework will not fit', async () => {
  const d = termData();
  d.study.hw = [{ id: 't1', kind: 'test', subj: 'econ', title: 'Econ test', due: '2026-12-09', status: 'todo' },
                { id: 'h1', kind: 'hw', subj: 'math', title: 'Huge project', due: '2026-12-08', est: 2000, spent: 0, status: 'todo' }];
  const a = await boot({ data: d });
  const why = await a.ev(`queue().find(i=>i.subj==='econ'&&i.kind!=='hw').why`);
  assert(/exam in 2 days/.test(why), 'test treated like exam: ' + why);
  eq(await a.ev(`hwRisk().map(x=>x.h.id).join()`), 'h1', 'oversized homework flagged');
  await a.close();
});

test('term: School pages and Today card render without errors; backup keeps term data', async () => {
  const d = termData();
  d.study.hw = [{ id: 'h1', kind: 'hw', subj: 'math', title: 'Tut 5', due: '2026-12-08', est: 60, spent: 0, status: 'todo' }];
  const a = await boot({ data: d });
  for (const k of ['week', 'hw', 'tt', 'dates']) { await a.ev(`location.hash='#school';tabs.school='${k}';render()`); await a.page.waitForTimeout(50); }
  const txt = await a.ev(`tabs.school='week';render();document.querySelector('main').textContent`);
  assert(/Free study time this week/.test(txt) && /Tut 5/.test(txt), 'week view');
  await a.ev(`location.hash='#today';render()`); await a.page.waitForTimeout(50);
  assert(/Tut 5/.test(await a.page.textContent('main')), 'Today shows homework due soon');
  await a.ev(`FORM.ttAdd({day:['3','4'],start:'07:30',end:'08:00',kind:'travel',title:'Bus'})`);
  eq(await a.ev(`S.sched.term.weekly.filter(w=>w.kind==='travel').length`), 2, 'multi-day add');
  const r = await a.ev(`validateBackup(JSON.parse(backupJSON()))`);
  assert(!r, 'backup valid: ' + r);
  eq(a.errors.length, 0, 'no page errors: ' + a.errors.join('|'));
  await a.close();
});

test('term: deleting a chapter and removing a term change each do their own job', async () => {
  const d = termData();
  d.sched.term.changes = [{ id: 'x1', date: '2026-12-14', type: 'noschool' }];
  const a = await boot({ data: d });
  const before = await a.ev(`S.study.subjects[0].chapters.length`);
  await a.ev(`ACT.chDel({s:S.study.subjects[0].id,n:'1'})`);
  eq(await a.ev(`S.study.subjects[0].chapters.length`), before - 1, 'chapter removed');
  eq(await a.ev(`S.sched.term.changes.length`), 1, 'term changes untouched');
  await a.ev(`ACT.termChangeDel({id:'x1'})`);
  eq(await a.ev(`S.sched.term.changes.length`), 0, 'term change removed');
  eq(await a.ev(`S.study.subjects[0].chapters.length`), before - 1, 'chapters untouched');
  await a.close();
});

test('term: ticking three days for one lesson adds it on all three', async () => {
  const a = await boot({ data: fixture() });
  await a.ev(`tabs.school='tt';location.hash='#school';render()`);
  const f = 'form[data-form=ttAdd] ';
  const add = async (title, days) => {
    for (const d of days) await a.page.check(f + `[name=day][value="${d}"]`);
    await a.page.fill(f + '[name=title]', title); await a.page.fill(f + '[name=start]', '08:00'); await a.page.fill(f + '[name=end]', '09:00');
    await a.page.click(f + 'button.pri');
  };
  await add('Chem', [1, 3, 5]); await add('Bio', [2]);
  eq(await a.ev(`termCfg().weekly.map(w=>w.title+w.day)`), ['Chem1', 'Chem3', 'Chem5', 'Bio2']);
  eq(a.errors, []); await a.close();
});

const hwData = () => {
  const d = fixture();
  d.study.hw = [{ id: 'h1', kind: 'hw', subj: 'math', ch: '2', title: 'Tut 5', due: '2026-12-10', est: 200, spent: 0, status: 'todo' }];
  d.sched.days['2026-12-07'] = { assign: { b2: { key: 'hw:h1', label: 'Math Homework — Tut 5', subj: 'math' } }, ticks: {} };
  return d;
};
const hw = a => a.ev(`[S.study.hw[0].spent,S.study.hw[0].status]`);

test('homework: its timer logs under its own subject and adds to its own time, once', async () => {
  const a = await boot({ data: hwData() });
  await a.page.click('.hero [data-act=focusBlock]'); await a.page.clock.runFor(40 * 60000);
  await a.page.click('[data-act=tFinish]');
  eq(await a.page.inputValue('#mbox [name=subj]'), 'math'); eq(await a.page.inputValue('#mbox [name=kind]'), 'hw'); eq(await a.page.inputValue('#mbox [name=ch]'), '2');
  await a.page.click('#mbox button.pri');
  eq(await hw(a), [40, 'doing']);
  eq(await a.ev(`S.study.sessions.map(x=>[x.subj,x.ch,x.kind,x.hw,sitWhat(x)])`), [['math', 2, 'hw', 'h1', 'Mathematics Ch 2 homework']]);
  eq(await a.ev(`chap('math',2).ws.s`), 'todo', 'the chapter’s own worksheet is untouched');
  // Mark done asks whether it is finished, and does not add the slot's two hours on top
  await a.ev(`ACT.tick({d:'2026-12-07',b:'b2'},{checked:true})`);
  assert(await a.page.$('#mbox [data-act=hwSet][data-v=done]'), 'asks whether finished');
  eq(await hw(a), [40, 'doing']);
  await a.ev(`closeModal();ACT.tick({d:'2026-12-07',b:'b2'},{checked:false})`); eq(await hw(a), [40, 'doing'], 'unticking takes nothing back');
  // editing and deleting the sitting move the homework's time with it
  await a.ev(`ACT.sesEdit({id:S.study.sessions[0].id})`); await a.page.fill('#mbox [name=active]', '25'); await a.page.click('#mbox button.pri');
  eq(await hw(a), [25, 'doing']);
  await a.ev(`ACT.logDel({id:S.study.sessions[0].id})`); eq(await hw(a), [0, 'doing']);
  eq(a.errors, []); await a.close();
});

test('homework: the queue’s Log button fills in the homework, and can finish it', async () => {
  const a = await boot({ data: hwData() });
  await a.ev(`tabs.study='left';location.hash='#study';render()`);
  await a.page.click('[data-act=logFor][data-key="hw:h1"]');
  eq(await a.page.inputValue('#mbox [name=subj]'), 'math');
  await a.page.fill('#mbox [name=start]', '07:00'); await a.page.fill('#mbox [name=end]', '07:50'); await a.page.check('#mbox [name=complete]');
  await a.page.click('#mbox button.pri');
  eq(await hw(a), [50, 'done']);
  eq(await a.ev(`queue().some(i=>i.key==='hw:h1')`), false);
  await a.close();
});

test('homework: ticking a slot with no sitting adds its time, and unticking takes the same back', async () => {
  const a = await boot({ data: hwData() });
  await a.ev(`ACT.tick({d:'2026-12-07',b:'b2'},{checked:true})`); eq(await hw(a), [120, 'doing']);
  await a.ev(`ACT.tick({d:'2026-12-07',b:'b2'},{checked:false})`); eq(await hw(a), [0, 'doing']);
  await a.close();
});

test('homework: a slot with a short sitting adds only the time the sitting left out', async () => {
  const d = hwData();
  d.study.hw[0].spent = 10; d.study.hw[0].status = 'doing';
  d.study.sessions = [{ id: 's1', date: '2026-12-07', subj: 'math', ch: 2, kind: 'hw', hw: 'h1', start: '08:30', end: '08:40' }];
  const a = await boot({ data: d, now: '2026-12-07T10:35:00' });
  await a.ev(`ACT.tick({d:'2026-12-07',b:'b2'},{checked:true})`); eq(await hw(a), [120, 'doing']);
  await a.ev(`ACT.tick({d:'2026-12-07',b:'b2'},{checked:false})`); eq(await hw(a), [10, 'doing']);
  await a.close();
});
