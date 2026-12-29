// Saves whether the focus timer's spaceship sound is on, on this device only. It starts off.

const spaceSoundOn = () => lsGet('spacesound') === true;
const setSpaceSound = on => lsSet('spacesound', !!on);
