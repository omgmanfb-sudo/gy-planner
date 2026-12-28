// Keeps your data in step between devices through your own Supabase project.

const sync = {
  db: null,
  state: 'local',
  writing: {},
  again: {},
  timers: {},
  ro: false,
  confirmed: false,
};
function setSync(st, msg) {
  sync.state = st;
  sync.msg = msg || '';
  document.querySelectorAll('.sync').forEach(el => (el.outerHTML = syncHtml()));
}
function syncHtml() {
  const m = {
    ok: ['ok', 'Synced to your account'],
    busy: ['busy', 'Saving…'],
    err: ['err', sync.msg || 'Could not save — will retry'],
    local: ['', STANDALONE ? 'Saved on this device' : 'Saved on this device only'],
    wait: ['busy', 'Connecting…'],
  }[sync.state] || ['', ''];
  return `<span class="sync ${m[0]}"><i></i>${esc(m[1])}</span>`;
}
// Called when a section changed somewhere else has just arrived on this device. Reminders and Google add to it.
function syncedIn(sec) {}
async function startSync() {
  setSync('wait');
  let db = null;
  try {
    db = window.PLANNER_DB ? await window.PLANNER_DB() : await window.claude?.use?.('db');
  } catch (e) {
    console.warn(e);
  }
  if (!db) {
    setSync('local');
    applyHealth();
    return;
  }
  sync.db = db;
  window.PLANNER_DB_ON = true;
  const timer = setTimeout(() => {
    if (!sync.confirmed)
      setSync(
        'err',
        window.PlannerSB && PlannerSB.diag.pullError
          ? 'Sync error: ' + PlannerSB.diag.pullError
          : 'Can’t reach your synced data yet — showing this device’s copy',
      );
  }, 10000);
  db.collection('gy').onSnapshot(
    got => {
      let changed = false;
      const seen = new Set();
      for (const d of got.docs) {
        if (!SECS.includes(d.id)) continue;
        seen.add(d.id);
        if (d.metadata.hasPendingWrites) continue;
        const v = d.data() || {};
        const u = v.u || 0,
          sec = d.id,
          base = baseOf(sec),
          lu = S[sec]._u || 0,
          live = !got.metadata.fromCache;
        const apply = () => {
          try {
            S[sec] = migrate(sec, JSON.parse(v.json));
            S[sec]._u = u;
            lsSet(sec, S[sec]);
            smSet(sec, { base: u });
            baseCopySet(sec, v.json, u);
            changed = true;
            syncedIn(sec);
          } catch (e) {}
        };
        if (base == null) {
          // first sync on this device: newest wins, but keep a copy of what gets replaced
          if (u > lu) {
            if (lu > 1) keepCopy(sec, S[sec], 'before first sync');
            apply();
          } else if (live) {
            smSet(sec, { base: u });
            baseCopySet(sec, v.json, u);
            if (u < lu) push(sec);
          }
        } else if (u === base) {
          if (!baseCopyOf(sec)) baseCopySet(sec, v.json, u);
          if (isDirty(sec) && live) push(sec);
        } else if (!isDirty(sec)) {
          try {
            snap(sec); // what this replaces goes to Undo and history
          } catch (e) {}
          apply(); // cloud moved on and this device has nothing unsent
        } else if (live && wasOurs(sec, v.json, u)) {
          if (isDirty(sec)) push(sec); // our own upload, whose answer got lost
        } else if (live) storeConflict(sec, v.json, u); // both changed: keep both, ask
      }
      if (!got.metadata.fromCache) {
        if (!sync.confirmed) {
          sync.confirmed = true;
          clearTimeout(timer);
          for (const k of SECS)
            if (!seen.has(k)) {
              if (!S[k]._u) S[k]._u = 1;
              push(k);
            }
          setTimeout(applyHealth, 0);
        }
        if (sync.state === 'wait' || sync.state === 'err') setSync('ok');
      }
      if (changed) softRender();
    },
    e => {
      clearTimeout(timer);
      setSync(
        'err',
        e && e.code === 'revoked'
          ? 'Sync stopped — changes stay on this device'
          : 'Sync unavailable — changes stay on this device',
      );
    },
  );
}
window.addEventListener('plannersync', () => {
  if (route() === 'settings' && !document.activeElement?.closest?.('#main input')) MOUNT.settings();
});
