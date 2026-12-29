// Minimal deterministic test harness for Orbit. Runs the built index.html in headless Chromium with a fixed clock.
// Usage: node tests/run.js [filter]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');
const tests = [];
const test = (name, fn) => tests.push({ name, fn });
let browser;
// Boot a fresh app profile. data: sections to put in localStorage; now: ISO local time for the fixed clock.
async function boot({ data, now = '2026-12-07T09:00:00', extra = {}, init, url, block, gl } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'Asia/Singapore', serviceWorkers: url ? 'allow' : 'block' });
  if (block) await ctx.route(block, r => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.install({ time: new Date(now + '+08:00') });
  // The space scene is drawn only in tests that ask for it: drawing it thousands of times would make every test slow.
  if (!gl) await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...x) { return k === 'webgl' ? null : g.call(this, k, ...x); }; });
  if (init) await page.addInitScript(init);
  await page.addInitScript(([d, x]) => {
    // Seeded once only. Both stores are marked, because a busy browser can lose one of them on a reload.
    if (sessionStorage.getItem('__seeded') || localStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1'); localStorage.setItem('__seeded', '1');
    for (const k in d) localStorage.setItem('gyplanner:' + k, JSON.stringify(d[k]));
    for (const k in x) localStorage.setItem(k, typeof x[k] === 'string' ? x[k] : JSON.stringify(x[k]));
  }, [data || {}, extra]);
  await page.goto(url || APP);
  await page.waitForFunction(() => typeof window.__orbitEval === 'function', null, { timeout: 8000 }).catch(() => { throw new Error('app did not boot: ' + errors.join('; ')) });
  const ev = (code) => page.evaluate(c => { const r = window.__orbitEval(c); return r === undefined ? null : JSON.parse(JSON.stringify(r)); }, code);
  return { page, ctx, ev, errors, close: () => ctx.close() };
}
function assert(cond, msg) { if (!cond) throw new Error('Assertion failed: ' + msg); }
function eq(a, b, msg) { const A = JSON.stringify(a), B = JSON.stringify(b); if (A !== B) throw new Error(`${msg || 'not equal'}\n   got:      ${A}\n   expected: ${B}`); }
async function run(filter) {
  browser = await chromium.launch();
  let pass = 0, fail = 0; const t0 = Date.now();
  for (const t of tests) {
    if (filter && !t.name.toLowerCase().includes(filter.toLowerCase())) continue;
    try { await t.fn(); pass++; console.log('  ok   ' + t.name); }
    catch (e) { fail++; console.log('  FAIL ' + t.name + '\n       ' + String(e.message || e).split('\n').join('\n       ')); }
  }
  await browser.close();
  console.log(`\n${pass} passed, ${fail} failed (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  process.exitCode = fail ? 1 : 0;
}
// Serve the repo root over http on a random port (for service worker tests).
// answer(request, response): optional, returns true when it has dealt with a request itself (an error page, or no answer at all).
function serve(dir, answer) {
  const http = require('http'); const root = dir || path.resolve(__dirname, '..');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
  const srv = http.createServer((q, r) => { if (answer && answer(q, r)) return; let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; const p = path.join(root, f); if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() })));
}
module.exports = { test, boot, assert, eq, run, serve, fixture: require('./fixture') };
