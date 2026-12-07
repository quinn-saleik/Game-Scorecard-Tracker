// Seasonal look. The winter theme runs Christmas Eve (December 24) through January 1 (device
// local time) and switches itself off after that; anyone can turn it off in
// Settings (preference `winter`, on by default). See src/winter.css.
export function isWinterSeason(date = new Date()) {
  return (date.getMonth() === 11 && date.getDate() >= 24) || (date.getMonth() === 0 && date.getDate() === 1);
}

export function winterActive(prefs, date = new Date()) {
  return prefs?.winter !== false && isWinterSeason(date);
}

// Opening greeting: a short splash the first time the app is opened on Christmas
// Eve and again on Christmas Day (once per device per day). Only while the winter
// theme is active, so turning the theme off in Settings also turns this off.
export function holidayGreetingText(date = new Date()) {
  if (date.getMonth() !== 11) return null;
  if (date.getDate() === 24) return "Merry Christmas Eve";
  if (date.getDate() === 25) return "Merry Christmas";
  return null;
}

export function greetingKey(date = new Date()) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

// `seenKey`: the key stored the last time the greeting was shown on this device.
// Returns { text, key } when it should show now, otherwise null.
export function greetingToShow(prefs, date = new Date(), seenKeys = []) {
  if (!winterActive(prefs, date)) return null;
  const text = holidayGreetingText(date);
  if (!text) return null;
  const key = greetingKey(date);
  return seenKeys.includes(key) ? null : { text, key };
}
