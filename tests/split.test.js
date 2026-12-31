// Tests for splitting one sitting between chapters: the shares, the clock times, saving, editing an old one, and the reward.
const { test, boot, assert, eq, fixture } = require('./harness');
const NOW = '2026-12-07T09:00:00';
const val = (a, ...ns) => a.ev(`${JSON.stringify(ns)}.map(n=>$('#mbox [name='+n+']').value)`);
const pick = 'S.study.sessions.map(({subj,ch,kind,start,end,active,from,to,date})=>[subj,ch,kind,start,end,active??null,from,to,date])';
const slot = async mins => { const a = await boot({ data: fixture(), now: NOW }); await a.page.click('.hero [data-act=focusBlock]'); await a.page.clock.fastForward(mins * 60e3); await a.page.clock.runFor(1100); return a; };
const whens = a => a.page.locator('[data-when]').allTextContents();

test('split: sharing minutes keeps the total, and every part keeps at least one', async () => {
  const a = await boot({ data: fixture(), now: NOW });
  eq(await a.ev('[shareMins([60,30,30],0,80),shareMins([60,30,30],0,115),shareMins([60,30,30],2,50),shareMins([60,30,30],1,500),shareMins([60,30,30],1,0),shareMins([60,60],0,20)]'), [[80, 10, 30], [115, 1, 4], [60, 10, 50], [1, 118, 1], [60, 1, 59], [20, 100]]);
  eq(await a.ev('[fitMins([60,30,30],60),fitMins([10,1,1],3),fitMins([25,25],91)]').then(x => x.map(y => y.reduce((p, q) => p + q))), [60, 3, 91]);
  eq(await a.ev('fitMins([10,1,1],3)'), [1, 1, 1]);
  eq(await a.ev(`cutSitting({start:'23:30',end:'01:00',active:60},[30,30])`), [{ start: '23:30', end: '00:15', active: 30 }, { start: '00:15', end: '01:00', active: 30 }], 'past midnight');
  await a.close();
});

test('split: a timer session becomes one log for each chapter, cut where the focus was reached', async () => {
  const a = await slot(40); await a.page.click('[data-act=tPause]'); await a.page.click('#mbox [data-act=modalClose]'); await a.page.clock.fastForward(10 * 60e3); await a.page.click('[data-act=tResume]');
  await a.page.clock.fastForward(20 * 60e3); await a.page.click('[data-act=tFinish]'); await a.page.waitForTimeout(80);
  await a.page.selectOption('#mbox [name=subj]', 'chem'); await a.page.selectOption('#mbox [name=ch]', '2'); await a.page.selectOption('#mbox [name=kind]', 'ws'); await a.page.fill('#mbox [name=to]', '9');
  await a.page.click('[data-act=logSplit]'); eq(await val(a, 'active', 'subj0', 'ch0', 'kind0', 'to0', 'mins0', 'subj1', 'ch1', 'kind1', 'mins1'), ['60', 'chem', '2', 'ws', '9', '30', 'chem', '3', 'ws', '30']);
  await a.page.fill('[name=mins0]', '45'); await a.page.keyboard.press('Tab'); await a.page.selectOption('[name=kind1]', 'lec'); eq(await val(a, 'mins0', 'mins1'), ['45', '15']);
  eq(await whens(a), ['9–9:55am', '9:55–10:10am'], 'the pause is inside part 1');
  await a.page.check('[name=complete0]'); await a.page.click('#mbox .btn.pri');
  const xs = await a.ev(pick); eq(xs.map(x => x.slice(0, 6)), [['chem', 2, 'ws', '09:00', '09:55', 45], ['chem', 3, 'lec', '09:55', '10:10', 15]]);
  eq(await a.ev('S.study.sessions.map(x=>[Math.round(x.segs.reduce((t,[a,b])=>t+b-a,0)/6e4),x.segs.length])'), [[45, 2], [15, 1]], 'the stretches too');
  eq(await a.ev(`[chap('chem',2).ws.s,chap('chem',3).lec.s,actualStudy(today())]`), ['done', 'prog', 60]);
  eq(a.errors, [], 'errors'); await a.close();
});

test('split: focused time corrected by hand is shared in full', async () => {
  const a = await slot(20); await a.page.click('[data-act=tPause]'); await a.page.click('#mbox [data-act=modalClose]'); await a.page.clock.fastForward(59 * 60e3); await a.page.click('[data-act=tResume]'); await a.page.clock.fastForward(10 * 60e3);
  await a.page.click('[data-act=tFinish]'); await a.page.waitForTimeout(80); eq(await val(a, 'active', 'start', 'end'), ['30', '09:00', '10:29']);
  await a.page.fill('#mbox [name=active]', '80'); await a.page.click('[data-act=logSplit]'); eq(await val(a, 'mins0', 'mins1'), ['40', '40']); await a.page.click('#mbox .btn.pri');
  eq(await a.ev('[S.study.sessions.map(sitMins),actualStudy(today())]'), [[40, 40], 80]); eq(a.errors, [], 'errors'); await a.close();
});

