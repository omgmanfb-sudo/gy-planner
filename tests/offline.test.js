const { test, boot, assert, eq, fixture, serve } = require('./harness');

test('offline: after one visit the app opens and saves with no network (service worker)', async () => {
  const srv = await serve();
  try {
    const a = await boot({ data: fixture(), url: srv.url });
    await a.page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 8000 })
      .catch(async () => { await a.page.reload(); await a.page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 8000 }); });
    await a.page.waitForTimeout(300);
    await a.ctx.setOffline(true);
    await a.page.reload();
    await a.page.waitForFunction(() => typeof window.__orbitEval === 'function', null, { timeout: 8000 });
    await a.ev(`location.hash='#study';render()`);
    assert(/Revision/.test(await a.page.textContent('main')), 'revision page renders offline');
    await a.ev(`FORM.qa({t:'todo',text:'Offline todo'})`);
    await a.page.reload();
    await a.page.waitForFunction(() => typeof window.__orbitEval === 'function', null, { timeout: 8000 });
    eq(await a.ev(`S.misc.todos.some(t=>t.text==='Offline todo')`), true, 'change made offline survives a reload');
    await a.close();
  } finally { srv.close(); }
});

test('gate: core app fully works with every outside service blocked (no sync, AI, Google, CDN)', async () => {
  const a = await boot({ data: fixture(), block: /^https?:\/\// });
  for (const p of ['today', 'schedule', 'study', 'school', 'focus', 'review', 'sky', 'todo', 'gp', 'sleep', 'habits', 'driving', 'settings', 'ai']) {
    await a.ev(`location.hash='#${p}';render()`);
    assert((await a.page.textContent('main')).length > 50, p + ' renders');
  }
  await a.ev(`planDay(today(),true)`);
  assert(Object.keys(await a.ev(`S.sched.days[today()].assign`)).length > 0, 'planning works offline');
  await a.ev(`FORM.hwAdd({kind:'hw',title:'Tut',subj:'math',due:'2026-12-09',est:'30'})`);
  eq(await a.ev(`JSON.parse(localStorage.getItem('gyplanner:study')).hw.length`), 1, 'saved on device');
  eq(a.errors.length, 0, a.errors.join('|'));
  await a.close();
});

test('offline: a GitHub error page or no answer opens the saved copy, and never replaces it', async () => {
  let mode = 'ok';
  const srv = await serve(null, (q, r) => {
    if (mode === 'ok' || !/\/(index\.html)?$/.test(q.url)) return false;
    if (mode === 'error') { r.writeHead(503, { 'content-type': 'text/html' }); r.end('<h1>Unicorn!</h1>'); }
    return true; // 'silent': connected, but never answers
  });
  try {
    const a = await boot({ data: fixture(), url: srv.url });
    const up = () => a.page.waitForFunction(() => typeof window.__orbitEval === 'function', null, { timeout: 9000 });
    await a.page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 8000 }).catch(() => a.page.reload());
    await a.page.waitForTimeout(300);
    mode = 'error'; await a.page.reload(); await up();
    await a.ctx.setOffline(true); await a.page.reload(); await up();
    await a.ctx.setOffline(false); mode = 'silent';
    const t = Date.now(); await a.page.reload({ timeout: 12000 }); await up();
    assert(Date.now() - t < 9000, 'opened after about 4 seconds: ' + (Date.now() - t));
    mode = 'ok'; await a.page.reload(); await up();
    eq(a.errors, []); await a.close();
  } finally { srv.close(); }
});
