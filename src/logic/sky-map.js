// Works out your sky: a star for every study session, a constellation for every chapter, and where each one sits.

const STAR_MINS = 10; // shorter sessions don't become a star
// A number from 0 to 1 that is always the same for the same words, so nothing ever moves about by itself.
function fixedDice(words) {
  let h = 2166136261;
  for (const c of words) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// How many columns fill a box best with n equal cells. score: how good a choice is.
function bestCols(n, score) {
  let best = 1;
  for (let c = 2; c <= n; c++) if (score(c, Math.ceil(n / c)) > score(best, Math.ceil(n / best))) best = c;
  return best;
}
// The part of the sky each subject has. wide: the picture's width divided by its height; the sky is that wide and 1 high.
function skyRegions(wide) {
  const subs = S.study.subjects,
    n = subs.length || 1;
  // Parts with nearly the same shape as the whole picture, so each one fills it when you go closer.
  const cols = bestCols(n, (c, r) => -Math.abs(Math.log(r / c)) - (c * r - n) * 0.5 + (wide > 1 ? c : -c) * 0.01),
    rows = Math.ceil(n / cols),
    w = wide / cols,
    h = 1 / rows;
  return subs.map((s, i) => {
    const row = Math.floor(i / cols),
      inRow = Math.min(cols, n - row * cols);
    return { id: s.id, name: sname(s.id), col: /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : '#9a9ca3', x: (i % cols) * w + ((cols - inRow) * w) / 2, y: row * h, w, h };
  });
}
// The sessions that are stars, oldest first.
const sitTime = x => x.date + ' ' + pad(Math.floor(tmin(x.start) / 60)) + pad(tmin(x.start) % 60);
const starSits = () =>
  S.study.sessions.filter(x => x.date && x.start && sitMins(x) >= STAR_MINS).sort((a, b) => sitTime(a).localeCompare(sitTime(b)));

// One chapter's place: the middle, the size and the constellation it was given.
function chapterSpot(reg, sub, i) {
  const n = sub.chapters.length,
    c = sub.chapters[i],
    top = reg.h * 0.1, // room for the subject's name
    W = reg.w * 0.94,
    H = reg.h * 0.88;
  const cols = bestCols(n, (k, r) => Math.min(W / k, H / r)),
    rows = Math.ceil(n / cols),
    cw = W / cols,
    ch = H / rows,
    r = Math.min(cw, ch) * 0.36,
    row = Math.floor(i / cols),
    inRow = Math.min(cols, n - row * cols),
    dice = k => fixedDice(sub.id + c.title + k) - 0.5;
  const mid = [
    reg.x + reg.w * 0.03 + ((i % cols) + 0.5 + (cols - inRow) / 2) * cw + dice('x') * (cw - 2 * r) * 0.5,
    reg.y + top + (row + 0.44) * ch + dice('y') * (ch - 2 * r) * 0.4,
  ];
  const fig = FIGURES[(Math.floor(fixedDice(sub.id) * FIGURES.length) + i) % FIGURES.length],
    turn = dice('turn') * 0.9;
  const at = fig.at.map(([x, y]) => [mid[0] + (x * Math.cos(turn) - y * Math.sin(turn)) * r, mid[1] + (x * Math.sin(turn) + y * Math.cos(turn)) * r]);
  return { subj: sub.id, n: c.n, title: c.title, col: reg.col, mid, r, wide: cw, at, fig, done: chDone(c) };
}
// Everything in the sky: { regions, chapters, stars }.
// A star is { id, x, y, big (0 to 1), col, subj, ch, kind: 'sit', 'work' or 'rest', of: the session, paper or homework }.
function skyMap(wide) {
  const regions = skyRegions(wide),
    chapters = [],
    stars = [],
    sits = starSits(),
    left = new Set(sits),
    byCh = {};
  for (const x of sits) if (x.ch != null) (byCh[x.subj + ':' + +x.ch] ??= []).push(x);
  const big = x => Math.min(1, Math.sqrt(sitMins(x) / 180));
  S.study.subjects.forEach((sub, k) => {
    sub.chapters.forEach((c, i) => {
      const spot = chapterSpot(regions[k], sub, i),
        mine = byCh[sub.id + ':' + +c.n] || [];
      Object.assign(spot, { count: mine.length, mins: mine.reduce((m, x) => m + sitMins(x), 0), last: mine.at(-1) });
      chapters.push(spot);
      mine.forEach((x, j) => {
        left.delete(x);
        // The first sessions are the constellation's own stars, and later ones gather around it.
        const a = fixedDice(x.id) * 2 * Math.PI,
          d = spot.r * (0.35 + 0.85 * Math.sqrt(fixedDice(x.id + 'far'))),
          [px, py] = spot.at[j] || [spot.mid[0] + Math.cos(a) * d, spot.mid[1] + Math.sin(a) * d];
        stars.push({ id: x.id, x: px, y: py, big: big(x), col: spot.col, subj: sub.id, ch: c.n, kind: 'sit', of: x });
      });
      // A finished chapter is complete from the start: small pale stars take the places no session has.
      if (spot.done) spot.at.slice(mine.length).forEach(([x, y], j) => stars.push({ id: `rest:${sub.id}:${c.title}:${j}`, x, y, big: 0, col: spot.col, subj: sub.id, ch: c.n, kind: 'rest' }));
    });
  });
  const all = { x: 0, y: 0, w: wide, h: 1, col: '#f3efe6' };
  const loose = (id, subjId, o) => {
    const reg = regions.find(r => r.id === subjId) || all;
    stars.push({ id, x: reg.x + reg.w * (0.05 + 0.9 * fixedDice(id + 'x')), y: reg.y + reg.h * (0.12 + 0.82 * fixedDice(id + 'y')), col: reg.col, subj: reg.id || '', ...o });
  };
  for (const x of left) loose(x.id, x.subj, { big: big(x), kind: 'sit', of: x });
  for (const [id, w] of Object.entries(finishedWork())) if (w.p || w.h) loose(id, (w.p || w.h).subj, { big: 1, kind: 'work', of: w.p || w.h, paper: !!w.p });
  return { regions, chapters, stars };
}
// What to say about a star: [what it was, the rest].
function starWords(s) {
  if (s.kind === 'sit') return [sitWhat(s.of), `${fD(s.of.date)}, ${fR(s.of.start, s.of.end)} · ${fM(sitMins(s.of))}`];
  if (s.kind === 'work') {
    const pc = s.paper ? pPct(s.of) : null,
      when = s.paper ? s.of.date : s.of.done || s.of.due;
    return [s.of.title, [sname(s.of.subj), s.paper ? 'paper finished' : 'homework finished', when && fD(String(when).slice(0, 10)), pc != null && Math.round(pc) + '%'].filter(Boolean).join(' · ')];
  }
  return null;
}
const starsText = n => `${n} star${n === 1 ? '' : 's'}`;
function chapterWords(c) {
  const time = c.count ? `${starsText(c.count)} · ${fM(c.mins)}` : '';
  return [`Ch ${c.n} ${c.title}`, [c.done && `Joined up as the ${c.fig.name}`, time].filter(Boolean).join(' · ')];
}
