// Trading page: the frame and its tabs.

VIEWS.trading = () => {
  const tb = tabs.trading;
  return (
    top(
      'Trading journal',
      'Paper trades on IBKR / TradingView, nightly reviews and what you are learning',
    ) +
    `<div class="tabs">${tab('trading', 'trades', 'Trades')}${tab('trading', 'nightly', 'Nightly review')}${tab('trading', 'learn', 'Learning')}${tab('trading', 'stats', 'Stats')}${tab('trading', 'rules', 'My rules')}</div>` +
    (TR[tb] || TR.trades)()
  );
};
const TR = {};
MOUNT.trading = () => {
  const el = document.getElementById('eq');
  if (!el) return;
  const ts = S.trading.trades
    .filter(t => pl(t) != null)
    .sort((a, b) => a.date.localeCompare(b.date));
  let c = 0;
  const pts = [[0, 0]].concat(ts.map((t, i) => [i + 1, (c += pl(t))]));
  lineChart(el, [{ pts, c: 'var(--trade)' }], {
    fy: v => '$' + Math.round(v),
    xl: [
      [0, 'start'],
      [ts.length, '#' + ts.length],
    ],
  });
};
