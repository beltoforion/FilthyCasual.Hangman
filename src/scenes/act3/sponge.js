// Der Tafelschwamm des Spielers: Mauszeiger bzw. Finger wischt Kreide weg – bis Horst ihn einkassiert.
import { T } from '../../i18n/index.js';
import { AU } from '../../fx/audio.js';
import { rand } from '../../core/util.js';
import { state } from '../../core/state.js';
import { mouse, input } from '../../core/input.js';
import { spawn } from '../../gfx/stage.js';
import { drawSponge } from '../../gfx/items.js';
import { CHALK } from '../../gfx/palette.js';
import { quip } from '../../ui/voice.js';

export class Sponge {
  constructor(board) {
    this.board = board;
    this.own = true;   // der Spieler hat ihn
    this.show = false; // ohne Spieler sichtbar (während Horst ihn wegnimmt)
    this.x = 0; this.y = 0; this.rot = 0;
    this.used = false;
  }

  // Auf Touch-Geräten sitzt der Schwamm über dem Finger, damit man ihn sieht
  get lift() { return input.touch ? 34 : 0; }

  // Dem Spieler aus der Hand nehmen: bleibt dort liegen, wo er war
  drop() { Object.assign(this, { own: false, show: true, x: mouse.x, y: mouse.y - this.lift, rot: .08 }); }

  // Pro Bild: wischen und zeichnen
  frame(c) {
    if (!this.own) { if (this.show) drawSponge(c, this.x, this.y, this.rot); return; }
    if (mouse.down) {
      const n = this.board.wipe(mouse.x, mouse.y, 30);
      if (n) {
        state.wiped += n; if (Math.random() < .3) AU.wipe();
        for (let i = 0; i < 2; i++) spawn({ x: mouse.x + rand(-18, 18), y: mouse.y + rand(-10, 10), vx: rand(-30, 30), vy: rand(-60, 0), life: .6, color: CHALK, size: rand(2, 4) });
        if (!this.used) { this.used = true; quip(T.act3.spongeHey); }
      }
    }
    if (input.touch && !mouse.down) return;
    drawSponge(c, mouse.x, mouse.y - this.lift, mouse.down ? -.12 : .08);
  }
}
