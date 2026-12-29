// The rare sights that now and then follow a logged session: their names, scenes and one true line about each.

const SIGHTS = {
  meteors: { name: 'Meteor storm', code: GLSL_METEORS, words: 1.7, still: 3.2, mid: 0.66, size: 0.3, fact: 'Most shooting stars are no bigger than a grain of sand.' },
  station: { name: 'Space station', code: GLSL_STATION, words: 1.7, still: 3.6, mid: 0.42, size: 0.3, fact: 'It goes around the Earth about 16 times a day.' },
  eclipse: { name: 'Total eclipse', code: GLSL_ECLIPSE, words: 3.1, still: 3.6, mid: 0.33, size: 0.3, fact: 'The sun is about 400 times wider than the moon, and about 400 times further away.' },
  greatcomet: { name: 'Great comet', code: GLSL_COMET, words: 1.7, still: 4, mid: 0.62, size: 0.3, fact: 'A comet’s tails always point away from the sun.' },
  milkyway: { name: 'Milky Way', code: GLSL_MILKYWAY, words: 1.9, still: 4.4, mid: 0.62, size: 0.3, fact: 'It has at least 100 billion stars. You live near one of them.' },
};
const SIGHT_SECS = 6.6;
function sightReward(k, seen, opt) {
  const s = SIGHTS[k],
    all = Object.keys(SIGHTS).length;
  bigReward(s, { over: 'Rare sight', title: s.name, to: seen, say: n => `${n} of ${all} seen`, praise: s.fact, secs: SIGHT_SECS }, opt);
}
