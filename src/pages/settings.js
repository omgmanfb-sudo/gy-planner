// Settings page.

// ---------- Settings ----------
VIEWS.settings = () => {
  const s = S.settings;
  return (
    top('Settings & backup', '') +
    `<div class="grid g2"><div class="grid" style="align-content:start">
 <div class="card"><h2>You</h2><div class="fg"><label class="f"><span>Name</span><input value="${esc(s.name)}" data-ch="set" data-f="name"></label><label class="f"><span>Wake target</span><input type="time" value="${s.wakeTarget}" data-ch="set" data-f="wakeTarget"></label><label class="f"><span>Bed target</span><input type="time" value="${s.bedTarget}" data-ch="set" data-f="bedTarget"></label><label class="f"><span>Alert before blocks (min)</span><input type="number" value="${s.alertMins}" data-ch="set" data-f="alertMins" inputmode="numeric"></label><label class="f"><span>GP minutes a day</span><input type="number" value="${s.gpTargetMins}" data-ch="set" data-f="gpTargetMins" inputmode="numeric"></label><label class="f"><span>Alert sound</span>${sel(
   'snd',
   [
     ['1', 'On'],
     ['0', 'Off'],
   ],
   s.sound ? '1' : '0',
   'data-ch="set" data-f="sound"',
 )}</label></div></div>
 <div class="card"><h2>Holiday and term</h2><div class="fg"><label class="f"><span>Holiday starts</span><input type="date" value="${s.holidayStart}" data-ch="set" data-f="holidayStart"></label><label class="f"><span>Holiday ends</span><input type="date" value="${s.holidayEnd}" data-ch="set" data-f="holidayEnd"></label><label class="f"><span>Term starts</span><input type="date" value="${s.termStart}" data-ch="set" data-f="termStart"></label><label class="f"><span>Which template</span>${sel(
   'm',
   [
     ['auto', 'Automatic by date'],
     ['holiday', 'Always holiday'],
     ['term', 'Always term'],
   ],
   s.mode,
   'data-ch="set" data-f="mode"',
 )}</label><label class="f"><span>Driving test date</span><input type="date" value="${S.misc.driving.date}" data-ch="drvDate"></label></div></div>
 <div class="card"><h2>Countdowns</h2><div class="list">${S.misc.countdowns.map(c => `<div class="row"><input value="${esc(c.title)}" data-ch="cd" data-id="${c.id}" data-f="title" style="flex:2"><input type="date" value="${c.date || ''}" data-ch="cd" data-id="${c.id}" data-f="date" style="flex:1"><button class="btn sm ghost danger" data-act="cdDel" data-id="${c.id}" aria-label="Delete">✕</button></div>`).join('')}</div><button class="btn sm" data-act="cdAdd" style="margin-top:8px">+ Add countdown</button></div>
 <div class="card"><h2>Subjects</h2><div class="list">${S.study.subjects.map(su => `<div class="row"><span class="dot" style="background:${su.color}"></span><input value="${esc(su.name)}" data-ch="subj" data-s="${su.id}" data-f="name" style="flex:1"><label class="row small"><input type="checkbox" data-ch="subj" data-s="${su.id}" data-f="low" ${su.low ? 'checked' : ''}> Lowest priority</label><button class="btn sm" data-act="chAdd" data-s="${su.id}">+ Chapter</button><button class="btn sm" title="Remove subject" data-act="subjDelAsk" data-s="${su.id}">Remove</button></div>`).join('')}</div><p class="small mute">New chapters go to the end of the list. Rename, reorder or remove chapters on the Revision page.</p></div>
 <div class="card"><h2>Quick links</h2><div class="list">${s.links.map((l, i) => `<div class="row"><a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener" style="flex:1">${esc(l.label)} ↗</a><button class="btn sm ghost danger" data-act="linkDel" data-i="${i}" aria-label="Delete">✕</button></div>`).join('')}</div><form class="row" data-form="linkAdd" style="margin-top:8px"><input name="label" placeholder="Name" style="flex:1" required><input name="url" type="url" placeholder="https://" style="flex:2" required><button class="btn sm">Add</button></form></div></div>
 <div class="grid" style="align-content:start">
 ${
   window.PlannerSB
     ? (() => {
         const c = PlannerSB.cfg() || {};
         return `<div class="card" style="border-color:var(--hi)"><h2>Sync between devices</h2><p class="small mute" style="margin-top:0">Uses your own free Supabase project. Do step 1 once per device, then sign in with the same email everywhere.</p>
 <form data-form="sbCfg" class="grid" style="gap:8px"><label class="f"><span>1. Project URL (Project Settings → API, or the Connect button)</span><input name="url" value="${esc(c.url || '')}" placeholder="https://xxxx.supabase.co" required></label><label class="f"><span>Anon public key</span><input name="key" value="${esc(c.key || '')}" placeholder="eyJ…" required></label><button class="btn sm">Save project</button></form>
 <form data-form="sbAuth" class="grid" style="gap:8px;margin-top:12px"><label class="f"><span>2. Email</span><input name="email" type="email" autocomplete="username" required></label><label class="f"><span>Password</span><input name="password" type="password" autocomplete="current-password" minlength="6" required></label><div class="row"><button class="btn sm pri" value="in">Sign in</button><button class="btn sm" value="up">Create account</button></div></form>
 <div class="row" style="margin-top:10px" id="sbstate"><span class="small mute">Checking…</span></div></div>`;
       })()
     : ''
 }
 <div class="card"><h2>Sync and backup</h2><p>${syncHtml()}</p><p class="small mute">${STANDALONE ? (window.PLANNER_DB_ON ? 'Your data is stored on this device and syncs to your own Supabase project, so every signed-in device stays the same.' : 'Your data is stored on this device only, and works offline. Export a backup regularly, and use Import to move data to another device.') : 'Your data saves to your Claude account and syncs between your Mac, PC, iPhone and iPad when you open this page signed in. It also keeps a copy on each device. Nothing here uses AI.'}</p>
 <div class="row"><button class="btn sm pri" data-act="export">Export backup</button><button class="btn sm" data-act="importClick">Import backup</button><input type="file" id="impFile" accept=".json,application/json" data-ch="import" hidden><button class="btn sm" data-act="verifyBackup">Check backup</button>${localStorage.getItem('gyplanner:preimport') ? '<button class="btn sm ghost" data-act="importUndo">Undo last import</button>' : ''}</div></div>
 <div class="card"><h2>Alerts</h2><p class="small mute" style="margin-top:0">While this page is open, it chimes ${s.alertMins} minutes before each block. ${STANDALONE ? 'Turn on notifications to get them even when the app is in the background.' : 'In the installed Mac or PC app it can also send system notifications and show your next block in the menu bar.'}</p><div class="row" id="deskrow"><button class="btn sm" data-act="testAlert">Test alert</button>${STANDALONE && 'Notification' in window && Notification.permission !== 'granted' ? '<button class="btn sm hi" data-act="notifPerm">Turn on notifications</button>' : ''}</div>${STANDALONE ? '<p class="small mute">Alerts need the app open (it can be in the background). On iPhone and iPad, notifications work once the app is added to the Home Screen.</p>' : ''}</div>
 ${STANDALONE ? `<div class="card"><h2>Install</h2><p class="small mute" style="margin:0"><b>Mac (Safari):</b> File → Add to Dock. <b>Mac/PC (Chrome or Edge):</b> the install icon at the right of the address bar. <b>iPhone/iPad (Safari):</b> Share → Add to Home Screen. Once installed it opens in its own window and works offline.</p></div>` : ''}
 <div class="card"><h2>Calendar sync</h2><p class="small mute" style="margin:0">Not connected. Every block, event and to-do already has its own id, date and times, so Google Calendar and Google Tasks can be added later without changing your data.</p></div>
 <div class="card flat"><h3>Danger zone</h3><p class="small mute" style="margin-top:0">Reset replaces everything with the starting data. Export a backup first.</p><button class="btn sm danger" data-act="resetAsk">Reset all data…</button></div></div></div>`
  );
};
MOUNT.settings = async () => {
  const sbs = document.getElementById('sbstate');
  if (sbs && window.PlannerSB) {
    const u = await PlannerSB.user();
    const D = PlannerSB.diag;
    sbs.innerHTML = u
      ? `<div style="width:100%"><div class="row"><span class="small b okc">Signed in as ${esc(u.email)}</span><span class="sp"></span><button class="btn sm hi" data-act="syncNow">Sync now</button><button class="btn sm" data-act="sbOut">Sign out</button></div><div class="small" style="margin-top:6px">App version __APP_VERSION__ · Status: ${esc(sync.state)}${sync.msg ? ' — ' + esc(sync.msg) : ''}${
          pendingSecs().length
            ? `<br>Waiting to upload: ${esc(
                pendingSecs()
                  .map(k => SEC_NAME[k])
                  .join(', '),
              )}`
            : '<br>Nothing waiting to upload'
        }${
          conflictSecs().length
            ? `<br><span class="badc">Needs review: ${esc(
                conflictSecs()
                  .map(k => SEC_NAME[k])
                  .join(', '),
              )}</span>`
            : ''
        }<br>Last download: ${esc(D.lastPull || 'none yet')} ${D.lastPullAt ? '(' + esc(D.lastPullAt) + ')' : ''}<br>Last upload: ${esc(D.lastPush || 'none yet')} ${D.lastPushAt ? '(' + esc(D.lastPushAt) + ')' : ''}${D.pullError ? `<br><span class="badc">Download error: ${esc(D.pullError)}</span>` : ''}${D.pushError ? `<br><span class="badc">Upload error: ${esc(D.pushError)}</span>` : ''}</div></div>`
      : `<span class="small mute">${PlannerSB.cfg() ? 'Not signed in' : 'Not set up yet'}</span>`;
  }
  const row = document.getElementById('deskrow');
  if (!row || STANDALONE) return;
  let d = null;
  try {
    d = await window.claude?.use?.('desktop');
  } catch (e) {}
  if (!d) return;
  if (d.notification) {
    const b = document.createElement('button');
    b.className = 'btn sm';
    b.textContent = 'Enable notifications & menu bar';
    b.dataset.act = 'deskPerm';
    row.appendChild(b);
  } else {
    const s = await d.install?.state?.().catch(() => null);
    if (s === 'available' || (s === 'installed' && d.install.open)) {
      const b = document.createElement('button');
      b.className = 'btn sm hi';
      b.textContent = s === 'available' ? 'Install as Mac/PC app' : 'Open the app';
      b.dataset.act = 'deskInstall';
      row.appendChild(b);
    }
  }
};
ACT.cdDel = ds => {
  S.misc.countdowns = S.misc.countdowns.filter(x => x.id !== ds.id);
  save('misc');
};
ACT.cdAdd = () => {
  S.misc.countdowns.push({ id: 'k' + uid(), title: 'New countdown', date: '' });
  save('misc');
};
ACT.subjDelAsk = ds => {
  const sub = subj(ds.s);
  openModal(
    `<h2>Remove ${esc(sub.name)}?</h2><p class="small">This removes the subject and all ${sub.chapters.length} of its chapters from your planner. Logged sittings stay in your timings. Export a backup first if you're unsure.</p><div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" style="background:var(--bad);border-color:var(--bad)" data-act="subjDel" data-s="${sub.id}">Remove subject</button></div>`,
  );
};
ACT.subjDel = ds => {
  const sub = subj(ds.s);
  chRenum(sub, []);
  S.study.subjects = S.study.subjects.filter(x => x.id !== ds.s);
  save('study');
  closeModal();
  toast('Subject removed');
};
ACT.linkDel = ds => {
  S.settings.links.splice(+ds.i, 1);
  save('settings');
};
ACT.notifPerm = async () => {
  try {
    const p = await Notification.requestPermission();
    toast(p === 'granted' ? 'Notifications on' : 'Notifications were not allowed');
    render();
  } catch (e) {
    toast('Not supported in this browser');
  }
};
ACT.syncNow = async () => {
  if (!sync.db) {
    toast('Sync isn\u2019t connected yet — reloading');
    setTimeout(() => location.reload(), 500);
    return;
  }
  for (const k of SECS) {
    S[k]._u = S[k]._u || Date.now();
    await write(k);
  }
  toast(
    sync.state === 'ok'
      ? 'Uploaded. Other devices update within a minute (or reopen them).'
      : 'Upload had a problem — see the status lines',
  );
  render();
};
ACT.testAlert = () =>
  notify('Test alert: your next block starts in ' + S.settings.alertMins + ' minutes');
