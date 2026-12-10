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
  const o = Object.fromEntries(new FormData(f).entries());
  o._btn = e.submitter?.value || '';
  const fn = FORM[f.dataset.form];
  if (fn) fn(o, f);
});
