// Tests for the v2 design: navigation on each screen size, dialogs, the folded timetable, colours and fit.
const { test, boot, assert, eq, fixture } = require('./harness');
const NAV = `[['side','#side'],['tabs','nav.bottom']].filter(([k,s])=>getComputedStyle(document.querySelector(s)).display!=='none').map(x=>x[0])`;
const EVERY = `(()=>{const sub={study:['chapters','left','time','papers','errors'],school:['week','hw','tt','dates'],trading:['trades','nightly','learn','stats','rules']};return navShown().map(n=>n[0]).concat(['more']).flatMap(p=>(sub[p]||['']).map(t=>[p,t]))})()`;

test('design: phone and upright iPad show tabs, a wide window shows the sidebar', async () => {
  const a = await boot({ data: fixture() });
  eq(await a.ev(NAV), ['side'], 'wide window');
  await a.page.click('#sbtn');
  eq(await a.ev(NAV), ['tabs'], 'sidebar hidden');
  await a.page.reload(); await a.page.waitForFunction(() => window.__orbitEval);
  eq(await a.ev(NAV), ['tabs'], 'the choice is remembered');
  await a.page.setViewportSize({ width: 820, height: 1180 });
  eq(await a.ev(NAV), ['tabs'], 'upright iPad');
  await a.page.click('#sbtn');
  eq(await a.ev(NAV), ['side'], 'sidebar opens over the page');
  await a.page.click('#side a[href="#schedule"]'); await a.page.waitForFunction(() => document.documentElement.classList.contains('side-off'));
  eq([await a.ev(NAV), await a.ev('location.hash')], [['tabs'], '#schedule'], 'picking a page closes it');
  await a.page.setViewportSize({ width: 430, height: 932 });
  eq(await a.ev(NAV), ['tabs'], 'phone');
  eq(a.errors, [], 'errors'); await a.close();
});

test('design: no page scrolls sideways on iPad, a small window or with extra large text', async () => {
  const a = await boot({ data: fixture() });
  const pages = await a.ev(EVERY);
  for (const [w, size] of [[820, 'm'], [1180, 'm'], [900, 'xl'], [390, 'xl'], [1000, 's']]) {
    await a.page.setViewportSize({ width: w, height: 900 });
    await a.ev(`S.settings.ui.size='${size}';applyUI()`);
    const bad = await a.ev(`${JSON.stringify(pages)}.filter(([p,t])=>{location.hash='#'+p;if(t)tabs[p]=t;render();return document.documentElement.scrollWidth>window.innerWidth+1}).map(x=>x.join('/'))`);
    eq(bad, [], `wider than ${w} at text size ${size}`);
  }
  await a.close();
});

test('design: finished blocks fold away and can still be opened and unticked', async () => {
  const a = await boot({ data: fixture(), now: '2026-12-07T20:00:00' });
  const ids = await a.ev(`(()=>{location.hash='#today';const d=today(),b=dayBlocks(d).slice(0,3);for(const x of b)(dayRec(d).ticks=dayRec(d).ticks||{})[x.id]=true;render();return b.map(x=>x.id)})()`);
  assert(await a.page.locator('.earlier').count() === 1, 'one folded group');
  assert(!(await a.page.locator('.earlier input[type=checkbox]').first().isVisible()), 'closed at first');
  await a.page.click('.earlier summary');
  await a.page.locator('.earlier input[type=checkbox]').first().click();
  assert(!(await a.ev(`dayRec(today()).ticks['${ids[0]}']`)), 'unticked');
  eq(a.errors, [], 'errors'); await a.close();
});

test('design: a tap outside never loses typed text; the close button and Escape close', async () => {
  const a = await boot({ data: fixture() });
  const open = () => a.page.evaluate(() => document.querySelector('#modal').classList.contains('on'));
  await a.page.click('#fab'); await a.page.mouse.click(5, 5);
  eq(await open(), false, 'untouched: a tap outside closes');
  await a.page.click('#fab'); await a.page.fill('#mbox input[name=text]', 'Buy batteries'); await a.page.mouse.click(5, 5);
  eq(await open(), true, 'typed: stays open');
  eq(await a.page.inputValue('#mbox input[name=text]'), 'Buy batteries', 'text kept');
  await a.page.click('.shx'); eq(await open(), false, 'close button');
  await a.page.click('#fab'); await a.page.keyboard.press('Escape'); eq(await open(), false, 'Escape');
  await a.close();
});

test('design: updating moves only the old default look, never a colour or font you chose', async () => {
  const look = async ui => {
    const d = fixture(); d.settings.ui = ui;
    const a = await boot({ data: d }); const r = await a.ev(`[ui().palette,ui().font,ui().accent,ui().size]`); await a.close(); return r;
  };
  eq(await look({ palette: 'classic', font: 'figtree', size: 'l' }), ['orbit', 'system', '', 'l'], 'old defaults');
  eq(await look({ palette: 'mint', font: 'serif' }), ['mint', 'serif', '', 'm'], 'chosen palette and font');
  eq(await look({ palette: 'classic', accent: '#ff0000', font: 'mono' }), ['classic', 'mono', '#ff0000', 'm'], 'custom colour');
  eq(await look({ palette: 'classic', font: 'figtree', look: 2 }), ['classic', 'figtree', '', 'm'], 'chosen again after updating');
});

test('design: text in the accent colour is readable with every palette, background and custom colour', async () => {
  const a = await boot({ data: fixture() });
  const bad = await a.page.evaluate(() => {
    const E = window.__orbitEval, out = [], x = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    const lum = c => { x.fillStyle = c; x.fillRect(0, 0, 1, 1); const f = v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; const d = x.getImageData(0, 0, 1, 1).data; return 0.2126 * f(d[0]) + 0.7152 * f(d[1]) + 0.0722 * f(d[2]); };
    const con = (a, b) => { a = lum(a); b = lum(b); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    const p = document.body.appendChild(document.createElement('p'));
    const get = v => { p.style.color = `var(${v})`; return getComputedStyle(p).color; };
    for (const mode of ['light', 'dark']) for (const tint of E('Object.keys(TINTS)')) for (const [pal, acc] of E('Object.keys(PALETTES)').map(k => [k, '']).concat([['orbit', '#ffff00'], ['orbit', '#101010'], ['orbit', '#777777']])) {
      E(`Object.assign(S.settings.ui,${JSON.stringify({ mode, tint, palette: pal, accent: acc })});applyUI()`);
      for (const [f, b] of [['--acc', '--card'], ['--hiink', '--hi'], ['--ink', '--bg'], ['--mute', '--bg']]) { const c = con(get(f), get(b)); if (c < 4.5) out.push(`${mode} ${tint} ${pal}${acc} ${f}/${b} ${c.toFixed(2)}`); }
    }
    return out;
  });
  eq(bad, [], 'under 4.5:1'); await a.close();
});
