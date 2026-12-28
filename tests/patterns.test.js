const { test, boot, assert, eq, fixture } = require('./harness');

// n days up to yesterday, each with exactly the study that was planned (part = the share of it done on Saturdays).
const study = (n, part = 1) => `(() => { for (let i = 1; i <= ${n}; i++) { const d = addDays(today(), -i);
  const m = plannedStudy(d) * (pYmd(d).getDay() === 6 ? ${part} : 1);
  S.study.sessions.push({ id: 'x' + i, subj: 'chem', ch: 1, kind: 'lec', date: d, start: '06:00', end: '23:00', active: m }); } })()`;

test('patterns: days before you started are left out', async () => {
  const a = await boot({ data: fixture(), now: '2026-12-28T09:00:00' });
  await a.ev(study(14, 0.5));
  const out = await a.ev(`patterns().out`);
  eq(out.length, 1);
  assert(/\(100%\).*<b>Saturdays<\/b> \(50%\)/.test(out[0]), 'two weeks on plan read as 100%, not 25%: ' + out[0]);
  await a.close();
});

test('patterns: no best or worst day when every day went to plan, or with nothing logged', async () => {
  const a = await boot({ data: fixture(), now: '2026-12-28T09:00:00' });
  eq(await a.ev(`patterns()`), { out: [], n: 0 });
  await a.ev(study(14));
  eq(await a.ev(`patterns().out`), []);
  await a.close();
});

test('patterns: imported sleep doesn’t move the start, a ticked block does, and empty days after it count', async () => {
  const f = fixture();
  for (let i = 1; i <= 50; i++) f.logs.sleep.push({ date: new Date(Date.UTC(2026, 11, 28 - i)).toISOString().slice(0, 10), bed: '23:30', wake: i % 2 ? '07:30' : '05:00' });
  f.sched.days['2026-12-14'] = { assign: {}, ticks: { b2: true } };
  f.sched.days['2026-12-01'] = { assign: {}, ticks: { b1: true } };
  const a = await boot({ data: f, now: '2026-12-28T09:00:00' });
  eq(await a.ev(`firstStudyDay()`), '2026-12-14', 'breakfast ticked on 1 Dec is not study');
  eq(await a.ev(`patterns().n`), 14, 'nights before the start are left out, later empty days stay');
  await a.close();
});

test('driving: wording holds with a date, after it and with none; no old calendar notice in Settings', async () => {
  const f = fixture();
  f.misc.driving.date = '2026-12-28';
  const a = await boot({ data: f, now: '2026-12-30T09:00:00' });
  const text = h => a.ev(`(location.hash = '${h}', VIEWS.${h}().replace(/<[^>]*>/g, ' '))`);
  let t = await text('driving');
  assert(/28 December · Done/.test(t) && !/After 28 Dec|pass on/.test(t), 'date only in the heading and the day card');
  await a.ev(`S.misc.driving.date = ''`);
  t = await text('driving');
  assert(/No test date set/.test(t) && !/Invalid|NaN|for \./.test(t), 'blank date reads properly');
  t = await text('settings');
  assert(!/Calendar sync/.test(t) && /Google Calendar/.test(t), 'only the old notice is gone');
  await a.close();
});
