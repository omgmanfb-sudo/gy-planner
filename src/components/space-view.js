// The focus timer's moving space scene: works out where everything is, and keeps drawing it while its card is on the screen.

const SpaceView = { card: null, raf: 0, last: 0, wait: 0, clock: 60, turn: 0, roll: 0.2, travel: 40, quality: 1, cost: 8, again: true, words: null, touched: 0, lag: 0 };
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
const spaceStill = () => lessMotion.matches || document.documentElement.classList.contains('nomotion');

// The moment to draw. With animations off there is no shaking or zooming: one place simply replaces the other.
function viewMoment(w) {
  const f = flightAt(w);
  if (!spaceStill() || w.at !== 'flying') return f;
  return { ...STEADY, drop: +(w.t >= BLAST), near: +(w.left <= LANDING - CUTOFF), rush: 0 };
}
// Changing the timer's length moves the ship along its way. It glides there in about a second instead of jumping.
function glide(T, w, secs) {
  const V = SpaceView,
    leg = `${T?.trip?.id}:${w.leg}`;
  if (w.at !== 'flying' || V.leg !== leg) V.lag = 0;
  else if (V.len !== T.len) V.lag += V.part - w.part;
  V.lag *= Math.exp(-secs * 3);
  Object.assign(V, { leg, len: T?.len, part: w.part });
  return V.lag ? { ...w, part: clamp01(w.part + V.lag) } : w;
}
// How far a place spreads sideways, with its rings or disc.
const reach = L => DEEP[L.kind]?.reach || (L.ring ? 1.9 : 1.15);