test('split: three parts, taking one away, and going back to a plain sitting keeps what you typed', async () => {
  const a = await boot({ data: fixture(), now: NOW }); await a.ev(`openLog({subj:'chem',ch:1,kind:'lec',start:'07:00',end:'09:00'})`);
  await a.page.click('[data-act=logSplit]'); await a.page.fill('[name=note0]', 'first'); await a.page.click('[data-act=splitAdd]');
  eq(await val(a, 'mins0', 'mins1', 'mins2', 'note0'), ['60', '30', '30', 'first']); eq(await a.ev('document.activeElement.name'), 'ch2');
  await a.page.fill('[name=end]', '08:00'); await a.page.locator('[name=end]').blur(); eq((await val(a, 'mins0', 'mins1', 'mins2')).map(Number).reduce((x, y) => x + y), 60, 'a new end is shared out');
  await a.page.click('[data-act=splitDrop][data-i="1"]'); eq((await val(a, 'mins0', 'mins1')).map(Number).reduce((x, y) => x + y), 60);
  await a.page.click('[data-act=splitDrop][data-i="1"]'); eq(await a.page.locator('#mbox form[data-form=logSave]').count(), 1); eq(await val(a, 'subj', 'ch', 'note', 'start', 'end'), ['chem', '1', 'first', '07:00', '08:00']);
  await a.page.click('#mbox .btn.pri'); eq((await a.ev(pick)).length, 1); eq(a.errors, [], 'errors'); await a.close();
});

test('split: an old sitting can be split later, adds no time and plays no reward', async () => {
  const d = fixture(); d.study.sessions = [{ id: 'old', date: '2026-12-06', subj: 'chem', ch: 1, kind: 'ws', start: '10:00', end: '12:00', from: 1, to: 5, note: '', pr: ['Phone'] }];
  const a = await boot({ data: d, now: NOW }); await a.ev(`ACT.sesEdit({id:'old'})`); await a.page.click('[data-act=logSplit]');
  await a.page.selectOption('[name=subj1]', 'phys'); await a.page.fill('[name=mins1]', '45'); await a.page.click('#mbox .btn.pri');
  eq((await a.ev(pick)).map(x => [...x.slice(0, 2), ...x.slice(3, 5), x[8]]), [['chem', 1, '10:00', '11:15', '2026-12-06'], ['phys', 1, '11:15', '12:00', '2026-12-06']]);
  eq(await a.ev('S.study.sessions.map(x=>[x.id==="old",x.pr??null])'), [[true, ['Phone']], [false, null]]);
  eq(await a.page.locator('.rpill,.bigwin').count(), 0, 'no reward'); assert(/Logged 2h in 2 parts/.test(await a.page.textContent('#toast')), 'says so');
  eq(a.errors, [], 'errors'); await a.close();
});

test('split: a new one gets one reward for the whole session', async () => {
  const a = await boot({ data: fixture(), now: NOW }); await a.ev('(()=>{let n=0;Math.random=()=>0.99+(++n%99)/1e4})()'); await a.ev(`openLog({subj:'chem',ch:1,kind:'ws',start:'08:00',end:'09:00'})`);
  await a.page.click('[data-act=logSplit]'); await a.page.selectOption('[name=subj1]', 'phys'); assert(await a.ev(`(b=>b[0].style.background!==b[1].style.background)($('.splitbar').children)`), 'the bar shows both subjects'); await a.page.click('#mbox .btn.pri');
  eq(await a.page.textContent('.rpill b'), '1h Chemistry + Physics'); eq(a.errors, [], 'errors'); await a.close();
});

test('log: picking another chapter shows its own pages, not the last one\u2019s', async () => {
  const d = fixture(); Object.assign(d.study.subjects.find(s => s.id === 'chem').chapters[0].lec, { d: 12, t: 40 });
  const a = await boot({ data: d, now: NOW }); await a.ev(`openLog({...sitFor('chem:1:lec'),start:'08:00'})`); eq(await val(a, 'from', 'total'), ['13', '40']);
  await a.page.selectOption('#mbox [name=ch]', '2'); eq(await val(a, 'from', 'total'), ['', await a.ev(`String(chap('chem',2).lec.t||'')`)]);
  await a.close();
});
