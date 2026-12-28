// Connects clicks, changes and form submits on the page to the matching action.

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const h = el.getAttribute('href');
  if (h === '#' || el.tagName === 'BUTTON') e.preventDefault();
  const f = ACT[el.dataset.act];
  if (f) f(el.dataset, el);
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-ch]');
  if (el && CHG[el.dataset.ch]) CHG[el.dataset.ch](el);
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  const all = new FormData(f);
  const o = Object.fromEntries(all.entries());
  // Boxes that share a name (the timetable's days) arrive as a list, so every ticked one is kept.
  for (const k in o) if (all.getAll(k).length > 1) o[k] = all.getAll(k);
  o._btn = e.submitter?.value || '';
  const fn = FORM[f.dataset.form];
  if (fn) fn(o, f);
});
