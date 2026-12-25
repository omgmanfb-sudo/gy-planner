// Optional AI helper: builds a summary of your plan for a chat AI and applies the changes it suggests.

// ---------- Optional AI (the app never needs it) ----------
const AIK = 'gyplanner:ai';
const aiCfg = () =>
  Object.assign(
    {
      provider: 'paste',
      claudeModel: 'claude-sonnet-5-5',
      openaiModel: '',
      compatUrl: '',
      compatModel: '',
      key: '',
    },
    lsGet('ai') || {},
  );
const aiSet = c => lsSet('ai', c);
let aiState = { task: 'plan', ask: '', reply: '', busy: false, prompt: '' };
function aiContext() {
  const d = today(),
    t2 = addDays(d, 1);
  const bl = x =>
    dayBlocks(x).map(b => {
      const r = peekDay(x);
      const a = (r.assign || {})[b.id];
      return {
        id: b.id,
        start: b.start,
        end: b.end,
        title: b.title,
        kind: b.kind,
        assigned: a ? a.label : undefined,
        done: !!(r.ticks || {})[b.id] || undefined,
      };
    });
  const wk = addDays(d, -6);
  const paces = {};
  for (const s of S.study.subjects)
    for (const k of ['lec', 'ws']) {
      const p = pace(s.id, k);
      if (p.n)
        paces[s.name + ' ' + KL[k]] =
          p.v.toFixed(1) + ' min per ' + (k === 'lec' ? 'page' : 'question');
    }
  const cap = S.capital.months[S.capital.months.length - 1];
  return {
    today: d,
    timeNow: clockNow(),
    template: modeFor(d),
    rules: [
      'Lectures before tutorial worksheets',
      'Chapters in order',
      'Partly done chapters first',
      ...S.study.subjects.filter(s => s.low).map(s => sname(s.id) + ' is always lowest priority'),
    ],
    todayBlocks: bl(d),
    tomorrowBlocks: bl(t2),
    studyQueue: queue()
      .slice(0, 20)
      .map(i => ({ key: i.key, task: i.label, estMins: i.est, partlyDone: i.part || undefined })),
    needConfirming: checks().length,
    yourPace: paces,
    last7Days: [...Array(7)].map((_, i) => {
      const x = addDays(wk, i);
      return { date: x, plannedStudyMins: plannedStudy(x), studiedMins: actualStudy(x) };
    }),
    sleepLast7: S.logs.sleep
      .filter(x => x.date >= wk)
      .map(x => ({ date: x.date, bed: x.bed, wake: x.wake })),
    openTodos: S.misc.todos
      .filter(x => !x.done)
      .map(x => ({ text: x.text, due: x.due || undefined })),
    otherLeftovers: S.misc.leftovers.filter(x => !x.done).map(x => x.text),
    countdowns: S.misc.countdowns
      .filter(c => c.date && c.date >= d)
      .map(c => ({ title: c.title, date: c.date })),
    promoPapers: S.study.papers
      .filter(p => p.status === 'todo')
      .map(p => ({ subject: sname(p.subj), title: p.title, date: p.date })),
    gpReadThisWeekMins: S.logs.gp
      .filter(x => x.status === 'read' && x.date >= weekStart(d))
      .reduce((a, x) => a + (+x.mins || 0), 0),
    capital: cap
      ? {
          month: cap.m,
          total: (+cap.cash || 0) + (+cap.inv || 0),
          target: S.capital.target,
          by: S.capital.endMonth,
        }
      : undefined,
  };
}
const AITASKS = {
  plan: [
    'Plan tomorrow',
    'Plan my study blocks for tomorrow from my study queue, following my rules and my pace. Keep it realistic.',
  ],
  today: [
    'Fix today',
    'Some of today has slipped. Re-plan the rest of today from now, keeping partly done work first.',
  ],
  review: [
    'Evening review',
    'Review today against the plan: what got done, what slipped, and one change for tomorrow. Be brief and honest.',
  ],
  week: [
    'Weekly summary',
    'Summarise my last 7 days: hours studied vs planned, sleep, and what to change next week.',
  ],
  brief: [
    'Morning briefing',
    'Give me a short morning briefing for today: the timetable highlights, what matters most, and a nudge to start.',
  ],
  ask: ['Ask anything', ''],
};
function aiPrompt() {
  const t = AITASKS[aiState.task];
  const ask = aiState.task === 'ask' ? aiState.ask : t[1];
  return `You are helping me run my study planner app. Here is my current data as JSON:\n\n${JSON.stringify(aiContext(), null, 1)}\n\nRequest: ${ask || '(write your question)'}\n\nAnswer in plain language first. If you suggest changes the app can apply, end with ONE fenced json block in exactly this shape (leave out parts you don't need):\n\`\`\`json\n{"assign":[{"date":"YYYY-MM-DD","blockId":"block id from the data","key":"optional studyQueue key","label":"what to do"}],"todos":[{"text":"...","due":"YYYY-MM-DD"}],"leftovers":[{"text":"..."}],"events":[{"date":"YYYY-MM-DD","start":"HH:MM","end":"HH:MM","title":"..."}]}\n\`\`\``;
}
function aiParse(txt) {
  const m = [...String(txt || '').matchAll(/```json\s*([\s\S]*?)```/g)].pop();
  if (!m) return null;
  try {
    const j = JSON.parse(m[1]);
    return j && typeof j === 'object' ? j : null;
  } catch (e) {
    return null;
  }
}
function aiApply(j) {
  let n = 0;
  for (const a of j.assign || []) {
    if (!a.date || !a.blockId || !a.label) continue;
    if (!dayBlocks(a.date).some(b => b.id === a.blockId)) continue;
    const r = dayRec(a.date);
    r.assign = r.assign || {};
    const it = a.key && queue().find(i => i.key === a.key);
    r.assign[a.blockId] = {
      key: it ? it.key : undefined,
      label: String(a.label).slice(0, 200),
      subj: it ? it.subj : '',
    };
    n++;
  }
  for (const t of j.todos || [])
    if (t.text) {
      S.misc.todos.push({
        id: 'td' + uid(),
        text: String(t.text).slice(0, 300),
        due: /^\d{4}-\d\d-\d\d$/.test(t.due || '') ? t.due : '',
        done: false,
      });
      n++;
    }
  for (const l of j.leftovers || [])
    if (l.text) {
      S.misc.leftovers.push({
        id: 'l' + uid(),
        text: String(l.text).slice(0, 300),
        date: today(),
        done: false,
      });
      n++;
    }
  for (const e of j.events || [])
    if (e.date && e.start && e.title) {
      S.sched.events.push({
        id: 'e' + uid(),
        date: e.date,
        start: e.start,
        end: e.end || e.start,
        title: String(e.title).slice(0, 200),
        kind: 'other',
      });
      n++;
    }
  save('sched', 1);
  save('misc', 1);
  render();
  return n;
}
