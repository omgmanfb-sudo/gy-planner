// Plays the reward for what you just did: watches the actions that can earn one, and picks the right size.

// Nothing else is watched, so importing, undoing, syncing and changes from another device never set anything off.
const EARNS = { ACT: ['tick', 'tickNow', 'habit', 'todoDone', 'hwSet'], CHG: ['chStat', 'paper'], FORM: ['logSave', 'checkinSave'] };
const BIG_FOR = { work: 'supernova', streak: 'launch', set: 'launch', goal: 'aurora' };
const SIGHT_ODDS = 1 / 6; // for a session of 25 minutes or more, at most once a day
const rewardLevel = () => ui().rewards || 'all'; // 'all', 'small' or 'none'
let playing = false; // true inside an action, because one action can call another
const sparked = new Set(); // ticks that already had their spark, so ticking again stays quiet

for (const [list, names] of [[ACT, EARNS.ACT], [CHG, EARNS.CHG], [FORM, EARNS.FORM]])
  for (const name of names) {
    const act = list[name];
    list[name] = (a, b) => {
      if (playing || rewardLevel() === 'none') return act(a, b);
      const el = b instanceof Element ? b : a instanceof Element ? a : null,
        from = pressedAt(el);
      let r, was;
      try {
        was = winSnapshot();
      } catch (e) {
        console.error('reward', e); // a reward must never get in the way of saving
      }
      playing = true;
      try {
        r = act(a, b);
      } finally {
        playing = false;
      }
      try {
        if (was) playWins(winsSince(was), from, el);
      } catch (e) {
        console.error('reward', e);
      }
      return r;
    };
  }
// The middle of what you pressed. Worked out before the action, because saving closes the dialog.
function pressedAt(el) {
  const b = (el?.tagName === 'FORM' ? el.querySelector('.btn.pri') || el : el)?.getBoundingClientRect();
  return b?.width ? [b.left + b.width / 2, b.top + b.height / 2] : [innerWidth / 2, innerHeight * 0.7];
}
function playWins(w, from, el) {
  const still = spaceStill(),
    late = nearBedtime(),
    full = rewardLevel() === 'all';
  const tick = w.ticks.find(k => !sparked.has(k));
  w.ticks.forEach(k => sparked.add(k));
  if (full && w.big.length) return playBig(w, { still, late });
  if (full && w.sitting) return playSitting(w, from, { still, late });
  if (full && w.habit) return playHabit(w, from, { still, late });
  // Not when the tick opened a dialog, because the spark would fly over what you are about to fill in.
  if (tick && !still && !$('#modal').classList.contains('on')) sparkAt(el);
}
// Saving redraws the page, so the tick you pressed is looked up again.
function sparkAt(el) {
  if (!el?.dataset?.act) return;
  const { act, b, h, id, d } = el.dataset;
  const same = [...document.querySelectorAll(`#main [data-act="${act}"]`)].find(x => x.dataset.b === b && x.dataset.h === h && x.dataset.id === id && x.dataset.d === d);
  sparkReward(same || el);
}
function playBig(w, opt) {
  const [first, ...rest] = w.big;
  w.big.forEach(x => giveWin(x.id));
  save('logs', 1);
  bigReward(REWARD_SCENES[BIG_FOR[first.type]], { ...first, praise: praiseFor(first.moment), also: [first.note, ...rest.map(x => `${x.over}: ${x.title}`)].filter(Boolean).join(' · ') }, opt);
  if (!opt.still && !opt.late) rewardSound(BIG_FOR[first.type]);
}
// The ring on Today's card when all of it is in view.
function dialRing() {
  const svg = document.querySelector('#main .hero .dial svg'),
    b = svg?.getBoundingClientRect();
  if (!b || b.top < 0 || b.bottom > innerHeight || (tView && tView !== today())) return null;
  return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width * 0.435, a: ((nowMin() % 1440) / 1440) * 2 * Math.PI + Math.PI / 2 };
}
// A place the ship reached in this session, said once.
let placeSaid = '';
function newPlace(x) {
  const p = reachedLog().at(-1);
  if (!p || p.id === placeSaid || !x.segs || Date.now() - p.t > 15 * 60e3) return '';
  placeSaid = p.id;
  return `You reached ${placeName(p.k)}.`;
}
function flyComet(pill, from, col, late) {
  const useDial = !!dialRing();
  rewardSound('comet', late);
  cometReward(from, () => (useDial && dialRing()) || pill.ring(), col, () => pill.fill(), late);
}
function playSitting(w, from, { still, late }) {
  const x = w.sitting,
    mins = sitMins(x),
    small = mins < 10;
  const sight = small || late ? null : rollSight(mins);
  const pill = rewardPill({ title: `${fM(mins)} ${sname(x.subj) || KL[x.kind] || ''}`.trim(), from: w.from, to: w.to, plan: plannedStudy(today()), praise: small ? 'Logged.' : praiseFor(sittingMoment(x)), extra: newPlace(x) }, still);
  if (small || still) pill.fill();
  else flyComet(pill, from, x.subj ? scol(x.subj) : '#f3efe6', late);
  if (!sight) return;
  // The comet lands first. Then the sky opens, unless you have already started something else.
  const page = route();
  setTimeout(() => {
    if (Big.box || route() !== page || $('#modal').classList.contains('on')) return;
    if (!keepSight(sight)) return;
    sightReward(sight, sightsSeen().size, { still });
    if (!still) rewardSound(sight);
  }, 2100);
}
function playHabit(w, from, { still, late }) {
  giveWin(w.habit.id);
  save('logs', 1);
  const pill = rewardPill({ title: `${w.habit.name} · ${w.habit.n} days`, from: w.from, to: w.to, plan: plannedStudy(today()), praise: praiseFor('habit') }, still);
  if (still) return pill.fill();
  flyComet(pill, from, '#ffe14a', late);
}

// ---------- rare sights ----------
const sightsSeen = () => new Set((S.logs.sights || []).map(x => x.k).filter(k => SIGHTS[k]));
const sightToday = () => (S.logs.sights || []).some(x => x.id === 'sight-' + today());
// Whether this session gets one, and which. The ones you haven't seen come first.
function rollSight(mins) {
  if (mins < 25 || sightToday() || Math.random() >= SIGHT_ODDS) return null;
  const all = Object.keys(SIGHTS),
    left = all.filter(k => !sightsSeen().has(k));
  return shuffled(left.length ? left : all)[0];
}
// Remembers it at the moment it opens, so one that never got to play isn't used up. One id a day, so two devices can't both have one.
function keepSight(k) {
  if (sightToday()) return false;
  (S.logs.sights ??= []).push({ id: 'sight-' + today(), k, t: Date.now() });
  save('logs', 1);
  return true;
}
