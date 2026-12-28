const { test, boot, assert, eq, fixture } = require('./harness');

// Chemistry has records on every chapter: sittings, mistakes, papers, homework, pins, recaps, slots and a running timer.
function full() {
  const f = fixture();
  const s = (id, ch) => ({ id, subj: 'chem', ch, kind: 'lec', date: '2026-12-05', start: '09:00', end: '10:00' });
  f.study.sessions = [s('s1', 1), s('s2', 2), s('s3', 3), { ...s('p1', 1), subj: 'phys' }];
  f.study.errors = ['1', '2', '3'].map(ch => ({ id: 'e' + ch, subj: 'chem', ch, topic: 'T' + ch, mistake: 'm', stage: 0, next: '2026-12-08' }));
  f.study.papers = [1, 2, 3].map(ch => ({ id: 'pp' + ch, subj: 'chem', ch, title: 'P' + ch, status: 'todo', links: [] }));
  f.study.hw = [1, 2, 3].map(ch => ({ id: 'h' + ch, kind: 'hw', subj: 'chem', ch: String(ch), title: 'H' + ch, due: '2026-12-20', status: 'todo' }));
  f.study.pins = { 'chem:1:tys': 'skip', 'chem:3:lec': 'pin', 'phys:2:lec': 'pin', 'hw:h1': 'pin' };
  f.study.recap = { 'chem:1': { first: '2026-12-01', done: [] }, 'chem:2': { first: '2026-12-02', done: [] }, 'phys:1': { first: '2026-12-03', done: [] } };
  const a = (n, k, t) => ({ key: `chem:${n}:${k}`, label: `Chemistry Ch ${n} ${t} — ${k}`, subj: 'chem' });
  f.sched.days = {
    '2026-12-05': { assign: { b2: a(1, 'tys', 'Atoms'), b4: a(3, 'lec', 'Energetics') }, ticks: { b2: true } },
    '2026-12-09': { assign: { b2: a(1, 'tys', 'Atoms'), b4: a(3, 'lec', 'Energetics'), b6: { key: 'phys:2:lec', label: 'Physics Ch 2 Forces — lec', subj: 'phys' } }, ticks: {} },
  };
  f.logs.timer = { mode: 'p50', key: 'chem:3:lec', label: 'Chemistry Ch 3 Energetics — lectures', len: 50, brk: 10, phase: 'focus', at: Date.parse('2026-12-07T08:55:00+08:00'), acc: 0, fStart: '08:55', paused: true, segs: [] };
  return f;
}
const chs = list => `${list}.map(x => [x.id, x.ch])`;

test('chapters: removing one carries every record of the others, and keeps what was logged for it', async () => {
  const a = await boot({ data: full() });
  await a.ev(`ACT.chDel({ s: 'chem', n: '1' })`);
  eq(await a.ev(`subj('chem').chapters.map(c => c.n + c.title)`), ['1Bonding', '2Energetics']);
  eq(await a.ev(chs('S.study.sessions')), [['s1', null], ['s2', 1], ['s3', 2], ['p1', 1]], 'sittings');
  eq(await a.ev(chs('S.study.errors')), [['e1', ''], ['e2', '1'], ['e3', '2']], 'mistakes');
  eq(await a.ev(chs('S.study.papers')), [['pp1', null], ['pp2', 1], ['pp3', 2]], 'papers');
  eq(await a.ev(chs('S.study.hw')), [['h1', ''], ['h2', '1'], ['h3', '2']], 'homework');
  eq(await a.ev(`S.study.pins`), { 'chem:2:lec': 'pin', 'phys:2:lec': 'pin', 'hw:h1': 'pin' }, 'pins');
  eq(await a.ev(`[S.study.recap['chem:1'].first, 'chem:2' in S.study.recap, S.study.recap['phys:1'].first]`), ['2026-12-02', false, '2026-12-03'], 'recaps');
  eq(await a.ev(`S.sched.days['2026-12-05'].assign`), { b2: { label: 'Chemistry Ch 1 Atoms — tys', subj: 'chem' }, b4: { key: 'chem:2:lec', label: 'Chemistry Ch 2 Energetics — lec', subj: 'chem' } }, 'a ticked slot stays, without its chapter');
  eq(await a.ev(`Object.values(S.sched.days['2026-12-09'].assign).map(x => x.key)`), ['chem:2:lec', 'phys:2:lec'], 'a slot still to do goes');
  eq(await a.ev(`[S.logs.timer.key, S.logs.timer.label]`), ['chem:2:lec', 'Chemistry Ch 2 Energetics — lectures'], 'running timer');
  eq(a.errors, []);
  await a.close();
});

