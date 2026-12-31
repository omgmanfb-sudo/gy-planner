// The kinds of places the focus timer can draw, and how one place's look is written down.

// Globes (space-globe-shader.js): rock, cloud, rust, bands, ice, io, cracks, seas, lava, star, eye (hot on one side, frozen on the
// other), half (one dark side, one bright side). The order matters: the drawing code knows them by number.
const GROUNDS = ['rock', 'cloud', 'rust', 'bands', 'ice', 'io', 'cracks', 'seas', 'lava', 'star', 'eye', 'half'];
// Not globes. size: how big it is next to a planet, in the distance and once you are there. reach: how far it spreads sideways.
const DEEP = {
  hole: { size: [0.62, 0.2], reach: 2.4 },
  nebula: { size: [1.7, 1.5], reach: 1.9 },
  galaxy: { size: [2.4, 1.3], reach: 2.1 },
  comet: { size: [2.1, 1.7], reach: 2 },
  pulsar: { size: [2, 1.2], reach: 2.1 },
  cluster: { size: [1.7, 1.15], reach: 1.8 },
  shell: { size: [1.6, 1.05], reach: 1.6 },
  remnant: { size: [1.6, 1.25], reach: 1.7 },
  oval: { size: [2.2, 1.35], reach: 2 },
  pair: { size: [2, 1.35], reach: 2 },
  hoop: { size: [1.7, 1.15], reach: 1.7 },
};
const SUN = '#ffe14a',
  RED_SUN = '#ff9d5c',
  ORANGE_SUN = '#ffc46b';
// a, b: its two main colours. air: the glow around it. More for a globe: star (the colour of its sun), ring, spot, city, twin (Saturn's
// rings, Jupiter's red spot, Earth's lights at night, two suns), lump (0 to 1: how far from round), long (how stretched),
// two (1 = two balls stuck together).
const globe = (kind, a, b, air = '#1c1c22', more) => ({ kind, a, b, air, ...more });
// p: three settings of that kind, explained above its drawing code. More: tilt (1 = you look straight down on it).
const deep = (kind, a, b, p = [0, 0, 0], more) => ({ kind, a, b, p, ...more });
// Every place gets its own pattern, always the same one, worked out from its id.
const seedOf = id => ([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % 628) / 100;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
