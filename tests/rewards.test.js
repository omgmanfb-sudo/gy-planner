// Tests for the reward animations: what earns one and how big it is, the kinder study streak, phrases, rare sights and the settings.
const { test, boot, assert, eq, fixture } = require('./harness');
const DAY = '2026-12-07'; // a Monday
// One study block a day (8:30 to 10:30) and a sleep block at 11pm, so a day's plan is 2 hours.
const data = (f = () => {}) => {
  const d = fixture();
  const b = [['b1', '08:30', '10:30', 'Study', 'study'], ['b2', '12:00', '13:00', 'Lunch', 'meal'], ['b3', '23:00', '07:00', 'Sleep', 'sleep']].map(([id, start, end, title, kind]) => ({ id, start, end, title, kind }));
  const w = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => [i, b]));
  d.sched.templates = { holiday: w, term: w };
  d.misc.habits = [{ id: 'h', name: 'Read' }];
  d.misc.todos = [{ id: 't', text: 'Post a letter', done: false }];
  f(d);
  return d;
};
const sit = (date, start, end, o = {}) => ({ id: 's' + date + start, date, start, end, subj: 'chem', ch: 2, kind: 'ws', ...o });
const back = n => { const d = new Date(DAY + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
// No rare sights unless a test asks: the dice always land high.
const open = async (f, o = {}) => { const a = await boot({ data: data(f), now: DAY + 'T14:00:00', extra: { 'gyplanner:x': 1 }, ...o }); await a.ev(`void (Math.random = () => ${o.dice ?? 0.99})`); return a; };
const log = async (a, start, end, o = {}) => a.ev(`FORM.logSave(${JSON.stringify({ id: '', subj: 'chem', ch: '2', kind: 'ws', date: DAY, start, end, from: '', to: '', total: '', active: '', segs: '', note: '', ...o })}, null) && null`);
const big = a => a.page.evaluate(() => { const b = document.querySelector('.bigwin'); return b && ['.over', 'h2', '.stat', '.also'].map(s => b.querySelector(s).textContent); });
const pill = a => a.page.evaluate(() => { const p = document.querySelector('.rpill'); return p && [p.querySelector('b').textContent, p.querySelector('.vh').textContent]; });
const shut = async a => { await a.page.keyboard.press('x'); await a.page.clock.runFor(400); };

test('rewards: logged time gets the medium one with real numbers, under 10 minutes stays small, editing gets nothing', async () => {
  const a = await open();
  await log(a, '13:00', '13:50');
  eq(await pill(a), ['50m Chemistry', '50m of 2h today']); assert(await a.page.$('.overfx'), 'a comet flies'); eq(await big(a), null);
  const said = await a.page.textContent('.rpill i'); assert(await a.ev(`Object.values(PRAISE).some(g=>g.lines.includes(${JSON.stringify(said)}))`), 'a phrase: ' + said);
  await a.page.clock.runFor(8000); eq(await pill(a), null, 'goes by itself'); assert(!(await a.page.$('.overfx')), 'and so does the drawing');
  await log(a, '13:52', '13:57'); eq(await a.page.textContent('.rpill i'), 'Logged.'); assert(!(await a.page.$('.overfx')), 'no comet for 5 minutes');
  await a.page.clock.runFor(8000);
  await log(a, '13:00', '13:55', { id: await a.ev('S.study.sessions[0].id') }); eq(await pill(a), null, 'an edit'); eq(await a.ev('S.study.sessions.length'), 2);
  eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: reaching the day’s hours fills the screen once, says you’re done, and any key or tap closes it', async () => {
  const a = await open(d => { d.study.sessions = [sit(DAY, '08:30', '09:40')]; });
  await log(a, '13:00', '13:50');
  eq(await big(a), ['Today’s hours reached', 'You’re done for today', '2h of 2h studied', '']);
  eq(await a.page.getAttribute('.bigwin', 'role'), 'dialog'); eq(await pill(a), null, 'only the biggest plays');
  await shut(a); eq(await big(a), null); eq(await a.ev('S.logs.wins.map(w=>w.id)'), ['goal:' + DAY]);
  await a.ev(`S.study.sessions.pop() && save('study')`); await log(a, '13:00', '13:50'); eq(await big(a), null, 'once a day');
  eq((await pill(a))[1], '2h of 2h today');
  eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: ticks alone never reach the day’s hours, and ticking again stays quiet', async () => {
  const a = await open();
  const spark = async () => { const s = !!(await a.page.$('.overfx')); await a.page.clock.runFor(1200); return s; };
  await a.ev(`ACT.tick({d:'${DAY}',b:'b1',skip:1},{checked:true}) && null`); await a.ev('closeModal()&&null'); eq(await a.ev(`peekDay('${DAY}').ticks.b1`), true);
  eq(await big(a), null, 'ticked, but nothing really logged'); eq(await pill(a), null); await a.page.clock.runFor(1200);
  await a.page.click('[data-act=todoDone]'); eq(await spark(), true, 'a to-do sparks'); eq(await a.ev('S.misc.todos[0].done'), true);
  await a.ev(`ACT.todoDone({id:'t'}) && null`); await a.page.clock.runFor(1200); await a.ev(`ACT.todoDone({id:'t'}) && null`); eq(await spark(), false, 'not the second time');
  eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: finished work is big only with time logged, once ever, and names a second win', async () => {
  const a = await open(d => { d.study.sessions = [sit(back(1), '09:00', '10:10'), sit(DAY, '08:30', '09:40')]; });
  await a.ev(`CHG.chStat({dataset:{s:'phys',n:'2',k:'lec'},value:'done'}) && null`);
  const set = (s, n, f, v) => a.ev(`(()=>{const c=chap('${s}',${n});const was=winSnapshot();c.${f}.s='${v}';playWins(winsSince(was),[9,9],null)})()`);
  eq(await big(a), null, 'no time was ever logged for it');
  await log(a, '13:00', '13:50', { complete: 'on' });
  eq(await big(a), ['Chemistry worksheet finished', 'Ch 2 Bonding', '3h 10m over 3 sessions', 'Its constellation is joined up in your Sky · Today’s hours reached: You’re done for today']);
  await shut(a); await set('chem', 2, 'ws', 'prog'); eq(await big(a), null); await set('chem', 2, 'ws', 'done'); eq(await big(a), null, 'never twice');
  await a.ev(`S.study.papers.push({id:'p',subj:'phys',title:'Paper 2',status:'todo',type:'promo'}) && null`);
  await a.ev(`(()=>{const was=winSnapshot();Object.assign(S.study.papers[0],{status:'done',score:51,marks:75});playWins(winsSince(was),[9,9],null)})()`);
  const p = await big(a); eq([p[0], p[1]], ['Physics paper finished', 'Paper 2']); eq(p[2], '68%'); await shut(a);
  await a.ev(`(()=>{S.study.papers.push({id:'q',subj:'phys',title:'Paper 3',status:'todo'});const was=winSnapshot();Object.assign(S.study.papers[1],{status:'done',score:40});playWins(winsSince(was),[9,9],null)})()`);
  eq((await big(a))[2], '40 marks', 'no total marks given');
  eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: the study streak skips days with no plan and forgives one missed day a week', async () => {
  const days = [1, 2, 4, 5, 6, 8, 9, 10]; // 3 days ago (Friday) was missed, and 7 days ago (Monday of last week) too
  const a = await open(d => { d.study.sessions = days.map(n => sit(back(n), '08:30', '10:30')); });
  // Both misses fall in the week of 30 Nov: the first is forgiven, the second ends the run.
  eq(await a.ev('studyStreak()'), { now: 2, best: 6, from: back(2) });
  await a.ev(`S.sched.days['${back(7)}']={assign:{},ticks:{},blocks:[]}; null`);
  eq((await a.ev('studyStreak()')).now, 8, 'nothing was planned that day, so it doesn’t count as missed');
  await a.ev(`S.study.sessions=S.study.sessions.filter(x=>x.date<'${back(3)}'); null`);
  const s = await a.ev('studyStreak()'); eq([s.now, s.best], [0, 6], 'three misses in one week end it, the best stays');
  assert(/best 6 days/.test(await a.ev('streakText()')), 'shown');
  eq(await a.ev('[1,2,3,7,14,30,50,100,120,150,200].filter(isMilestone)'), [3, 7, 14, 30, 50, 100, 150, 200]);
  await a.close();
});

test('rewards: a study streak milestone is big and a habit one is medium', async () => {
  const a = await open(d => { d.study.sessions = [1, 2].map(n => sit(back(n), '08:30', '10:30')); d.logs.habits = Object.fromEntries([1, 2].map(n => [back(n), { h: true }])); });
  await a.ev(`ACT.habit({h:'h',d:'${DAY}'},{checked:true}) && null`); eq((await pill(a))[0], 'Read · 3 days'); eq(await big(a), null);
  await a.page.clock.runFor(8000);
  await log(a, '12:00', '13:40'); eq((await big(a)).slice(0, 3), ['Study streak', '3 days', '5h 40m studied along the way']);
  eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: a rare sight can follow 25 minutes or more, at most once a day, new ones first', async () => {
  const a = await open(() => {}, { dice: 0.1 });
  await log(a, '12:00', '12:20'); await a.page.clock.runFor(2500); eq(await big(a), null, '20 minutes is too short'); await a.page.clock.runFor(6000);
  await log(a, '12:30', '13:00'); eq(await big(a), null, 'the comet lands first'); await a.page.clock.runFor(2300);
  const s = await big(a); eq([s[0], s[2]], ['Rare sight', '1 of 5 seen']); await shut(a);
  await log(a, '13:10', '13:40'); await a.page.clock.runFor(2500); eq(await big(a), null, 'one a day');
  const seen = await a.ev(`(()=>{for(let i=1;i<5;i++){S.logs.sights[i-1].id='x'+i;keepSight(rollSight(30))}return S.logs.sights.map(x=>x.k)})()`);
  eq(new Set(seen).size, 5, 'all five before a repeat'); eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: phrases don’t repeat until the group is used up, and yours can be added, hidden and deleted', async () => {
  const a = await open(() => {}, { dice: 0.5 });
  const n = await a.ev('PRAISE.log.lines.length'), got = await a.ev(`Array.from({length:${n * 2}},()=>praiseFor('log'))`);
  eq(new Set(got.slice(0, n)).size, n, 'first round'); eq(new Set(got.slice(n)).size, n, 'second round'); assert(got[n - 1] !== got[n], 'no repeat across rounds');
  const all = await a.ev('Object.values(PRAISE).flatMap(g=>g.lines)'); assert(all.length >= 200, all.length + ' phrases'); eq(new Set(all).size, all.length, 'all different');
  await a.page.evaluate(() => { location.hash = 'appearance'; }); await a.page.clock.runFor(200);
  await a.page.click('[data-act=praiseOpen]'); await a.page.fill('[data-form=praiseAdd] input', 'Go <b>me</b>'); await a.page.click('[data-form=praiseAdd] button');
  assert((await a.page.textContent('.praise-list')).includes('Go <b>me</b>'), 'shown as plain text'); assert((await a.ev(`praiseLines('log')`)).includes('Go <b>me</b>'), 'in use');
  await a.page.click('[data-act=praiseHide][data-i="0"]'); eq(await a.ev(`praiseLines('log').includes(PRAISE.log.lines[0])`), false); eq(await a.page.textContent('[data-act=praiseHide][data-i="0"]'), 'Show');
  await a.page.click('[data-act=praiseDel]'); eq((await a.ev(`praiseLines('log')`)).length, n - 1);
  await a.ev(`PRAISE.log.lines.forEach(l=>praiseEdits().hidden[l]=1)`); eq(await a.ev(`praiseFor('log')`), '', 'all hidden is fine');
  eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: Small only and None keep the plain message, and are chosen in Appearance', async () => {
  const a = await open(d => { d.study.sessions = [sit(DAY, '08:30', '09:40')]; });
  await a.page.evaluate(() => { location.hash = 'appearance'; }); await a.page.clock.runFor(200);
  await a.page.click('[data-f=rewards][data-v=small]'); await log(a, '13:00', '13:50');
  eq([await big(a), await pill(a)], [null, null]); assert((await a.page.textContent('#toast')).includes('Logged 50m'), 'the plain message');
  eq(await a.ev('S.logs.wins||[]'), [], 'not used up');
  await a.page.click('[data-f=rewards][data-v=none]'); await a.ev(`ACT.todoDone({id:'t'}) && null`); assert(!(await a.page.$('.overfx')), 'no spark');
  eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: sounds start off, stay on this device, and are silent in the last hour before bed', async () => {
  const a = await open();
  await a.ev(`void (window.__made=[], makeSound=async n=>{window.__made.push(n);return new AudioBuffer({length:9,sampleRate:44100})})`).catch(() => {});
  eq(await a.ev('rewardSoundOn()'), false);
  await a.page.evaluate(() => { location.hash = 'appearance'; }); await a.page.clock.runFor(200);
  await a.page.click('[data-ch=rewardSound]'); eq(await a.ev('rewardSoundOn()'), true); eq(await a.ev('JSON.stringify(S).includes("rewardsound")'), false, 'not synced');
  eq(await a.ev(`Object.keys(REWARD_SOUNDS).sort().join()`), await a.ev(`['comet',...Object.keys(REWARD_SCENES),...Object.keys(SIGHTS)].sort().join()`), 'one for every scene');
  const loud = await a.ev(`(async()=>{const b=await makeSound('comet',REWARD_SOUNDS.comet);return Math.max(...b.getChannelData(0))})() && 1`); assert(loud, 'made');
  eq(await a.ev('nearBedtime()'), false); await a.page.clock.setFixedTime(new Date(DAY + 'T22:05:00+08:00')); eq(await a.ev('nearBedtime()'), true);
  eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: with reduced motion the same words come with a still picture; every scene draws', async () => {
  const a = await open(d => { d.study.sessions = [sit(DAY, '08:30', '09:40')]; d.settings.ui = { motion: 'off' }; }, { gl: true });
  const bad = []; a.page.on('console', m => m.type() === 'error' && bad.push(m.text()));
  await log(a, '13:00', '13:50'); assert(await a.page.$('.bigwin.still'), 'still'); eq((await big(a))[2], '2h of 2h studied');
  await a.page.clock.runFor(9000); eq(await big(a), null, 'closes by itself');
  const blank = await a.ev(`(()=>{const out=[];for(const [k,s] of Object.entries({...REWARD_SCENES,...SIGHTS})){const c=document.createElement('canvas');c.style='position:fixed;width:160px;height:120px';document.body.append(c);bigScene(c,s,1)(s.still);const g=c.getContext('webgl'),p=new Uint8Array(4*c.width*c.height);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,p);if(p.filter((v,i)=>i%4<3&&v>90).length<40)out.push(k);c.remove()}return out})()`);
  eq(blank, [], 'scenes with nothing in them'); eq(bad, [], 'drawing errors'); eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: a rare sight that never got to open isn’t used up, and no spark flies over a dialog', async () => {
  const a = await open(d => { d.sched.days[DAY] = { assign: { b1: { key: 'chem:2:ws', label: 'Chemistry Ch 2', subj: 'chem' } }, ticks: {} }; }, { dice: 0.1 });
  await a.ev(`ACT.tick({d:'${DAY}',b:'b1'},{checked:true}) && null`); assert(await a.page.$('#modal.on'), 'it asks for the time'); assert(!(await a.page.$('.overfx')), 'no spark on top');
  await a.ev(`closeModal() || ACT.tick({d:'${DAY}',b:'b1'},{checked:false}) || null`); await a.page.clock.runFor(1200);
  await log(a, '12:00', '13:00'); await a.page.evaluate(() => { location.hash = 'review'; }); await a.page.clock.runFor(3000);
  eq([await big(a), await a.ev('S.logs.sights||[]')], [null, []], 'you left the page first'); await a.page.evaluate(() => { location.hash = 'today'; }); await a.page.clock.runFor(6000);
  await log(a, '13:00', '13:40'); await a.page.clock.runFor(2300); eq((await big(a))[0], 'Rare sight', 'the next session can still have it');
  await a.page.clock.runFor(9000); await a.ev(`void (studyStreak=()=>{throw new Error('x')})`); await log(a, '13:40', '13:55'); eq(await a.ev('S.study.sessions.length'), 3, 'an error in the reward never stops the save');
  eq(a.errors, [], 'errors'); await a.close();
});

test('rewards: long titles, the phrase and a second win always stay on the screen, above the hint', async () => {
  const a = await open();
  for (const [w, h, size] of [[1440, 900, 'xl'], [1440, 800, 'l'], [1280, 620, 'normal'], [430, 932, 'xl'], [360, 640, 'xl']]) {
    await a.page.setViewportSize({ width: w, height: h }); await a.ev(`lsSet('textsize','${size}') && null`); await a.ev('render()');
    for (const title of ['Ch 13 Currents and D.C. circuits', 'Ch 13 Currents, D.C. circuits and practical electricity in everyday life']) {
      await a.ev(`bigReward(REWARD_SCENES.supernova,{over:'Physics worksheet finished',title:${JSON.stringify(title)},to:200,say:n=>n+' minutes over 12 sessions',praise:'That chapter took a while and you stayed with it to the very end.',also:'Today’s hours reached: You’re done for today'},{still:true}) && null`);
      const p = await a.page.evaluate(() => { const b = [...document.querySelectorAll('.bigwin .words>*')].map(x => x.getBoundingClientRect()); return { top: b[0].top, end: Math.max(...b.map(r => r.bottom)), hint: document.querySelector('.bigwin .hint').getBoundingClientRect().top }; });
      assert(p.top >= 0 && p.end <= p.hint, `${w}x${h} ${size}: ${JSON.stringify(p)}`);
    }
  }
  await a.close();
});
