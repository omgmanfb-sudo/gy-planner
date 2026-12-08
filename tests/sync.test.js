// Two simulated devices sharing one fake Supabase table, to test that sync never silently overwrites newer data.
const { test, boot, assert, eq, fixture } = require('./harness');

function cloud() {
  const rows = {}; const offline = {};
  return { rows, offline, async handle(dev, q) {
    if (offline[dev]) return { data: null, error: { message: 'Failed to fetch' } };
    const key = s => 'u1:' + s; const f = q.f || {};
    const match = r => Object.entries(f).every(([k, v]) => String(r[k]) === String(v));
    const all = Object.values(rows);
    if (q.op === 'select') { const d = all.filter(match).map(r => ({ ...r })); return { data: q.single ? (d[0] || null) : d, error: null }; }
    if (q.op === 'upsert') { rows[key(q.row.section)] = { ...q.row, user_id: 'u1' }; return { data: null, error: null }; }
    if (q.op === 'insert') { if (rows[key(q.row.section)]) return { data: null, error: { message: 'duplicate key value 23505' } }; rows[key(q.row.section)] = { ...q.row, user_id: 'u1' }; return { data: null, error: null }; }
    if (q.op === 'update') { const hit = all.filter(match); for (const r of hit) Object.assign(r, q.row); return { data: hit.map(r => ({ u: r.u })), error: null }; }
    return { data: null, error: { message: 'bad op' } };
  } };
}
const FAKE = `(() => {
  const mk = (table) => { const q = { table, op: 'select', f: {} }; const b = {
    select(c) { if (q.op === 'select') q.cols = c; return b; }, eq(k, v) { q.f[k] = v; return b; },
    maybeSingle() { q.single = true; return b; }, upsert(row) { q.op = 'upsert'; q.row = row; return b; },
    insert(row) { q.op = 'insert'; q.row = row; return b; }, update(row) { q.op = 'update'; q.row = row; return b; },
    then(res, rej) { return window.__cloud(JSON.stringify(q)).then(r => JSON.parse(r)).then(res, rej); } }; return b; };
  window.supabase = { createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u1', email: 't@example.com' } } } }), onAuthStateChange() {} },
    from: mk, channel() { const c = { on() { return c; }, subscribe() { return c; } }; return c; }, removeChannel() {},
    functions: { invoke: async () => ({ data: null, error: { message: 'no functions in test' } }) } }) };
})();`;
async function device(c, name, data) {
  const a = await boot({ data, extra: { 'gyplanner:supabase': { url: 'https://abcdefghijklmnop.supabase.co', key: 'x'.repeat(40) } },
    init: FAKE });
  await a.page.exposeFunction('__cloud', async q => JSON.stringify(await c.handle(name, JSON.parse(q))));
  await a.page.reload(); await a.page.waitForFunction(() => typeof window.__orbitEval === 'function');
  return a;
}
const settle = async (...ds) => { for (let i = 0; i < 3; i++) for (const d of ds) { await d.page.evaluate(() => window.dispatchEvent(new Event('online'))); await d.page.clock.runFor(1500); await d.page.waitForTimeout(150); } };
const todos = async d => (await d.ev(`S.misc.todos.map(t=>t.text)`)).sort();
const cloudTodos = c => JSON.parse(c.rows['u1:misc'].json).todos.map(t => t.text).sort();
const addTodo = (d, text) => d.ev(`S.misc.todos.push({id:'t'+uid(),text:${JSON.stringify(text)},due:'',subj:'',done:false});save('misc',1)`);

test('sync: first device uploads, second device downloads', async () => {
  const c = cloud(); const A = await device(c, 'A', fixture()); await settle(A);
  assert(c.rows['u1:study'] && c.rows['u1:misc'], 'all sections uploaded');
  const B = await device(c, 'B', {}); await settle(B);
  eq(await B.ev(`S.study.subjects.length`), 4, 'B received subjects');
  await A.close(); await B.close();
});

