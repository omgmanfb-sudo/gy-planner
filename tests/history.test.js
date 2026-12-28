// Tests for Undo and history: a copy Orbit promised to keep is really there, and is offered in Settings.
const { test, boot, assert, eq, fixture } = require('./harness');
const conf = (a, n, v) => a.ev(`CHG.chConf({dataset:{s:'chem',n:${n}},value:'${v}'})`);

test('history: restoring an older version keeps the one you had, even minutes after your last edit', async () => {
  const a = await boot({ data: fixture() });
  await conf(a, 1, 2); await a.page.clock.runFor(31 * 60000);
  await conf(a, 1, 3); await a.page.clock.runFor(31 * 60000);
  await conf(a, 1, 5); await a.page.clock.runFor(5 * 60000);
  await a.ev(`location.hash='#settings';render()`);
  const opts = await a.page.locator('#h-study option').count();
  const old = await a.ev(`histGet().study[0].t`);
  await a.page.selectOption('#h-study', String(old));
  await a.page.click('[data-act=histRestore][data-s=study]'); await a.page.click('#mbox [data-act=histDo]');
  eq(await a.ev(`chap('chem',1).conf`), 2, 'older version is back');
  const shown = await a.page.locator('#h-study option').evaluateAll(xs => xs.map(x => x.value));
  assert(shown.length >= opts, 'copies are still offered');
  const had = await a.ev(`histGet().study.filter(x=>${JSON.stringify(shown)}.includes(String(x.t))).some(x=>JSON.parse(x.j).subjects[0].chapters[0].conf===5)`);
  eq(had, true, 'the version from before restoring is in the list');
  await conf(a, 2, 1);
  eq(await a.ev(`histGet().study.some(x=>JSON.parse(x.j).subjects[0].chapters[0].conf===5)`), true, 'the next edit does not write over it');
  eq(a.errors, []); await a.close();
});

test('history: a deleted paper, mistake or sitting added minutes ago is in a copy', async () => {
  const a = await boot({ data: fixture() });
  await conf(a, 1, 2); await conf(a, 1, 3);
  await a.ev(`FORM.paperAdd({type:'topical',subj:'chem',title:'New paper',date:'2026-12-07'})`);
  await a.ev(`ACT.paperDel({id:S.study.papers[0].id})`);
  await a.ev(`S.study.errors.push({id:'e1',subj:'chem',topic:'New mistake'});save('study');ACT.errDel({id:'e1'})`);
  await a.ev(`S.study.sessions.push({id:'s1',date:'2026-12-07',subj:'chem',ch:1,kind:'lec',start:'08:00',end:'09:00',note:'New sitting'});save('study');ACT.logDel({id:'s1'})`);
  await conf(a, 1, 4);
  for (const x of ['New paper', 'New mistake', 'New sitting'])
    eq(await a.ev(`histGet().study.some(c=>c.j.includes('${x}'))`), true, x + ' is in a copy');
  eq(await a.ev(`new Set(histGet().study.map(x=>x.t)).size===histGet().study.length`), true, 'each copy has its own time');
  eq(a.errors, []); await a.close();
});

test('history: after choosing the other device’s version, this device’s own is offered', async () => {
  const a = await boot({ data: fixture() });
  await a.ev(`S.misc.todos.push({id:'m',text:'Mine',done:false});save('misc',1)`);
  await a.ev(`storeConflict('misc',JSON.stringify({...S.misc,todos:[{id:'t',text:'Theirs',done:false}]}),S.misc._u+5000);resolveConflict('misc','theirs')`);
  await a.ev(`location.hash='#settings';render()`);
  const shown = await a.page.locator('#h-misc option').evaluateAll(xs => xs.map(x => x.value));
  eq(await a.ev(`histGet().misc.filter(x=>${JSON.stringify(shown)}.includes(String(x.t))).some(x=>x.j.includes('Mine'))`), true);
  await a.close();
});
