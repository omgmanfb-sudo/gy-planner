const { test, boot, assert, eq, fixture } = require('./harness');
const P = (id, subj, ch, date, score, marks, extra = {}) => Object.assign({ id, subj, ch, date, title: 'TYS ' + id, type: 'topical', score, marks }, extra);

test('academic: chapter evidence weights recent papers more and flags small samples', async () => {
  const d = fixture();
  d.study.papers = [P('p1', 'chem', 1, '2026-10-01', 9, 10), P('p2', 'chem', 1, '2026-12-05', 4, 10)];
  const a = await boot({ data: d });
  const ev = await a.ev(`chapterEvidence('chem',1)`);
  eq(ev.n, 2, 'two papers');
  // weights 0.3 (old, 90%) and 1 (recent, 40%) → 51.5%
  assert(Math.abs(ev.pct - 51.54) < 0.1, 'recency-weighted pct: ' + ev.pct);
  const lab = await a.ev(`evidenceLabel(chapterEvidence('chem',1)).t`);
  assert(/small sample/.test(lab), 'small sample flagged: ' + lab);
  eq(await a.ev(`chapterEvidence('chem',2).pct`), null, 'no evidence is null, not zero');
  await a.close();
});

test('academic: weak evidence (2+ papers under 55%) lifts the chapter in the planner with a reason', async () => {
  const d = fixture();
  d.study.subjects[0].chapters[0].tys = { s: 'todo' };
  d.study.papers = [P('p1', 'chem', 1, '2026-12-01', 3, 10), P('p2', 'chem', 1, '2026-12-04', 4, 10)];
  const a = await boot({ data: d });
  const it = await a.ev(`queue().find(i=>i.subj==='chem'&&+i.ch===1)`);
  assert(it && /recent papers 3\d%/.test(it.why), 'why mentions papers: ' + (it && it.why));
  await a.close();
});

test('academic: a mistake is corrected only by a correct re-test on a later day', async () => {
  const d = fixture();
  d.study.errors = [
    { id: 'e1', date: '2026-12-07', subj: 'chem', ch: '1', topic: 'Q1', mistake: 'm', stage: 0, next: '2026-12-07', done: false },
    { id: 'e2', date: '2026-12-05', subj: 'chem', ch: '1', topic: 'Q2', mistake: 'm', stage: 0, next: '2026-12-06', done: false },
  ];
  const a = await boot({ data: d });
  await a.ev(`ACT.errRes({id:'e1',v:'1'});ACT.errRes({id:'e2',v:'1'})`);
  eq(await a.ev(`errState(S.study.errors.find(e=>e.id==='e1'))`), 'open', 'same-day correct stays open');
  eq(await a.ev(`errState(S.study.errors.find(e=>e.id==='e2'))`), 'corrected', 'later-day correct is corrected');
  eq(await a.ev(`S.study.errors.find(e=>e.id==='e2').tries.length`), 1, 'try recorded');
  await a.ev(`ACT.errRes({id:'e2',v:'0'})`);
  eq(await a.ev(`errState(S.study.errors.find(e=>e.id==='e2'))`), 'open', 'wrong again reopens');
  await a.close();
});

test('academic: logging a mistake from a paper links it, and the paper shows the count', async () => {
  const d = fixture();
  d.study.papers = [P('p1', 'phys', 1, '2026-12-05', 20, 40)];
  const a = await boot({ data: d });
  await a.ev(`ACT.errNew({p:'p1'})`);
  const sel = await a.page.$eval('[data-form=errAdd] select[name=paper]', s => s.value);
  eq(sel, 'p1', 'paper preselected');
  await a.ev(`FORM.errAdd({subj:'phys',ch:'1',paper:'p1',topic:'P1 Q3',mistake:'sign',skill:'careless',follow:'redo'})`);
  const e = await a.ev(`S.study.errors[0]`);
  eq(e.paper, 'p1'); eq(e.skill, 'careless'); eq(e.corrected, false);
  const card = await a.ev(`paperCard(S.study.papers[0])`);
  assert(/1 mistake logged · 1 unresolved/.test(card), 'paper card shows count');
  eq(await a.ev(`chapterEvidence('phys',1).open`), 1, 'chapter sees open mistake');
  await a.close();
});

test('academic: recall checks are dated and can be unticked', async () => {
  const a = await boot({ data: fixture() });
  await a.ev(`CHG.recall({checked:true,dataset:{s:'math',n:'1',k:'explain'}})`);
  eq(await a.ev(`chap('math',1).recall.explain`), '2026-12-07');
  eq(await a.ev(`chapterEvidence('math',1).recall`), 1);
  await a.ev(`CHG.recall({checked:false,dataset:{s:'math',n:'1',k:'explain'}})`);
  eq(await a.ev(`chapterEvidence('math',1).recall`), 0);
  await a.close();
});

test('academic: Insights, chapter panel and mistakes render without errors', async () => {
  const d = fixture();
  d.study.subjects[1].chapters[0].conf = 5;
  d.study.papers = [P('p1', 'phys', 1, '2026-12-01', 10, 40), P('p2', 'phys', 1, '2026-12-03', 12, 40, { taken: 60, allowed: 50 })];
  d.study.errors = [{ id: 'e1', date: '2026-12-01', subj: 'phys', ch: '1', topic: 'Q', mistake: 'm', skill: 'concept', stage: 0, next: '2026-12-02', done: false }];
  const a = await boot({ data: d });
  await a.ev(`location.hash='#study';tabs.study='time';render()`);
  await a.page.waitForSelector('.hcell');
  const txt = await a.page.textContent('main');
  assert(/Topic heatmap/.test(txt) && /Best next actions/.test(txt), 'insights content');
  assert(/rate it 5\/5 but papers say 28%/.test(txt), 'confidence vs evidence gap: ' + txt.slice(0, 0));
  assert(!/predicted grade/i.test(txt), 'no grade prediction');
  await a.page.click('.hcell[data-s=phys][data-n="1"]');
  await a.page.waitForSelector('[data-ch=recall]');
  await a.ev(`closeModal();tabs.study='chapters';render()`);
  assert(await a.page.$('[data-act=chPanel][data-s=chem][data-n="1"]'), 'evidence button on chapters');
  await a.ev(`tabs.study='errors';render()`);
  const t2 = await a.page.textContent('main');
  assert(/What kind of mistakes/.test(t2) && /Concept gap/.test(t2), 'skill breakdown');
  eq(a.errors.length, 0, 'no page errors: ' + a.errors.join('|'));
  await a.close();
});