test('sync: an edit on one device reaches the other when it has no unsent changes', async () => {
  const c = cloud(); const A = await device(c, 'A', fixture()); await settle(A);
  const B = await device(c, 'B', {}); await settle(B);
  await addTodo(A, 'From A'); await settle(A, B);
  eq(await todos(B), ['From A']);
  eq(await B.ev(`conflictSecs()`), []);
  await A.close(); await B.close();
});

test('sync: offline edits on two devices are never silently overwritten', async () => {
  const c = cloud(); const A = await device(c, 'A', fixture()); await settle(A);
  const B = await device(c, 'B', {}); await settle(B);
  c.offline.A = true;
  await addTodo(A, 'Offline on A'); await settle(A);
  await addTodo(B, 'Online on B'); await settle(B);
  eq(cloudTodos(c), ['Online on B'], 'cloud has B');
  c.offline.A = false; await settle(A);
  eq(await todos(A), ['Offline on A'], 'A kept its unsent edit');
  eq(cloudTodos(c), ['Online on B'], 'A did not overwrite the cloud');
  eq(await A.ev(`conflictSecs()`), ['misc'], 'conflict flagged on A');
  // the user picks "combine"
  await A.ev(`resolveConflict('misc','merge')`); await settle(A, B);
  eq(cloudTodos(c), ['Offline on A', 'Online on B'], 'cloud now has both');
  eq(await todos(B), ['Offline on A', 'Online on B'], 'B gets both');
  eq(await A.ev(`conflictSecs()`), []);
  await A.close(); await B.close();
});

test('sync: a stale upload is rejected by the compare-and-set write', async () => {
  const c = cloud(); const A = await device(c, 'A', fixture()); await settle(A);
  // someone else changed the cloud copy behind A's back
  const r = c.rows['u1:misc']; const j = JSON.parse(r.json); j.todos = [{ id: 'x', text: 'Elsewhere' }]; r.json = JSON.stringify(j); r.u = r.u + 5000;
  await addTodo(A, 'Mine'); await A.page.clock.runFor(1500); await A.page.waitForTimeout(200);
  eq(cloudTodos(c), ['Elsewhere'], 'cloud not overwritten');
  eq(await A.ev(`conflictSecs()`), ['misc']);
  await A.ev(`resolveConflict('misc','theirs')`);
  eq(await todos(A), ['Elsewhere'], 'chose the other version');
  const hist = await A.ev(`(histGet().misc||[]).some(x=>x.j.includes('Mine'))`);
  assert(hist, 'this device version kept in history');
  await A.close();
});

test('merge: records combined by id, this device wins on the same id, nothing lost', async () => {
  const a = await boot({ data: fixture() });
  const r = await a.ev(`mergeSection({todos:[{id:1,text:'a2'},{id:2,text:'b'}],days:{x:{n:1}},v:1},{todos:[{id:1,text:'a1'},{id:3,text:'c'}],days:{y:{n:2}},v:2})`);
  eq(r, { todos: [{ id: 1, text: 'a2' }, { id: 2, text: 'b' }, { id: 3, text: 'c' }], days: { x: { n: 1 }, y: { n: 2 } }, v: 1 });
  await a.close();
});

test('sync: "keep mine" uploads this device version over the other, and the other copy is kept in history', async () => {
  const c = cloud(); const A = await device(c, 'A', fixture()); await settle(A);
  const r = c.rows['u1:misc']; const j = JSON.parse(r.json); j.todos = [{ id: 'x', text: 'Elsewhere' }]; r.json = JSON.stringify(j); r.u = r.u + 5000;
  await addTodo(A, 'Mine'); await A.page.clock.runFor(1500); await A.page.waitForTimeout(200);
  eq(await A.ev(`conflictSecs()`), ['misc']);
  await A.ev(`resolveConflict('misc','mine')`); await settle(A);
  eq(cloudTodos(c), ['Mine'], 'cloud now has this device version');
  assert(await A.ev(`(histGet().misc||[]).some(x=>x.j.includes('Elsewhere'))`), 'other version kept in history');
  eq(await A.ev(`conflictSecs()`), []);
  await A.close();
});
