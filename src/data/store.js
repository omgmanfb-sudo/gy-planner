// Loads every section of your data from this device when the app opens, and saves it again after each change.

// 'trading' and 'capital' have no page since v2.5. They stay here so what you saved is still synced and in every backup.
const SECS = ['settings', 'study', 'sched', 'logs', 'trading', 'capital', 'misc'];

// ---------- state & storage ----------
const S = {};
const lsGet = k => {
  try {
    return JSON.parse(localStorage.getItem('gyplanner:' + k));
  } catch (e) {
    return null;
  }
};
// Saving never fails silently: if the device's storage is full, sync's spare copies and older undo-history copies are trimmed first (they are only copies),
// and if it still can't save, a warning stays on screen until it can.
let storeFull = false;
const lsSet = (k, v) => {
  const key = 'gyplanner:' + k,
    val = JSON.stringify(v);
  for (let i = 0; i < 6; i++) {
    try {
      localStorage.setItem(key, val);
      if (storeFull) {
        storeFull = false;
        try {
          render();
        } catch (e) {}
      }
      return true;
    } catch (e) {
      for (const s of SECS) localStorage.removeItem('gyplanner:basecopy:' + s); // these come back at the next sync
      try {
        const H = JSON.parse(localStorage.getItem('gyplanner:hist') || '{}');
        let cut = false;
        for (const s in H)
          if (H[s].length > (i < 3 ? 2 : 0)) {
            H[s].splice(0, Math.max(1, Math.ceil(H[s].length / 2)));
            cut = true;
          }
        if (i >= 4) localStorage.removeItem('gyplanner:hist');
        else localStorage.setItem('gyplanner:hist', JSON.stringify(H));
        if (!cut && i < 4) i = 3;
      } catch (x) {
        try {
          localStorage.removeItem('gyplanner:hist');
        } catch (y) {}
      }
    }
  }
  if (!storeFull) {
    storeFull = true;
    try {
      toast(
        'This device’s storage is full, so the last change could not be saved here. Export a backup now (Settings).',
        12000,
      );
    } catch (e) {}
  }
  return false;
};
for (const k of SECS) {
  S[k] = lsGet(k) || Object.assign(JSON.parse(JSON.stringify(DEFAULTS[k])), { _u: 0 });
}
function save(sec, norender) {
  S[sec]._u = Date.now();
  lsSet(sec, S[sec]);
  if (!norender) render();
  push(sec);
}
function push(sec) {
  if (!sync.db || sync.ro) return;
  clearTimeout(sync.timers[sec]);
  sync.timers[sec] = setTimeout(() => write(sec), 600);
}
async function write(sec) {
  if (conflictOf(sec)) return;
  if (sync.writing[sec]) {
    sync.again[sec] = true;
    return;
  }
  sync.writing[sec] = true;
  setSync('busy');
  const base = baseOf(sec);
  let u = S[sec]._u || Date.now();
  if (base != null && u <= base) {
    u = base + 1;
    S[sec]._u = u;
    lsSet(sec, S[sec]);
  }
  try {
    const json = JSON.stringify(S[sec]);
    sentAdd(sec, json, u);
    await sync.db.doc('gy/' + sec).set({ json, u, base });
    sentArrived(sec, json, u);
    setSync('ok');
  } catch (e) {
    if (e && e.code === 'conflict' && e.server && wasOurs(sec, e.server.json, e.server.u)) {
      setSync('ok');
      if (isDirty(sec)) push(sec);
    } else if (e && e.code === 'conflict') {
      if (e.server) storeConflict(sec, e.server.json, e.server.u);
      setSync('err', 'Changes on two devices: review needed');
    } else if (e && e.code === 'invalid_argument') {
      sync.ro = true;
      setSync('err', 'Read-only here — changes stay on this device');
    } else if (e && e.code === 'quota_exceeded') {
      setSync('err', 'Storage full — export a backup and clear old logs');
    } else {
      setSync('err');
      setTimeout(() => push(sec), 4000);
    }
  }
  sync.writing[sec] = false;
  if (sync.again[sec]) {
    sync.again[sec] = false;
    write(sec);
  }
}
function migrate(sec, v) {
  const d = DEFAULTS[sec];
  if (d && typeof d === 'object')
    for (const k in d) if (!(k in v)) v[k] = JSON.parse(JSON.stringify(d[k]));
  return v;
}
