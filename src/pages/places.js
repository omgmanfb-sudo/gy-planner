// Places page: every place the focus timer can fly to, set by set, with the ones you haven't explored as dark outlines.

let placesFind = ''; // what is typed in the search box
const PLACES_SHOW = [['all', 'All'], ['new', 'Not explored yet'], ['seen', 'Explored']];
VIEWS.places = () => {
  const show = tabs.places || 'all',
    seen = placesReached(),
    full = PLACE_SETS.filter(x => setDone(x, seen)).length;
  return (
    top('Places', `${exploredText()} · ${full} of ${PLACE_SETS.length} sets complete`, `<a class="btn back" href="#focus">${ico('left')} Focus timer</a>`) +
    `<div class="row pfilter"><div class="seg">${PLACES_SHOW.map(([k, l]) => `<button class="${show === k ? 'on' : ''}" aria-pressed="${show === k}" data-act="tab" data-g="places" data-k="${k}">${l}</button>`).join('')}</div><input type="search" id="pfind" placeholder="Find a place or a set" aria-label="Find a place or a set" value="${esc(placesFind)}"></div><div id="plist">${placesList()}</div>`
  );
};
// Sets whose places can come up next are first, then the ones you've started, the rest, and the finished ones.
function placesList() {
  const show = tabs.places || 'all',
    seen = placesReached(),
    first = firstReached(),
    open = openSets(seen),
    find = placesFind.trim().toLowerCase();
  const fits = (x, k) => (show === 'all' || seen.has(k) === (show === 'seen')) && (!find || [x.n, placeName(k), PLACES[k].s].some(l => l.toLowerCase().includes(find)));
  const card = x => {
    const ks = x.ks.filter(k => fits(x, k));
    if (!ks.length) return '';
    const wide = open.includes(x) || show !== 'all' || find || placesOpen.has(x.id);
    return `<details class="card pcard" data-set="${x.id}"${wide ? ' open' : ''}><summary>${ico('right')}<h3>${esc(x.n)}</h3><span class="sp"></span>${setTally(x, seen)}</summary><div class="pgrid">${ks.map(k => placeTile(k, first, 64, true)).join('')}</div></details>`;
  };
  const part = (title, sub, xs) => {
    const h = xs.map(card).join('');
    return h && `<section><h2>${title}</h2><p class="small mute">${sub}</p><div class="psets">${h}</div></section>`;
  };
  const done = PLACE_SETS.filter(x => setDone(x, seen)),
    later = PLACE_SETS.filter(x => !open.includes(x) && !done.includes(x));
  return (
    part('Open now', 'Your next surprise comes from one of these.', open) + part('Coming up', 'Each opens when you complete a set above.', later) + part('Complete', 'You have explored every place in these.', done) ||
    `<div class="empty">${find ? 'No place matches that.' : show === 'seen' ? 'Nothing here yet. Focus for 10 minutes to reach your first place.' : 'You have explored every place.'}</div>`
  );
}
// Sets you opened yourself stay open when the page is redrawn.
const placesOpen = new Set();
document.addEventListener('click', e => {
  const set = e.target.closest?.('.pcard>summary')?.parentNode; // still as it was before this press
  if (!set) return;
  if (set.open) placesOpen.delete(set.dataset.set);
  else placesOpen.add(set.dataset.set);
});
document.addEventListener('input', e => {
  if (e.target.id !== 'pfind') return;
  placesFind = e.target.value;
  $('#plist').innerHTML = placesList();
  drawPlacePics($('#main'));
});
MOUNT.places = () => drawPlacePics($('#main'));
