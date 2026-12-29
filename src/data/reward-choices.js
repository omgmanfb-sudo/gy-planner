// Remembers on this device only: whether reward sounds are on, and which phrases you have already seen.

const rewardSoundOn = () => lsGet('rewardsound') === true;
const setRewardSound = on => lsSet('rewardsound', !!on);
const praiseSeen = () => lsGet('praiseseen') || {};
const setPraiseSeen = seen => lsSet('praiseseen', seen);
