// Die Spielerfigur nach dem Kappen des Seils: fällt (drop), sackt auf die Knie (k)
// und ringt nach Luft, bis sie sich langsam erholt (calm). Koordinaten wie in DU, Boden bei y = 0.
import { TAU, lerp, hsh } from '../../core/util.js';
import { skLine, boil } from '../../gfx/sketch.js';
import { PART, SHOULDER } from '../../gfx/shapes.js';

const STAND = { head: [70, -147], sh: [70, -128], hip: [70, -98], kL: [63, -83], kR: [77, -83], fL: [56, -68], fR: [84, -68] };
const KNEEL = { head: [46, -50], sh: [58, -45], hip: [75, -24], hL: [40, -1], hR: [51, -1], kL: [62, -1], kR: [70, -1], fL: [90, -2], fR: [97, -2] };
const HAND_L = [52, -108], HAND_R = [88, -108];

// Punkt pt um die Schulter um Winkel a gedreht
function swung(pt, a) {
  const dx = pt[0] - SHOULDER[0], dy = pt[1] - SHOULDER[1];
  return [SHOULDER[0] + dx * Math.cos(a) - dy * Math.sin(a), SHOULDER[1] + dx * Math.sin(a) + dy * Math.cos(a)];
}

export class Kneeler {
  constructor(du) {
    Object.assign(this, { du, on: false, drop: 0, k: 0, calm: 0, ph: 0, hL: HAND_L, hR: HAND_R });
  }

  // Ersetzt die gemalte Figur; die Arme übernehmen ihre aktuelle Fuchtel-Stellung
  takeOver() {
    const { parts } = this.du;
    this.hL = swung(HAND_L, parts[PART.armL].a); this.hR = swung(HAND_R, parts[PART.armR].a);
    for (let i = PART.head; i < parts.length; i++) parts[i].prog = 0;
    this.on = true;
  }

  draw(c, dt) {
    const du = this.du, stand = { ...STAND, hL: this.hL, hR: this.hR };
    this.ph += dt * lerp(10, 4.2, this.calm); // Atemtempo: erst hektisch, dann ruhiger
    const heave = Math.sin(this.ph) * this.k * lerp(3.4, 1.3, this.calm), lift = this.calm * this.k * 5;
    const P = {};
    for (const key in stand) P[key] = [lerp(stand[key][0], KNEEL[key][0], this.k), lerp(stand[key][1] + this.drop * 68, KNEEL[key][1], this.k)];
    P.sh[1] += heave - lift; P.head[1] += heave * 1.5 - lift * 1.6; P.head[0] += lift * .5; P.hip[1] += heave * .3;

    c.save(); c.translate(du.x, du.y); c.rotate(du.rot); c.scale(du.s, du.s);
    c.strokeStyle = du.color; c.lineWidth = du.lw / du.s; c.lineCap = c.lineJoin = 'round';
    const L = (a, b, seed) => skLine(c, a[0], a[1], b[0], b[1], seed, 1, .45);
    const R = 13, dx = P.sh[0] - P.head[0], dy = P.sh[1] - P.head[1], dl = Math.hypot(dx, dy) || 1;
    c.beginPath(); // Kopf als wackeliger Kreis in einem Zug, so fein unterteilt wie bei Horst – sonst hat er Ecken
    for (let i = 0; i <= 24; i++) {
      const a = -1.6 + i / 24 * TAU, r = R + (hsh(700 + (i % 24) * 2.3 + boil * 13) - .5) * .8;
      c.lineTo(P.head[0] + Math.cos(a) * r, P.head[1] + Math.sin(a) * r);
    }
    c.stroke();
    L([P.head[0] + dx / dl * R, P.head[1] + dy / dl * R], P.sh, 711); L(P.sh, P.hip, 712);
    L(P.sh, P.hL, 713); L(P.sh, P.hR, 714);
    L(P.hip, P.kL, 715); L(P.kL, P.fL, 716); L(P.hip, P.kR, 717); L(P.kR, P.fR, 718);
    // Gesicht: zugekniffene Augen, Mund schnappt nach Luft
    const ex = P.head[0] - 3 * this.k, ey = P.head[1] - 2 + 3 * this.k, m = 2.2 + Math.max(0, Math.sin(this.ph)) * 2.6 * this.k;
    L([ex - 6, ey - 1], [ex - 2, ey], 720); L([ex + 2, ey], [ex + 6, ey - 1], 721);
    c.beginPath(); c.ellipse(ex, ey + 6, 2.4, m, 0, 0, TAU); c.stroke();
    c.restore();
  }
}
