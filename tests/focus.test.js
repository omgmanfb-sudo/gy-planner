// Tests for the running focus timer: how it shows on Today, and that it is never lost by a second tap.
const { test, boot, assert, eq, fixture } = require('./harness');
const NOW = '2026-12-07T09:00:00'; // inside Study A, 8:30 to 10:30
const hero = a => a.page.textContent('.hero');
const clock = a => a.page.textContent('.hero .dial .mid b');
const go = async (a, h) => { await a.page.evaluate(h => { location.hash = h; }, h); await a.page.waitForTimeout(80); };
async function started() {
  const a = await boot({ data: fixture(), now: NOW });
  await a.page.click('.hero [data-act=focusBlock]'); await a.page.waitForTimeout(80);
  eq(await a.ev('location.hash'), '#focus', 'Start focus opens the timer');
  await go(a, 'today');
  return a;
}

test('focus on Today: Start focus turns the top card into the running timer', async () => {
  const a = await started();
  assert(/In focus/.test(await hero(a)), 'says In focus');
  eq(await a.page.locator('.hero [data-act=focusBlock]').count(), 0, 'Start focus is gone');
  assert(/^1:(30:00|29:5\d)$/.test(await clock(a)), 'time left: ' + await clock(a));
  await a.page.clock.runFor(10000);
  assert(/^1:29:(50|4\d)$/.test(await clock(a)), 'ticks each second: ' + await clock(a));
  eq(await a.page.locator('.blk.now .infocus').textContent(), 'In focus', 'its row says so too');
  eq(await a.page.locator('.infocus').count(), 1, 'only that row');
  await a.page.click('.hero a[href="#focus"]'); await a.page.waitForTimeout(80);
  assert(/^1:29:/.test(await a.page.textContent('#tclock')), 'same clock on the Focus page');
  eq(a.errors, [], 'errors'); await a.close();
});

test('focus on Today: pause, resume, stop and log', async () => {
  const a = await started();
  await a.page.clock.runFor(60000);
  await a.page.click('.hero [data-act=tPause]'); await a.page.click('#mbox [data-act=modalClose]');
  assert(/Paused/.test(await hero(a)), 'Paused');
  await a.page.clock.runFor(30000);
  assert(/^1:28:(29|30|2\d)$/.test(await clock(a)), 'the countdown keeps going: ' + await clock(a));
  await a.page.click('.hero [data-act=tResume]');
  assert(/In focus/.test(await hero(a)), 'In focus again');
  await a.page.clock.runFor(5 * 60000);
  await a.page.click('.hero [data-act=tStop]'); await a.page.waitForTimeout(80);
  eq(await a.page.inputValue('#mbox [name=active]'), '6', 'logs the focused minutes only');
  eq(await a.ev('S.logs.timer'), null, 'timer cleared');
  assert(/Start focus/.test(await hero(a)), 'Start focus is back');
  eq(a.errors, [], 'errors'); await a.close();
});

test('pausing: a countdown ends when you planned, and only focused time is logged', async () => {
  const a = await boot({ data: fixture(), now: NOW }); const min = n => a.page.clock.fastForward(n * 60e3).then(() => a.page.clock.runFor(1100));
  const pause = async () => { await a.page.click('[data-act=tPause]'); await a.page.click('#mbox [data-act=modalClose]'); };
  await a.page.click('.hero [data-act=focusBlock]'); const to = await a.ev('S.logs.timer.trip.route[0]');
  await min(20); await pause(); eq(await a.page.textContent('#tphase'), 'Paused · not counted as focus'); await min(15);
  eq(await a.page.textContent('#tends'), '10:30am', 'the end stays'); assert(/^54:5\d$/.test(await a.page.textContent('#tclock')), await a.page.textContent('#tclock'));
  const part = await a.ev('tripNow(S.logs.timer).part'); assert(Math.abs(part - 35 / 90) < 0.01, 'the ship flies on: ' + part);
  await a.page.click('[data-act=tResume]'); await min(55); assert(/^\+0:0\d$/.test(await a.page.textContent('#tclock')), 'extra from the planned end');
  await a.page.click('[data-act=tStop]'); eq(await a.ev(`['start','end','active'].map(n=>$('#mbox [name='+n+']').value)`), ['09:00', '10:30', '75']);
  eq(await a.ev('reachedLog().map(x=>x.k)'), [to]); eq(a.errors, [], 'errors'); await a.close();
});

