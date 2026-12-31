// Every place the focus timer can fly to, joined into one list, and how far apart two of them are.

const PLACES = { ...SOLAR_PLACES, ...STAR_PLACES, ...WORLD_PLACES, ...DEEP_PLACES };
for (const k in DEEP_PLACES) if (!PLACES[k].a?.endsWith('star')) PLACES[k].wide = 1; // too big to orbit, so you stop at it
for (const set of PLACE_SETS)
  for (const k of set.ks) {
    PLACES[k].set = set.id;
    PLACES[k].a ??= set.a;
  }
const placeSet = id => PLACE_SETS.find(x => x.id === PLACES[id].set);
const placeName = id => PLACES[id].n || PLACES[id].s;
// The name on its own: in a list without "the", or as a heading.
const placeLabel = id => placeName(id).replace(/^the /, '');
const placeTitle = id => placeName(id).replace(/^the /, 'The ');
const parked = id => `${PLACES[id].wide ? 'at' : 'in orbit around'} ${placeName(id)}`;

const AU = 149.6; // millions of km
// The average distance between two planets, taken over their whole orbits (as circles).
function orbitGap(a, b) {
  let t = 0;
  for (let i = 0; i < 90; i++) {
    const x = (i / 90) * 2 * Math.PI;
    t += Math.hypot(a - b * Math.cos(x), b * Math.sin(x));
  }
  return (t / 90) * AU;
}
const inSpace = p => {
  if (!p.sky) return [0, 0, 0]; // from this far out, the whole solar system is one point
  const [h, d, ly] = p.sky,
    a = (h / 12) * Math.PI,
    b = (d / 180) * Math.PI;
  return [ly * Math.cos(b) * Math.cos(a), ly * Math.cos(b) * Math.sin(a), ly * Math.sin(b)];
};
// How far it is from one place to another: { km } in millions, or { ly }.
function placeGap(from, to) {
  const a = PLACES[from],
    b = PLACES[to];
  if (a.sky || b.sky) {
    if (a.sky && b.sky && a.sky.every((v, i) => v === b.sky[i])) return { km: orbitGap(a.orb || 0, b.orb || 0) }; // the same star
    const p = inSpace(a),
      q = inSpace(b);
    return { ly: Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) };
  }
  return { km: a.au === b.au ? Math.max(a.moon || 0, b.moon || 0) : orbitGap(a.au, b.au) };
}
// That distance in words, with this part of it (0 to 1) still to go.
function gapText(gap, part) {
  const big = (v, unit) => `${Number(v.toPrecision(3)).toLocaleString('en')} ${unit}`;
  if (gap.ly) {
    const v = gap.ly * part;
    return v >= 1e9 ? big(v / 1e9, 'billion light-years') : v >= 1e6 ? big(v / 1e6, 'million light-years') : big(v, 'light-years');
  }
  const v = gap.km * part;
  return v >= 1e6 ? big(v / 1e6, 'trillion km') : v >= 1000 ? big(v / 1000, 'billion km') : v >= 1 ? big(v, 'million km') : big(v * 1e6, 'km');
}
