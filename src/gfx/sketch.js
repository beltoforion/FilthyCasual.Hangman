// Skizzen-Renderer: wackelige Striche, die "kochen", und Zeichnungen aus Teilen,
// die sich animiert malen, schwenken und wegwischen lassen.
import { TAU, lerp, hsh } from '../core/util.js';
import { INK } from './palette.js';

// Wechselt alle ~110 ms (gesetzt von der Bildschleife): lässt alle Striche leicht zittern
export let boil = 0;
export const setBoil = v => { boil = v; };

// Wackelige Linie bis zum Anteil prog; gibt den Endpunkt des gezeichneten Stücks zurück.
export function skLine(c, x0, y0, x1, y1, seed, prog = 1, amp = 1.3) {
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(len / 14));
  const m = Math.max(1, Math.round(n * prog));
  let px = x0, py = y0;
  c.beginPath();
  for (let i = 0; i <= m; i++) {
    const t = Math.min(prog, i / n), w = i === 0 || t >= 1 ? 0 : amp * 2; // Enden exakt, damit Gelenke zusammenpassen
    px = lerp(x0, x1, t) + (hsh(seed + i * 3.1 + boil * 17.3) - .5) * w;
    py = lerp(y0, y1, t) + (hsh(seed + i * 7.7 + boil * 11.9) - .5) * w;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.stroke();
  return [px, py];
}

// Polylinie in gleichmäßige Schritte zerlegen
export function resample(pts, step) {
  const out = [pts[0].slice()];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let j = 1; j <= n; j++) out.push([lerp(x0, x1, j / n), lerp(y0, y1, j / n)]);
  }
  return out;
}

export const circ = (cx, cy, r, n = 20, a0 = -1.6) =>
  Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + i / n * TAU) * r, cy + Math.sin(a0 + i / n * TAU) * r]);

// Eine Zeichnung aus Teilen (parts = Liste von Strich-Listen).
// Pro Teil: prog (0…1 gemalt), a (Schwenkwinkel um piv), er (welche Punkte weggewischt sind).
export class Sketch {
  constructor(parts, o = {}) {
    this.parts = parts.map(strokes => ({
      prog: 0, a: 0, piv: [0, 0],
      strokes: strokes.map(s => { const p = resample(s, 5); return { p, er: new Uint8Array(p.length) }; }),
    }));
    Object.assign(this, { x: 0, y: 0, s: 1, rot: 0, color: INK, lw: null, alpha: 1, seed: Math.random() * 99, active: -1, jit: .45 }, o);
    this.lw ??= Math.max(3, this.s * 2.2);
  }

  draw(c, pen) {
    const cs = Math.cos(this.rot), sn = Math.sin(this.rot);
    c.save();
    c.globalAlpha = this.alpha; c.strokeStyle = this.color; c.lineWidth = this.lw; c.lineCap = c.lineJoin = 'round';
    this.parts.forEach((part, pi) => {
      if (part.prog <= 0) return;
      let budget = part.prog * part.strokes.reduce((a, s) => a + s.p.length, 0);
      for (let si = 0; si < part.strokes.length && budget > 0; si++) {
        const st = part.strokes[si], n = Math.min(st.p.length, Math.ceil(budget));
        budget -= st.p.length;
        let down = false, X = 0, Y = 0;
        c.beginPath();
        for (let i = 0; i < n; i++) {
          const k = this.seed + pi * 31 + si * 7 + i * 1.3 + boil * 17;
          let px = st.p[i][0] + (hsh(k) - .5) * this.jit * 2, py = st.p[i][1] + (hsh(k + 5) - .5) * this.jit * 2;
          if (part.a) { // Teil um seinen Drehpunkt schwenken (z. B. ein fuchtelnder Arm)
            const dx = px - part.piv[0], dy = py - part.piv[1], ca = Math.cos(part.a), sa = Math.sin(part.a);
            px = part.piv[0] + dx * ca - dy * sa; py = part.piv[1] + dx * sa + dy * ca;
          }
          const lx = px * this.s, ly = py * this.s;
          X = this.x + lx * cs - ly * sn; Y = this.y + lx * sn + ly * cs;
          if (st.er[i]) { down = false; continue; }
          down ? c.lineTo(X, Y) : c.moveTo(X, Y); down = true;
        }
        c.stroke();
        if (pen && pi === this.active && budget <= 0) { pen.x = X; pen.y = Y; } // Stift folgt der Strichspitze
      }
    });
    c.restore();
  }

  // Anteil weggewischter Punkte eines Teils
  erFrac(part) {
    let tot = 0, er = 0;
    for (const s of part.strokes) { tot += s.p.length; for (let i = 0; i < s.er.length; i++) er += s.er[i]; }
    return er / tot;
  }
  // Wie viel von Teil i tatsächlich zu sehen ist (gemalt und nicht weggewischt)
  shown(i) { const p = this.parts[i]; return p.prog * (1 - this.erFrac(p)); }

  // Wischt fertig gemalte Teile im Radius r um (wx, wy) weg; gibt die Zahl gelöschter Punkte zurück
  wipe(wx, wy, r) {
    const lx = (wx - this.x) / this.s, ly = (wy - this.y) / this.s, rr = (r / this.s) ** 2;
    let n = 0;
    this.parts.forEach((part, pi) => {
      if (part.prog < 1 || pi === this.active) return;
      for (const s of part.strokes) for (let i = 0; i < s.p.length; i++)
        if (!s.er[i] && (s.p[i][0] - lx) ** 2 + (s.p[i][1] - ly) ** 2 < rr) { s.er[i] = 1; n++; }
    });
    return n;
  }
}