test('pausing: a timer left paused goes to its break, logs the focus, and needs 10 focused minutes for the trip to count', async () => {
  for (const [focus, places] of [[6, 0], [12, 1]]) {
    const a = await boot({ data: fixture(), now: NOW }); await go(a, 'focus'); await a.page.click('[data-act=tab][data-k=p25]'); await a.page.click('[data-act=tStart]');
    await a.page.clock.fastForward(focus * 60e3); await a.page.click('[data-act=tPause]'); await a.page.click('#mbox [data-act=modalClose]');
    await a.page.clock.fastForward((25 - focus) * 60e3 - 3000); await a.page.clock.runFor(1100); eq(await a.page.locator('.found', { hasText: 'Trips count from 10' }).count(), 1 - places, 'says why');
    await a.page.clock.runFor(3000); eq(await a.ev('[S.logs.timer.phase,S.logs.timer.paused,reachedLog().length]'), ['break', false, places]);
    eq(await a.page.inputValue('#mbox [name=active]'), String(focus)); eq(a.errors, [], 'errors'); await a.close();
  }
});

test('pausing: walking away from a paused timer starts no new round, and an open log is never replaced', async () => {
  for (const paused of [true, false]) {
    const a = await boot({ data: fixture(), now: NOW }); await go(a, 'focus'); await a.page.click('[data-act=tab][data-k=p25]'); await a.page.click('[data-act=tStart]');
    const wait = async m => { await a.page.clock.fastForward(m * 60e3); await a.page.clock.runFor(1100); };
    await wait(20); if (paused) { await a.page.click('[data-act=tPause]'); await a.page.click('#mbox [data-act=modalClose]'); }
    await wait(5); const mins = paused ? '20' : '25', active = () => a.page.inputValue('#mbox [name=active]');
    eq([await a.ev('S.logs.timer.phase'), await active()], ['break', mins]); await a.page.fill('#mbox [name=note]', 'mine'); await a.page.evaluate(() => document.activeElement.blur());
    await wait(6); eq(await a.ev('S.logs.timer?.phase??null'), paused ? null : 'break', 'no new round'); await wait(30);
    eq([await active(), await a.page.inputValue('#mbox [name=note]')], [mins, 'mine'], 'the log is still there');
    await a.page.click('#mbox .btn.pri'); await a.page.clock.runFor(1100); eq(await a.ev('S.study.sessions.map(x=>x.active)'), [+mins]);
    eq(await a.ev('S.logs.timer?.phase??null'), paused ? null : 'focus', 'the next round waits for the log'); eq(await a.page.locator('#modal.on').count(), 0);
    eq(a.errors, [], 'errors'); await a.close();
  }
});

test('pausing: a slot with no focus before its end stops without asking', async () => {
  const a = await boot({ data: fixture(), now: NOW }); await a.page.click('.hero [data-act=focusBlock]'); await a.page.click('[data-act=tPause]'); await a.page.click('#mbox [data-act=modalClose]');
  await a.page.clock.fastForward(100 * 60e3); await a.page.clock.runFor(1100); await a.page.click('[data-act=tResume]'); await a.page.clock.fastForward(40 * 60e3); await a.page.clock.runFor(1100);
  await a.page.locator('[data-act=tStop]').last().click(); eq(await a.page.inputValue('#mbox [name=active]'), '40'); eq(a.errors, [], 'errors'); await a.close();
});

test('pausing: the stopwatch and a break stop, and a slot left paused past its end asks nothing', async () => {
  const a = await boot({ data: fixture(), now: NOW }); const text = () => a.ev('focusClock(S.logs.timer).text'); const pause = async () => { await a.page.click('[data-act=tPause]'); await a.page.click('#mbox [data-act=modalClose]').catch(() => {}); };
  await go(a, 'focus'); await a.page.click('[data-act=tab][data-k=sw]'); await a.page.click('[data-act=tStart]'); await a.page.clock.fastForward(300e3); await pause();
  const t = await text(); await a.page.clock.fastForward(300e3); eq(await text(), t, 'the stopwatch stands still'); eq(await a.page.textContent('#tphase'), 'Paused · engines off');
  await a.page.click('[data-act=tCancel]'); await go(a, 'today'); await a.page.click('.hero [data-act=focusBlock]'); await a.page.clock.fastForward(30 * 60e3); await pause();
  await a.page.clock.fastForward(180 * 60e3); await a.page.clock.runFor(1100); await a.page.locator('[data-act=tStop]').last().click();
  eq(await a.ev(`['end','active'].map(n=>$('#mbox [name='+n+']')?.value)`), ['09:40', '30']); eq(a.errors, [], 'errors'); await a.close();
});

