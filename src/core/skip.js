// Überspringen per Klick, Leertaste oder Enter.
// Wer gerade auf etwas wartet, meldet hier eine Abkürzung an; input.js löst sie aus.
let pending = null;

export const skip = {
  get armed() { return pending !== null; },
  arm(fn) { pending = fn; },
  disarm() { pending = null; },
  fire() { if (pending) pending(); },
};

// Wartet ms Millisekunden – oder bis der Spieler überspringt.
// minMs: so lange zählt ein Klick noch nicht (damit ein hastiger Klick keinen Text wegwischt).
export function holdOrSkip(ms, minMs = 0) {
  return new Promise(r => {
    let arm;
    const done = () => { clearTimeout(t); clearTimeout(arm); if (pending === done) pending = null; r(); };
    const t = setTimeout(done, ms);
    if (minMs > 0) arm = setTimeout(() => { pending = done; }, Math.min(minMs, ms));
    else pending = done;
  });
}
