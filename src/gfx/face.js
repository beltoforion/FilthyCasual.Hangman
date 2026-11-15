// Gesicht eines Strichmännchens – gemeinsam für Horst und seine Armee.
import { TAU } from '../core/util.js';

// Pupillenversatz für den Blick von (x, y) zu target
export function gaze(x, y, target, u) {
  const dx = target.x - x, dy = target.y - y, d = Math.hypot(dx, dy) || 1;
  return [dx / d * 3 * u, dy / d * 2.5 * u];
}

const dotEye = (c, x, y, u) => { c.arc(x, y, 1.7 * u, 0, TAU); c.fill(); };

// x, y: Kopfmitte · u: Maßstab · lw: Strichstärke · lx/ly: Blick · blink: Augen zu
// brow: Brauen (−1 froh … 1 böse; null = keine) · mouth: 'talk' | 'grin' | 'o' | 'flat' | 'frown'
// talk: Phase der Mundbewegung · eye(c, x, y, u, seite): eigener Augenzeichner (Pfad ist schon begonnen)
export function drawFace(c, { x, y, u, lw, lx = 0, ly = 0, blink = false, brow = null, mouth = 'frown', talk = 0, eye = dotEye }) {
  c.lineWidth = lw * .7;
  for (const sg of [-1, 1]) {
    const ex = x + sg * 4.6 * u + lx, ey = y - 1.5 * u + ly;
    c.beginPath();
    if (blink) { c.moveTo(ex - 2 * u, ey); c.lineTo(ex + 2 * u, ey); c.stroke(); }
    else eye(c, ex, ey, u, sg);
    if (brow != null) {
      c.beginPath();
      c.moveTo(ex + sg * 3.6 * u, ey - 5 * u - brow * 2 * u);
      c.lineTo(ex - sg * 3 * u, ey - 5 * u + brow * 2 * u);
      c.stroke();
    }
  }
  const mx = x + lx * .6, my = y + 6.5 * u + ly * .5;
  c.beginPath();
  switch (mouth) {
    case 'talk': c.ellipse(mx, my, 2.6 * u, (.6 + 2.4 * (.5 + .5 * Math.sin(talk))) * u, 0, 0, TAU); c.fill(); break;
    case 'grin': c.arc(mx, my - 2 * u, 3.6 * u, .15 * Math.PI, .85 * Math.PI); c.stroke(); break;
    case 'o': c.arc(mx, my, 1.9 * u, 0, TAU); c.stroke(); break;
    case 'flat': c.moveTo(mx - 3 * u, my); c.lineTo(mx + 3 * u, my); c.stroke(); break;
    default: c.arc(mx, my + 3.2 * u, 3.4 * u, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); // frown
  }
}
