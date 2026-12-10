// School › Homework tab.

ACT.hwFilt = ds => {
  hwF = ds.v;
  render();
};
function schoolHw() {
  const all = hwAll();
  const L = all
    .filter(h => hwF === 'all' || (hwF === 'done' ? h.status === 'done' : h.status !== 'done'))
    .sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  const fb = (v, l) =>
    `<button class="btn sm ${hwF === v ? 'hi' : ''}" data-act="hwFilt" data-v="${v}">${l}</button>`;
  return `<div class="grid g2"><div class="card"><h2>Homework & tests (${all.filter(h => h.status !== 'done').length} open)</h2><div class="row" style="gap:6px;margin-bottom:10px">${fb('open', 'Open')}${fb('done', 'Done')}${fb('all', 'All')}</div><div class="list">${L.map(hwRow).join('') || '<div class="mute">Nothing here.</div>'}</div>
 <p class="small mute">Homework joins your study queue, ranked by due date, and is placed in study blocks before it’s due. Ticking a homework block records the time. Tests lift that subject’s chapters as the date nears, the same way exams do.</p></div>
 <div class="grid" style="align-content:start"><div class="card"><h2>Add homework</h2>${hwForm('hw')}</div><div class="card"><h2>Add a test or assessment</h2>${hwForm('test')}</div></div></div>`;
}
