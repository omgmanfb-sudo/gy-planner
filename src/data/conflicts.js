// Sync bookkeeping and conflicts: notices when two devices changed the same section and lets you choose.

// ---------- Data safety: backups, validated import, sync conflict protection ----------
const SCHEMA_VERSION = 2;
// Sync bookkeeping per section (this device only): base = the server version this device last saw or wrote.
const SM_KEY = 'gyplanner:syncmeta';
const smGet = () => {
  try {
    return JSON.parse(localStorage.getItem(SM_KEY)) || {};
  } catch (e) {
    return {};
  }
};
const smSet = (sec, o) => {
  const m = smGet();
  m[sec] = Object.assign(m[sec] || {}, o);
  try {
    localStorage.setItem(SM_KEY, JSON.stringify(m));
  } catch (e) {}
};
const baseOf = sec => smGet()[sec]?.base;
// A copy of the last version this device and the server agreed on, so "Combine both" can tell which side changed what.
// It is only an aid: if it can't be saved, combining still works without it.
const BC_KEY = sec => 'gyplanner:basecopy:' + sec;
function baseCopySet(sec, json, u) {
  try {
    localStorage.setItem(BC_KEY(sec), JSON.stringify({ u, json }));
  } catch (e) {
    localStorage.removeItem(BC_KEY(sec));
  }
}
function baseCopyOf(sec) {
  try {
    const c = JSON.parse(localStorage.getItem(BC_KEY(sec)));
    return c && c.u === baseOf(sec) ? JSON.parse(c.json) : null;
  } catch (e) {
    return null;
  }
}
// A section has unsent local edits when its local version differs from the server version it was based on.
const isDirty = sec => {
  const b = baseOf(sec);
  return b != null && (S[sec]._u || 0) !== b;
};
// What this device sent but has had no answer for. The upload may still have arrived (you left the app, or the network dropped),
// so when the server turns out to hold one of these, it is this device's own version and not a change from another device.
const SENT_MAX = 200;
const textSum = t => {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) | 0;
  return t.length + ':' + h;
};
function sentAdd(sec, json, u) {
  const L = (smGet()[sec]?.sent || []).filter(x => x.u !== u);
  smSet(sec, { sent: L.concat({ u, sum: textSum(json) }).slice(-SENT_MAX) });
}
// The server has this version of ours: later changes build on it.
function sentArrived(sec, json, u) {
  smSet(sec, { base: u, sent: [] });
  baseCopySet(sec, json, u);
}
function wasOurs(sec, json, u) {
  const x = (smGet()[sec]?.sent || []).find(y => y.u === u);
  if (!x || x.sum !== textSum(json)) return false;
  sentArrived(sec, json, u);
  return true;
}
const pendingSecs = () => SECS.filter(isDirty);
const CF_KEY = sec => 'gyplanner:conflict:' + sec;
const conflictOf = sec => {
  try {
    return JSON.parse(localStorage.getItem(CF_KEY(sec)));
  } catch (e) {
    return null;
  }
};
const conflictSecs = () => SECS.filter(s => conflictOf(s));
function keepCopy(sec, obj, label) {
  // a copy in local history before anything replaces a version
  try {
    const H = histGet();
    const a = (H[sec] = H[sec] || []);
    const j = JSON.stringify(obj),
      why = label || 'kept';
    const last = a[a.length - 1];
    if (last && sameCopy(last.j, j)) last.why = last.why || why;
    else a.push({ t: copyTime(a), j, why });
    localStorage.setItem(HK, JSON.stringify(H));
  } catch (e) {}
}
function storeConflict(sec, json, u) {
  if (conflictOf(sec)?.u === u) return;
  try {
    localStorage.setItem(CF_KEY(sec), JSON.stringify({ u, json, at: Date.now() }));
  } catch (e) {}
  try {
    keepCopy(sec, JSON.parse(json), 'other device');
  } catch (e) {}
  setTimeout(() => {
    try {
      render();
    } catch (e) {}
  }, 0);
}
function resolveConflict(sec, how) {
  const c = conflictOf(sec);
  if (!c) return;
  let theirs;
  try {
    theirs = JSON.parse(c.json);
  } catch (e) {
    localStorage.removeItem(CF_KEY(sec));
    return;
  }
  keepCopy(sec, S[sec], 'this device before resolving');
  localStorage.removeItem(CF_KEY(sec));
  if (how === 'theirs') {
    S[sec] = migrate(sec, theirs);
    S[sec]._u = c.u;
    lsSet(sec, S[sec]);
    smSet(sec, { base: c.u });
    baseCopySet(sec, c.json, c.u);
    syncedIn(sec);
    render();
    toast('Using the other device’s version');
    return;
  }
  if (how === 'merge') {
    const keepU = S[sec]._u;
    S[sec] = migrate(sec, mergeSection(S[sec], theirs, baseCopyOf(sec)));
    S[sec]._u = keepU;
  }
  smSet(sec, { base: c.u }); // we now build on the server's version, so the next upload is accepted
  baseCopySet(sec, c.json, c.u);
  save(sec);
  toast(how === 'merge' ? 'Combined both versions' : 'Keeping this device’s version');
}
const SEC_NAME = {
  settings: 'Settings',
  study: 'Revision',
  sched: 'Schedule',
  logs: 'Logs',
  trading: 'Trading',
  capital: 'Capital',
  misc: 'To-dos and other',
};
function conflictBanner() {
  const cs = conflictSecs();
  if (!cs.length) return '';
  return `<div class="card" role="alert" style="border-color:var(--warn);margin-bottom:16px"><div class="row"><span class="b" style="flex:1">${cs.map(s => SEC_NAME[s]).join(', ')} changed on another device while this one had unsent changes. Nothing has been overwritten.</span><button class="btn sm hi" data-act="cfOpen" data-s="${cs[0]}">Review</button></div></div>`;
}
function summarise(o) {
  if (!o || typeof o !== 'object') return '';
  const parts = [];
  for (const k in o) {
    if (k[0] === '_') continue;
    const v = o[k];
    if (Array.isArray(v)) parts.push(`${v.length} ${k}`);
    else if (v && typeof v === 'object' && !Array.isArray(v)) {
      const n = Object.keys(v).length;
      if (n > 3) parts.push(`${n} ${k}`);
    }
  }
  return parts.slice(0, 6).join(' · ');
}
ACT.cfOpen = ds => {
  const sec = ds.s,
    c = conflictOf(sec);
  if (!c) return;
  let theirs = {};
  try {
    theirs = JSON.parse(c.json);
  } catch (e) {}
  const t = x =>
    x
      ? new Date(x).toLocaleString('en-SG', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
        })
      : 'unknown';
  openModal(`<h2>Two versions of ${esc(SEC_NAME[sec])}</h2><p class="small">This device has changes that weren’t uploaded yet, and another device uploaded different changes. Both versions are kept in Settings → Undo and history whatever you choose.</p>
 <div class="grid g2" style="gap:8px"><div class="card"><div class="b">This device</div><div class="small mute">Last change ${esc(t(S[sec]._u))}</div><div class="small">${esc(summarise(S[sec]))}</div></div><div class="card"><div class="b">Other device</div><div class="small mute">Uploaded ${esc(t(c.u))}</div><div class="small">${esc(summarise(theirs))}</div></div></div>
 <div class="grid" style="gap:8px;margin-top:12px"><button class="btn pri" data-act="cfDo" data-s="${sec}" data-h="merge">Combine both (recommended)</button><p class="small mute" style="margin:0">${baseCopyOf(sec) ? 'Keeps the changes from both. Where the same item was changed on both, this device’s change wins.' : 'Keeps every record from both. Where the two differ on the same item, this device’s version wins. Items deleted on one device may come back.'}</p>
 <button class="btn" data-act="cfDo" data-s="${sec}" data-h="mine">Keep this device’s version</button><button class="btn" data-act="cfDo" data-s="${sec}" data-h="theirs">Use the other device’s version</button></div>`);
};
ACT.cfDo = ds => {
  closeModal();
  resolveConflict(ds.s, ds.h);
  const next = conflictSecs()[0];
  if (next) setTimeout(() => ACT.cfOpen({ s: next }), 300);
};
