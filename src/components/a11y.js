// Gives every control a readable name for screen readers after each redraw.

// ---------- Stage 5: Today at a glance, quick add for everything, accessibility ----------
// --- Accessibility: every form control gets an accessible name; the modal behaves as a dialog ---
const A11Y_NAMES = {
  subj: 'Subject',
  type: 'Type',
  kind: 'Kind',
  date: 'Date',
  due: 'Due date',
  from: 'From',
  to: 'To',
  start: 'Start time',
  end: 'End time',
  time: 'Time',
  paper: 'Paper',
  skill: 'Type of mistake',
  follow: 'Follow-up',
  weeks: 'Which weeks',
  ref: 'Lesson',
  theme: 'Theme',
  g: 'Group',
  k: 'Item',
  s: 'Status',
  fitKey: 'Item to fit',
  focusKey: 'Item to focus on',
  start2: 'Start',
  ch: 'Chapter',
  title: 'Title',
  text: 'Text',
  note: 'Note',
  est: 'Minutes needed',
  score: 'Score',
  marks: 'Out of',
};
const STAT_K = { lec: 'lectures', ws: 'worksheet', tys: 'TYS' };
function nameControls(root) {
  if (!root) return;
  for (const el of root.querySelectorAll('input:not([type=hidden]),select,textarea')) {
    if (
      el.getAttribute('aria-label') ||
      el.closest('label') ||
      (el.id && root.querySelector(`label[for="${CSS.escape(el.id)}"]`))
    )
      continue;
    const d = el.dataset;
    let n = '';
    if (d.ch === 'chStat') n = `${sname(d.s)} Ch ${d.n} ${STAT_K[d.k] || d.k} status`;
    else if (d.ch === 'blk' || d.ch === 'tpl') n = `Block ${d.f || el.name || ''}`.trim();
    else if (d.ch === 'tPick' || d.ch === 'pickDate') n = 'Choose a date';
    else if (d.ch === 'subj' && d.f) n = `Subject ${d.f}`;
    else
      n =
        A11Y_NAMES[el.name] ||
        A11Y_NAMES[d.f] ||
        el.placeholder ||
        (el.name ? el.name.replace(/([A-Z])/g, ' $1') : '') ||
        d.ch ||
        'Field';
    el.setAttribute('aria-label', n);
  }
}
{
  const _r = render;
  render = function () {
    _r();
    nameControls($('#main'));
  };
}
