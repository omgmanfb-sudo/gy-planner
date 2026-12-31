// Tests for changing the timer's length, extra time after a study slot, and the places: sets, the list and the details.
const { test, boot, assert, eq, fixture } = require('./harness');
const NOW = '2026-12-07T09:00:00'; // inside Study A, 8:30 to 10:30
const go = async (a, h) => { await a.page.evaluate(h => { location.hash = h; }, h); await a.page.waitForTimeout(80); };
const skip = async (a, ms) => { await a.page.clock.fastForward(ms); await a.page.clock.runFor(1100); };
const MIN = 60e3;
const slot = async (o = {}) => { const a = await boot({ data: fixture(), now: NOW, ...o }); await a.page.click('.hero [data-act=focusBlock]'); await a.page.waitForTimeout(80); return a; };
const free = async k => { const a = await boot({ data: fixture(), now: NOW }); await go(a, 'focus'); await a.page.click(`[data-act=tab][data-k=${k}]`); await a.page.click('[data-act=tStart]'); return a; };
const log = a => a.ev('reachedLog().map(x=>x.k)');

test('timer length: 5 minutes more or less, on the timer and on Today, and the timetable stays', async () => {
  const a = await slot(); const before = await a.ev('dayBlocks(today())');
  eq(await a.page.textContent('#tends'), '10:30am');
  await a.page.click('[data-act=tAdd][data-n="5"]'); eq([await a.page.textContent('#tends'), await a.ev('S.logs.timer.len')], ['10:35am', 95]);
  eq(await a.ev('document.activeElement.dataset.n'), '5', 'focus stays on the button');
  await go(a, 'today'); await a.page.click('.hero [data-act=tAdd][data-n="-5"]'); await a.page.click('.hero [data-act=tAdd][data-n="-5"]');
  eq([await a.page.textContent('.hero #tends'), await a.ev('S.logs.timer.len')], ['10:25am', 85]);
  eq(await a.ev('dayBlocks(today())'), before); eq(a.errors, [], 'errors'); await a.close();
});

test('timer length: never under 10 minutes, and not past the time that is left', async () => {
  const a = await free('p25'); const less = '[data-act=tAdd][data-n="-5"]';
  for (let i = 0; i < 3; i++) await a.page.click(less);
  eq([await a.ev('S.logs.timer.len'), await a.page.isDisabled(less)], [10, true]);
  await a.page.click('[data-act=tAdd][data-n="5"]'); await a.page.click('[data-act=tAdd][data-n="5"]'); await skip(a, 14.9 * MIN);
  eq(await a.page.isDisabled(less), true, 'turns off by itself with 5 minutes left'); eq(a.errors, [], 'errors'); await a.close();
});

test('timer length: an exact end time, and why some times are refused', async () => {
  const a = await free('p50'); const wrong = '#endWrong';
  await a.page.click('#tclock'); eq(await a.page.inputValue('#mbox [name=end]'), '09:50');
  const set = async t => { await a.page.fill('#mbox [name=end]', t); await a.page.click('#mbox .btn.pri'); };
  await set('08:30'); assert(/has passed/.test(await a.page.textContent(wrong)), 'passed');
  await set('09:05'); assert(/at least 10 minutes/.test(await a.page.textContent(wrong)), 'too short');
  await set('11:15'); eq(await a.page.locator('#modal.on').count(), 0); eq(await a.page.textContent('#tends'), '11:15am');
  eq(await a.ev('Math.round(S.logs.timer.len)'), 135); await a.close();
  const b = await boot({ data: fixture(), now: '2026-12-07T23:30:00' }); await go(b, 'focus'); await b.page.click('[data-act=tab][data-k=p50]'); await b.page.click('[data-act=tStart]');
  eq(await b.ev(`endAt(S.logs.timer,'00:45')`), '', 'past midnight'); eq(await b.ev('Math.round(S.logs.timer.len)'), 75); await b.close();
});

test('timer length: Finished early lands at the new place and logs only the time studied', async () => {
  const a = await slot({ gl: true }); const to = await a.ev('S.logs.timer.trip.route[0]');
  eq(await a.page.locator('[data-act=tFinish]').count(), 0, 'not before 10 minutes');
  await skip(a, 40 * MIN); await a.page.click('[data-act=tFinish]');
  if (!(await a.ev('Space.failed'))) {
    eq(await a.page.textContent('#tphase'), 'Slowing down'); eq(await a.page.locator('[data-act=tAdd]').count(), 0);
    await skip(a, 11.5e3); eq(await a.page.textContent('#tphase'), 'You’ve arrived'); await skip(a, 3e3);
  }
  eq(await log(a), [to]); eq(await a.ev('S.logs.timer'), null);
  eq([await a.page.inputValue('#mbox [name=active]'), await a.page.inputValue('#mbox [name=end]')], ['40', '09:40']);
  eq(a.errors, [], 'errors'); await a.close();
});

