// Paper grades and paper types: turns scores into grades and summaries.

// ---------- 8. Promo paper targets ----------
const GRADES = [
  ['A', 70],
  ['B', 60],
  ['C', 55],
  ['D', 50],
  ['E', 45],
];
const gradeOf = p => {
  for (const [g, c] of GRADES) if (p >= c) return g;
  return 'U';
};
function paperSummary() {
  const T = S.study.targets || {};
  return S.study.subjects
    .map(s => {
      const ps = S.study.papers
        .filter(p => p.subj === s.id && p.score != null && p.marks)
        .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      const v = ps.map(p => (p.score / p.marks) * 100);
      const tgt = T[s.id] || 'A';
      const cut = (GRADES.find(g => g[0] === tgt) || GRADES[0])[1];
      return `<div class="row" style="align-items:center"><span class="dot" style="background:${s.color}"></span><b style="width:120px">${esc(sname(s.id))}</b><div style="flex:1">${v.length ? spark(v, s.color, 100) : '<span class="small mute">No marked papers yet</span>'}</div>${v.length ? `<span class="num b">${Math.round(v[v.length - 1])}% · ${gradeOf(v[v.length - 1])}</span><span class="small ${v[v.length - 1] >= cut ? 'okc' : 'warnc'}" style="width:90px;text-align:right">${v[v.length - 1] >= cut ? 'on target' : Math.ceil(cut - v[v.length - 1]) + '% to ' + tgt}</span>` : ''}<label class="small row">Target ${sel(
        'tg',
        GRADES.map(g => g[0]),
        tgt,
        `data-ch="paperTarget" data-s="${s.id}" style="width:auto;min-height:32px;padding:3px 6px"`,
      )}</label></div>`;
    })
    .join('');
}
// Papers: Topical TYS, Yearly TYS, promos, prelims and more, with filters, timing, where marks went and topic strength.
const PTYPES = [
  ['topical', 'Topical TYS'],
  ['yearly', 'Yearly TYS'],
  ['promo', 'Promo'],
  ['prelim', 'Prelim / mock'],
  ['ws', 'Worksheet / quiz'],
  ['other', 'Other'],
];
const ptName = t => (PTYPES.find(x => x[0] === t) || PTYPES[2])[1];
const pType = p => p.type || 'promo';
const pPct = p => (p.score != null && p.marks ? (p.score / p.marks) * 100 : null);
function grade(pc) {
  const g = (
    typeof GRADES !== 'undefined'
      ? GRADES
      : [
          ['A', 70],
          ['B', 60],
          ['C', 55],
          ['D', 50],
          ['E', 45],
        ]
  ).find(g => pc >= g[1]);
  return g ? '≈ ' + g[0] : '≈ U';
}
