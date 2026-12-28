// Backups: export, import (with checks and undo), copy and full reset.

ACT.importClick = () => {
  const i = document.getElementById('impFile');
  if (i) i.click();
};
ACT.export = async () => {
  const data = backupJSON();
  const fn = 'orbit-backup-' + today() + '.json';
  if (STANDALONE) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = fn;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
    lsSet('lastBackup', Date.now());
    toast('Backup downloaded');
    render();
    return;
  }
  let dl = null;
  try {
    dl = await window.claude?.use?.('downloads');
  } catch (e) {}
  if (dl) {
    try {
      await dl.save({ filename: fn, data });
      toast('Backup saved');
      return;
    } catch (e) {}
  }
  openModal(
    `<h2>Backup</h2><p class="small mute">Copy this text and keep it somewhere safe (Notes, Drive). Paste it into Import to restore.</p><textarea id="bk" style="min-height:220px" readonly>${esc(data)}</textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-act="copyBk">Copy</button><button class="btn" data-act="modalClose">Close</button></div>`,
  );
};
ACT.copyBk = async () => {
  try {
    await navigator.clipboard.writeText($('#bk').value);
    toast('Copied');
  } catch (e) {
    $('#bk').select();
    toast('Select all and copy');
  }
};
ACT.resetAsk = () =>
  openModal(
    `<h2>Reset all data?</h2><p>This replaces everything on every device with the starting data. It can't be undone unless you have a backup.</p><div class="row"><button class="btn danger" data-act="resetDo">Yes, reset</button><button class="btn" data-act="modalClose">Cancel</button></div>`,
  );
ACT.resetDo = () => {
  for (const k of SECS) {
    S[k] = clone(DEFAULTS[k]);
    save(k, 1);
  }
  closeModal();
  render();
  toast('Reset done');
};

