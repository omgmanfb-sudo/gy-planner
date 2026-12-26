// Revision › Time tab: logged study sessions and time per subject.

STUDY.time = () => {
  const ss = S.study.sessions
    .slice()
    .sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
  const rows = [];
  for (const s of S.study.subjects)
    for (const k of ['lec', 'ws', 'tys']) {
      const xs = S.study.sessions.filter(x => x.subj === s.id && x.kind === k);
      if (!xs.length) continue;
      rows.push(timeRow(s.name, s.color, KL[k], xs, sitPace(s.id, k, xs)));
    }
  const fr = S.study.sessions.filter(x => x.kind === 'free');
  if (fr.length) rows.push(timeRow('Free study', 'var(--other)', '', fr, perSitting(fr)));
  return `<div class="grid g2"><div class="grid" style="align-content:start"><div class="card"><div class="row"><h2 style="margin:0">Your pace</h2><span class="sp"></span><button class="btn sm hi" data-act="logNew">+ Log a sitting</button></div>
 <div class="scroll"><table><thead><tr><th>Subject</th><th>Type</th><th class="r">Sittings</th><th class="r">Time</th><th class="r">Pace</th></tr></thead><tbody>${rows.join('') || '<tr><td colspan="5" class="mute">No sittings yet.</td></tr>'}</tbody></table></div>
 <p class="small mute">Estimates in your queue use these paces, per subject. Subjects with no sittings use your overall pace.</p></div>
 <div class="card"><h2>All sittings</h2><div class="scroll"><table class="stack sit"><thead><tr><th>Date</th><th>What</th><th>Time</th><th>Range</th><th></th></tr></thead><tbody>${ss.map(x => `<tr><td class="num">${fD(x.date)}</td><td><span class="dot" style="background:${scol(x.subj)}"></span> ${esc(sitWhat(x))}${x.note ? `<div class="small mute">${esc(x.note)}</div>` : ''}</td><td class="num">${fT(x.start)}–${fT(x.end)} · ${x.active != null && sitMins(x) < dur(x.start, x.end) ? `<b>${fM(sitMins(x))}</b> focused <span class="mute">of ${fM(dur(x.start, x.end))}</span>` : fM(dur(x.start, x.end))}${segBar(x)}</td><td class="num">${x.from != null && x.to != null ? (x.kind === 'lec' ? 'p. ' : 'Q') + x.from + '–' + x.to : ''}</td><td><button class="btn sm ghost" data-act="sesEdit" data-id="${x.id}">Edit</button></td></tr>`).join('')}</tbody></table></div></div></div>
 <div class="card" style="align-self:start"><h2>Will it fit?</h2><p class="small mute" style="margin-top:0">Pick a task and a block length.</p>
 <div class="grid" style="gap:8px">${sel(
   'fitKey',
   queue().map(i => [i.key, i.label]),
   tabs.fitKey,
   'data-ch="fit" data-f="fitKey"',
 )}<label class="f"><span>Block length (minutes)</span><input type="number" value="${tabs.fitLen || 120}" data-ch="fit" data-f="fitLen" inputmode="numeric"></label></div>
 ${(() => {
   const i = queue().find(x => x.key === tabs.fitKey) || queue()[0];
   if (!i) return '';
   const L = +(tabs.fitLen || 120);
   return `<div class="kpi" style="margin-top:12px">${i.est <= L ? '<span class="okc">Fits</span>' : '<span class="badc">Needs ' + fM(i.est - L) + ' more</span>'}</div><div class="small mute">Estimated ${fM(i.est)} for ${esc(i.label)}</div>`;
 })()}</div></div>`;
};
// One row of the "Your pace" table.
const timeRow = (name, col, type, xs, pc) =>
  `<tr><td><span class="dot" style="background:${col}"></span> ${esc(name)}</td><td>${type}</td><td class="r num">${xs.length}</td><td class="r num">${fM(xs.reduce((a, x) => a + sitMins(x), 0))}</td><td class="r num b">${pc}</td></tr>`;
