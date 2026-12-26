// Orbit's dial: your day drawn as an orbit (24 hours, midnight at the bottom, noon at the top), and the ring of the focus timer.

const RING = (r, more) =>
  `<circle cx="100" cy="100" r="${r}" fill="none" pathLength="1440" transform="rotate(90 100 100)" ${more}/>`;
const satellite = `<g class="sat"><circle cx="100" cy="187" r="11" fill="#1a1733"/><circle cx="100" cy="187" r="7.5" fill="var(--now)"/></g>`;
let dialSeen = false; // the yellow satellite flies in once, when Orbit opens
// mid: [big text, small text] on the planet. part: how much of the current block is over, 0 to 1.
function dayDial(d, bl, mid, part) {
  const ticks = peekDay(d).ticks || {};
  const as = peekDay(d).assign || {};
  const arcs = bl
    .filter(b => b.kind !== 'sleep')
    .map(b => {
      const len = Math.max(2, dur(b.start, b.end) - 30); // round ends and a small gap take about 30 minutes of the ring
      const at = (tmin(b.start) % 1440) + 15;
      const study = b.kind === 'study';
      const c = study ? (as[b.id]?.subj ? scol(as[b.id].subj) : 'var(--planet)') : '#8f89b8';
      return RING(
        87,
        `stroke="color-mix(in srgb,${c} 78%,#fff)" stroke-width="${study ? 9 : 5}" stroke-linecap="round" stroke-dasharray="${len} 1440" stroke-dashoffset="${-at}" opacity="${ticks[b.id] ? 0.35 : study ? 1 : 0.55}"`,
      );
    })
    .join('');
  const isT = d === today();
  const done = bl.filter(b => ticks[b.id]).length;
  const arrive = isT && !dialSeen;
  if (isT) dialSeen = true;
  const label = `Your day as a ring: ${done} of ${bl.length} blocks done${isT ? ', now ' + fT(clockNow()) : ''}`;
  return `<div class="dial${arrive ? ' arrive' : ''}" style="--at:${((nowMin() % 1440) / 1440) * 360}deg"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(label)}">${RING(87, 'stroke="#fff" stroke-opacity=".1" stroke-width="1.5"')}${arcs}<circle cx="100" cy="100" r="52" fill="var(--planet)"/>${part == null ? '' : RING(60, 'stroke="#fff" stroke-opacity=".14" stroke-width="4"') + RING(60, `stroke="var(--now)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${Math.max(1, part * 1440)} 1440"`)}${isT ? satellite : ''}</svg><div class="mid" aria-hidden="true"><b class="${mid[0].length > 5 ? 'long' : ''}">${esc(mid[0])}</b>${esc(mid[1])}</div></div>`;
}
// The focus timer's ring. setRing moves it: 0 = just started, 1 = finished.
const timerRing = inner =>
  `<div class="dial" id="tring"><svg viewBox="0 0 200 200" aria-hidden="true">${RING(87, 'stroke="#fff" stroke-opacity=".14" stroke-width="5"')}${RING(87, 'id="tarc" stroke="var(--now)" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.01 1440"')}${satellite}</svg><div class="mid">${inner}</div></div>`;
function setRing(p) {
  const el = document.getElementById('tring');
  if (!el) return;
  p = Math.max(0, Math.min(1, p));
  el.style.setProperty('--at', p * 360 + 'deg');
  document.getElementById('tarc').setAttribute('stroke-dasharray', `${Math.max(0.01, p * 1440)} 1440`);
}
