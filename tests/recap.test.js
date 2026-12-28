// Tests for recap dates: set when a chapter is finished, never just by looking at a page.
const { test, boot, assert, eq, fixture } = require('./harness');

test('recap: opening Leftovers saves nothing', async () => {
  const a = await boot({ data: fixture() });
  const u = await a.ev(`S.study._u`);
  await a.ev(`tabs.study='left';location.hash='#study';render()`);
  assert(/Recap due/.test(await a.page.textContent('main')), 'card shows chapters without a date too');
  eq(await a.ev(`[S.study._u,S.study.recap||null,JSON.parse(localStorage.getItem('gyplanner:study')).recap||null]`), [u, null, null]);
  await a.close();
});

test('recap: a chapter just finished comes back in a week, and dates already set stay', async () => {
  const d = fixture(); d.study.recap = { 'chem:1': { first: '2026-11-20', done: [] }, 'phys:1': { first: '2026-11-21', done: ['2026-11-28'] } };
  const a = await boot({ data: d });
  await a.ev(`FORM.logSave({subj:'chem',ch:'2',kind:'ws',date:'2026-12-07',start:'08:00',end:'09:00',complete:'on'})`);
  eq(await a.ev(`S.study.recap`), { ...d.study.recap, 'chem:2': { first: '2026-12-07', done: [] } });
  eq(await a.ev(`recapList().find(x=>x.k==='chem:2').due`), '2026-12-14');
  await a.close();
});

test('recap: a first recap logged for a chapter with no date yet is counted', async () => {
  const a = await boot({ data: fixture() });
  await a.ev(`FORM.logSave({subj:'chem',ch:'1',kind:'recap',date:'2026-12-07',start:'08:00',end:'08:30'})`);
  eq(await a.ev(`S.study.recap['chem:1'].done`), ['2026-12-07']);
  await a.close();
});
