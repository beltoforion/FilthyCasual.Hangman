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

// Tafelschwamm
export function drawSponge(c, x, y, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = '#ffd24a'; c.strokeStyle = '#17362b'; c.lineWidth = 2.5;
  c.beginPath(); c.rect(-24, -15, 48, 30); c.fill(); c.stroke();
  c.fillStyle = '#4a8f6c'; c.fillRect(-24, 7, 48, 8); c.strokeRect(-24, -15, 48, 30);
  c.restore();
}

// Mauszeiger-Pfeil, Spitze im Ursprung
export function drawArrow(c) {
  c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.6; c.lineJoin = 'round';
  c.beginPath();
  [[0, 0], [0, 21], [5, 16], [9, 25], [12.5, 23.5], [8.5, 15], [15, 15]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath(); c.fill(); c.stroke();
}