test('focus on Today: a timer with a break that runs out says so and waits for you to log it', async () => {
  const a = await boot({ data: fixture(), now: NOW });
  await go(a, 'focus'); await a.page.click('[data-act=tab][data-k=p25]'); await a.page.click('[data-act=tStart]'); await go(a, 'today');
  const u = await a.ev('S.logs._u');
  await a.page.clock.fastForward(25 * 60000 - 3000); await a.page.clock.runFor(6000);
  assert(/Time’s up/.test(await hero(a)), 'Time’s up');
  eq(await clock(a), '0:00');
  eq(await a.page.locator('#toast', { hasText: 'Time’s up' }).count(), 1, 'one message');
  eq(await a.ev('S.logs._u'), u, 'nothing is saved, so two open devices cannot clash');
  await a.page.click('.hero [data-act=tStop]'); await a.page.waitForTimeout(80);
  eq(await a.page.inputValue('#mbox [name=active]'), '25', 'only the time you set');
  eq(a.errors, [], 'errors'); await a.close();
});

test('focus on Today: starting another block keeps the timer that is running', async () => {
  const a = await started();
  const at = await a.ev('S.logs.timer.at');
  await a.page.clock.runFor(5000);
  await a.page.locator('.blk [data-act=focusBlock]').first().click(); await a.page.waitForTimeout(80);
  eq(await a.ev('[S.logs.timer.at,location.hash]'), [at, '#focus'], 'same timer, on the Focus page');
  assert(/already running/.test(await a.page.textContent('#toast')), 'says why');
  eq(a.errors, [], 'errors'); await a.close();
});

test('focus on Today: a stopwatch from the Focus page shows, and other days do not', async () => {
  const a = await boot({ data: fixture(), now: NOW });
  await go(a, 'focus');
  await a.page.selectOption('#main select[data-ch=fset]', '');
  await a.page.click('#main [data-act=tab][data-k=sw]'); await a.page.click('#main [data-act=tStart]');
  await a.page.clock.runFor(65000); await go(a, 'today');
  assert(/In focus/.test(await hero(a)) && /Free study/.test(await hero(a)) && /Timetable now/.test(await hero(a)), await hero(a));
  assert(/^1:0\d$/.test(await clock(a)), 'counts up: ' + await clock(a));
  eq(await a.page.locator('.infocus').count(), 0, 'not tied to a block');
  await a.page.click('[data-act=tGo][data-n="1"]');
  assert(/Looking ahead/.test(await hero(a)), 'tomorrow is unchanged');
  await a.page.clock.runFor(3000);
  assert(!/^\d+:\d\d$/.test(await clock(a)), 'and its dial is left alone');
  eq(a.errors, [], 'errors'); await a.close();
});

test('done on Today: Mark done turns into Done, and pressing it again takes it back', async () => {
  const a = await boot({ data: fixture(), now: NOW });
  const b = '.hero [data-act=tickNow]';
  const ticked = () => a.ev(`!!(peekDay(today()).ticks||{}).b2`);
  eq((await a.page.textContent(b)).trim(), 'Mark done');
  await a.page.click(b);
  eq([(await a.page.textContent(b)).trim(), await ticked()], ['Done', true]);
  assert(await a.page.locator('.blk.now input[type=checkbox]').isChecked(), 'its row is ticked too');
  eq(await a.page.locator('.hero [data-act=focusBlock]').count(), 0, 'no Start focus on a finished block');
  await a.page.click(b);
  eq([(await a.page.textContent(b)).trim(), await ticked()], ['Mark done', false]);
  assert(/Start focus/.test(await hero(a)), 'Start focus is back');
  eq(a.errors, [], 'errors'); await a.close();
});

test('done on Today: a block with a chapter asks to log once, and undo does not ask again', async () => {
  const data = fixture();
  data.sched.days = { '2026-12-07': { assign: { b2: { key: 'chem:3:lec', subj: 'chem', label: 'Chem lectures' } } } };
  const a = await boot({ data, now: NOW });
  const b = '.hero [data-act=tickNow]', form = '#modal.on form[data-form=logSave]';
  await a.page.click(b);
  eq(await a.page.locator(form).count(), 1, 'asks to log');
  await a.page.click('#mbox [data-act=modalClose]');
  eq((await a.page.textContent(b)).trim(), 'Done');
  await a.page.click(b); await a.page.waitForTimeout(80);
  eq([(await a.page.textContent(b)).trim(), await a.page.locator(form).count()], ['Mark done', 0]);
  eq(a.errors, [], 'errors'); await a.close();
});

