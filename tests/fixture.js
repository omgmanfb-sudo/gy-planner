// Synthetic test data (no personal data). Returns fresh copies.
const ch = (n, title, lec = 'todo', ws = 'todo', tys = 'todo', extra = {}) => Object.assign({ n, title, lec: { s: lec, d: 0, t: 0 }, ws: { s: ws, d: 0, t: 0 }, tys: { s: tys }, conf: 0, note: '' }, extra);
const blocks = [
  ['b1', '08:00', '08:30', 'Breakfast', 'meal'],
  ['b2', '08:30', '10:30', 'Study A', 'study'],
  ['b3', '10:30', '11:00', 'Break', 'break'],
  ['b4', '11:00', '13:00', 'Study B', 'study'],
  ['b5', '13:00', '14:00', 'Lunch', 'meal'],
  ['b6', '14:00', '15:30', 'Study C', 'study'],
  ['b7', '22:30', '00:30', 'Night study', 'study'],
  ['b8', '00:30', '07:30', 'Sleep', 'sleep'],
].map(([id, start, end, title, kind]) => ({ id, start, end, title, kind }));
const wk = b => ({ 0: b, 1: b, 2: b, 3: b, 4: b, 5: b, 6: b });
module.exports = () => JSON.parse(JSON.stringify({
  settings: { name: 'Test', wakeTarget: '07:30', bedTarget: '23:30', alertMins: 10, mode: 'auto', holidayStart: '2026-11-29', holidayEnd: '2027-01-10', termStart: '2027-01-11', links: [] },
  study: {
    subjects: [
      { id: 'chem', name: 'H2 Chemistry', code: '9476', color: '#10b981', chapters: [ch(1, 'Atoms', 'done', 'done'), ch(2, 'Bonding', 'done', 'prog'), ch(3, 'Energetics')] },
      { id: 'phys', name: 'H2 Physics', code: '9478', color: '#3b82f6', chapters: [ch(1, 'Kinematics', 'done', 'done', 'done'), ch(2, 'Forces')] },
      { id: 'math', name: 'H2 Mathematics', code: '9758', color: '#8b5cf6', chapters: [ch(1, 'Functions', 'prog'), ch(2, 'Graphs')] },
      { id: 'econ', name: 'H1 Economics', code: '8843', color: '#f97316', low: true, chapters: [ch(1, 'Scarcity'), ch(2, 'Markets')] },
    ],
    sessions: [], papers: [], errors: [],
  },
  sched: { templates: { holiday: wk(blocks), term: wk(blocks) }, days: {}, events: [] },
  logs: { sleep: [], gp: [], habits: {}, timer: null, reviews: {}, checkins: {} },
  trading: { trades: [], nightly: [], courses: [], rules: '' },
  capital: { target: 10000, startMonth: '2026-11', endMonth: '2027-11', months: [] },
  misc: { countdowns: [], habits: [], todos: [], leftovers: [], driving: { date: '', passMark: 45, outOf: 50, mocks: [], checklist: [] } },
}));
