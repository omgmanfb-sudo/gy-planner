// Card showing the patterns found in your week.

function patternsCard() {
  const P = patterns();
  return `<div class="card"><h2>Patterns</h2>${P.out.length ? `<div class="list">${P.out.map(s => `<div class="small">${s}</div>`).join('')}</div>` : `<p class="small mute" style="margin:0">Log sleep (or paste from Apple Health), rate your evening check-in and log sittings for about two weeks. Then this shows how sleep, bedtime and energy affect your study. ${P.n} usable days so far.</p>`}</div>`;
}
