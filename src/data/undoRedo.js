// Spot an "undo last round" by comparing a game's rounds before and after a
// save. Returns { type: "undo", round } when the newest round was removed (so it
// can be offered back), { type: "changed" } for any other edit, else { type: "same" }.
export function diffRounds(before, after) {
  const a = JSON.stringify(after);
  if (a === JSON.stringify(before)) return { type: "same" };
  if (after.length === before.length - 1 && a === JSON.stringify(before.slice(0, -1))) {
    return { type: "undo", round: before[before.length - 1] };
  }
  return { type: "changed" };
}