test('timer length: finishing early while paused does not count the pause', async () => {
  const a = await slot(); await skip(a, 20 * MIN); await a.page.click('[data-act=tPause]'); await a.page.click('#mbox [data-act=modalClose]'); await skip(a, 30 * MIN);
  await a.page.click('[data-act=tFinish]'); await a.page.waitForTimeout(80);
  eq([await a.page.inputValue('#mbox [name=active]'), await a.page.inputValue('#mbox [name=end]')], ['20', '09:20']); await a.close();
});

test('extra time: a study slot lands, then counts on until you stop it, and all of it is logged', async () => {
  const a = await slot(); const to = await a.ev('S.logs.timer.trip.route[0]');
  await skip(a, 90 * MIN + 5e3); eq(await a.page.locator('#toast', { hasText: 'Your slot is over' }).count(), 1, 'said once');
  await skip(a, 12 * MIN); assert(/^\+12:0\d$/.test(await a.page.textContent('#tclock')), await a.page.textContent('#tclock'));
  eq(await a.page.textContent('#tphase'), 'Extra time'); assert((await a.page.textContent('.found')).includes(await a.ev(`placeTitle('${to}')`)), 'where you are');
  eq(await a.page.locator('#toast', { hasText: 'Your slot is over' }).count(), 0, 'not again');
  await go(a, 'today'); assert(/Extra time/.test(await a.page.textContent('.hero')), 'on Today too');
  await a.page.click('.hero [data-act=tStop]'); eq(await a.page.inputValue('#mbox [name=active]'), '102'); eq(await log(a), [to], 'one place');
  eq(a.errors, [], 'errors'); await a.close();
});

test('extra time: after more than 30 minutes it asks how much to log', async () => {
  for (const [k, mins, end] of [['plan', '90', '10:30'], ['now', '150', '11:30']]) {
    const a = await slot(); await skip(a, 150 * MIN); await a.page.click('[data-act=tStop]');
    eq(await a.page.locator('#mbox .choice').count(), 2); assert(await a.ev('!!S.logs.timer'), 'nothing is stopped yet');
    await a.page.click(`#mbox [data-k=${k}]`); await a.page.waitForTimeout(50);
    eq([await a.page.inputValue('#mbox [name=active]'), await a.page.inputValue('#mbox [name=end]')], [mins, end], k);
    eq(a.errors, [], 'errors'); await a.close();
  }
});

test('extra time: one tap logs the last slot and starts the next', async () => {
  const a = await slot(); await a.ev(`(()=>{const T=S.logs.timer;T.block='b0';T.len=20;save('logs')})()`); await skip(a, 30 * MIN);
  eq(await a.page.locator('[data-act=tNext]').count(), 1); await a.page.click('[data-act=tNext]'); await a.page.waitForTimeout(80);
  eq(await a.ev('[S.study.sessions.length,sitMins(S.study.sessions.at(-1)),S.logs.timer.block,S.logs.places.length]'), [1, 30, 'b2', 1]);
  eq(await a.page.locator('#modal.on').count(), 0); eq(a.errors, [], 'errors'); await a.close();
});

test('extra time: a slot forgotten overnight is logged on the day it began', async () => {
  const a = await boot({ data: fixture(), now: '2026-12-07T22:35:00' }); await a.page.click('.hero [data-act=focusBlock]'); await a.page.waitForTimeout(80);
  await skip(a, 9 * 60 * MIN); eq(await a.ev('today()'), '2026-12-08'); await a.page.click('[data-act=tStop]'); await a.page.click('#mbox [data-k=plan]'); await a.page.waitForTimeout(50);
  eq(await a.ev(`['date','start','end'].map(n=>$('#mbox [name='+n+']').value)`), ['2026-12-07', '22:35', '00:30']);
  await a.ev(`(()=>{closeModal();logQuietly({...sitFor(''),start:'22:35',end:'00:30',date:'2026-12-07'})})()`); eq(await a.ev('S.study.sessions.at(-1).date'), '2026-12-07', 'without the dialog too');
  eq(a.errors, [], 'errors'); await a.close();
});