test('chapters: two that swap places swap their records, and swapping back restores them', async () => {
  const a = await boot({ data: full() });
  const all = `JSON.stringify([S.study.sessions, S.study.errors, S.study.papers, S.study.hw, Object.entries(S.study.pins).sort(), Object.entries(S.study.recap).sort(), S.sched.days, S.logs.timer.key])`;
  const before = await a.ev(all);
  await a.ev(`ACT.chMove({ s: 'chem', n: '1', d: '1' })`);
  eq(await a.ev(`subj('chem').chapters.map(c => c.n + c.title)`), ['1Bonding', '2Atoms', '3Energetics']);
  eq(await a.ev(`[S.study.recap['chem:1'].first, S.study.recap['chem:2'].first, S.study.pins['chem:2:tys'], S.study.pins['chem:1:tys'] || null]`), ['2026-12-02', '2026-12-01', 'skip', null]);
  eq(await a.ev(chs('S.study.papers')), [['pp1', 2], ['pp2', 1], ['pp3', 3]]);
  await a.ev(`ACT.chMove({ s: 'chem', n: '2', d: '-1' })`);
  eq(await a.ev(all), before, 'back as it was');
  await a.close();
});

test('chapters: one Undo puts every section back, unless something changed since', async () => {
  const a = await boot({ data: full() });
  const all = `JSON.stringify([S.study, S.sched, S.logs].map(x => ({ ...x, _u: 0 })))`;
  const before = await a.ev(all);
  await a.ev(`ACT.chDel({ s: 'chem', n: '1' })`);
  await a.ev(`ACT.chUndo({})`);
  eq(await a.ev(all), before, 'everything is back');
  await a.ev(`ACT.chDel({ s: 'chem', n: '1' })`);
  await a.ev(`(S.study.sessions.push({ id: 'new', subj: 'chem', ch: 1, kind: 'lec', date: '2026-12-07', start: '08:00', end: '08:30' }), save('study'))`);
  await a.ev(`ACT.chUndo({})`);
  assert(await a.ev(`S.study.sessions.some(x => x.id === 'new') && subj('chem').chapters.length === 2`), 'newer work is not overwritten');
  assert(await a.ev(`histGet().study.some(x => x.why === 'before removing a chapter' && JSON.parse(x.j).subjects[0].chapters.length === 3)`), 'the earlier copy is still in history');
  await a.close();
});

test('chapters: removing a subject keeps its records, under its name', async () => {
  const a = await boot({ data: full() });
  await a.ev(`ACT.subjDel({ s: 'chem' })`);
  eq(await a.ev(`[S.study.sessions.length, S.study.errors.length, S.study.papers.length, S.study.hw.length]`), [4, 3, 3, 3]);
  eq(await a.ev(`S.study.papers.map(p => p.ch).concat(S.study.errors.map(e => e.ch))`), [null, null, null, '', '', '']);
  eq(await a.ev(`[sname(S.study.papers[0].subj), S.logs.timer.key, S.sched.days['2026-12-05'].assign.b2.subj]`), ['Chemistry', '', 'chem']);
  eq(await a.ev(`Object.keys(S.study.pins)`), ['phys:2:lec', 'hw:h1']);
  for (const p of ['today', 'study', 'school', 'review', 'schedule']) await a.ev(`(location.hash = '${p}', render())`);
  eq(a.errors, []);
  await a.close();
});

test('chapters: a removal here combines with a sitting added on another device', async () => {
  const a = await boot({ data: full() });
  const r = await a.ev(`(() => {
    const base = clone(S.study), theirs = clone(S.study);
    theirs.sessions.push({ id: 'other', subj: 'phys', ch: 1, kind: 'lec', date: '2026-12-07', start: '08:00', end: '08:30' });
    ACT.chDel({ s: 'chem', n: '1' });
    const m = mergeSection(S.study, theirs, base);
    return [m.subjects[0].chapters.length, m.sessions.map(x => [x.id, x.ch]), Object.keys(m.pins).sort(), m.papers.map(p => p.ch)];
  })()`);
  eq(r, [2, [['s1', null], ['s2', 1], ['s3', 2], ['p1', 1], ['other', 1]], ['chem:2:lec', 'hw:h1', 'phys:2:lec'], [null, 1, 2]]);
  await a.close();
});
