// Chapter panel: the evidence and recall checks for one chapter.

// ---------- Chapter evidence panel ----------
ACT.chPanel = ds => {
  const sid = ds.s,
    n = ds.n,
    c = chap(sid, n);
  if (!c) return;
  const ev = chapterEvidence(sid, n),
    L = evidenceLabel(ev),
    rc = c.recall || {};
  const ps = S.study.papers
    .filter(p => p.subj === sid && +p.ch === +n)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const es = S.study.errors.filter(e => e.subj === sid && String(e.ch) === String(n));
  const ss = S.study.sessions
    .filter(x => x.subj === sid && +x.ch === +n)
    .sort((a, b) => b.date.localeCompare(a.date));
  openModal(`<h2>${esc(sname(sid))} Ch ${esc(n)} ${esc(c.title)}</h2>
 <div class="grid g2" style="gap:8px"><div class="card"><div class="small mute">Your confidence (how it feels)</div><div class="b">${c.conf ? c.conf + ' / 5' : 'Not rated'}</div></div><div class="card"><div class="small mute">Paper evidence (what results show)</div><div class="b ${L.c}">${esc(L.t)}</div>${ev.last ? `<div class="small mute">Latest ${esc(fD(ev.last))}</div>` : ''}</div></div>
 <h3>Active recall checks</h3><p class="small mute" style="margin-top:0">Tick only when you’ve actually done it from memory. Each tick is dated.</p>${RECALL.map(([k, l]) => `<label class="row small" style="gap:8px"><input type="checkbox" data-ch="recall" data-s="${sid}" data-n="${n}" data-k="${k}"${rc[k] ? ' checked' : ''}> <span style="flex:1">${l}</span>${rc[k] ? `<span class="mute">${esc(fD(rc[k]))}</span>` : ''}</label>`).join('')}
 <h3>Papers (${ps.length})</h3>${ps.map(p => `<div class="small">${esc(fD(p.date || today()))} · ${esc(p.title)} · ${p.score != null && p.marks ? Math.round((p.score / p.marks) * 100) + '%' : 'not marked'}</div>`).join('') || '<div class="small mute">None linked. Add topical papers with this chapter number.</div>'}
 <h3>Mistakes (${es.length}: ${ev.open} unresolved)</h3>${es.map(e => `<div class="small">${errState(e) === 'open' ? '○' : '✓'} ${esc(e.topic)}${e.skill ? ' · ' + esc(skName(e.skill)) : ''} <span class="mute">(${errState(e)})</span></div>`).join('') || '<div class="small mute">None logged.</div>'}
 <div class="row" style="margin-top:8px"><button class="btn sm" data-act="errNew" data-s="${sid}" data-n="${n}">Log a mistake</button></div>
 <h3>Sittings</h3>${
   ss
     .slice(0, 5)
     .map(
       x =>
         `<div class="small">${esc(fD(x.date))} · ${esc(KL[x.kind] || x.kind || '')} · ${fM(sitMins(x))}</div>`,
     )
     .join('') || '<div class="small mute">None logged.</div>'
 }
 <div class="row" style="margin-top:12px"><button class="btn" data-act="closeModal">Close</button></div>`);
};
CHG.recall = el => {
  const c = chap(el.dataset.s, el.dataset.n);
  if (!c) return;
  c.recall = c.recall || {};
  if (el.checked) c.recall[el.dataset.k] = today();
  else delete c.recall[el.dataset.k];
  save('study', 1);
};