test('timer length: a change is only for that session, and the next round is back to normal', async () => {
  const a = await free('p25'); await a.page.click('[data-act=tAdd][data-n="5"]'); await a.page.click('[data-act=tAdd][data-n="5"]');
  await skip(a, 35 * MIN); await a.page.click('#mbox [data-act=modalClose]'); eq(await a.ev('S.logs.timer.phase'), 'break');
  await skip(a, 5 * MIN); eq(await a.ev('[S.logs.timer.phase,S.logs.timer.len]'), ['focus', 25]); await a.close();
});

test('a timer with a break logs only its own length when Orbit was closed at the end', async () => {
  const a = await free('p25'); await skip(a, 3 * 60 * MIN);
  eq([await a.page.inputValue('#mbox [name=active]'), await a.page.inputValue('#mbox [name=end]')], ['25', '09:25']); await a.close();
});

test('places: each place is in one set, and the next one always comes from the three open sets', async () => {
  const a = await boot({ data: fixture(), now: NOW });
  eq(await a.ev(`(()=>{const ks=PLACE_SETS.flatMap(x=>x.ks);return [ks.length,new Set(ks).size,Object.keys(PLACES).filter(k=>!ks.includes(k)||!PLACES[k].what||!LOOKS[k])]})()`), [311, 311, []]);
  const r = await a.ev(`(()=>{let bad=0,most=0;for(let i=0;i<311;i++){const o=openSets().map(x=>x.id),t=newTrip();if(o.length&&!o.includes(PLACES[t.route[0]].set))bad++;S.logs.places.push({id:'t'+i,k:t.route[0],t:i+1});most=Math.max(most,PLACE_SETS.filter(x=>{const n=setCount(x);return n&&n<x.ks.length}).length)}return [bad,most]})()`.replace('S.logs.places.push', '(S.logs.places??=[]).push'));
  eq(r[0], 0); assert(r[1] <= 3, 'never more than three half-finished sets: ' + r[1]); await a.close();
});

test('places: the list, its filter, search and the details', async () => {
  const d = fixture(); d.logs.places = [{ id: 'a-0', k: 'mars', t: Date.parse('2026-12-06T10:00:00+08:00') }, { id: 'b-0', k: 'titan', t: Date.parse('2026-12-07T08:00:00+08:00') }];
  const a = await boot({ data: d, now: NOW }); await go(a, 'focus');
  eq(await a.page.locator('.pset').count(), 3); await a.page.click('a[href="#places"]'); await a.page.waitForTimeout(80);
  eq(await a.page.locator('.ptile').count(), 311); assert((await a.page.textContent('.top')).includes('2 of 311'), 'the count');
  await a.page.click('[data-g=places][data-k=new]'); eq(await a.page.locator('.pcard[open]').count(), 37); eq(await a.page.locator('.ptile').count(), 309); eq(await a.page.locator('.ptile[data-k=mars]').count(), 0);
  await a.page.click('[data-g=places][data-k=seen]'); eq(await a.page.locator('.ptile').count(), 2);
  await a.page.click('.ptile[data-k=mars]'); const m = await a.page.textContent('#mbox'); assert(m.includes(await a.ev('PLACES.mars.what')) && m.includes('6 December 2026'), m); await a.page.keyboard.press('Escape');
  await a.page.click('[data-g=places][data-k=all]'); eq(await a.page.locator('.pcard[open]').count(), 3, 'the filter leaves nothing open');
  await a.page.locator('.pcard:not([open]) summary').first().click(); await a.ev('render()'); eq(await a.page.locator('.pcard[open]').count(), 4, 'one you opened stays open'); await a.page.fill('#pfind', 'enceladus'); eq(await a.page.locator('.ptile').count(), 1);
  await a.page.click('.ptile'); const n = await a.page.textContent('#mbox'); assert(/Not explored yet/.test(n) && !n.includes(await a.ev('PLACES.enceladus.what')), 'its fact stays a surprise');
  eq(a.errors, [], 'errors'); await a.close();
});

test('places: finishing a set is celebrated once, when the session is logged', async () => {
  const d = fixture(); d.logs.places = ['jupiter', 'saturn', 'uranus', 'neptune'].map((k, i) => ({ id: 'g-' + i, k, t: i + 1 }));
  const a = await boot({ data: d, now: NOW });
  const add = () => a.ev(`(()=>{const w=winSnapshot();S.study.sessions.push({id:uid(),date:today(),subj:'chem',ch:1,kind:'lec',start:'08:00',end:'08:20'});const b=winsSince(w).big.filter(x=>x.type==='set');b.forEach(x=>giveWin(x.id));return b.map(x=>[x.title,x.say(x.to)])})()`);
  eq(await add(), [['Giant planets', '4 places explored']]); eq(await add(), []);
  await go(a, 'places'); eq(await a.page.locator('.gold').count(), 1); await a.close();
});
