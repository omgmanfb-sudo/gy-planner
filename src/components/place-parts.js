// Pieces that show the focus timer's places: a tile, a set's heading, what you found on landing, and the details of one place.

const exploredText = () => `${placesReached().size} of ${Object.keys(PLACES).length} places explored`;
// size: the picture's width in pixels. name: also show the name and the date you first got there.
function placeTile(id, first, size, name) {
  const t = first[id],
    say = `${placeName(id)}${t ? '' : ', not explored yet'}`;
  return `<button class="ptile" data-act="placeOpen" data-k="${id}" ${name ? '' : `aria-label="${esc(say)}" title="${esc(say)}"`}>${placePic(id, size, !!t)}${name ? `<b>${esc(placeLabel(id))}</b><small>${t ? fD(ymd(new Date(t)), { day: 'numeric', month: 'short' }) : 'Not explored'}</small>` : ''}</button>`;
}
// When you first reached each place: { place: time }.
function firstReached() {
  const out = {};
  for (const x of reachedLog()) out[x.k] ??= x.t;
  return out;
}
const goldBadge = `<span class="gold" title="Every place in this set explored">${ico('check')}Complete</span>`;
const setTally = (set, seen) => (setDone(set, seen) ? goldBadge : `<span class="small mute num">${setCount(set, seen)} of ${set.ks.length}</span>`);

// The name and fact of the place you have just landed at. fresh: it has only now come into view.
function foundPlace(T, id, fresh) {
  const set = placeSet(id),
    seen = placesReached().add(id);
  return `<div class="found${fresh ? ' fresh' : ''}"><span class="small">You reached</span><b>${esc(placeTitle(id))}</b><span>${esc(PLACES[id].what)}</span><span class="small">${esc(set.n)} · ${setCount(set, seen)} of ${set.ks.length}</span></div>`;
}
// The same in the dialog that logs the session.
function arrivedLine(id) {
  const set = placeSet(id);
  return `<div class="arrived">${placePic(id, 64, true)}<div><b>You reached ${esc(placeName(id))}</b><div class="small">${esc(PLACES[id].what)}</div><div class="small mute">${esc(set.n)} · ${setCount(set)} of ${set.ks.length}</div></div></div>`;
}
ACT.placeOpen = ds => {
  const id = ds.k,
    p = PLACES[id],
    set = placeSet(id),
    been = reachedLog().filter(x => x.k === id);
  const row = (l, v) => `<div class="row"><span class="mute">${l}</span><span class="sp"></span><span class="num" style="text-align:right">${v}</span></div>`;
  const day = t => fD(ymd(new Date(t)), { day: 'numeric', month: 'long', year: 'numeric' });
  openModal(
    `<h2>${esc(placeTitle(id))}</h2><div class="pbig">${placePic(id, 240, !!been.length)}</div><p>${been.length ? esc(p.what) : 'Not explored yet. You’ll find out more when you land here.'}</p><div class="list">${row('Kind', esc(p.a.replace(/^An? /, '').replace(/^./, c => c.toUpperCase())))}${row('Set', esc(set.n))}${id === 'earth' ? '' : row('Distance from Earth', gapText(placeGap('earth', id), 1))}${been.length ? row(been.length > 1 ? 'First reached' : 'Reached', day(been[0].t)) : ''}${been.length > 1 ? row('Visits', been.length) : ''}</div>`,
  );
  drawPlacePics($('#mbox'));
};
// On the timer page: the three sets the next surprise can come from.
function placesCard() {
  const seen = placesReached(),
    first = firstReached(),
    open = openSets(seen);
  return `<div class="card"><div class="row"><h2 style="margin:0">Places</h2><span class="sp"></span><a class="small" href="#places">All places</a></div><p class="small mute" style="margin:4px 0 0">${exploredText()}. ${open.length ? 'Your next surprise comes from one of these sets.' : 'You have seen everything, so your ship goes back to the ones you visited least.'}</p>${open.map(x => `<div class="pset"><div class="row"><h3>${esc(x.n)}</h3><span class="sp"></span>${setTally(x, seen)}</div><div class="prow">${x.ks.map(k => placeTile(k, first, 40)).join('')}</div></div>`).join('')}</div>`;
}