// Where each place is on this card. box: { w, h, hero, top, D, mid, floor } in pixels: the card's size, whether it is Today's card,
// the clock's circle (its top, its size and its middle), where Today's words and buttons end on the right, and where the horizon would be on a phone's Today card.
function spacePlaces(w, f, box) {
  const { w: W, h: H, hero, top, D } = box,
    wide = W > 560;
  const R = hero ? Math.max(W * 1.45, 620) : Math.max(W * 1.02, 430);
  const horizon = !hero ? top + D * 0.68 : wide ? H * 0.72 : box.floor;
  const onRim = (c, x) => [x, c[1] - Math.sqrt(Math.max(0, c[2] * c[2] - (x - c[0]) ** 2))];
  const deepOf = id => DEEP[LOOKS[id].kind]?.size;
  const soft = hero && !wide ? 0.6 : 1; // a bright nebula or galaxy is dimmer where Today's words lie on top of it
  const deepMid = [W / 2, hero ? H * 0.5 : top + D * 0.76];
  const out = [];
  // The place you are leaving: its horizon falls out of the picture.
  if (w.from && f.drop < 1 && w.at !== 'orbit') {
    const fall = (H - horizon + R * 0.05 + 140) * f.drop,
      big = deepOf(w.from),
      r = R * (1 - 0.35 * f.drop);
    const c = big ? [deepMid[0], deepMid[1] + H * 0.9 * f.drop, D * big[1] * (1 - 0.3 * f.drop)] : [W / 2, horizon + fall + r, r];
    out.push({ id: w.from, c, g: 1, sun: onRim(c, W * (w.leg ? 0.12 : 0.7)), sunOn: 1, show: (1 - f.drop) * (big ? soft : 1) });
  }
  // The place you are going to: a dot that grows below the clock, then becomes the horizon you orbit.
  if (w.to) {
    const grown = Math.pow(w.at === 'orbit' ? 1 : w.part, 1.1),
      big = deepOf(w.to),
      spread = reach(LOOKS[w.to]),
      edge = box.mid - D / 2 - 16; // on Today's card it sits between the words and the dial
    const far = hero ? Math.min(H * 0.19, (edge - box.words - 16) / (2 * spread)) : D * 0.225,
      hidden = hero && far < H * 0.09; // no room there, so it only comes up at the end
    const at = [hero ? edge - far * spread : W / 2, hero ? H * 0.47 : top + D * 0.69],
      n = f.near,
      g = smooth(clamp01((n - 0.35) / 0.65));
    let c;
    if (big) {
      const r0 = Math.max(0, far) * big[0] * grown + 2.5,
        r = r0 * Math.pow((D * big[1]) / r0, n);
      c = [at[0] + (deepMid[0] - at[0]) * n, at[1] + (deepMid[1] - at[1]) * n, r];
    } else {
      const r0 = Math.max(0, far) * grown + 2.5,
        r = r0 * Math.pow(R / r0, n);
      const rim = hidden ? H + 30 + (horizon - H - 30) * n : at[1] - r0 + (horizon - at[1] + r0) * n;
      c = [at[0] + (W / 2 - at[0]) * n, rim + r, r];
    }
    const x = w.at === 'orbit' ? 0.12 + 0.58 * w.part : 0.12; // the sun crosses the horizon during the break
    // It goes behind the place you are leaving, so it only comes into view above that horizon.
    if (!hidden || n > 0) out.unshift({ id: w.to, c, g, sun: onRim(c, W * x), sunOn: g, show: big ? (hidden ? n : 1) * (1 + (soft - 1) * n) : 1 });
  }
  return out;
}
function measure(card) {
  const a = card.getBoundingClientRect(),
    b = card.querySelector('.dial').getBoundingClientRect(),
    acts = card.querySelector('.acts');
  const box = { w: a.width, h: a.height, hero: card.classList.contains('hero'), top: b.top - a.top, D: b.width, mid: b.left - a.left + b.width / 2 };
  box.floor = acts ? acts.getBoundingClientRect().top - a.top - 13 : a.height * 0.72;
  if (box.hero) box.words = SpaceView.words ??= wordsEnd(card) - a.left;
  return box;
}
// Where the words and buttons beside the dial end, on the right. Measured again only when the card is redrawn or resized.
function wordsEnd(card) {
  const ends = [...card.querySelectorAll('.btn')].map(b => b.getBoundingClientRect().right);
  const texts = document.createTreeWalker(card, NodeFilter.SHOW_TEXT),
    r = document.createRange();
  for (let t; (t = texts.nextNode()); ) {
    if (t.parentNode.closest('.dial') || !t.data.trim()) continue;
    r.selectNodeContents(t);
    ends.push(...[...r.getClientRects()].map(x => x.right));
  }
  return Math.max(...ends);
}
function spaceDraw(card, T, w) {
  const V = SpaceView,
    f = viewMoment(w),
    box = measure(card);
  if (!box.w || !box.h) return;
  const jolt = a => (Math.sin(V.clock * a) + Math.sin(V.clock * a * 1.7 + 1)) * 0.5 * f.shake;
  const dots = Math.min(devicePixelRatio || 1, 2) * (box.w * box.h > 9e5 ? 0.8 : 1);
  const ok = drawSpace({
    w: box.w,
    h: box.h,
    scale: dots * V.quality,
    look: [box.hero ? box.mid : box.w / 2, box.top + box.D * (box.hero ? 0.5 : 0.69)],
    f,
    shake: [jolt(61), jolt(47)],
    places: spacePlaces(w, f, box),
    spin: V,
    travel: V.travel,
    streak: f.rush,
  });
  if (!ok || !Space.skyKey) return ok; // nothing to show yet
  if (Space.cv.parentNode !== card) {
    // The very first time, the scene fades in over the card's night colours.
    Space.cv.classList.toggle('first', !SpaceView.shown);
    SpaceView.shown = true;
    card.prepend(Space.cv);
  }
  return ok;
}
function spaceFrame(now) {
  const V = SpaceView,
    gap = now - V.last;
  V.raf = 0;
  if (!V.card?.isConnected) return (V.card = null);
  V.raf = requestAnimationFrame(spaceFrame);
  if (gap < V.wait && !V.again) return;
  const late = Math.max(0, Math.min(gap, 250) - Math.max(V.wait, 29) - 11); // how much this picture was held up
  V.last = now;
  const T = S.logs.timer,
    still = spaceStill(),
    s = still ? 0 : Math.min(gap, 250) / 1000,
    w = glide(T, tripNow(T), still ? 9 : s);
  // A paused stopwatch stands still, so there is nothing new to draw until something changes.
  const frozen = !!T && stopped(T);
  if (frozen && !V.again) return;
  // With no timer on, the scene rests after a minute without a touch, to save battery.
  if (w.at === 'ready' && now - V.touched > 60000 && !V.again) return;
  if (!frozen) {
    V.clock += s;
    V.turn += s * 0.03;
    if (w.at === 'orbit') V.roll += s * 0.016;
    V.travel += s * (0.35 + 3.65 * viewMoment(w).rush);
  }
  // About 30 pictures a second. Half that while you wait to start, to save battery, and one a second with animations off.
  V.wait = still ? 1000 : w.at === 'ready' ? 62 : 29;
  const t0 = performance.now();
  const drawn = spaceDraw(V.card, T, w);
  if (drawn === false) V.card = null; // this device can't draw it
  V.again = drawn === 'soon';
  // On a slow device the scene is drawn a little softer, so it stays smooth.
  if (still || frozen || V.again) return;
  V.cost = V.cost * 0.92 + (performance.now() - t0 + late) * 0.08;
  if (V.cost > 24 && V.quality > 0.65) Object.assign(V, { quality: V.quality - 0.1, cost: 8 });
}
const spaceResize = new ResizeObserver(() => Object.assign(SpaceView, { again: true, words: null }));
for (const e of ['pointermove', 'pointerdown', 'keydown', 'scroll'])
  addEventListener(e, () => (SpaceView.touched = performance.now()), { passive: true });
// Shows the scene behind this card until the card is gone. Does nothing on a device that can't draw it.
function showSpace(card) {
  if (!card || Space.failed) return;
  const V = SpaceView;
  if (!V.card) V.touched = performance.now();
  if (V.card !== card) {
    spaceResize.disconnect();
    spaceResize.observe(card);
  }
  Object.assign(V, { card, again: true, words: null });
  // The first picture is drawn right away, so the card never flashes empty when the page is redrawn.
  spaceDraw(card, S.logs.timer, glide(S.logs.timer, tripNow(S.logs.timer), 0));
  if (!V.raf && !Space.failed) V.raf = requestAnimationFrame(spaceFrame);
}
