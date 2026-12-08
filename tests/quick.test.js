const { test, boot, assert, eq, fixture } = require('./harness');

test('quick add: every kind opens, and event/paper/homework save correctly', async () => {
  const a = await boot({ data: fixture() });
  for (const k of ['todo', 'hw', 'test', 'event', 'mistake', 'paper', 'left']) {
    await a.ev(`ACT.quickAdd();ACT.qaPick({k:'${k}'})`);
    assert(await a.page.$('#qabody form'), 'form for ' + k);
  }
  await a.ev(`FORM.qaEv({title:'Dentist',date:'2026-12-08',start:'09:00',end:'10:00',effect:'block'})`);
  const bl = await a.ev(`dayBlocks('2026-12-08').map(b=>b.id+'@'+b.start+'-'+b.end)`);
  assert(bl.some(x => x.startsWith('ev')) && bl.includes('b2@08:30-09:00'), 'event takes over its time: ' + bl.join(' '));
  await a.ev(`FORM.qaPaper({title:'Topical kinematics',subj:'phys',type:'topical',ch:'1',score:'30',marks:'40',date:'2026-12-07'})`);
  eq(await a.ev(`Math.round(chapterEvidence('phys',1).pct)`), 75, 'paper score feeds evidence');
  await a.ev(`FORM.qaPaper({title:'Bad',subj:'phys',score:'50',marks:'40'})`);
  eq(await a.ev(`S.study.papers.length`), 1, 'score above total rejected');
  await a.ev(`FORM.hwAdd({kind:'hw',title:'Tut 6',subj:'math',due:'2026-12-09',est:'45'})`);
  eq(await a.ev(`queue().filter(i=>i.kind==='hw').length`), 1, 'homework from quick add is queued');
  eq(a.errors.length, 0, a.errors.join('|'));
  await a.close();
});

test('today: at-a-glance strip lists what needs attention and links to it', async () => {
  const d = fixture(); d.settings.termStart = '2026-12-01';
  d.study.hw = [{ id: 'h1', kind: 'hw', subj: 'math', title: 'Tut', due: '2026-12-08', est: 30, spent: 0, status: 'todo' }];
  d.study.errors = [{ id: 'e1', date: '2026-12-01', subj: 'chem', ch: '1', topic: 'Q', mistake: 'm', stage: 0, next: '2026-12-06', done: false }];
  const a = await boot({ data: d });
  const txt = await a.page.textContent('.glance');
  assert(/1 homework due by tomorrow/.test(txt) && /1 mistake re-test/.test(txt), 'glance: ' + txt);
  await a.page.click('.glance a[data-k=errors]');
  eq(await a.ev(`route()+'/'+tabs.study`), 'study/errors', 'chip opens mistakes');
  await a.close();
});

test('accessibility: form controls are named, dialog semantics and focus return', async () => {
  const a = await boot({ data: fixture() });
  for (const p of ['today', 'schedule', 'study', 'school', 'settings', 'gp', 'driving']) {
    await a.ev(`location.hash='#${p}';render()`);
    const unnamed = await a.page.$$eval('#main input:not([type=hidden]),#main select,#main textarea', els => els.filter(e => !e.getAttribute('aria-label') && !e.closest('label') && !(e.id && document.querySelector(`label[for="${e.id}"]`))).map(e => e.outerHTML.slice(0, 80)));
    eq(unnamed.length, 0, p + ' unnamed: ' + unnamed.join(' | '));
  }
  await a.ev(`location.hash='#today';render()`);
  await a.page.focus('#fab'); await a.page.click('#fab');
  eq(await a.page.getAttribute('#mbox', 'role'), 'dialog');
  eq(await a.page.getAttribute('#mbox', 'aria-modal'), 'true');
  await a.page.keyboard.press('Escape');
  eq(await a.ev(`document.activeElement.id`), 'fab', 'focus returns to the button that opened it');
  await a.close();
});

test('performance: every page renders under 250 ms with a heavy year of data', async () => {
  const d = fixture(); const S4 = ['chem', 'phys', 'math', 'econ'];
  for (let i = 0; i < 600; i++) d.study.sessions.push({ id: 's' + i, date: `2026-${10 + (i % 3)}-${String(1 + i % 28).padStart(2, '0')}`, subj: S4[i % 4], ch: 1 + i % 2, kind: ['lec', 'ws', 'tys'][i % 3], start: '09:00', end: '10:00' });
  for (let i = 0; i < 200; i++) d.study.papers.push({ id: 'p' + i, subj: S4[i % 4], ch: 1 + i % 2, date: `2026-11-${String(1 + i % 28).padStart(2, '0')}`, title: 'P' + i, type: 'topical', score: i % 40, marks: 40 });
  for (let i = 0; i < 300; i++) d.study.errors.push({ id: 'e' + i, date: '2026-11-20', subj: 'chem', ch: '1', topic: 'Q' + i, mistake: 'm', stage: 0, next: '2026-12-05', done: false });
  for (let i = 0; i < 200; i++) { const x = new Date(Date.UTC(2026, 6, 1 + i)).toISOString().slice(0, 10); d.sched.days[x] = { assign: { b2: { key: 'chem:3:lec', label: 'x', subj: 'chem' } }, ticks: { b2: i % 2 === 0 } }; }
  const a = await boot({ data: d });
  const times = await a.ev(`(()=>{const o={};for(const[p,t]of [['today'],['schedule'],['study','chapters'],['study','left'],['study','time'],['study','papers'],['study','errors'],['school','week'],['review'],['focus']]){location.hash='#'+p;if(t)tabs[p]=t;const s=performance.now();render();o[p+(t?'/'+t:'')]=Math.round(performance.now()-s)}return o})()`);
  const slow = Object.entries(times).filter(([, v]) => v > 250);
  eq(slow.length, 0, 'slow pages: ' + JSON.stringify(times));
  eq(a.errors.length, 0, a.errors.join('|'));
  await a.close();
});