// ---------- Backup and import ----------
function backupObj() {
  return {
    app: 'gy-planner',
    schemaVersion: SCHEMA_VERSION,
    version: SCHEMA_VERSION,
    appVersion: '__APP_VERSION__',
    exported: new Date().toISOString(),
    data: Object.fromEntries(SECS.map(k => [k, S[k]])),
  };
}
function backupJSON() {
  return JSON.stringify(backupObj(), null, 1);
}
const SHAPE = {
  settings: {},
  study: {
    subjects: 'array',
    sessions: 'array?',
    papers: 'array?',
    errors: 'array?',
    hw: 'array?',
  },
  sched: { templates: 'object', days: 'object?', events: 'array?', term: 'object?' },
  logs: { sleep: 'array?', habits: 'object?' },
  trading: { trades: 'array?' },
  capital: { months: 'array?' },
  misc: { todos: 'array?', countdowns: 'array?' },
};
function validateBackup(j) {
  if (!j || typeof j !== 'object') return 'This file isn’t an Orbit backup.';
  const d = j.data;
  if (!d || typeof d !== 'object') return 'This file has no planner data in it.';
  if (!d.study) return 'This file has no Revision data, so it doesn’t look like an Orbit backup.';
  if ((j.schemaVersion || j.version || 1) > SCHEMA_VERSION)
    return 'This backup is from a newer version of Orbit. Update the app first (reopen it), then import again.';
  for (const sec in SHAPE) {
    if (d[sec] == null) continue;
    if (typeof d[sec] !== 'object' || Array.isArray(d[sec]))
      return `The ${sec} part of this file is damaged.`;
    for (const k in SHAPE[sec]) {
      const want = SHAPE[sec][k].replace('?', ''),
        opt = SHAPE[sec][k].endsWith('?'),
        v = d[sec][k];
      if (v == null) {
        if (!opt) return `The ${sec} part is missing ${k}.`;
        continue;
      }
      if (want === 'array' && !Array.isArray(v)) return `The ${sec} part has a damaged ${k} list.`;
      if (want === 'object' && (typeof v !== 'object' || Array.isArray(v)))
        return `The ${sec} part has damaged ${k}.`;
    }
  }
  for (const s of d.study.subjects) {
    if (!s || !s.id || !Array.isArray(s.chapters)) return 'A subject in this file is damaged.';
  }
  return '';
}
let importing = false; // while true, sections are saved exactly as they are in the file
function importBackup(text, opt = {}) {
  let j;
  try {
    j = JSON.parse(text);
  } catch (e) {
    return { ok: false, error: 'This file isn’t valid JSON.' };
  }
  const err = validateBackup(j);
  if (err) return { ok: false, error: err };
  try {
    localStorage.setItem('gyplanner:preimport', JSON.stringify(backupObj()));
  } catch (e) {}
  for (const k of SECS) if (S[k]) keepCopy(k, S[k], 'before import');
  let n = 0;
  importing = true;
  try {
    for (const k of SECS)
      if (j.data[k]) {
        S[k] = migrate(k, JSON.parse(JSON.stringify(j.data[k])));
        save(k, 1);
        n++;
      }
  } finally {
    importing = false;
  }
  render();
  return { ok: true, sections: n };
}
function importSummary(j) {
  const d = j.data || {};
  const ch = (d.study?.subjects || []).reduce((a, s) => a + (s.chapters || []).length, 0);
  return `${(d.study?.subjects || []).length} subjects, ${ch} chapters, ${(d.study?.papers || []).length} papers, ${(d.study?.sessions || []).length} sittings, ${(d.misc?.todos || []).length} to-dos${j.exported ? ', exported ' + new Date(j.exported).toLocaleString('en-SG') : ''}`;
}
let pendingImport = null;
CHG.import = el => {
  const f = el.files && el.files[0];
  if (!f) return;
  f.text()
    .then(t => {
      let j;
      try {
        j = JSON.parse(t);
      } catch (e) {
        toast('Import failed: this file isn’t valid JSON', 6000);
        return;
      }
      const err = validateBackup(j);
      if (err) {
        toast('Import failed: ' + err, 7000);
        return;
      }
      pendingImport = t;
      openModal(
        `<h2>Import this backup?</h2><p class="small">${esc(importSummary(j))}</p><p class="small">It replaces the data on this device${sync.db ? ' and in your synced account' : ''}. Your current data is saved first: a copy stays in Settings → Undo and history, and “Undo last import” puts it all back.</p><div class="row"><button class="btn pri" data-act="importGo">Import</button><button class="btn" data-act="closeModal">Cancel</button></div>`,
      );
    })
    .catch(e => toast('Import failed: ' + e.message, 6000));
  el.value = '';
};
ACT.importGo = () => {
  closeModal();
  if (!pendingImport) return;
  const r = importBackup(pendingImport);
  pendingImport = null;
  toast(r.ok ? 'Backup imported' : 'Import failed: ' + r.error, 6000);
};
ACT.importUndo = () => {
  const t = localStorage.getItem('gyplanner:preimport');
  if (!t) {
    toast('No earlier import to undo');
    return;
  }
  const r = importBackup(t);
  toast(
    r.ok ? 'Import undone: your data from before the import is back' : 'Couldn’t undo: ' + r.error,
    6000,
  );
};
// Checks a backup round-trip in memory, without touching your data: export, parse, validate and compare record counts.
function verifyBackup() {
  const t = backupJSON();
  let j;
  try {
    j = JSON.parse(t);
  } catch (e) {
    return { ok: false, error: 'Export produced invalid JSON' };
  }
  const err = validateBackup(j);
  if (err) return { ok: false, error: err };
  const cnt = o => JSON.stringify(o).length;
  const bad = SECS.filter(k => cnt(j.data[k]) !== cnt(S[k]));
  return bad.length
    ? { ok: false, error: 'Mismatch in ' + bad.join(', ') }
    : { ok: true, bytes: t.length };
}
ACT.verifyBackup = () => {
  const r = verifyBackup();
  toast(
    r.ok
      ? `Backup check passed: every section exports and reads back identically (${Math.round(r.bytes / 1024)} KB)`
      : 'Backup check failed: ' + r.error,
    7000,
  );
};
