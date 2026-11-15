// Kleine Helfer: Mathe, Zufall, Zeit, Tweens.
export const TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = t => t * t * (3 - 2 * t);
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
// Deterministisches Rauschen 0…1 (für Strich-Wackeln, das bei gleichem Seed gleich bleibt)
export const hsh = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Mischt ein Array an Ort und Stelle und gibt es zurück
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const wait = ms => new Promise(r => setTimeout(r, ms));

// Ein Promise, das man von außen einlösen kann
export function deferred() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
}

export const ease = {
  lin: t => t,
  io: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  back: t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};

// Animiert Zahlenfelder von o auf die Werte in to. Läuft per Timer, also auch in Hintergrund-Tabs.
export function tween(o, to, ms, e = ease.io) {
  return new Promise(res => {
    const from = {}; for (const k in to) from[k] = o[k];
    const t0 = performance.now();
    const timer = setInterval(step, 16);
    function step() {
      const t = clamp((performance.now() - t0) / ms, 0, 1);
      for (const k in to) o[k] = lerp(from[k], to[k], e(t));
      if (t >= 1) { clearInterval(timer); res(); }
    }
  });
}
