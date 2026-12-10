// Trading numbers: profit and loss, R multiples, the pre-trade checklist and the daily loss limit.

// ---------- Trading ----------
const pl = t => {
  const e = +t.entry,
    x = +t.exit,
    q = +t.size;
  if (!e || !x || !q) return null;
  return (t.dir === 'Short' ? e - x : x - e) * q - (+t.fees || 0);
};

// ---------- 11. Trading checklist, loss limit, R ----------
const DEF_CHECK = [
  'The setup is one from my rules',
  'I know my entry, stop and target',
  'Risk is within my per-trade limit',
  'I am not chasing a move that already ran',
  'I have not hit today’s loss limit',
  'I am calm, not trading to win back a loss',
];
const tchk = () => S.trading.checklist || (S.trading.checklist = DEF_CHECK.slice());
const todayPL = () =>
  S.trading.trades
    .filter(t => t.date === today())
    .map(pl)
    .filter(v => v != null)
    .reduce((a, b) => a + b, 0);
const rOf = t => {
  const p = pl(t),
    e = +t.entry,
    s = +t.stop,
    q = +t.size;
  if (p == null || !e || !s || !q || e === s) return null;
  return p / (Math.abs(e - s) * q);
};
const limitHit = () => {
  const lim = +S.trading.dailyLimit || 0;
  return lim > 0 && todayPL() <= -lim;
};
