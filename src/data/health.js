// Apple Health import: reads sleep and steps pasted from the iPhone Shortcut and saves them to the sleep log.

// Apple Health bridge: an iPhone Shortcut reads Health and hands the app a line like
// gyhealth:date=2026-12-05&bed=01:20&wake=07:35&asleep=370&steps=8123 (by clipboard, or as ?health=1&... in the URL).
// Queued until sync has confirmed, so a stale device copy never overwrites newer synced data.
const HQ = 'gyplanner:healthq';
const MON = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};
// One date-time as Shortcuts may print it: ISO 8601 (2026-12-05T01:20:00+08:00), "5 Dec 2026 at 1:20 AM", "Dec 5, 2026 at 01:20", "05/12/2026, 1:20 am"
function parseDT(t) {
  t = String(t).trim();
  if (!t) return null;
  let y, mo, d;
  let m = t.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    y = +m[1];
    mo = +m[2];
    d = +m[3];
  } else if ((m = t.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})/))) {
    d = +m[1];
    mo = MON[m[2].toLowerCase()];
    y = +m[3];
  } else if ((m = t.match(/([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/))) {
    mo = MON[m[1].toLowerCase()];
    d = +m[2];
    y = +m[3];
  } else if ((m = t.match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})/))) {
    d = +m[1];
    mo = +m[2];
    y = +m[3];
    if (y < 100) y += 2000;
    if (mo > 12) {
      [d, mo] = [mo, d];
    }
  }
  const tm = t
    .replace(/^\d{4}-\d{2}-\d{2}T?/, ' ')
    .match(/(\d{1,2})[:.](\d{2})(?::(\d{2}))?\s*([ap])?\.?\s*m?/i);
  if (!tm) return null;
  let h = +tm[1];
  const ap = (tm[4] || '').toLowerCase();
  if (ap === 'p' && h < 12) h += 12;
  if (ap === 'a' && h === 12) h = 0;
  if (!y) {
    const n = new Date();
    y = n.getFullYear();
    mo = n.getMonth() + 1;
    d = n.getDate();
  }
  if (!mo) return null;
  return new Date(y, mo - 1, d, h, +tm[2], +(tm[3] || 0));
}
const hmOf = dt => pad(dt.getHours()) + ':' + pad(dt.getMinutes());
const ymdOf = dt => dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
function parseHealth(txt) {
  txt = String(txt || '').trim();
  const i = txt.search(/gyhealth:|[?&]health=/i);
  if (i < 0) return null;
  let q = txt
    .slice(i)
    .replace(/^gyhealth:/i, '')
    .replace(/^[?&]/, '');
  // Split into key=value parts; a value may run over several lines (a list from Shortcuts)
  const F = {};
  const re = /(?:^|[&\n\r]|\s)(date|bed|wake|asleep|steps|rhr|start|end|value|health)\s*=/gi;
  let mm,
    last = null,
    pos = 0;
  const parts = [];
  while ((mm = re.exec(q))) {
    if (last) parts.push([last, q.slice(pos, mm.index)]);
    last = mm[1].toLowerCase();
    pos = re.lastIndex;
  }
  if (last) parts.push([last, q.slice(pos)]);
  for (const [k, v] of parts)
    F[k] = (F[k] ? F[k] + '\n' : '') + decodeURIComponent(v.replace(/\+/g, ' ')).trim();
  const r = {};
  const hm = v => {
    const m = String(v || '').match(/(\d{1,2})[:.](\d{2})\s*([ap])?/i);
    if (!m) return '';
    let h = +m[1];
    const ap = (m[3] || '').toLowerCase();
    if (ap === 'p' && h < 12) h += 12;
    if (ap === 'a' && h === 12) h = 0;
    return pad(h) + ':' + m[2];
  };
  // Raw sleep samples: start/end lists. Merge overlaps (Watch + iPhone both record) and sum.
  if (F.start && !/\d{1,2}[:.]\d{2}/.test(F.start) && /\d{4}-\d{2}-\d{2}|\d{4}/.test(F.start))
    r._dateOnly = true;
  if (F.start && F.end) {
    const S0 = F.start.split(/\n|,(?=\s*\d{4}-)/).map(parseDT),
      E0 = F.end.split(/\n|,(?=\s*\d{4}-)/).map(parseDT);
    const iv = [];
    const V0 = F.value ? F.value.split('\n').map(v => v.trim().toLowerCase()) : [];
    const cls = v => (!v ? '?' : /awake/.test(v) ? 'awake' : /in ?bed/.test(v) ? 'bed' : 'asleep');
    const all = [];
    for (let j = 0; j < Math.min(S0.length, E0.length); j++)
      if (S0[j] && E0[j] && E0[j] > S0[j] && E0[j] - S0[j] < 16 * 3600e3)
        all.push([+S0[j], +E0[j], cls(V0[j])]);
    // Prefer real sleep stages; an iPhone without a Watch only records In Bed, so fall back to that
    const pick = all.some(x => x[2] === 'asleep' || x[2] === '?')
      ? all.filter(x => x[2] === 'asleep' || x[2] === '?')
      : all.filter(x => x[2] === 'bed');
    for (const x of pick) iv.push([x[0], x[1]]);
    r._n = all.length;
    if (iv.length) {
      iv.sort((x, y) => x[0] - y[0]); // keep the main night: the last block of samples with gaps under 3 h
      let blocks = [[iv[0]]];
      for (const x of iv.slice(1)) {
        const bl = blocks[blocks.length - 1];
        const endMax = Math.max(...bl.map(z => z[1]));
        if (x[0] - endMax > 3 * 3600e3) blocks.push([x]);
        else bl.push(x);
      }
      const night = blocks.reduce((best, bl) => {
        const len = Math.max(...bl.map(z => z[1])) - bl[0][0];
        return !best || len > best.len ? { bl, len } : best;
      }, null).bl;
      let tot = 0,
        cs = null,
        ce = null;
      for (const [a0, b0] of night) {
        if (cs == null) {
          cs = a0;
          ce = b0;
        } else if (a0 <= ce) ce = Math.max(ce, b0);
        else {
          tot += ce - cs;
          cs = a0;
          ce = b0;
        }
      }
      tot += ce - cs;
      const st = new Date(night[0][0]),
        en = new Date(Math.max(...night.map(z => z[1])));
      if (en - st >= 2 * 3600e3) {
        r.bed = hmOf(st);
        r.wake = hmOf(en);
        r.asleep = Math.round(tot / 60000);
        r.date = ymdOf(en);
      }
    }
    r._sleepTried = true;
  }
  const date = (F.date || '').match(/\d{4}-\d{2}-\d{2}/);
  if (!r.date)
    r.date = date
      ? date[0]
      : F.date && parseDT(F.date + ' 00:00')
        ? ymdOf(parseDT(F.date + ' 00:00'))
        : today();
  if (!r.bed && hm(F.bed)) r.bed = hm(F.bed);
  if (!r.wake && hm(F.wake)) r.wake = hm(F.wake);
  if (r.asleep == null && F.asleep) {
    const a = parseFloat(String(F.asleep).replace(',', '.'));
    if (a > 0) r.asleep = Math.round(a > 1440 ? a / 60 : a <= 24 ? a * 60 : a);
  }
  if (F.steps != null) {
    const st = parseInt(String(F.steps).split('\n')[0].replace(/[^\d]/g, ''));
    if (!isNaN(st)) r.steps = st;
  }
  const hr = parseInt(F.rhr);
  if (hr > 20 && hr < 200) r.rhr = hr;
  r._raw = txt.slice(0, 600);
  return r.bed || r.wake || r.asleep || r.steps != null ? r : null;
}
function queueHealth(r) {
  const q = lsGet('healthq') || [];
  r = Object.fromEntries(Object.entries(r).filter(([k]) => k[0] !== '_'));
  q.push(r);
  lsSet('healthq', q);
}
function applyHealth() {
  const q = lsGet('healthq');
  if (!q || !q.length) return 0;
  for (const r of q) {
    let x = S.logs.sleep.find(s => s.date === r.date);
    if (!x) {
      x = { date: r.date };
      S.logs.sleep.push(x);
    }
    for (const k of ['bed', 'wake', 'asleep', 'steps', 'rhr'])
      if (r[k] != null && r[k] !== '') x[k] = r[k];
    x.src = 'health';
  }
  localStorage.removeItem(HQ);
  save('logs');
  toast(q.length > 1 ? `Added ${q.length} days from Apple Health` : 'Added from Apple Health');
  return q.length;
}
(function () {
  const r = parseHealth(location.search);
  if (r) {
    queueHealth(r);
    try {
      history.replaceState(null, '', location.pathname + '#sleep');
    } catch (e) {}
  }
})();
ACT.healthPaste = async () => {
  let t = '';
  try {
    t = await navigator.clipboard.readText();
  } catch (e) {}
  const r = parseHealth(t);
  if (r) {
    healthPreview(r);
    return;
  }
  openModal(
    `<h2>Paste from Apple Health</h2><p class="small">Paste the line your Health shortcut copied (it starts with <b>gyhealth:</b>).</p><form data-form="healthText" class="grid" style="gap:8px"><textarea name="t" rows="3" placeholder="gyhealth:date=2026-12-05&bed=01:20&wake=07:35&asleep=370&steps=8123"></textarea><button class="btn pri">Add</button></form>`,
  );
};
FORM.healthText = o => {
  const r = parseHealth(o.t);
  if (!r) {
    toast(
      /\[[A-Za-z ]+\]/.test(o.t)
        ? 'The shortcut copied [names] instead of values. Insert them as variable tokens (see Set up)'
        : 'That doesn’t look like a Health line. It should start with gyhealth:',
      6000,
    );
    return;
  }
  healthPreview(r);
};
let healthPending = null;
function healthPreview(r) {
  healthPending = r;
  openModal(
    `<h2>From Apple Health</h2><table><tbody><tr><td>Morning of</td><td class="b">${fD(r.date)}</td></tr>${r.bed ? `<tr><td>Fell asleep</td><td class="b">${fT(r.bed)}</td></tr>` : ''}${r.wake ? `<tr><td>Woke up</td><td class="b">${fT(r.wake)}</td></tr>` : ''}${r.asleep ? `<tr><td>Time asleep</td><td class="b">${fM(r.asleep)}</td></tr>` : ''}${r.steps != null ? `<tr><td>Steps</td><td class="b">${Number(r.steps).toLocaleString()}</td></tr>` : ''}</tbody></table>${!r.bed && !r.wake ? `<div class="card flat small" style="margin-top:10px"><b>No sleep found.</b> ${r._dateOnly ? `The sleep dates came through <b>without times</b>. In the Text action, tap the Start Date token → Date Format ISO 8601 → turn on <b>Include ISO 8601 Time</b> (same for End Date), or choose Custom <code>yyyy-MM-dd HH:mm</code>.` : r._sleepTried ? `The shortcut sent ${r._n || 0} date pairs but none looked like a night’s sleep, so the Start/End Date tokens are probably reading the <i>Steps</i> samples. In Set up, see “Fix: only steps show”.` : 'The pasted text has no start= / end= lines with dates.'} What the app received:<pre style="white-space:pre-wrap;font-size:12px;margin:6px 0 0;max-height:140px;overflow:auto">${esc(r._raw || '')}</pre></div>` : ''}<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn pri" data-act="healthSave">Save</button></div>`,
  );
}
ACT.healthSave = () => {
  const r = healthPending;
  if (!r) return;
  healthPending = null;
  queueHealth(r);
  closeModal();
  if (!sync.db || sync.confirmed) applyHealth();
  else toast('Saved. It will be added once sync has loaded');
  render();
};
ACT.healthHelp = () =>
  openModal(`<h2>Connect Apple Health</h2><p class="small">Web apps can’t read Apple Health directly, so a short Shortcut on your iPhone copies last night’s sleep and today’s steps, and the planner does the maths. It needs just 5 actions:</p>
<ol class="small" style="padding-left:18px;line-height:1.65">
<li><b>Find Health Samples</b> where Type is <i>Steps</i>, Start Date <i>is today</i>.</li>
<li><b>Calculate Statistics</b> → <i>Sum</i> of the Steps samples.</li>
<li><b>Find Health Samples</b> where Type is <i>Sleep</i>, Start Date <i>is in the last 1 day</i>, Sort by <i>Start Date</i>, Oldest First. No Value filters: the app sorts out asleep, awake and in-bed itself. Keep this action <b>directly above Text</b>, so its samples are the ones the Text reads.</li>
<li><b>Text</b>. Type the words below, but each <span class="pill">blue part</span> must be a <b>variable token</b>, not typed text: put the cursor there, tap <b>Health Samples</b> (from step 1) in the bar above the keyboard, then tap the inserted token and pick <i>Start Date</i> (or <i>End Date</i>), Date Format <i>ISO 8601</i>, and turn on <b>Include ISO 8601 Time</b>.
<div style="margin:6px 0;padding:8px;border:1px solid var(--line);border-radius:8px;line-height:1.8">gyhealth:<br>start=<span class="pill">Health Samples · Start Date</span><br>end=<span class="pill">Health Samples · End Date</span><br>value=<span class="pill">Health Samples · Value</span><br>steps=<span class="pill">Statistics Result</span></div></li>
<li><b>Copy to Clipboard</b> → Text.</li>
</ol>
<p class="small">Test it: run the shortcut, then tap <b>Paste from Apple Health</b>. The planner shows you what it read before saving. If you see words like “[Bed]” or “Health Samples” in the pasted text, that part was typed instead of inserted as a variable.</p>
<p class="small"><b>Fix: only steps show.</b> Shortcuts links each token to one action. If you tap the <i>Start Date</i> token and the Steps action lights up, delete the token and insert it again while the Sleep action is the one just above Text. (Or long-press the token → <i>Select Variable</i> → tap the Sleep action.) Also: without an Apple Watch, iPhone only records <i>In Bed</i> time from your Sleep schedule; that’s why there are no Value filters now.</p>
<p class="small">Make it automatic: Shortcuts → <b>Automation</b> → <b>+</b> → <i>Alarm is stopped</i> (or a time like 8:00am) → <i>Run Immediately</i> → your shortcut. Steps “today” are small in the morning, so add a second automation at 11pm if you want full-day steps (it updates the same day).</p>
<p class="small mute">Health data goes only into your planner and your own Supabase project.</p>`);
