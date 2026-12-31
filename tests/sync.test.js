// Two simulated devices sharing one fake Supabase table, to test that sync never silently overwrites newer data.
const { test, boot, assert, eq, fixture } = require('./harness');

function cloud() {
  const rows = {}; const offline = {}, lost = {}; const alerts = { rows: [], uploads: 0 };
  return { rows, offline, lost, alerts, async handle(dev, q) {
    // lost: the upload arrives, but the device never hears back
    if (lost[dev]) { lost[dev] = false; if (q.op === 'update') { await this.handle(dev, q); offline[dev] = true; } }
    if (offline[dev]) return { data: null, error: { message: 'Failed to fetch' } };
    if (q.table === 'alerts') {
      if (q.op === 'delete') alerts.rows = alerts.rows.filter(r => !(q.gt && r.at > q.gt.at));
      if (q.op === 'insert') { alerts.rows = alerts.rows.concat(q.row); alerts.uploads++; }
      return { data: q.op === 'select' ? alerts.rows : null, error: null };
    }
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
    select(c) { if (q.op === 'select') q.cols = c; return b; }, eq(k, v) { q.f[k] = v; return b; }, gt(k, v) { q.gt = { [k]: v }; return b; },
    maybeSingle() { q.single = true; return b; }, limit() { return b; }, upsert(row) { q.op = 'upsert'; q.row = row; return b; },
    insert(row) { q.op = 'insert'; q.row = row; return b; }, update(row) { q.op = 'update'; q.row = row; return b; }, delete() { q.op = 'delete'; return b; },
    then(res, rej) { if (window.__serverClock) window.__fetch('https://abcdefghijklmnop.supabase.co/rest/v1/' + table); return window.__cloud(JSON.stringify(q)).then(r => JSON.parse(r)).then(res, rej); } }; return b; };
  window.supabase = { createClient: (u, k, o) => (window.__fetch = o.global.fetch, {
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
// Waits for something to become true, moving the device's clock on, so a busy computer can't fail a test.
const until = async (d, ok) => { for (let i = 0; i < 40 && !(await ok()); i++) { await d.page.clock.runFor(500); await d.page.waitForTimeout(50); } };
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

// A chat or another project edits the schedule straight in the cloud table, the safe way: with a new, higher u.
const T = '2026-12-07';
const planned = () => { const f = fixture(); f.settings.pushAcct = true; f.sched.days[T] = { assign: { b4: { key: 'phys:2:lec', label: 'Old label', subj: 'phys' }, b2: { key: 'math:1:lec', label: 'Maths', subj: 'math' } }, ticks: {}, note: '' }; return f; };
const outside = (c, fn) => { const r = c.rows['u1:sched']; const j = JSON.parse(r.json); fn(j.days[T]); r.json = JSON.stringify(j); r.u += 5000; };
const cloudDay = c => JSON.parse(c.rows['u1:sched'].json).days[T];

test('sync: combine keeps a label changed elsewhere and this device’s own unsent changes', async () => {
  const c = cloud(); const A = await device(c, 'A', planned()); await settle(A);
  c.offline.A = true;
  await A.ev(`(()=>{const r=dayRec('${T}');r.ticks.b1=true;delete r.assign.b2;save('sched')})()`); await settle(A);
  outside(c, d => { d.assign.b4 = { label: 'New label', subj: 'chem' }; d.assign.b6 = { label: 'New slot', subj: 'math' }; });
  c.offline.A = false; await settle(A);
  eq(await A.ev(`conflictSecs()`), ['sched']);
  await A.ev(`ACT.cfOpen({s:'sched'})`);
  assert(/Keeps the changes from both/.test(await A.page.textContent('#mbox')), 'dialog says what combining does');
  await A.page.click('[data-act=cfDo][data-h=merge]'); await settle(A);
  eq(cloudDay(c).assign, { b4: { label: 'New label', subj: 'chem' }, b6: { label: 'New slot', subj: 'math' } }, 'new labels kept whole, removed slot stays removed');
  eq(cloudDay(c).ticks, { b1: true }, 'the tick is kept');
  eq(await A.ev(`conflictSecs()`), []);
  eq(A.errors, []); await A.close();
});

test('sync: a device already in use before v1.3 gets its shared copy at the next sync', async () => {
  const c = cloud(); const A = await device(c, 'A', planned()); await settle(A);
  await A.ev(`SECS.forEach(s=>localStorage.removeItem('gyplanner:basecopy:'+s))`); await settle(A);
  assert(await A.ev(`!!baseCopyOf('sched')`), 'copy restored');
  await A.close();
});

test('sync: a label changed elsewhere refreshes queued reminders and Google; an unchanged queue is left alone', async () => {
  const c = cloud(); const A = await device(c, 'A', planned()); await settle(A);
  await A.page.clock.runFor(12000); await A.page.waitForTimeout(200);
  assert(c.alerts.rows.some(x => x.body.includes('Old label')), 'first queue');
  await A.ev(`S.settings.gsyncOn=true`); const g0 = await A.ev(`gsT`);
  outside(c, d => { d.assign.b4 = { label: 'New label', subj: 'chem' }; });
  await settle(A); await A.page.clock.runFor(12000); await A.page.waitForTimeout(300);
  assert(c.alerts.rows.some(x => x.body.includes('New label')) && !c.alerts.rows.some(x => x.body.includes('Old label')), 'queue has the new label');
  assert(await A.ev(`gsT`) !== g0, 'Google update scheduled');
  const n = c.alerts.uploads;
  outside(c, d => { d.note = 'nothing to remind about'; });
  await settle(A); await A.page.clock.runFor(12000); await A.page.waitForTimeout(300);
  eq(await A.ev(`S.sched.days['${T}'].note`), 'nothing to remind about');
  eq(c.alerts.uploads, n, 'no needless upload');
  await A.close();
});

test('alerts: refreshing the queue leaves an alert that is due right now alone, so it is sent once', async () => {
  const c = cloud(); const A = await device(c, 'A', planned()); await settle(A);
  await A.page.clock.runFor(12000); await A.page.waitForTimeout(200);
  const now = await A.ev('Date.now()');
  const due = { at: new Date(now - 5000).toISOString(), title: 'Due now', body: 'starts now', tag: 'due' };
  c.alerts.rows.push(due);
  await A.ev(`(pushUpload(),1)`); await A.page.waitForTimeout(300);
  eq(c.alerts.rows.filter(r => r.at <= new Date(now).toISOString()), [due], 'the due alert is untouched and not added again');
  const tags = c.alerts.rows.map(r => r.tag); eq(tags.length, new Set(tags).size, 'nothing queued twice');
  await A.close();
});

test('merge: with the shared version known, one-sided changes and deletions are kept, both-sided go to this device', async () => {
  const a = await boot({ data: fixture() });
  const m = (x, y, b) => a.ev(`mergeSection(${JSON.stringify(x)},${JSON.stringify(y)},${JSON.stringify(b)})`);
  const base = { l: [{ id: 1, t: 'a' }, { id: 2, t: 'b' }, { id: 3, t: 'c' }], k: { x: 1, y: 2 } };
  eq(await m({ l: [{ id: 1, t: 'mine' }, { id: 3, t: 'c' }, { id: 4, t: 'new' }], k: { x: 5, y: 2 } }, { k: { y: 7, x: 6 }, l: [{ t: 'theirs', id: 1 }, { t: 'b', id: 2 }, { id: 5, t: 'new2' }] }, base),
    { l: [{ id: 1, t: 'mine' }, { id: 4, t: 'new' }, { id: 5, t: 'new2' }], k: { x: 5, y: 7 } });
  eq(await m({ l: [{ id: 1, t: 'a' }, { id: 3, t: 'c' }] }, { l: [{ id: 1, t: 'a' }, { id: 2, t: 'edited' }, { id: 3, t: 'c' }] }, base), { l: [{ id: 1, t: 'a' }, { id: 3, t: 'c' }, { id: 2, t: 'edited' }] }, 'deleted here but edited there: kept');
  eq(await m({ l: [{ id: 1, t: 'a' }, { id: 1, t: 'twin' }] }, { l: [{ id: 2, t: 'b' }] }, null), { l: [{ id: 1, t: 'a' }, { id: 1, t: 'twin' }, { id: 2, t: 'b' }] }, 'a repeated id loses nothing');
  eq(await m({ assign: { b: { label: 'mine', subj: 's' } } }, { assign: { b: { key: 'k', label: 'theirs', subj: 't' } } }, null), { assign: { b: { label: 'mine', subj: 's' } } }, 'a slot is never half and half');
  await a.close();
});

test('sync: each device keeps its own text size, while other appearance choices still sync', async () => {
  const zoom = d => d.ev(`[textSize(),document.body.style.zoom]`);
  const pick = (d, f, v) => d.page.click(`[data-act=uiSet][data-f=${f}][data-v=${v}]`);
  // Both devices come from v2, where the size was shared: each starts with the size it was showing.
  const old = fixture(); old.settings.ui = { size: 'l', look: 2 };
  const c = cloud(); const A = await device(c, 'A', old); await settle(A);
  const B = await device(c, 'B', old); await settle(B);
  eq([await zoom(A), await zoom(B)], [['l', '1.1'], ['l', '1.1']], 'nothing changes on updating');
  for (const d of [A, B]) await d.ev(`location.hash='#appearance'`);
  await pick(B, 'size', 'm'); await settle(B, A);
  eq([await zoom(A), await zoom(B)], [['l', '1.1'], ['m', '1']], 'B is normal, A stays large');
  eq(await B.page.getAttribute('[data-f=size][data-v=m]', 'aria-pressed'), 'true', 'the picked size is marked');
  await pick(A, 'mode', 'dark'); await settle(A, B);
  eq(await B.ev(`ui().mode`), 'dark', 'light or dark still syncs');
  // A device still on v2 saves a size to the shared settings: it changes nothing here.
  await A.ev(`S.settings.ui.size='xl';save('settings')`); await settle(A, B);
  for (const d of [A, B]) { await d.page.reload(); await d.page.waitForFunction(() => window.__orbitEval); await settle(d); }
  eq([await zoom(A), await zoom(B)], [['l', '1.1'], ['m', '1']], 'kept after reopening');
  // A new device starts at Normal, whatever the others use.
  const N = await device(c, 'N', {}); await settle(N);
  eq(await zoom(N), ['m', '1'], 'new device');
  // Resetting the look on one device leaves the other's text size alone.
  await A.ev(`ACT.uiReset()`); await pick(B, 'size', 's'); await settle(A, B);
  eq([await zoom(A), await zoom(B), await B.ev(`ui().mode`)], [['m', '1'], ['s', '0.9'], 'system'], 'reset');
  eq([await A.ev(`conflictSecs()`), await B.ev(`conflictSecs()`)], [[], []], 'no conflicts');
  eq([A.errors, B.errors, N.errors], [[], [], []], 'errors');
  for (const d of [A, B, N]) await d.close();
});

test('sync: an upload whose answer was lost is not mistaken for a change from another device', async () => {
  const c = cloud(); const A = await device(c, 'A', fixture()); await settle(A);
  const B = await device(c, 'B', {}); await settle(B);
  c.lost.A = true; await addTodo(A, 'Sent'); await until(A, () => c.offline.A);
  eq([cloudTodos(c), await A.ev(`isDirty('misc')`)], [['Sent'], true], 'it arrived, but A does not know');
  // more changes while still offline, then the app is closed and opened again
  await addTodo(A, 'Later'); await settle(A); await addTodo(A, 'Even later'); await settle(A);
  c.offline.A = false; await A.page.waitForTimeout(400); // lets the browser finish writing its storage
  await A.page.reload(); await A.page.waitForFunction(() => typeof window.__orbitEval === 'function'); eq((await todos(A)).length, 3, 'all three are on A');
  await until(A, () => cloudTodos(c).length === 3); await settle(A, B);
  eq(await A.ev(`conflictSecs()`), [], 'no false warning');
  eq([cloudTodos(c), await todos(B)], [['Even later', 'Later', 'Sent'], ['Even later', 'Later', 'Sent']], 'everything arrives everywhere');
  eq(await A.ev(`[isDirty('misc'),smGet().misc.sent]`), [false, []], 'nothing left waiting');
  // a real change from another device in the same situation is still caught
  c.lost.A = true; await addTodo(A, 'A again'); await until(A, () => c.offline.A);
  await settle(B); await addTodo(B, 'B on top'); await settle(B);
  await addTodo(A, 'A unsent'); c.offline.A = false; await settle(A);
  eq(await A.ev(`conflictSecs()`), ['misc'], 'a real conflict is still flagged');
  await A.close(); await B.close();
});

test('history: homework that just arrived from another device can be deleted and brought back', async () => {
  const c = cloud(); const A = await device(c, 'A', fixture()); await settle(A);
  const B = await device(c, 'B', {}); await settle(B);
  await B.ev(`CHG.chConf({dataset:{s:'chem',n:1},value:'3'})`); await settle(B, A);
  await B.ev(`CHG.chConf({dataset:{s:'chem',n:1},value:'4'})`); await settle(B, A);
  await A.ev(`FORM.hwAdd({kind:'hw',title:'From A',subj:'math',due:'2026-12-10',est:'30'})`); await settle(A, B);
  await B.ev(`ACT.hwDel({id:S.study.hw[0].id})`);
  eq(await B.ev(`S.study.hw.length`), 0);
  const t = await B.ev(`histGet().study.filter(x=>x.j.includes('From A')).pop()?.t`); assert(t, 'a copy holds it');
  await B.ev(`ACT.histDo({s:'study',t:'${t}'})`);
  eq(await B.ev(`S.study.hw.map(h=>h.title)`), ['From A'], 'and restoring it works');
  await A.close(); await B.close();
});

// The devices' own clocks are set apart, like a computer that runs 4 seconds ahead. The server answers with its own time, in whole seconds.
// time.ms is the true time. Each device's clock stands still until go() moves it, so the test decides every moment.
const apart = async (c, name, data, time, skew) => {
  const d = await device(c, name, data);
  d.set = () => d.page.clock.setFixedTime(time.ms + skew);
  d.go = async ms => { await d.set(); await d.page.clock.runFor(ms); };
  await d.set();
  await d.ctx.route('**/rest/v1/**', r => r.fulfill({ status: 200, body: '[]', headers: { date: new Date(time.ms).toUTCString(), 'access-control-allow-origin': '*', 'access-control-expose-headers': 'Date' } }));
  await d.page.evaluate(() => { window.__serverClock = true; });
  return d;
};
// Moves the true time on in small steps, with every device asking the server along the way.
const ask = async (time, ds, n = 12) => { for (let i = 0; i < n; i++) { time.ms += 337; for (const d of ds) { await d.go(337); await d.page.evaluate(() => PlannerSB.askTime()); } await ds[0].page.waitForTimeout(20); } };
const START = Date.parse('2026-12-07T09:00:00+08:00');
const shown = d => d.ev(`focusClock(S.logs.timer).text`);

test('timer: devices whose clocks differ show the same time, whichever one starts, pauses or resumes', async () => {
  const c = cloud(), time = { ms: START };
  const A = await apart(c, 'A', fixture(), time, 0); await settle(A); await A.set();
  const B = await apart(c, 'B', {}, time, 4400); await settle(B); await B.set();
  const both = [A, B], sync = async () => { await settle(...both); for (const d of both) await d.set(); };
  await ask(time, both);
  const off = await Promise.all(both.map(d => d.ev(`sharedNow()-${time.ms}`)));
  assert(off.every(x => Math.abs(x) <= 200), 'both know the true time: ' + off);
  for (const [one, two] of [[A, B], [B, A]]) {
    await one.ev(`(tabs.focusMode='p50',ACT.tStart())`); await sync();
    time.ms += 15000; for (const d of both) await d.set();
    eq([await shown(one), await shown(two)], ['49:45', '49:45'], 'running');
    await two.ev(`(ACT.tPause(),closeModal())`); await sync();
    time.ms += 60000; for (const d of both) await d.set();
    eq([await shown(one), await shown(two)], ['48:45', '48:45'], 'paused');
    await one.ev(`ACT.tResume()`); await sync();
    time.ms += 10000; for (const d of both) await d.set();
    eq([await shown(one), await shown(two)], ['48:35', '48:35'], 'resumed');
    await two.ev(`ACT.tCancel()`); await sync();
  }
  eq([await A.ev('conflictSecs()'), await B.ev('conflictSecs()'), A.errors, B.errors], [[], [], [], []]);
  await A.close(); await B.close();
});

test('timer: the difference is remembered for opening offline, and measured again when the clock is changed', async () => {
  const c = cloud(), time = { ms: START };
  const B = await apart(c, 'B', fixture(), time, 4400); await settle(B); await B.set();
  await ask(time, [B]);
  const add = await B.ev('SharedClock.add'); assert(Math.abs(add + 4400) <= 200, 'measured: ' + add);
  eq(await B.ev(`lsGet('clock')`), add, 'remembered');
  await B.page.evaluate(() => PlannerSB.onReply(Date.now(), Date.now() + 50, NaN)); eq(await B.ev('SharedClock.add'), add, 'an answer without a time changes nothing');
  // the device corrects its own clock
  B.set = () => B.page.clock.setFixedTime(time.ms); await B.set(); await ask(time, [B]);
  const now = await B.ev('SharedClock.add'); assert(Math.abs(now) <= 200, 'measured again: ' + now);
  await B.close();
});

test('timer: with both devices on the timer page, only the one that started it logs the sitting at the end', async () => {
  const c = cloud(), time = { ms: START };
  const A = await apart(c, 'A', fixture(), time, 0); await settle(A); await A.set();
  const B = await apart(c, 'B', {}, time, 4400); await settle(B); await B.set();
  await ask(time, [A, B]);
  for (const d of [A, B]) await d.ev(`location.hash='#focus'`);
  await A.ev(`(tabs.focusMode='p25',ACT.tStart())`); await settle(A, B);
  const open = d => d.page.evaluate(() => document.querySelector('#modal').classList.contains('on'));
  time.ms = await A.ev('S.logs.timer.at') + 1501000;
  await B.set(); await B.page.clock.runFor(1100);
  eq([await B.ev('S.logs.timer.phase'), await open(B), await B.page.textContent('#tclock')], ['focus', false, '0:00'], 'B waits');
  await A.set(); await A.page.clock.runFor(1100);
  eq([await A.ev('S.logs.timer.phase'), await open(A)], ['break', true], 'A asks to log it');
  await settle(A, B);
  eq([await B.ev('S.logs.timer.phase'), await open(B)], ['break', false], 'B follows');
  eq([await A.ev('conflictSecs()'), await B.ev('conflictSecs()')], [[], []], 'no conflict');
  // A is closed during the break, so B moves on by itself
  await A.close(); time.ms += 306000; await B.set(); await B.page.clock.runFor(1100);
  eq([await B.ev('S.logs.timer.phase'), await B.ev('S.logs.timer.dev===thisDevice()')], ['focus', true], 'B takes over');
  eq(B.errors, []); await B.close();
});

test('timer: finishing early on one device while the other shows Today', async () => {
  const c = cloud(), time = { ms: START };
  const A = await apart(c, 'A', fixture(), time, 0); await settle(A); await A.set();
  const B = await apart(c, 'B', {}, time, 4400); await settle(B); await B.set();
  await ask(time, [A, B]);
  await A.ev(`(location.hash='#focus',tabs.focusMode='p25',ACT.tStart())`); await settle(A, B);
  time.ms += 15 * 60e3; for (const d of [A, B]) await d.set();
  await A.ev(`(finishEarly(S.logs.timer),save('logs'))`); await settle(A, B);
  await B.ev(`(location.hash='#today',render())`);
  time.ms += 15000; await B.set(); await B.page.clock.runFor(2100);
  eq([await B.page.textContent('.hero .dial .mid b'), B.errors], ['0:00', []], 'B waits quietly');
  await A.set(); await A.page.clock.runFor(1100); await settle(A, B);
  eq([await A.ev('S.logs.timer'), await B.ev('S.logs.timer'), await A.ev('S.logs.places.length')], [null, null, 1], 'A logs it');
  eq([await A.ev('conflictSecs()'), await B.ev('conflictSecs()'), A.errors, B.errors], [[], [], [], []]);
  await A.close(); await B.close();
});
