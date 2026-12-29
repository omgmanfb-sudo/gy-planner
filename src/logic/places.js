// The places the focus timer can fly to, and how far apart they are.

// n: name in a sentence, s: short name, what: one line about it.
// In the solar system, au is the distance from the Sun (Earth = 1) and moon is how far a moon is from its planet, in millions of km.
// Outside it, sky is where the place is: [right ascension in hours, declination in degrees, light-years from Earth].
// wide: 1 means it is too big to orbit, so you stop at it.
// Saved logs use the id, so never change one. To add a place, add it here and give it a look in components/space-looks.js.
const PLACES = {
  earth: { s: 'Earth', what: 'Home', au: 1 },
  moon: { n: 'the Moon', s: 'Moon', what: 'Earth’s only moon', au: 1, moon: 0.384 },
  mercury: { s: 'Mercury', what: 'The closest planet to the Sun', au: 0.387 },
  venus: { s: 'Venus', what: 'The hottest planet in the solar system', au: 0.723 },
  mars: { s: 'Mars', what: 'The red planet', au: 1.524 },
  jupiter: { s: 'Jupiter', what: 'The largest planet in the solar system', au: 5.203 },
  io: { s: 'Io', what: 'A moon of Jupiter covered in volcanoes', au: 5.203, moon: 0.422 },
  europa: { s: 'Europa', what: 'A moon of Jupiter covered in ice', au: 5.203, moon: 0.671 },
  saturn: { s: 'Saturn', what: 'The planet with the brightest rings', au: 9.537 },
  titan: { s: 'Titan', what: 'Saturn’s largest moon, wrapped in orange haze', au: 9.537, moon: 1.222 },
  uranus: { s: 'Uranus', what: 'A planet that spins on its side', au: 19.19 },
  neptune: { s: 'Neptune', what: 'The farthest planet from the Sun', au: 30.07 },
  pluto: { s: 'Pluto', what: 'A dwarf planet with a heart of ice', au: 39.48 },
  proximab: { s: 'Proxima b', what: 'It orbits the closest star to the Sun', sky: [14.495, -62.68, 4.24] },
  peg51b: { s: '51 Pegasi b', what: 'The first planet found around a star like the Sun', sky: [22.958, 20.77, 50.6] },
  hd189733b: { s: 'HD 189733 b', what: 'A deep blue planet where it may rain glass', sky: [20.012, 22.71, 64.5] },
  cancri55e: { s: '55 Cancri e', what: 'A planet hot enough to melt rock', sky: [8.877, 28.33, 41] },
  trappist1e: { s: 'TRAPPIST-1e', what: 'One of seven rocky planets around one star', sky: [23.108, -5.04, 40.7] },
  kepler16b: { s: 'Kepler-16b', what: 'A planet with two suns', sky: [19.272, 51.76, 245] },
  kepler186f: { s: 'Kepler-186f', what: 'An Earth-size planet around a red star', sky: [19.91, 43.95, 579] },
  betelgeuse: { s: 'Betelgeuse', what: 'A red supergiant star in Orion', sky: [5.92, 7.41, 550] },
  orion: { n: 'the Orion Nebula', s: 'Orion Nebula', what: 'A cloud of gas where stars are born', sky: [5.588, -5.39, 1500], wide: 1 },
  blackhole: { n: 'Sagittarius A*', s: 'Sagittarius A*', what: 'The black hole at the centre of our galaxy', sky: [17.761, -29.01, 27000] },
  andromeda: { n: 'the Andromeda Galaxy', s: 'Andromeda', what: 'The closest large galaxy to ours', sky: [0.712, 41.27, 2500000], wide: 1 },
};
const placeName = id => PLACES[id].n || PLACES[id].s;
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
    return v >= 1e6 ? big(v / 1e6, 'million light-years') : big(v, 'light-years');
  }
  const v = gap.km * part;
  return v >= 1000 ? big(v / 1000, 'billion km') : v >= 1 ? big(v, 'million km') : big(v * 1e6, 'km');
}
