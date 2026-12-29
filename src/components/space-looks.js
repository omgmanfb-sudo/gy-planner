// How each place in the focus timer looks: its ground, colours, air and sun.

// kind (globes): rock, cloud, rust, bands, ice, io, cracks, seas, lava, star. Not globes: hole, nebula, galaxy.
// a, b: its two main colours. air: the glow around it. star: the colour of its sun.
// ring, spot, city, twin: Saturn's rings, Jupiter's red spot, Earth's lights at night, two suns.
// Nobody has seen planets around other stars up close, so those colours are a guess from what is known about them.
const GROUNDS = ['rock', 'cloud', 'rust', 'bands', 'ice', 'io', 'cracks', 'seas', 'lava', 'star'];
const DEEP = ['hole', 'nebula', 'galaxy'];
const SUN = '#ffe14a',
  RED_SUN = '#ff9d5c';
const LOOKS = {
  earth: { kind: 'seas', a: '#0b3a78', b: '#3f6b3a', air: '#4a78ff', city: 1 },
  moon: { kind: 'rock', a: '#6f6f76', b: '#d9d9dd', air: '#1c1c22' },
  mercury: { kind: 'rock', a: '#5e554c', b: '#c9b8a4', air: '#26221e' },
  venus: { kind: 'cloud', a: '#b87833', b: '#ffe0a0', air: '#ffcc73' },
  mars: { kind: 'rust', a: '#732b17', b: '#ed8547', air: '#ff804d' },
  jupiter: { kind: 'bands', a: '#995433', b: '#f7e6cc', air: '#ffb880', spot: 1 },
  io: { kind: 'io', a: '#c98a1e', b: '#fff0a0', air: '#5a4a1c' },
  europa: { kind: 'cracks', a: '#8a5a3c', b: '#eef2f5', air: '#3a4654' },
  saturn: { kind: 'bands', a: '#b88f5c', b: '#fae0ad', air: '#ffd68c', ring: 1 },
  titan: { kind: 'cloud', a: '#c27a1c', b: '#f2b654', air: '#ff9f3a' },
  uranus: { kind: 'ice', a: '#85ccdb', b: '#c2f2f5', air: '#80f2ff' },
  neptune: { kind: 'ice', a: '#1a33a8', b: '#4580fa', air: '#4d80ff' },
  pluto: { kind: 'rock', a: '#7a4d34', b: '#f3dfc6', air: '#33405c' },
  proximab: { kind: 'rust', a: '#4a2530', b: '#c98a72', air: '#c46a5a', star: RED_SUN },
  peg51b: { kind: 'bands', a: '#7a2f1a', b: '#f0a860', air: '#ff9a50' },
  hd189733b: { kind: 'ice', a: '#0a2a8c', b: '#3f7dff', air: '#4a8cff', star: '#ffc46b' },
  cancri55e: { kind: 'lava', a: '#1c100d', b: '#ff6a1c', air: '#ff6a2a' },
  trappist1e: { kind: 'seas', a: '#1f4a5c', b: '#8a6a4c', air: '#7aa8c8', star: RED_SUN },
  kepler16b: { kind: 'bands', a: '#6f7f92', b: '#e2dccb', air: '#a8c0e0', twin: 1 },
  kepler186f: { kind: 'seas', a: '#123f52', b: '#8c5030', air: '#5aa0a8', star: RED_SUN },
  betelgeuse: { kind: 'star', a: '#a82208', b: '#ffb04a', air: '#ff5a1c' },
  orion: { kind: 'nebula', a: '#e0508c', b: '#3aa8c8', air: '#000000' },
  blackhole: { kind: 'hole', a: '#ff7a1c', b: '#fff0c8', air: '#000000' },
  andromeda: { kind: 'galaxy', a: '#5a7cff', b: '#ffe0b0', air: '#000000' },
};
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
