// Works out what an action earned: it compares your data just before and just after, so every way of logging or finishing counts the same.

// Biggest first. Only the first win of an action plays; other big ones are named on the same screen.
const givenWins = () => new Set((S.logs.wins || []).map(w => w.id));
// Remembers a win for good, on every device, so undoing and redoing something never celebrates it twice.
function giveWin(id) {
  if (!givenWins().has(id)) (S.logs.wins ??= []).push({ id, t: Date.now() });
}

// Finished work, by a key that stays the same when chapters are renumbered: { key: what it is }.
function finishedWork() {
  const out = {};
  for (const s of S.study.subjects)
    for (const c of s.chapters)
      for (const k of ['lec', 'ws']) if (['done', 'check'].includes(c[k]?.s)) out[`${k}:${s.id}:${c.title}`] = { kind: k, subj: s.id, c };
  // A paper counts once there is a score or a time, so just choosing "Done" in the list isn't enough.
  for (const p of S.study.papers) if (p.status !== 'todo' && (p.score != null || +p.taken > 0)) out['paper:' + p.id] = { kind: 'paper', p };
  for (const h of hwAll()) if (h.status === 'done' && h.kind !== 'test') out['hw:' + h.id] = { kind: 'hw', h };
  return out;
}
// The day's planned hours are reached, with at least half of them really logged and not only ticked.
function goalReached(d) {
  const plan = plannedStudy(d),
    logged = S.study.sessions.filter(x => x.date === d).reduce((m, x) => m + sitMins(x), 0);
  return plan > 0 && actualStudy(d) >= plan && logged * 2 >= plan;
}
function winSnapshot() {
  const d = today(),
    ticks = new Set();
  for (const [id, on] of Object.entries(peekDay(d).ticks || {})) if (on) ticks.add('slot:' + d + id);
  for (const h of S.misc.habits) if ((S.logs.habits[d] || {})[h.id]) ticks.add('habit:' + d + h.id);
  for (const t of S.misc.todos) if (t.done) ticks.add('todo:' + t.id);
  return {
    d,
    ticks,
    mins: actualStudy(d),
    sits: new Set(S.study.sessions.map(x => x.id)),
    logged: minsIn(() => true).mins,
    work: finishedWork(),
    goal: goalReached(d),
    run: studyStreak().now,
    habits: Object.fromEntries(S.misc.habits.map(h => [h.id, streak(h.id)])),
  };
}

const minsIn = f => {
  const xs = S.study.sessions.filter(f);
  return { mins: xs.reduce((m, x) => m + sitMins(x), 0), n: xs.length };
};
const overSits = n => (n === 1 ? ' in 1 session' : ` over ${n} sessions`);
// The words for finished work, or null when no time was ever logged for it: big rewards need real work.
function workWin(id, w) {
  if (w.kind === 'paper') {
    const p = w.p,
      pc = pPct(p),
      base = { id, type: 'work', moment: 'paper', over: `${sname(p.subj)} paper finished`, title: p.title };
    if (pc != null) return { ...base, to: Math.round(pc), say: n => `${n}%` };
    return p.score != null ? { ...base, to: +p.score, say: n => `${n} marks` } : { ...base, to: +p.taken, say: n => `Done in ${fM(n)}` };
  }
  if (w.kind === 'hw') {
    const spent = Math.round(+w.h.spent || 0);
    return spent && { id, type: 'work', moment: 'homework', over: 'Homework finished', title: w.h.title, to: spent, say: n => `${fM(n)} of work` };
  }
  const { mins, n } = minsIn(x => x.subj === w.subj && x.ch === w.c.n && x.kind === w.kind);
  return n && { id, type: 'work', moment: 'chapter', over: `${sname(w.subj)} ${w.kind === 'lec' ? 'lectures' : 'worksheet'} finished`, title: `Ch ${w.c.n} ${w.c.title}`, note: chDone(w.c) ? 'Its constellation is joined up in your Sky' : '', to: mins, say: m => fM(m) + overSits(n) };
}
// What was just logged, as one sitting even if it was split between chapters. Splitting an old one adds no time, so it isn't new.
function newSitting(xs) {
  if (!xs.length) return null;
  const [x] = xs,
    names = [...new Set(xs.map(x => sname(x.subj) || KL[x.kind] || ''))];
  return { ...x, end: xs.at(-1).end, names: names.length > 2 ? `in ${names.length} subjects` : names.join(' + '), ...(xs.length > 1 && { active: xs.reduce((m, y) => m + sitMins(y), 0) }) };
}
// Returns { big: [...], sitting, habit, ticks } — whatever is new since the snapshot.
function winsSince(was) {
  const now = winSnapshot(),
    given = givenWins(),
    big = [];
  const add = w => w && !given.has(w.id) && big.push(w);
  for (const id in now.work) if (!was.work[id]) add(workWin('work:' + id, now.work[id]));
  if (now.run > was.run && isMilestone(now.run)) {
    const from = studyStreak().from,
      { mins } = minsIn(x => x.date >= from);
    add({ id: `streak:${now.run}:${from}`, type: 'streak', moment: 'streak', over: 'Study streak', title: `${now.run} days`, to: mins, say: m => fM(m) + ' studied along the way' });
  }
  // The place is logged when the timer ends, so this waits for the session itself to be logged.
  const sitting = now.logged > was.logged ? newSitting(S.study.sessions.filter(x => !was.sits.has(x.id))) : null;
  if (sitting)
    for (const x of PLACE_SETS.filter(x => setDone(x))) {
      const next = openSets().at(-1);
      add({ id: 'set:' + x.id, type: 'set', moment: 'set', over: 'Set complete', title: x.n, note: next ? `Now open: ${next.n}` : '', to: x.ks.length, say: n => `${n} places explored` });
    }
  if (now.goal && !was.goal) add({ id: 'goal:' + now.d, type: 'goal', moment: 'goal', over: 'Today’s hours reached', title: 'You’re done for today', to: now.mins, say: m => `${fM(m)} of ${fM(plannedStudy(now.d))} studied` });
  let habit = null;
  for (const h of S.misc.habits) {
    const n = now.habits[h.id],
      id = `habit:${h.id}:${n}:${addDays(now.d, -n)}`;
    if (n > was.habits[h.id] && isMilestone(n) && !given.has(id)) habit = { id, name: h.name, n };
  }
  return {
    big,
    habit,
    sitting,
    ticks: [...now.ticks].filter(k => !was.ticks.has(k)),
    from: was.mins,
    to: now.mins,
  };
}

// The last hour before your sleep slot, and after it starts: rewards are dimmer, shorter and silent.
function nearBedtime() {
  const bed = dayBlocks(today()).find(b => b.kind === 'sleep' && tmin(b.start) > 18 * 60);
  return !!bed && nowMin() >= tmin(bed.start) - 60;
}
