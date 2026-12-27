// The picker in Settings for when alerts come: at the start of a slot, some minutes before, or both.

const ALERT_PRESETS = [0, 5, 10, 15, 30];
const alertName = m => (m ? `${m} min before` : 'At the start');
function alertTimesPicker() {
  const on = alertTimes();
  const all = [...new Set([...ALERT_PRESETS, ...on])].sort((a, b) => a - b);
  return `<div class="chips" role="group" aria-label="When to alert you">${all
    .map(m => chip(on.includes(m), `data-act="alertTime" data-m="${m}"`, alertName(m)))
    .join('')}</div>
 <form class="row" data-form="alertTime" style="margin-top:10px"><label class="f"><span>Another time (minutes before)</span><input name="m" type="number" min="0" max="${ALERT_MAX_MINS}" inputmode="numeric" required></label><button class="btn sm" style="align-self:end">Add</button></form>
 <p class="small mute">${on.length ? `You get ${on.length === 1 ? 'one alert' : on.length + ' alerts'} per slot. Pick up to ${ALERT_MAX_TIMES}.` : 'No alerts: pick a time to turn them on.'}</p>`;
}
function setAlertTimes(list) {
  if (list.length > ALERT_MAX_TIMES) return toast(`Up to ${ALERT_MAX_TIMES} alerts per slot`);
  S.settings.alertTimes = list.sort((a, b) => b - a);
  save('settings');
}
ACT.alertTime = ds => {
  const m = +ds.m,
    on = alertTimes();
  setAlertTimes(on.includes(m) ? on.filter(x => x !== m) : [...on, m]);
};
FORM.alertTime = o => {
  const m = Math.round(num(o.m) ?? -1);
  if (m < 0 || m > ALERT_MAX_MINS) return toast(`Pick 0 to ${ALERT_MAX_MINS} minutes`);
  if (alertTimes().includes(m)) return toast('You already have that alert');
  setAlertTimes([...alertTimes(), m]);
};
