// Seasonal look. The winter theme runs December 1 through January 1 (device
// local time) and switches itself off after that; anyone can turn it off in
// Settings (preference `winter`, on by default). See src/winter.css.
export function isWinterSeason(date = new Date()) {
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() === 1);
}

export function winterActive(prefs, date = new Date()) {
  return prefs?.winter !== false && isWinterSeason(date);
}
