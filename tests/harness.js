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
async function boot({ data, now = '2026-12-07T09:00:00', extra = {}, init } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'Asia/Singapore' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.install({ time: new Date(now + '+08:00') });
  if (init) await page.addInitScript(init);
  await page.addInitScript(([d, x]) => {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    for (const k in d) localStorage.setItem('gyplanner:' + k, JSON.stringify(d[k]));
    for (const k in x) localStorage.setItem(k, typeof x[k] === 'string' ? x[k] : JSON.stringify(x[k]));
  }, [data || {}, extra]);
  await page.goto(APP);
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
module.exports = { test, boot, assert, eq, run, fixture: require('./fixture') };
