// Sky page: your study as a night sky, with a star for every session and a constellation for every finished chapter.

let skyView = ''; // the subject you are close to, or '' for the whole sky
let skyPlay = 0; // the timer of a replay that is running

const consText = n => `${n} constellation${n === 1 ? '' : 's'}`;
VIEWS.sky = () => {
  const wide = Sky.w / Sky.h || 1,
    map = skyMap(wide),
    mine = map.stars.filter(s => s.kind !== 'rest'),
    joined = map.chapters.filter(c => c.done).length;
  Sky.made = { wide, map };
  if (skyView && !subj(skyView)) skyView = '';
  const chips = `<div class="chips">${chip(!skyView, 'data-act="skyGo" data-s=""', 'All')}${S.study.subjects.map(s => chip(skyView === s.id, `data-act="skyGo" data-s="${s.id}"`, esc(sname(s.id)))).join('')}</div>`;
  return (
    top('Sky', `${starsText(mine.length)} · ${consText(joined)}`, mine.length > 1 && !spaceStill() ? '<button class="btn" data-act="skyReplay">Replay</button>' : '') +
    `<div class="grid">${chips}<div class="skybox" id="skybox"><p id="skysay" role="status"></p></div>${skyList(map)}</div>`
  );
};
// The same sky in words: every subject, or the chapters of the one you are close to.
function skyList(map) {
  const row = (act, dot, [title, sub], on) => `<button class="row skyrow" ${act}${on ? ' aria-current="true"' : ''}><i class="dot" style="background:${dot}"></i><span><b>${esc(title)}</b><span class="small mute">${esc(sub)}</span></span></button>`;
  if (!skyView) {
    return `<div class="card"><h2>Your subjects</h2><div class="list">${map.regions
      .map(r => {
        const st = map.stars.filter(s => s.subj === r.id && s.kind !== 'rest'),
          mins = st.reduce((m, s) => m + (s.kind === 'sit' ? sitMins(s.of) : 0), 0),
          joined = map.chapters.filter(c => c.subj === r.id && c.done).length;
        return row(`data-act="skyGo" data-s="${r.id}"`, r.col, [r.name, [st.length && starsText(st.length), mins && fM(mins), joined && consText(joined)].filter(Boolean).join(' · ') || 'No stars yet']);
      })
      .join('')}</div><p class="small mute" style="margin-bottom:0">Every session of ${STAR_MINS} minutes or more is a star, and longer ones are brighter. A finished paper or homework is a star with four rays. When a chapter’s lectures and worksheet are both done, its stars join up.</p></div>`;
  }
  const cs = map.chapters.filter(c => c.subj === skyView && (c.done || c.count));
  return `<div class="card"><h2>${esc(sname(skyView))}</h2><div class="list">${cs.map(c => row(`data-act="skyCh" data-n="${c.n}"`, c.done ? c.col : 'transparent', chapterWords(c))).join('') || '<p class="small mute">Your first session here lights the first star.</p>'}</div></div>`;
}
MOUNT.sky = () => {
  Sky.type = null;
  showSky($('#skybox'));
  if (!skyPlay) skySay(Sky.pick);
  skyArrive();
};
function skySay(it, words) {
  const w = words || (it && (it.fig ? chapterWords(it) : starWords(it))),
    el = $('#skysay');
  if (!el) return;
  el.classList.toggle('on', !!w);
  // At the top when what you chose is low in the picture, so it is never covered.
  el.classList.toggle('up', !!it && !words && skyAt(...(it.fig ? it.mid : [it.x, it.y]))[1] > Sky.h * 0.6);
  if (w) el.innerHTML = `<b>${esc(w[0])}</b><span>${esc(w[1])}</span>`;
}
// Takes the words away after a while, unless something else is being said by then.
function skyHush(ms) {
  const said = $('#skysay')?.textContent; // you may have left the page by now
  setTimeout(() => !skyPlay && !Sky.pick && $('#skysay')?.textContent === said && skySay(null), ms);
}
function skyChoose(it) {
  Object.assign(Sky, { pick: it || null, again: true });
  skySay(Sky.pick);
}
// From far away a tap goes closer to that subject. Close by, it tells you about the star or chapter.
function skyTap(mx, my) {
  if (skyPlay) return skyStop();
  if (skySide()) return skyChoose(skyHit(mx, my));
  const r = Sky.map.regions.find(r => {
    const [x, y] = skyAt(r.x, r.y);
    return mx >= x && my >= y && mx < x + r.w * Sky.h && my < y + r.h * Sky.h;
  });
  if (r) ACT.skyGo({ s: r.id });
}
ACT.skyGo = ds => {
  skyStop();
  if (skyView === ds.s) return skyChoose(null);
  skyView = ds.s;
  Sky.pick = null;
  const cam = Sky.cam;
  render();
  Sky.cam = cam; // the page is new, but the picture flies on from where it was
  skyFly();
  document.querySelector(`.chips [data-act=skyGo][data-s="${CSS.escape(ds.s)}"]`)?.focus({ preventScroll: true });
};
ACT.skyCh = ds => {
  skyChoose(Sky.map.chapters.find(c => c.subj === skyView && +c.n === +ds.n));
  $('#skybox').scrollIntoView({ block: 'nearest', behavior: spaceStill() ? 'auto' : 'smooth' });
};
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && route() === 'sky' && skyView && !$('#modal').classList.contains('on') && !Big.box) ACT.skyGo({ s: '' });
});

