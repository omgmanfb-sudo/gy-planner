// Gives this device a random name of its own, so a running focus timer knows which device started it. It never syncs.

function thisDevice() {
  let id = lsGet('device');
  if (!id) lsSet('device', (id = uid()));
  return id;
}
