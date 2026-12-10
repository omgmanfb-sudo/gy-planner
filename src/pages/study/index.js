// Revision page: the frame and its tabs.

VIEWS.study = () => {
  const t = tabs.study;
  const head =
    top('Revision', 'Lectures, worksheets, TYS, insights, papers and mistakes') +
    `<div class="tabs">${tab('study', 'chapters', 'Chapters')}${tab('study', 'left', 'Leftovers')}${tab('study', 'time', 'Insights')}${tab('study', 'papers', 'Papers')}${tab('study', 'errors', 'Mistakes')}</div>`;
  return head + (STUDY[t] || STUDY.chapters)();
};
const STUDY = {};
