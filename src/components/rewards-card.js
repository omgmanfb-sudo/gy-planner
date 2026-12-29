// The Rewards card in Appearance, and the list of phrases where you can hide some and add your own.

function rewardsCard() {
  const now = ui().rewards || 'all';
  const seen = sightsSeen(),
    all = Object.keys(SIGHTS);
  return `<div class="card"><h2>Rewards</h2><p class="small mute" style="margin-top:0">Animations when you tick, log or finish something.</p><div class="seg">${[
    ['all', 'All'],
    ['small', 'Small only'],
    ['none', 'None'],
  ]
    .map(([v, l]) => `<button class="${now === v ? 'on' : ''}" aria-pressed="${now === v}" data-act="uiSet" data-f="rewards" data-v="${v}">${l}</button>`)
    .join('')}</div>
 <label class="row" style="margin-top:12px"><span style="flex:1">Sounds (this device only)</span><input type="checkbox" class="sw" data-ch="rewardSound" ${rewardSoundOn() ? 'checked' : ''}></label>
 <p class="small mute" style="margin:4px 0 0">An iPhone on silent mutes them.</p>
 <div class="row" style="margin-top:12px"><span class="small mute" style="flex:1">${seen.size ? `Rare sights seen: ${esc([...seen].map(k => SIGHTS[k].name).join(', '))} (${seen.size} of ${all.length})` : `None of ${all.length} rare sights seen yet`}</span><button class="btn sm" data-act="praiseOpen">Phrases</button></div></div>`;
}
CHG.rewardSound = el => {
  setRewardSound(el.checked);
  if (el.checked) rewardSound('comet'); // so you hear what you turned on
};

let praiseTab = 'log'; // the moment whose phrases are listed
function praiseSheet() {
  const m = praiseTab,
    { hidden } = praiseEdits(),
    n = Object.keys(PRAISE).reduce((a, k) => a + praiseLines(k).length, 0);
  const row = (text, end) => `<div class="row"><span style="flex:1"${hidden[text] ? ' class="off"' : ''}>${esc(text)}</span>${end}</div>`;
  return `<h2>Phrases</h2><p class="small mute">${n} in use. Each shows once before any in its group comes back.</p><label class="f"><span>Moment</span>${sel('m', Object.entries(PRAISE).map(([k, g]) => [k, g.name]), m, 'data-ch="praiseTab"')}</label>
 <form class="row" data-form="praiseAdd" style="margin:12px 0;flex-wrap:nowrap"><input name="text" maxlength="120" required placeholder="Add your own" style="flex:1"><button class="btn pri">Add</button></form>
 <div class="list praise-list">${ownPraise(m)
   .reverse()
   .map(([id, x]) => row(x.text, `<button class="btn sm ghost" data-act="praiseDel" data-id="${id}">Delete</button>`))
   .join('')}${PRAISE[m].lines.map((l, i) => row(l, `<button class="btn sm ghost" data-act="praiseHide" data-i="${i}">${hidden[l] ? 'Show' : 'Hide'}</button>`)).join('')}</div>`;
}
// Redraws the list where you were in it.
function praiseRedraw(focus) {
  const y = $('#mbox').scrollTop;
  save('settings');
  openModal(praiseSheet());
  $('#mbox').scrollTop = y;
  $('#mbox').querySelector(focus)?.focus({ preventScroll: true });
}
ACT.praiseOpen = () => openModal(praiseSheet());
CHG.praiseTab = el => {
  praiseTab = el.value;
  openModal(praiseSheet());
};
ACT.praiseHide = ds => {
  const { hidden } = praiseEdits(),
    l = PRAISE[praiseTab].lines[ds.i];
  if (hidden[l]) delete hidden[l];
  else hidden[l] = 1;
  praiseRedraw(`[data-act=praiseHide][data-i="${ds.i}"]`);
};
ACT.praiseDel = ds => {
  delete praiseEdits().mine[ds.id];
  praiseRedraw('input[name=text]');
};
FORM.praiseAdd = o => {
  const text = o.text.trim();
  if (!text) return;
  praiseEdits().mine['m' + uid()] = { m: praiseTab, text };
  praiseRedraw('input[name=text]');
};
