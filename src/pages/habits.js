// Habits page.

// ---------- Habits ----------
VIEWS.habits = () => {
  const t = today();
  const days = [...Array(14)].map((_, i) => addDays(t, i - 13));
  return (
    top('Habits', 'Tick daily; streaks build on Today') +
    `<div class="card"><div class="scroll"><table><thead><tr><th>Habit</th>${days.map(d => `<th class="r" style="padding:4px">${pYmd(d).getDate()}</th>`).join('')}<th class="r">Streak</th></tr></thead><tbody>${S.misc.habits.map(h => `<tr><td><input value="${esc(h.name)}" data-ch="habitName" data-h="${h.id}" style="min-width:150px"></td>${days.map(d => `<td style="padding:4px;text-align:center"><input type="checkbox" data-act="habit" data-d="${d}" data-h="${h.id}" ${(S.logs.habits[d] || {})[h.id] ? 'checked' : ''} aria-label="${esc(h.name)} ${d}"></td>`).join('')}<td class="r b">${streak(h.id)}</td></tr>`).join('')}</tbody></table></div>
 <form class="row" data-form="habitAdd" style="margin-top:10px"><input name="name" placeholder="New habit" style="flex:1" required><button class="btn sm">Add</button></form></div>`
  );
};
CHG.habitName = el => {
  const h = S.misc.habits.find(x => x.id === el.dataset.h);
  h.name = el.value;
  save('misc', 1);
};
FORM.habitAdd = o => {
  S.misc.habits.push({ id: 'hb' + uid(), name: o.name });
  save('misc');
};
