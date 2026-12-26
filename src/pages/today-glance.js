// Today page: the "at a glance" strip at the top.

// --- Today at a glance: one line of what needs attention, each linking to where it's handled ---
function glance() {
  const t = today(),
    out = [];
  const hwDue =
    typeof hwOpen === 'function'
      ? hwOpen().filter(h => h.kind !== 'test' && h.due && h.due <= addDays(t, 1)).length
      : 0;
  if (hwDue) out.push([`${hwDue} homework due by tomorrow`, '#school', 'warnc']);
  const rt = S.study.errors.filter(e => !e.done && e.next <= t).length;
  if (rt)
    out.push([
      `${rt} mistake re-test${rt > 1 ? 's' : ''}`,
      '#study',
      '',
      `data-act="tab" data-g="study" data-k="errors"`,
    ]);
  const ms = missed().length;
  if (ms)
    out.push([
      `${ms} missed block${ms > 1 ? 's' : ''} to re-plan`,
      '#study',
      'badc',
      `data-act="tab" data-g="study" data-k="left"`,
    ]);
  const ck = checks().length;
  if (ck)
    out.push([
      `${ck} “done?” to confirm`,
      '#study',
      '',
      `data-act="tab" data-g="study" data-k="left"`,
    ]);
  const cf = conflictSecs().length;
  if (cf) out.push([`${cf} sync conflict${cf > 1 ? 's' : ''} to review`, '#settings', 'badc']);
  const te =
    typeof hwOpen === 'function'
      ? hwOpen().filter(h => h.kind === 'test' && h.due >= t && h.due <= addDays(t, 3))
      : [];
  for (const h of te)
    out.push([
      `Test ${diffDays(t, h.due) === 0 ? 'today' : 'in ' + diffDays(t, h.due) + 'd'}: ${h.title}`,
      '#school',
      'warnc',
    ]);
  if (typeof timeBasis === 'function' && timeBasis(t).k === 'est')
    out.push([
      hasTimetable()
        ? 'No lessons entered for today: study time estimated'
        : 'Study time estimated: no timetable yet',
      '#school',
      '',
    ]);
  return out;
}
{
  const _tv = VIEWS.today;
  VIEWS.today = () => {
    const h = _tv();
    if (tView && tView !== today()) return h;
    const g = glance();
    const strip = `<nav class="glance" aria-label="Needs attention">${g.length ? g.map(([l, href, c, extra]) => `<a class="pill ${c}" href="${href}" ${extra || ''}>${esc(l)}</a>`).join('') : '<span class="pill">✓ Nothing needs attention</span>'}</nav>`;
    const i = h.indexOf('<div class="hero night">');
    return i < 0 ? h : h.slice(0, i) + strip + h.slice(i);
  };
}