ACT.deskPerm = async () => {
  try {
    desk = await window.claude.use('desktop');
    await desk.permissions.request(['notifications', 'menu-bar']);
    tray();
    toast('Done');
  } catch (e) {
    toast('Not available: ' + (e.message || e));
  }
};
ACT.deskInstall = async () => {
  try {
    const d = await window.claude.use('desktop');
    const s = await d.install.state();
    await (s === 'installed' ? d.install.open() : d.install.request());
  } catch (e) {
    toast('Install not available here');
  }
};
CHG.drvDate = el => {
  S.misc.driving.date = el.value;
  save('misc');
};
CHG.set = el => {
  const f = el.dataset.f;
  let v = el.value;
  if (f === 'sound') v = v === '1';
  if (f === 'alertMins' || f === 'gpTargetMins') v = num(v) || 0;
  S.settings[f] = v;
  save('settings', ['name'].includes(f));
};
CHG.cd = el => {
  const c = S.misc.countdowns.find(x => x.id === el.dataset.id);
  c[el.dataset.f] = el.value;
  save('misc', el.dataset.f === 'title');
};
CHG.subj = el => {
  const s = subj(el.dataset.s);
  if (el.dataset.f === 'low') s.low = el.checked;
  else s.name = el.value;
  save('study', el.dataset.f === 'name');
};
// CHG.import lives in storage.js (validated, with a safety copy)

