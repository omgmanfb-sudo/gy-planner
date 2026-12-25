const { test, boot, assert, eq, fixture } = require('./harness');

const openStudy = a => a.ev(`tabs.study='chapters';location.hash='#study';render()`);

test('subjects: add one from Revision with a pasted chapter list, and it is planned and saved', async () => {
  const a = await boot({ data: fixture() });
  await openStudy(a);
  await a.page.click('.subjbar [data-act=subjNew]');
  await a.page.fill('#mbox [name=name]', 'H2 History');
  await a.page.fill('#mbox [name=code]', '9174');
  await a.page.fill('#mbox [name=chapters]', '1. Cold War\n\nCh 2: Decolonisation\n- 3D maps\n1965 and after\n');
  await a.page.click('#mbox .btn.pri');
  await a.page.waitForFunction(() => /Cold War/.test(document.querySelector('#main').innerHTML));
  const s = await a.ev(`S.study.subjects[4]`);
  eq([s.name, s.code, s.low], ['H2 History', '9174', false]);
  eq(s.chapters.map(c => c.n + ' ' + c.title), ['1 Cold War', '2 Decolonisation', '3 3D maps', '4 1965 and after'], 'numbering dropped, titles that start with a number kept');
  assert(!(await a.ev(`S.study.subjects.slice(0,4).map(x=>x.color)`)).includes(s.color), 'colour not used by another subject');
  eq(await a.ev(`queue().filter(i=>i.subj==='${s.id}').length`), 4, 'chapters are in the study queue');
  assert(await a.ev(`replanPreview(today(),7).ds.length&&(()=>{const p=replanPreview(today(),7);return Object.values(p.after).flat().some(x=>x.a?.subj==='${s.id}')})()`), 're-plan gives it study blocks');
  await a.page.reload();
  await a.page.waitForFunction(() => typeof window.__orbitEval === 'function');
  eq(await a.ev(`S.study.subjects.length`), 5, 'still there after reopening');
  eq(await a.ev(`validateBackup(JSON.parse(backupJSON()))`), '', 'backup with it is valid');
  eq(a.errors.length, 0, a.errors.join('|'));
  await a.close();
});

test('subjects: chapters already done, editing, same name refused', async () => {
  const a = await boot({ data: fixture() });
  await a.ev(`FORM.subjSave({name:'Geography',code:'',color:'#123456',low:'on',done:'ws',chapters:'Rivers\\nCities'})`);
  const id = await a.ev(`S.study.subjects[4].id`);
  eq(await a.ev(`chap('${id}',2).lec.s+chap('${id}',2).ws.s+subj('${id}').low`), 'donedonetrue');
  await a.ev(`FORM.subjSave({name:'geography ',color:'#000000'})`);
  eq(await a.ev(`S.study.subjects.length`), 5, 'a second Geography is refused');
  await openStudy(a);
  await a.page.click('.subjbar [data-v=all]');
  await a.page.click('[data-act=subjEdit][data-s=chem]');
  eq(await a.page.inputValue('#mbox [name=name]'), 'H2 Chemistry');
  await a.page.fill('#mbox [name=chapters]', 'Gases');
  await a.page.click('#mbox .btn.pri');
  eq(await a.ev(`S.study.subjects[0].chapters.map(c=>c.title+c.lec.s)`), ['Atomsdone', 'Bondingdone', 'Energeticstodo', 'Gasestodo'], 'existing chapters untouched');
  eq(a.errors.length, 0, a.errors.join('|'));
  await a.close();
});

test('subjects: a subject with no chapters is safe on every page, and removing it keeps its name on old records', async () => {
  const d = fixture(); d.settings.gpTargetMins = 45;
  const a = await boot({ data: d });
  await a.ev(`FORM.subjSave({name:'H1 Art',color:'#123456'})`);
  const id = await a.ev(`S.study.subjects[4].id`);
  await a.ev(`S.study.sessions.push({id:'x1',date:today(),subj:'${id}',ch:null,kind:'lec',start:'09:00',end:'10:00'});save('study')`);
  const pages = `(()=>{const sub={study:['chapters','left','time','papers','errors'],school:['week','hw','tt','dates']};let h='';for(const p of navShown().map(n=>n[0]).concat(['more']))for(const t of sub[p]||[null]){location.hash='#'+p;if(t)tabs[p]=t;render();h+=document.querySelector('#main').innerHTML}openLog({subj:'${id}'});return /NaN|undefined/.test(h)})()`;
  eq(await a.ev(pages), false, 'no broken numbers');
  await a.ev(`closeModal();ACT.subjDelAsk({s:'${id}'});ACT.subjDel({s:'${id}'})`);
  eq(await a.ev(`S.study.subjects.length+' '+sitWhat(S.study.sessions[0])`), '4 Art (removed chapter) lectures');
  eq(await a.ev(pages), false, 'pages still fine after removing');
  eq(a.errors.length, 0, a.errors.join('|'));
  await a.close();
});

test('subjects: a brand-new Orbit can start by adding a subject, on a phone', async () => {
  const a = await boot({ data: {} });
  await a.page.setViewportSize({ width: 375, height: 812 });
  await a.ev(`openLog({});closeModal()`);
  await a.page.click('#main [data-act=subjNew]');
  assert(await a.ev(`document.querySelector('#mbox').scrollWidth<=375`), 'dialog fits the screen');
  await a.page.fill('#mbox [name=name]', 'Physics');
  await a.page.click('#mbox .btn.pri');
  await a.page.waitForFunction(() => location.hash === '#study');
  assert(/No chapters yet/.test(await a.page.textContent('#main')), 'says what to do next');
  assert(await a.ev(`document.documentElement.scrollWidth<=376`), 'page fits the screen');
  eq(a.errors.length, 0, a.errors.join('|'));
  await a.close();
});