// ---------- new stars, and the replay ----------
const joinId = c => 'join:' + c.subj + c.title;
// What is new since you last looked, on this device, lights up. The first time ever, the whole sky does.
function skyArrive() {
  const { stars, chapters } = Sky.map,
    ids = [...stars.map(s => s.id), ...chapters.filter(c => c.done).map(joinId)],
    seen = lsGet('skyseen');
  if (seen && ids.length === seen.length && ids.every((k, i) => k === seen[i])) return;
  lsSet('skyseen', ids);
  if (spaceStill() || !ids.length) return;
  if (!seen) return ACT.skyReplay();
  const had = new Set(seen),
    fresh = stars.filter(s => !had.has(s.id) && s.kind !== 'rest'),
    done = chapters.filter(c => c.done && !had.has(joinId(c)));
  const t = performance.now() + 500;
  fresh.forEach((s, i) => (Sky.born[s.id] = t + Math.min(i, 12) * 140));
  done.forEach((c, i) => (Sky.born[joinId(c)] = t + 700 + i * 300));
  if (done.length || fresh.length)
    skySay(null, done.length ? [`Ch ${done[0].n} ${done[0].title}`, `Joined up as the ${done[0].fig.name}`] : [`${fresh.length} new star${fresh.length > 1 ? 's' : ''}`, fresh.length > 1 ? 'since you last looked' : starWords(fresh[0])[0]]);
  skyHush(6000);
}
// Plays your sky from the first star to today, in about 8 seconds or less.
ACT.skyReplay = () => {
  skyStop();
  if (skyView) ACT.skyGo({ s: '' });
  Sky.pick = null;
  const { stars, chapters } = Sky.map,
    when = s => (s.of ? String(s.kind === 'sit' ? sitTime(s.of) : s.of.done || s.of.date || '') : ''),
    list = stars.filter(s => s.kind !== 'rest').sort((a, b) => when(a).localeCompare(when(b)));
  const gap = Math.min(220, 7000 / Math.max(1, list.length)),
    t0 = performance.now() + 300,
    at = {};
  list.forEach((s, i) => (at[s.id] = Sky.born[s.id] = t0 + i * gap));
  for (const c of chapters.filter(c => c.done)) {
    // A constellation joins just after its last star. One with no sessions is there from the start.
    const last = c.last ? at[c.last.id] : t0;
    Sky.born[joinId(c)] = last + 350;
    stars.filter(s => s.kind === 'rest' && s.subj === c.subj && s.ch === c.n).forEach(s => (Sky.born[s.id] = last));
  }
  const step = () => {
    const i = Math.min(list.length, Math.floor((performance.now() - t0) / gap) + 1),
      s = list[Math.max(0, i - 1)];
    if (s) skySay(null, [starsText(Math.max(0, i)), fD(when(s).slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' })]);
    skyPlay = i < list.length && route() === 'sky' ? setTimeout(step, 100) : 0;
    if (!skyPlay) skyHush(2500);
  };
  step();
};
// A tap or another choice ends the replay and shows everything.
function skyStop() {
  clearTimeout(skyPlay);
  skyPlay = 0;
  Object.assign(Sky, { born: {}, again: true });
  skySay(null);
}