const chemBlocks = () => {
  const d = fixture();
  d.sched.days = { '2026-12-07': { assign: { b2: { key: 'chem:3:lec', subj: 'chem', label: 'Chem lectures' }, b4: { key: 'chem:3:lec', subj: 'chem', label: 'Chem lectures (continue)' } }, ticks: {} } };
  return d;
};
const LOG = '#modal.on form[data-form=logSave]';

test('done on Today: a block whose timer you logged is not asked about or counted again', async () => {
  const a = await boot({ data: chemBlocks(), now: NOW });
  await a.page.click('.hero [data-act=focusBlock]'); await a.page.clock.runFor(30 * 60000);
  await a.page.click('[data-act=tFinish]'); await a.page.waitForTimeout(80); await a.page.click('#mbox button.pri');
  await go(a, 'today'); await a.page.click('.hero [data-act=tickNow]'); await a.page.waitForTimeout(80);
  eq([await a.page.locator(LOG).count(), await a.ev(`S.study.sessions.length`), await a.ev(`actualStudy(today())`)], [0, 1, 30]);
  eq(await a.ev(`isTicked(today(),'b2')`), true);
  eq(a.errors, [], 'errors'); await a.close();
});

test('done on Today: the end of the block before, or a sitting on another day, still asks', async () => {
  const d = chemBlocks();
  d.study.sessions = [{ id: 's1', date: '2026-12-07', subj: 'chem', ch: 3, kind: 'lec', start: '09:00', end: '11:05' }, { id: 's2', date: '2026-12-06', subj: 'chem', ch: 3, kind: 'lec', start: '11:00', end: '13:00' }];
  const a = await boot({ data: d, now: '2026-12-07T12:30:00' });
  await a.page.click('.hero [data-act=tickNow]');
  eq(await a.page.locator(LOG).count(), 1);
  await a.close();
});

test('done on Today: ticking a block while its timer runs leaves the logging to the timer', async () => {
  const a = await boot({ data: chemBlocks(), now: NOW });
  await a.page.click('.hero [data-act=focusBlock]'); await a.page.clock.runFor(20 * 60000); await go(a, 'today');
  await a.page.locator('.blk.now input[type=checkbox]').check(); await a.page.waitForTimeout(80);
  eq(await a.page.locator(LOG).count(), 0, 'no form for the whole block');
  assert(/timer is still running/.test(await a.page.textContent('#toast')), 'says how to save the time');
  await a.page.click('.hero [data-act=tFinish]');
  eq(await a.page.inputValue('#mbox [name=active]'), '20');
  eq(a.errors, [], 'errors'); await a.close();
});

test('done on Today: when only a little of the block was logged, it asks about the rest and no more', async () => {
  const d = chemBlocks();
  const sit = (id, start, end) => ({ id, date: '2026-12-07', subj: 'chem', ch: 3, kind: 'lec', start, end });
  d.study.sessions = [sit('s1', '08:30', '08:40')];
  const a = await boot({ data: d, now: '2026-12-07T10:35:00' });
  await a.ev(`ACT.tick({d:today(),b:'b2'},{checked:true})`);
  eq([await a.page.inputValue('#mbox [name=start]'), await a.page.inputValue('#mbox [name=end]')], ['08:40', '10:30']);
  await a.page.click('#mbox button.pri');
  eq(await a.ev(`actualStudy(today())`), 120, 'the whole block, once');
  const gap = (xs, day) => a.ev(`(()=>{S.study.sessions=${JSON.stringify(xs)};return unlogged('${day}',{start:'08:30',end:'10:30'})})()`);
  const Y = '2026-12-06', on = xs => xs.map(x => ({ ...x, date: Y }));
  eq(await gap(on([sit('a', '08:30', '09:10'), sit('b', '08:50', '09:30')]), Y), null, 'overlapping sittings that fill half');
  eq(await gap(on([sit('a', '08:20', '08:40'), sit('b', '09:00', '09:20')]), Y), { start: '09:20', end: '10:30', mins: 90 }, 'the longest stretch left');
  eq(await gap([], Y), { start: '08:30', end: '10:30', mins: 120 }, 'nothing logged: the whole block');
  eq(a.errors, [], 'errors'); await a.close();
});
