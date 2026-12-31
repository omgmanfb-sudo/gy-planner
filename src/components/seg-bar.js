// A bar that shows one sitting: the focused stretches filled in, the pauses as gaps.

function segBar(x) {
  const segs = x.segs;
  if (!segs || !segs.length) return '';
  const a = segs[0][0],
    b = segs[segs.length - 1][1],
    span = Math.max(1, b - a);
  const n = segs.length - 1;
  const paused = Math.round((span - segs.reduce((t, g) => t + (g[1] - g[0]), 0)) / 60000);
  return `<div class="tbar" title="${n} pause${n === 1 ? '' : 's'}, ${fM(paused)} paused">${segs.map(g => `<i style="left:${((g[0] - a) / span) * 100}%;width:${Math.max(0.4, ((g[1] - g[0]) / span) * 100)}%"></i>`).join('')}</div><div class="small mute">${n ? `${n} pause${n === 1 ? '' : 's'} · ${fM(paused)} paused` : 'No pauses'}</div>`;
}
