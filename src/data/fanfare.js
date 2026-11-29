// A short triumph sound for the win celebration. Synthesized (no audio files),
// and each player gets their own tune, chosen from their id so it is always the
// same one for the same person. Not configurable on purpose.

// [frequency Hz, start s, length s]
const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880, B5 = 987.77, C6 = 1046.5, E6 = 1318.5, G4 = 392, F5 = 698.46;
export const FANFARES = [
  { wave: "triangle", notes: [[C5, 0, 0.14], [E5, 0.14, 0.14], [G5, 0.28, 0.14], [C6, 0.42, 0.7]] }, // rising arpeggio
  { wave: "sawtooth", notes: [[G4, 0, 0.12], [G4, 0.16, 0.12], [G4, 0.32, 0.12], [C5, 0.5, 0.7]] }, // da-da-da-DAA
  { wave: "square", notes: [[E5, 0, 0.1], [G5, 0.1, 0.1], [B5, 0.2, 0.1], [E6, 0.3, 0.1], [B5, 0.42, 0.1], [E6, 0.52, 0.6]] }, // sparkle
  { wave: "triangle", notes: [[C5, 0, 0.11], [C5, 0.14, 0.11], [C5, 0.28, 0.11], [G5, 0.44, 0.75]] }, // ta-ta-ta-TAAA
  { wave: "sine", notes: [[C5, 0, 0.12], [D5, 0.12, 0.12], [E5, 0.24, 0.12], [G5, 0.36, 0.12], [A5, 0.48, 0.12], [C6, 0.6, 0.7]] }, // climbing scale
  { wave: "sawtooth", notes: [[F5, 0, 0.16], [A5, 0.18, 0.16], [C6, 0.36, 0.16], [A5, 0.54, 0.12], [C6, 0.68, 0.7]] }, // bright bounce
];

// Same id always lands on the same fanfare.
export function fanfareIndex(playerId) {
  const s = String(playerId || "");
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % FANFARES.length;
}

export function playFanfare(playerId) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    if (ctx.state === "suspended") ctx.resume();
    const { wave, notes } = FANFARES[fanfareIndex(playerId)];
    const t0 = ctx.currentTime + 0.05;
    for (const [freq, start, len] of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.value = freq;
      const a = t0 + start;
      gain.gain.setValueAtTime(0.0001, a);
      gain.gain.exponentialRampToValueAtTime(0.14, a + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, a + len + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(a);
      osc.stop(a + len + 0.3);
    }
    setTimeout(() => ctx.close().catch(() => {}), 2500);
  } catch {
    // No audio available or blocked: the confetti is still there.
  }
}
