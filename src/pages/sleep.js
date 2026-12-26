// Sleep page: sleep log and wake/bed buttons.

// ---------- Sleep ----------
VIEWS.sleep = () => {
  const t = today();
  const L = S.logs.sleep.slice().sort((a, b) => b.date.localeCompare(a.date));
  const last = L.filter(x => x.bed && x.wake)
    .slice(0, 14)
    .reverse();
  const tw = tmin(S.settings.wakeTarget);
  const hit = last.filter(x => tmin(x.wake) <= tw + 10).length;
  const avg = last.length ? last.reduce((a, x) => a + dur(x.bed, x.wake), 0) / last.length : 0;
  return (
    top(
      'Sleep & wake',
      `Target: wake ${fT(S.settings.wakeTarget)}, bed ${fT(S.settings.bedTarget)}`,
    ) +
    `<div class="grid g3 stats" style="margin-bottom:16px"><div class="card"><div class="small mute">Average sleep (14 nights)</div><div class="kpi">${avg ? fM(avg) : '—'}</div></div><div class="card"><div class="small mute">Woke on target</div><div class="kpi">${last.length ? Math.round((hit / last.length) * 100) + '%' : '—'}</div><div class="small mute">within 10 min of ${fT(S.settings.wakeTarget)}</div></div><div class="card"><div class="small mute">Nights logged</div><div class="kpi">${L.length}</div>${(() => {
      const st = L.filter(x => x.steps != null).slice(0, 7);
      return st.length
        ? `<div class="small mute">Avg steps (last ${st.length} days): ${Math.round(st.reduce((a, x) => a + +x.steps, 0) / st.length).toLocaleString()}</div>`
        : '';
    })()}</div></div>
 <div class="grid g2"><div class="card"><h2>Hours of sleep</h2>${
   last.length
     ? hbars(
         last.map(x => ({
           l: fD(x.date),
           v: dur(x.bed, x.wake),
           t: dur(S.settings.bedTarget, S.settings.wakeTarget),
           c: tmin(x.wake) <= tw + 10 ? 'var(--ok)' : '#4b4f8a',
         })),
         Math.max(600, ...last.map(x => dur(x.bed, x.wake))),
         fM,
       )
     : '<div class="empty">Log a night to see your pattern.</div>'
 }</div>
 <div class="grid" style="align-content:start"><div class="card"><div class="row"><h2 style="margin:0;flex:1">Apple Health</h2><button class="btn sm pri" data-act="healthPaste">Paste from Apple Health</button><button class="btn sm" data-act="healthHelp">Set up</button></div><p class="small mute" style="margin:8px 0 0">${L.some(x => x.src === 'health') ? 'Last added from Health: ' + fD(L.find(x => x.src === 'health').date) + '.' : 'Bring in last night’s sleep and your steps from your iPhone with a free Shortcut. Tap Set up.'}</p></div><form class="card grid" data-form="sleepAdd" style="gap:8px"><h2>Log a night</h2><label class="f"><span>Morning of</span><input type="date" name="date" value="${t}"></label><div class="row"><label class="f" style="flex:1"><span>Went to bed</span><input type="time" name="bed"></label><label class="f" style="flex:1"><span>Woke up</span><input type="time" name="wake"></label></div><div class="row"><label class="f" style="flex:1"><span>Sleep quality</span>${sel('q', [['', '—'], 1, 2, 3, 4, 5], '')}</label><label class="f" style="flex:1"><span>Energy today</span>${sel('e', [['', '—'], 1, 2, 3, 4, 5], '')}</label></div><input name="note" placeholder="Note (caffeine, late phone, nap…)"><button class="btn sm pri">Save</button></form>
 <div class="card"><h2>History</h2><table class="stack slp"><thead><tr><th>Date</th><th>Bed</th><th>Wake</th><th>Sleep</th><th>Steps</th><th></th></tr></thead><tbody>${L.slice(
   0,
   30,
 )
   .map(
     x =>
       `<tr><td>${fD(x.date)}</td><td class="num">${fT(x.bed)}</td><td class="num">${fT(x.wake)}</td><td class="num b">${x.bed && x.wake ? fM(dur(x.bed, x.wake)) : ''}${x.asleep ? `<div class="small mute">${fM(x.asleep)} asleep</div>` : ''}${x.q ? ` · Q${x.q}` : ''}</td><td class="num">${x.steps != null ? Number(x.steps).toLocaleString() : ''}</td><td><button class="btn sm ghost danger" data-act="sleepDel" data-d="${x.date}" aria-label="Delete">✕</button></td></tr>`,
   )
   .join('')}</tbody></table></div></div></div>`
  );
};
ACT.sleepDel = ds => {
  S.logs.sleep = S.logs.sleep.filter(x => x.date !== ds.d);
  save('logs');
};
FORM.sleepAdd = o => {
  const old = S.logs.sleep.find(x => x.date === o.date) || {};
  S.logs.sleep = S.logs.sleep.filter(x => x.date !== o.date);
  S.logs.sleep.push(
    Object.assign({}, old, {
      date: o.date,
      bed: o.bed || old.bed,
      wake: o.wake || old.wake,
      q: num(o.q) ?? old.q,
      e: num(o.e) ?? old.e,
      note: o.note || old.note || '',
    }),
  );
  save('logs');
};
const _sleepV = VIEWS.sleep;
VIEWS.sleep = () => _sleepV() + `<div style="margin-top:16px">${patternsCard()}</div>`;
