// Der Mauszeiger des Spielers am Galgenseil – nach dem Kappen fällt er und will aufgehoben werden.
import { TAU, clamp, rand, deferred } from '../../core/util.js';
import { mouse, input } from '../../core/input.js';
import { VH } from '../../core/view.js';
import { AU } from '../../fx/audio.js';
import { INK } from '../../gfx/palette.js';
import { drawArrow } from '../../gfx/items.js';

export class RopedCursor {
  // anchor: Aufhängepunkt am Balken · len: Seillänge · lw: Strichstärke des Seils
  constructor(anchor, len, lw) {
    Object.assign(this, { A: anchor, len, lw, x: mouse.x, y: mouse.y, vx: 0, vy: 0 });
    this.roped = true;
    this.strain = 0;     // Sekunden, die der Spieler kräftig am Seil gezerrt hat
    this.grab = false;   // wartet darauf, aufgehoben zu werden
    this.picked = deferred();
  }

  cut() { this.roped = false; this.vx = rand(-80, 80); this.vy = 0; }
  pickUp() { this.grab = false; this.picked.resolve(); }

  frame(c, t, dt) {
    if (this.roped) this.#swing(dt); else this.#fall(c, t, dt);
    this.#draw(c, t);
  }

  // Feder zum Zeiger, begrenzt durch das Seil
  #swing(dt) {
    const { A, len } = this;
    let tx = mouse.x, ty = mouse.y;
    const d = Math.hypot(tx - A.x, ty - A.y);
    if (d > len) { tx = A.x + (tx - A.x) / d * len; ty = A.y + (ty - A.y) / d * len; if (d > len + 40) this.strain += dt; }
    this.vx += ((tx - this.x) * 90 - this.vx * 9) * dt; this.vy += ((ty - this.y) * 90 - this.vy * 9 + 500) * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    const d2 = Math.hypot(this.x - A.x, this.y - A.y);
    if (d2 > len) { this.x = A.x + (this.x - A.x) / d2 * len; this.y = A.y + (this.y - A.y) / d2 * len; }
  }

  // Freier Fall mit Aufprall; die unsichtbare Hand des Spielers ist ein gestrichelter Ring
  #fall(c, t, dt) {
    this.vy += 2200 * dt; this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.y > VH - 26) { this.y = VH - 26; if (this.vy > 200) AU.thud(); this.vy *= -.45; this.vx *= .7; }
    if (!this.grab) return;
    c.save(); c.setLineDash([5, 5]); c.strokeStyle = 'rgba(38,42,56,.65)'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(mouse.x, mouse.y, 15 + Math.sin(t * 5) * 2, 0, TAU); c.stroke(); c.restore();
    if (Math.hypot(mouse.x - this.x - 6, mouse.y - this.y - 10) < (input.touch ? 56 : 30)) this.pickUp();
  }

  #draw(c, t) {
    const { A, len } = this;
    c.strokeStyle = INK; c.lineWidth = this.lw; c.lineCap = 'round';
    c.beginPath(); c.moveTo(A.x, A.y);
    if (this.roped) {
      const slack = Math.max(0, len - Math.hypot(this.x - A.x, this.y - A.y));
      c.quadraticCurveTo((A.x + this.x) / 2, (A.y + this.y) / 2 + slack * .6, this.x + 4, this.y - 2);
    } else c.lineTo(A.x + Math.sin(t * 3) * 6, A.y + len * .35); // abgeschnittenes Ende pendelt
    c.stroke();
    c.beginPath(); c.ellipse(this.x + 5, this.y + 5, 13, 8, .5, 0, TAU); c.stroke(); // Schlinge
    c.save(); c.translate(this.x, this.y); c.rotate(this.roped ? clamp(this.vx * .0015, -.6, .6) : 1.2);
    if (input.touch) c.scale(1.7, 1.7);
    drawArrow(c);
    c.restore();
  }
}
