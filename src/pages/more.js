// More page (phone menu of all pages).

VIEWS.more = () =>
  top('More', '') +
  `<div class="more">${navShown()
    .filter(n => !ui().tabs.includes(n[0]))
    .map(([k, l]) => `<a href="#${k}">${ico(k)}${l}</a>`)
    .join(
      '',
    )}</div><h2 style="margin-top:24px">Quick links</h2><div class="row">${S.settings.links.map(l => `<a class="btn sm" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`).join('')}</div>`;
