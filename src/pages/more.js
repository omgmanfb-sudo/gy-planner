// More page (phone menu of all pages), grouped like the sidebar.

VIEWS.more = () => {
  const rest = navShown().filter(n => !ui().tabs.includes(n[0]));
  const row = ([k, l]) => `<a href="#${k}">${ico(k)}<span>${l}</span>${ico('right')}</a>`;
  const links = S.settings.links
    .map(l => `<a href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${ico('link')}<span>${esc(l.label)}</span></a>`)
    .join('');
  const group = (title, rows) =>
    rows ? `<section><h2 class="lgh">${title}</h2><div class="lg">${rows}</div></section>` : '';
  return (
    top('More', '') +
    `<div class="moregrid">${[...new Set(rest.map(n => n[2]))]
      .map(g => group(g, rest.filter(n => n[2] === g).map(row).join('')))
      .join('')}${group('Quick links', links)}</div>`
  );
};
