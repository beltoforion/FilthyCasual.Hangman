// Requisiten, jeweils am Ursprung gezeichnet (vorher translate/rotate setzen).
import { INK, GOLD } from './palette.js';

// Bleistift, Spitze im Ursprung, Schaft nach oben
export function drawPencil(c, u) {
  c.lineWidth = Math.max(1.5, u * .12); c.strokeStyle = INK; c.lineJoin = 'round';
  c.fillStyle = '#f2d9a8'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-u * .28, -u * .7); c.lineTo(u * .28, -u * .7); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.moveTo(0, 0); c.lineTo(-u * .1, -u * .25); c.lineTo(u * .1, -u * .25); c.fill();
  c.fillStyle = GOLD; c.beginPath(); c.rect(-u * .28, -u * 3.2, u * .56, u * 2.5); c.fill(); c.stroke();
  c.fillStyle = '#ef6a84'; c.beginPath(); c.rect(-u * .28, -u * 3.6, u * .56, u * .4); c.fill(); c.stroke();
}

// Nasser Tafelschwamm, Mitte im Ursprung
export const SPONGE = { w: 72, h: 46 };
const PORES = [[.12, .3, 2.2], [.3, .62, 1.6], [.44, .25, 1.4], [.58, .7, 2.4], [.72, .34, 1.7], [.88, .6, 1.5], [.22, .82, 1.2], [.8, .86, 1.3]];
export function drawSponge(c, x, y, rot) {
  const { w, h } = SPONGE, l = -w / 2, t = -h / 2, pad = h * .26;
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = '#ffd24a'; c.fillRect(l, t, w, h);
  const soak = c.createLinearGradient(0, t, 0, t + h); // vollgesogen: nach unten hin dunkler
  soak.addColorStop(.2, 'rgba(150,100,10,0)'); soak.addColorStop(1, 'rgba(150,100,10,.5)');
  c.fillStyle = soak; c.fillRect(l, t, w, h);
  c.fillStyle = 'rgba(140,95,10,.45)';
  for (const [px, py, r] of PORES) { c.beginPath(); c.arc(l + px * w, t + py * (h - pad), r, 0, 7); c.fill(); }
  c.fillStyle = '#4a8f6c'; c.fillRect(l, t + h - pad, w, pad); // Scheuervlies
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.5; c.lineCap = 'round'; // nasser Glanz
  c.beginPath(); c.moveTo(l + 8, t + 7); c.lineTo(l + w * .42, t + 7); c.moveTo(l + w * .52, t + 7); c.lineTo(l + w * .6, t + 7); c.stroke();
  c.strokeStyle = '#17362b'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.strokeRect(l, t, w, h);
  c.restore();
}

// Mauszeiger-Pfeil, Spitze im Ursprung
export function drawArrow(c) {
  c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.6; c.lineJoin = 'round';
  c.beginPath();
  [[0, 0], [0, 21], [5, 16], [9, 25], [12.5, 23.5], [8.5, 15], [15, 15]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath(); c.fill(); c.stroke();
}
