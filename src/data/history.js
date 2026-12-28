// Undo and history: keeps earlier copies of each section on this device so you can restore them.

// ---------- 3. Undo and history (on this device) ----------
const HK = 'gyplanner:hist';
const histGet = () => {
  try {
    return JSON.parse(localStorage.getItem(HK)) || {};
  } catch (e) {
    return {};
  }
};
// Two copies hold the same data when only their save time differs.
const sameCopy = (a, b) => {
  const bare = j => j.replace(/"_u":\d+/, '');
  return a === b || bare(a) === bare(b);
};
// When the next copy was taken. Always later than the last one, because a copy is found again by its time.
const copyTime = a => Math.max(Date.now(), a.length ? a[a.length - 1].t + 1 : 0);
function snap(sec) {
  if (sec === 'logs' && S.logs.timer) return; // timer ticks would flood history
  const H = histGet();
  const a = H[sec] || (H[sec] = []);
  const j = JSON.stringify(S[sec]);
  const now = copyTime(a);
  if (a.length && a[a.length - 1].j === j) return;
  // Changes within half an hour share one copy, but a copy kept on purpose (it says why) is never written over.
  if (a.length > 1 && now - a[a.length - 1].t < 30 * 60e3 && !a[a.length - 1].why)
    a[a.length - 1] = { t: now, j };
  else a.push({ t: now, j });
  // keep the last 12 snapshots plus one a day for two weeks
  const keep = [];
  const days = new Set();
  for (let i = a.length - 1; i >= 0; i--) {
    const x = a[i];
    const d = new Date(x.t).toDateString();
    if (keep.length < 12 || (!days.has(d) && now - x.t < 14 * 864e5)) {
      keep.unshift(x);
    }
    days.add(d);
  }
  H[sec] = keep;
  // keep history within about 1.5 MB in total so it never crowds out your real data (iPhone allows about 5 MB)
  const size = () =>
    Object.values(H).reduce((n, a) => n + a.reduce((m, x) => m + x.j.length, 0), 0);
  for (let g = 0; g < 200 && size() > 1.5e6; g++) {
    let big = null;
    for (const s in H) if (H[s].length > 2 && (!big || H[s].length > H[big].length)) big = s;
    if (!big) break;
    H[big].shift();
  }
  for (let k = 0; k < 5; k++) {
    try {
      localStorage.setItem(HK, JSON.stringify(H));
      break;
    } catch (e) {
      for (const s in H) if (H[s].length > 3) H[s].splice(0, Math.ceil(H[s].length / 3));
    }
  }
}
const _save = save;
save = function (sec, nr) {
  try {
    snap(sec);
  } catch (e) {}
  return _save(sec, nr);
};
const SEC_L = {
  settings: 'Settings',
  study: 'Revision (chapters, sittings, papers)',
  sched: 'Schedule',
  logs: 'Logs (sleep, GP, habits)',
  misc: 'To-dos, driving, countdowns',
};
function historyCard() {
  const H = histGet();
  return `<div class="card"><h2>Undo and history</h2><p class="small mute" style="margin-top:0">Orbit keeps earlier copies of each section on this device. Restoring a copy replaces that section everywhere you’re signed in.</p>${
    Object.keys(SEC_L).map(s => {
      const now = JSON.stringify(S[s]);
      const a = (H[s] || []).filter(x => !sameCopy(x.j, now)).reverse();
      return a.length
        ? `<div class="row" style="margin-bottom:6px"><span style="flex:1">${SEC_L[s]}</span>${sel(
            'h',
            a.map(x => [
              x.t,
              new Date(x.t).toLocaleString('en-SG', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                hour: 'numeric',
                minute: '2-digit',
              }),
            ]),
            '',
            `id="h-${s}" style="width:auto;min-height:34px"`,
          )}<button class="btn sm" data-act="histRestore" data-s="${s}">Restore</button></div>`
        : '';
    }).join('') || '<p class="small mute">History builds up as you use the app.</p>'
  }</div>`;
}
ACT.histRestore = ds => {
  const el = document.getElementById('h-' + ds.s);
  const H = histGet();
  const x = (H[ds.s] || []).find(y => String(y.t) === el.value);
  if (!x) return;
  openModal(
    `<h2>Restore ${SEC_L[ds.s]}?</h2><p class="small">This puts back the copy from ${new Date(x.t).toLocaleString('en-SG')}. Changes made since then in this section are replaced (the current version is kept in history, so you can undo this).</p><div class="row" style="justify-content:flex-end"><button class="btn" data-act="modalClose">Cancel</button><button class="btn pri" data-act="histDo" data-s="${ds.s}" data-t="${x.t}">Restore</button></div>`,
  );
};
ACT.histDo = ds => {
  const x = (histGet()[ds.s] || []).find(y => String(y.t) === ds.t);
  if (!x) return;
  keepCopy(ds.s, S[ds.s], 'before restoring an earlier copy');
  S[ds.s] = JSON.parse(x.j);
  closeModal();
  save(ds.s);
  toast('Restored');
};
