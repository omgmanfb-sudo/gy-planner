// Saves this device's text size on this device only, so a phone and a computer can each keep their own.

// Before v2.1 the size was in the synced settings (settings.ui.size). The first time v2.1 opens, the device keeps the size it was showing.
function textSize() {
  let v = lsGet('textsize');
  if (!v) {
    v = S.settings.ui?.size || 'm';
    setTextSize(v);
  }
  return v;
}
function setTextSize(v) {
  lsSet('textsize', v);
}
