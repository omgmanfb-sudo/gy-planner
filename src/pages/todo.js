// To-dos page.

// ---------- To-dos ----------
VIEWS.todo = () => {
  const t = today();
  const open = S.misc.todos
      .filter(x => !x.done)
      .sort((a, b) => (a.due || '9').localeCompare(b.due || '9')),
    dn = S.misc.todos.filter(x => x.done);
  return (
    top('To-dos', 'Homework, errands and anything not in a study block') +
    `<div class="grid g2"><div class="card"><form class="grid" data-form="todoAdd" style="gap:8px;margin-bottom:10px"><input name="text" placeholder="What needs doing?" required><div class="row"><input type="date" name="due" style="flex:1">${sel('subj', subjOpts([['', 'No subject']]), '', 'style="flex:1"')}<button class="btn sm pri">Add</button></div></form>
 <div class="list">${open.map(x => `<div class="row"><input type="checkbox" data-act="todoDone" data-id="${x.id}"><span style="flex:1">${esc(x.text)}${x.subj ? ` <span class="small mute">· ${esc(sname(x.subj))}</span>` : ''}</span>${x.due ? `<span class="small num ${x.due < t ? 'badc b' : 'mute'}">${fD(x.due)}</span>` : ''}<button class="btn sm ghost danger" data-act="todoDel" data-id="${x.id}" aria-label="Delete">✕</button></div>`).join('') || '<div class="mute">Nothing open.</div>'}</div></div>
 <div class="card" style="align-self:start"><h2>Done (${dn.length})</h2><div class="list">${dn
   .slice(-15)
   .reverse()
   .map(
     x =>
       `<div class="row"><input type="checkbox" checked data-act="todoDone" data-id="${x.id}"><span class="mute" style="flex:1;text-decoration:line-through">${esc(x.text)}</span></div>`,
   )
   .join('')}</div></div></div>`
  );
};
ACT.todoDel = ds => {
  S.misc.todos = S.misc.todos.filter(x => x.id !== ds.id);
  save('misc');
};