FORM.sbCfg = o => {
  try {
    const u = PlannerSB.setCfg(o.url, o.key);
    toast('Project saved (' + u.replace('https://', '') + '). Now sign in.');
    render();
  } catch (e) {
    toast(e.message, 9000);
  }
};
FORM.sbAuth = async o => {
  try {
    if (o._btn === 'up') {
      const live = await PlannerSB.signUp(o.email, o.password);
      if (!live) {
        toast('Account made. Check your email to confirm, then sign in.', 8000);
        return;
      }
    } else await PlannerSB.signIn(o.email, o.password);
    toast('Signed in. Syncing…');
    setTimeout(() => location.reload(), 600);
  } catch (e) {
    toast('Sync: ' + (e.message || e), 8000);
  }
};
ACT.sbOut = async () => {
  await PlannerSB.signOut();
  toast('Signed out. Data stays on this device.');
  setTimeout(() => location.reload(), 600);
};
FORM.linkAdd = o => {
  if (!safeUrl(o.url)) return toast('Links must start with https://');
  S.settings.links.push({ label: o.label, url: o.url });
  save('settings');
};

const _settings = VIEWS.settings;
VIEWS.settings = () =>
  _settings() +
  `<div class="grid g2" style="margin-top:16px"><div class="grid" style="align-content:start">${examCard()}${calCard()}</div><div class="grid" style="align-content:start">${historyCard()}</div></div>`;
{
  const _settings2 = VIEWS.settings;
  VIEWS.settings = () => {
    const h = _settings2();
    return STANDALONE ? h + `<div style="margin-top:16px">${pushCard()}</div>` : h;
  };
}
{
  const _settings3 = VIEWS.settings;
  VIEWS.settings = () => {
    const h = _settings3();
    return STANDALONE ? h + `<div style="margin-top:16px">${gsCard()}</div>` : h;
  };
}
{
  const _settings4 = VIEWS.settings;
  VIEWS.settings = () => {
    const h = _settings4();
    return STANDALONE ? h + `<div style="margin-top:16px">${widgetCard()}</div>` : h;
  };
}
{
  const _st = VIEWS.settings;
  VIEWS.settings = () => {
    const u = storageUse();
    const mb = x => ((x / 1048576) * 2).toFixed(1); // UTF-16: 2 bytes per character
    return (
      _st() +
      `<div class="card" style="margin-top:16px"><h2>Storage on this device</h2><div class="small">Orbit is using about <b>${mb(u.n)} MB</b> (of which undo history ${mb(u.h)} MB). Browsers allow roughly 5 MB per site; history is trimmed automatically to leave room for your data.</div>${u.n * 2 > 3.5 * 1048576 ? '<p class="small warnc">Getting full: export a backup and consider clearing old history.</p>' : ''}</div>`
    );
  };
}
