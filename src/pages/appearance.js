// Appearance page: colours, fonts, menu and start page.

VIEWS.appearance = () => {
  const u = ui();
  const sw = (k, p) =>
    `<button class="swatch ${u.palette === k && !u.accent ? 'on' : ''}" aria-pressed="${u.palette === k && !u.accent}" data-act="uiSet" data-f="palette" data-v="${k}" title="${p.n}" aria-label="${p.n}" style="--a:${p.hi[0]};--b:${p.hi[1]}"><span></span>${p.n}</button>`;
  const seg = (f, opts, now = u[f]) =>
    `<div class="seg">${opts.map(([v, l]) => `<button class="${String(now) === v ? 'on' : ''}" aria-pressed="${String(now) === v}" data-act="uiSet" data-f="${f}" data-v="${v}">${l}</button>`).join('')}</div>`;
  return (
    top(
      'Appearance',
      'Colours, text and which pages you see. Changes sync to your other devices, except text size.',
    ) +
    `<div class="grid g2"><div class="grid" style="align-content:start">
 <div class="card"><h2>Light or dark</h2>${seg('mode', [
   ['system', 'Match device'],
   ['light', 'Light'],
   ['dark', 'Dark'],
 ])}</div>
 <div class="card"><h2>Accent colour</h2><div class="swatches">${Object.entries(PALETTES)
   .map(([k, p]) => sw(k, p))
   .join(
     '',
   )}</div><label class="row small" style="margin-top:12px"><span>Custom colour</span><input type="color" value="${u.accent || PALETTES[u.palette].hi[0]}" data-ch="uiAccent" >${u.accent ? '<button class="btn sm ghost" data-act="uiSet" data-f="accent" data-v="">Use preset</button>' : ''}</label></div>
 <div class="card"><h2>Background</h2><div class="swatches">${Object.entries(TINTS)
   .map(
     ([k, t]) =>
       `<button class="swatch ${u.tint === k ? 'on' : ''}" aria-pressed="${u.tint === k}" data-act="uiSet" data-f="tint" data-v="${k}" style="--a:${t.bg[0]};--b:${t.bg[1]}"><span></span>${t.n}</button>`,
   )
   .join('')}</div></div>
 <div class="card"><h2>Text</h2><div class="small mute">Size (this device only)</div>${seg('size', [
   ['s', 'Small'],
   ['m', 'Normal'],
   ['l', 'Large'],
   ['xl', 'Extra large'],
 ], textSize())}<div class="small mute" style="margin-top:10px">Font</div>${seg(
   'font',
   Object.entries(FONTS).map(([k, f]) => [k, f[0]]),
 )}</div>
 <div class="card"><h2>Layout</h2><div class="small mute">Spacing</div>${seg('density', [
   ['comfy', 'Comfortable'],
   ['compact', 'Compact'],
 ])}<div class="small mute" style="margin-top:10px">Corners</div>${seg('corners', [
   ['round', 'Rounded'],
   ['square', 'Square'],
 ])}<div class="small mute" style="margin-top:10px">Animations</div>${seg('motion', [
   ['on', 'On'],
   ['off', 'Reduced'],
 ])}</div>
 </div><div class="grid" style="align-content:start">
 <div class="card"><h2>Pages</h2><p class="small mute" style="margin-top:0">Hide pages you don’t use. Their data stays and comes back when you show them again.</p><div class="list">${NAV.filter(
   n => !['today', 'settings', 'appearance'].includes(n[0]),
 )
   .map(
     ([k, l]) =>
       `<label class="row">${ico(k)}<span style="flex:1">${esc(l)}</span><input type="checkbox" class="sw" data-ch="uiPage" data-k="${k}" ${u.hidden.includes(k) ? '' : 'checked'}></label>`,
   )
   .join('')}</div></div>
 <div class="card"><h2>Start page</h2><p class="small mute" style="margin-top:0">What opens when you launch the app.</p>${sel(
   'start',
   navShown().map(n => [n[0], n[1]]),
   u.start,
   'data-ch="uiStart"',
 )}</div>
 <div class="card"><h2>Phone tab bar</h2><p class="small mute" style="margin-top:0">The four shortcuts along the bottom on a phone. Everything else is under More.</p><div class="fg">${[
   0, 1, 2, 3,
 ]
   .map(
     i =>
       `<label class="f"><span>Tab ${i + 1}</span>${sel(
         't' + i,
         navShown()
           .filter(n => n[0] !== 'more')
           .map(n => [n[0], n[1]]),
         u.tabs[i],
         `data-ch="uiTab" data-i="${i}"`,
       )}</label>`,
   )
   .join('')}</div></div>
 ${rewardsCard()}
 <div class="card"><h2>Subject colours</h2><div class="list">${S.study.subjects.map(su => `<label class="row"><input type="color" value="${esc(su.color || '#2f6bff')}" data-ch="subjColor" data-s="${su.id}" ><span>${esc(su.name)}</span></label>`).join('') || '<span class="small mute">No subjects yet</span>'}</div></div>
 <div class="row"><button class="btn sm" data-act="uiReset">Reset appearance</button></div>
 </div></div>`
  );
};
ACT.uiSet = ds => {
  if (ds.f === 'size') {
    setTextSize(ds.v);
    render(); // also applies the size
    return;
  }
  const u = ui();
  u[ds.f] = ds.v;
  if (ds.f === 'palette') u.accent = '';
  applyUI();
  save('settings');
};
CHG.uiAccent = el => {
  ui().accent = el.value;
  applyUI();
  save('settings');
};
CHG.uiPage = el => {
  const u = ui();
  const k = el.dataset.k;
  u.hidden = u.hidden.filter(x => x !== k);
  if (!el.checked) u.hidden.push(k);
  save('settings');
};
CHG.uiStart = el => {
  ui().start = el.value;
  save('settings');
};
CHG.uiTab = el => {
  const u = ui();
  u.tabs[+el.dataset.i] = el.value;
  save('settings');
};
CHG.subjColor = el => {
  const s = subj(el.dataset.s);
  if (s) {
    s.color = el.value;
    save('study');
  }
};
ACT.uiReset = () => {
  S.settings.ui = JSON.parse(JSON.stringify(UI_DEF));
  setTextSize('m');
  applyUI();
  save('settings');
  toast('Appearance reset');
};
