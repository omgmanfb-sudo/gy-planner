// Trading › Trades tab and the trade dialog.

TR.trades = () => {
  const ts = S.trading.trades.slice().sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="grid g2"><div class="card"><div class="row" style="margin-bottom:8px"><h2 style="margin:0">Trades (${ts.length})</h2><span class="sp"></span><button class="btn sm hi" data-act="tradeNew">+ Log a trade</button></div>
 ${
   ts.length
     ? `<div class="scroll"><table class="stack"><thead><tr><th>Date</th><th>Ticker</th><th>Setup</th><th class="r">P/L</th><th></th></tr></thead><tbody>${ts
         .map(t => {
           const p = pl(t);
           return `<tr><td>${fD(t.date)}</td><td><b>${esc(t.ticker)}</b> <span class="small mute">${esc(t.dir)}</span></td><td>${esc(t.setup || '')}${t.plan === 'No' ? ' <span class="pill badc">off plan</span>' : ''}</td><td class="r num b ${p > 0 ? 'okc' : p < 0 ? 'badc' : ''}">${p == null ? 'open' : money(p)}</td><td><button class="btn sm ghost" data-act="tradeEdit" data-id="${t.id}">Edit</button></td></tr>`;
         })
         .join('')}</tbody></table></div>`
     : '<div class="empty">No paper trades yet. Log your first one after the US open.</div>'
 }</div>
 <div class="card flat" style="align-self:start"><h3>Paper trading only</h3><p class="small" style="margin:0">This journal is for practice. Results here are for learning, not advice.</p></div></div>`;
};
function openTrade(t) {
  t = t || { date: today(), dir: 'Long', plan: 'Yes' };
  const F = (n, l, ty, ex) =>
    `<label class="f"><span>${l}</span><input name="${n}" type="${ty || 'text'}" value="${esc(t[n] ?? '')}" ${ex || ''}></label>`;
  openModal(`<h2>${t.id ? 'Edit trade' : 'Log a paper trade'}</h2><form data-form="tradeSave" class="grid" style="gap:10px"><input type="hidden" name="id" value="${esc(t.id || '')}"><div class="fg">${F('date', 'Date', 'date')}${F('ticker', 'Ticker', 'text', 'required')}<label class="f"><span>Direction</span>${sel('dir', ['Long', 'Short'], t.dir)}</label>${F('entry', 'Entry price', 'number', 'step="any" inputmode="decimal"')}${F('exit', 'Exit price', 'number', 'step="any" inputmode="decimal"')}${F('size', 'Shares', 'number', 'step="any" inputmode="decimal"')}${F('fees', 'Fees', 'number', 'step="any" inputmode="decimal"')}${F('setup', 'Setup (e.g. VWAP reclaim, bull flag)')}<label class="f"><span>Followed my plan?</span>${sel('plan', ['Yes', 'No'], t.plan)}</label></div>
 <label class="f"><span>Reason for entry</span><textarea name="reason">${esc(t.reason || '')}</textarea></label><label class="f"><span>What happened</span><textarea name="outcome">${esc(t.outcome || '')}</textarea></label><label class="f"><span>Lesson</span><input name="lesson" value="${esc(t.lesson || '')}"></label>
 <div class="row"><button class="btn pri">Save</button><button type="button" class="btn" data-act="modalClose">Cancel</button>${t.id ? `<span class="sp"></span><button type="button" class="btn danger" data-act="tradeDel" data-id="${esc(t.id)}">Delete</button>` : ''}</div></form>`);
}
ACT.tradeNew = () => openTrade();
ACT.tradeEdit = ds => openTrade(S.trading.trades.find(t => t.id === ds.id));
ACT.tradeDel = ds => {
  S.trading.trades = S.trading.trades.filter(t => t.id !== ds.id);
  closeModal();
  save('trading');
};
FORM.tradeSave = o => {
  const t = { ...o, id: o.id || 'tr' + uid() };
  const i = S.trading.trades.findIndex(x => x.id === t.id);
  if (i >= 0) S.trading.trades[i] = t;
  else S.trading.trades.push(t);
  closeModal();
  save('trading');
};
const _trades = TR.trades;
TR.trades = () => {
  const lim = +S.trading.dailyLimit || 0;
  const p = todayPL();
  return (
    `${limitHit() ? `<div class="card" style="border-color:var(--bad);margin-bottom:16px"><b class="badc">Daily loss limit hit (${money(p)}).</b> Stop for today. Review in your nightly journal instead.</div>` : ''}<div class="card" style="margin-bottom:16px"><div class="row"><div style="flex:1"><b>Before you trade</b><div class="small mute">Today: ${money(p)}${lim ? ` · loss limit ${money(lim)}` : ''}</div></div><button class="btn sm hi" data-act="preTrade">Pre-trade checklist</button></div></div>` +
    _trades()
  );
};
ACT.preTrade = () =>
  openModal(
    `<h2>Pre-trade checklist</h2>${limitHit() ? '<p class="badc b">You have hit today’s loss limit. The checklist says: stop.</p>' : ''}<form data-form="preTradeGo" class="grid" style="gap:8px">${tchk()
      .map(
        (c, i) =>
          `<label class="row"><input type="checkbox" name="c${i}" required style="width:auto;min-height:0"> ${esc(c)}</label>`,
      )
      .join(
        '',
      )}<div class="row"><button class="btn pri">All true: log the trade</button><button type="button" class="btn" data-act="modalClose">Not now</button></div></form>`,
  );
FORM.preTradeGo = () => {
  closeModal();
  openTrade();
};
const _openTrade = openTrade;
openTrade = t => {
  _openTrade(t);
  const f = document.querySelector('#mbox form[data-form=tradeSave] .fg');
  if (f && !f.querySelector('[name=stop]')) {
    const l = document.createElement('label');
    l.className = 'f';
    l.innerHTML = `<span>Stop price</span><input name="stop" type="number" step="any" inputmode="decimal" value="${esc((t && t.stop) ?? '')}">`;
    f.appendChild(l);
  }
};
