// Trading › Rules tab: your rules, checklist and daily loss limit.

TR.rules = () =>
  `<div class="card"><h2>My trading rules</h2><p class="small mute" style="margin-top:0">Read before every session. Edit any time.</p><textarea data-ch="rules" style="min-height:220px">${esc(S.trading.rules || '')}</textarea></div>`;
CHG.rules = el => {
  S.trading.rules = el.value;
  save('trading', 1);
};
const _rules = TR.rules;
TR.rules = () =>
  _rules() +
  `<div class="grid g2" style="margin-top:16px"><div class="card"><h2>Daily loss limit</h2><p class="small mute" style="margin-top:0">When today’s paper P/L reaches this loss, Orbit tells you to stop.</p><input type="number" step="any" value="${S.trading.dailyLimit ?? ''}" data-ch="tLimit" placeholder="e.g. 50" inputmode="decimal"></div><div class="card"><h2>Pre-trade checklist</h2><p class="small mute" style="margin-top:0">One item per line.</p><textarea data-ch="tCheck" style="min-height:150px">${esc(tchk().join('\n'))}</textarea></div></div>`;
CHG.tLimit = el => {
  S.trading.dailyLimit = num(el.value);
  save('trading', 1);
};
CHG.tCheck = el => {
  S.trading.checklist = el.value
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean);
  save('trading', 1);
};