const perSitting = xs => fM(Math.round(xs.reduce((a, x) => a + sitMins(x), 0) / xs.length)) + ' a sitting';
// Pace per page or question when page/question ranges were logged; for TYS without ranges, the average sitting.
function sitPace(sid, k, xs) {
  if (k === 'tys' && !xs.some(x => x.from != null && x.to >= x.from)) return perSitting(xs);
  return pace(sid, k).v.toFixed(1) + ' min/' + (k === 'lec' ? 'page' : 'question');
}
ACT.logNew = () => openLog({});
ACT.sesEdit = ds => openLog(S.study.sessions.find(x => x.id === ds.id));
CHG.fit = el => {
  tabs[el.dataset.f] = el.value;
  render();
};
// ---------- Insights tab (replaces Timings; timings stay inside it) ----------
const _time = STUDY.time;
STUDY.time = () => {
  const subs = S.study.subjects;
  const heat = subs
    .map(
      s =>
        `<div style="margin-bottom:10px"><div class="row"><span class="dot" style="background:${s.color}"></span><b>${esc(s.name)}</b></div><div class="heat" role="list">${s.chapters
          .map(c => {
            const ev = chapterEvidence(s.id, c.n);
            const p = ev.pct;
            const bg =
              p == null
                ? 'var(--bg2)'
                : p >= 70
                  ? 'color-mix(in srgb,var(--ok) 30%,var(--card))'
                  : p >= 55
                    ? 'color-mix(in srgb,var(--warn) 30%,var(--card))'
                    : 'color-mix(in srgb,var(--bad) 30%,var(--card))';
            return `<button role="listitem" class="hcell" style="background:${bg}${ev.n === 1 ? ';background-image:repeating-linear-gradient(135deg,transparent 0 5px,color-mix(in srgb,var(--card) 55%,transparent) 5px 8px)' : ''}" data-act="chPanel" data-s="${s.id}" data-n="${c.n}" title="Ch ${c.n} ${esc(c.title)}: ${esc(evidenceLabel(ev).t)}${ev.open ? ', ' + ev.open + ' open mistakes' : ''}" aria-label="Chapter ${c.n} ${esc(c.title)}: ${esc(evidenceLabel(ev).t)}">${c.n}${ev.open ? '<i>' + ev.open + '</i>' : ''}</button>`;
          })
          .join('')}</div></div>`,
    )
    .join('');
  const ready = subs
    .map(s => {
      const r = readiness(s.id);
      const acts = nextActions(s.id);
      return `<div class="card subj" style="--c:${s.color}"><h3 style="margin:0 0 6px">${esc(s.name)}</h3><div class="small">${s.chapters.length ? `Coverage: <b>${r.cov}/${r.n}</b> chapters with lectures and worksheets done` : 'No chapters yet'} · Recent accuracy: <b>${r.acc == null ? 'no marked papers in 45 days' : Math.round(r.acc) + '% over ' + r.recentN}</b> · Timed: <b>${r.timedN ? r.onTime + '/' + r.timedN + ' on time' : 'none recorded'}</b> · Unresolved mistakes: <b>${r.open}</b></div>
  ${acts.length ? `<div class="small b" style="margin-top:8px">Best next actions</div><ol class="small" style="margin:4px 0 0;padding-left:18px">${acts.map(a => `<li>${a.ch ? `<a href="#study" data-act="chPanel" data-s="${s.id}" data-n="${a.ch}">${esc(a.t)}</a>` : a.go ? `<a href="#study" data-act="tab" data-g="study" data-k="${a.go}">${esc(a.t)}</a>` : esc(a.t)}</li>`).join('')}</ol>` : '<div class="small mute" style="margin-top:6px">No actions suggested yet: log papers and mistakes to get specific ones.</div>'}</div>`;
    })
    .join('');
  return `<div class="grid"><div class="card"><h2>Topic heatmap</h2>${about('Each square is a chapter, coloured by recent paper results (newer papers count more). Striped = only one paper; grey = no evidence yet. The small number is unresolved mistakes. Tap a chapter for its evidence.', 'How to read this')}${heat}<div class="row small" style="gap:12px"><span><span class="hkey" style="background:color-mix(in srgb,var(--ok) 30%,var(--card))"></span>70%+</span><span><span class="hkey" style="background:color-mix(in srgb,var(--warn) 30%,var(--card))"></span>55–69%</span><span><span class="hkey" style="background:color-mix(in srgb,var(--bad) 30%,var(--card))"></span>under 55%</span></div></div>
 <div class="grid g2">${ready}</div><p class="small mute">Readiness is descriptive (what you’ve covered and how recent papers went), not a grade prediction.</p><h2 style="margin:8px 0 0">Timings</h2>${_time()}</div>`;
};
