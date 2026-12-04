// Der nasse Tafelschwamm des Spielers: Mauszeiger bzw. Finger wischt Kreide weg – bis Horst ihn einkassiert.
import { T } from '../../i18n/index.js';
import { AU } from '../../fx/audio.js';
import { rand, lerp } from '../../core/util.js';
import { VW, VH } from '../../core/view.js';
import { state } from '../../core/state.js';
import { mouse, input } from '../../core/input.js';
import { H } from '../../actors/horst.js';
import { spawn } from '../../gfx/stage.js';
import { drawSponge, SPONGE } from '../../gfx/items.js';
import { CHALK } from '../../gfx/palette.js';
import { quip } from '../../ui/voice.js';

// Liegt der Schwamm auf Horst? Schmaler Streifen um seine Körperachse, damit Wischen am Galgen nebenan nicht zählt.
const onHorst = (x, y) => !H.hidden && Math.abs(x - H.x) < 22 * H.s + 14 && y > H.y - 96 * H.s - 10 && y < H.y + 6;

const REACH = 42;        // Wischradius, passend zur Größe des Schwamms
const WATER = '#bfe6ff';
const WET = '#04241a'; // nasse Tafel: dunkler und satter als die trockene, aber nicht schwarz

// Abdruck des aufgedrückten Schwamms mit weichem Rand: mehrere ineinanderliegende Flächen, außen dünn, innen deckend
function makeBrush() {
  const w = SPONGE.w * .96, h = SPONGE.h * .92, cv = document.createElement('canvas');
  cv.width = Math.ceil(w + 34); cv.height = Math.ceil(h + 40);
  const g = cv.getContext('2d');
  g.translate(cv.width / 2, cv.height / 2); g.rotate(-.12);
  g.fillStyle = WET;
  for (let i = 0; i < 6; i++) {
    const d = 5 - i * 2.4;
    g.globalAlpha = i === 5 ? 1 : .24;
    g.beginPath();
    if (g.roundRect) g.roundRect(-w / 2 - d, -h / 2 - d, w + d * 2, h + d * 2, 11); else g.rect(-w / 2 - d, -h / 2 - d, w + d * 2, h + d * 2);
    g.fill();
  }
  return cv;
}

// Die nasse Spur auf der Tafel: eine Kette von Abdrücken (spots), alle paar Pixel einer. Jeder trocknet in seinem
// eigenen Tempo und schrumpft dabei – so wird die Spur von den Rändern her schmaler, reißt in Flecken auf und ist
// nach gut zwei Sekunden weg. Aus manchen Abdrücken läuft ein Rinnsal die Tafel hinab.
// Gezeichnet wird deckend auf eine eigene Fläche (Weltkoordinaten) und die dann halb durchsichtig auf die Tafel:
// So dunkeln überlappende Abdrücke nicht nach.
const DRY = 2.4, STEP = 5;
class Trail {
  constructor() {
    this.cv = document.createElement('canvas'); this.g = this.cv.getContext('2d');
    this.brush = makeBrush(); this.spots = []; this.tip = null;
  }

  spot(x, y) {
    this.tip = { x, y, t: 0, life: DRY * rand(.5, 1), size: rand(.82, 1.04), ox: rand(-3, 3), oy: rand(-3, 3),
      run: Math.random() < .07 ? rand(18, 62) : 0, rx: rand(-.4, .4) * SPONGE.w,
      glint: Math.random() < .1 ? rand(8, 20) : 0, gy: rand(-.3, .3) * SPONGE.h };
    this.spots.push(this.tip);
  }

  // Der aufgedrückte Schwamm ist jetzt bei (x, y)
  press(x, y) {
    const tip = this.tip;
    if (!tip || tip.dry) return this.spot(x, y);
    const d = Math.hypot(x - tip.x, y - tip.y), n = Math.floor(d / STEP);
    if (!n) { tip.t = 0; return; } // steht still: bleibt nass
    for (let i = 1, ax = tip.x, ay = tip.y; i <= n; i++) this.spot(lerp(ax, x, i * STEP / d), lerp(ay, y, i * STEP / d));
  }

  lift() { this.tip = null; }

  draw(c, dt) {
    const { cv, g, brush, spots } = this;
    if (!spots.length) return;
    const w = Math.ceil(VW), h = Math.ceil(VH);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } else g.clearRect(0, 0, w, h);
    g.fillStyle = WET;
    let keep = 0;
    for (const s of spots) {
      s.t += dt;
      const wet = 1 - s.t / s.life;
      if (wet <= 0) { s.dry = true; continue; }
      spots[keep++] = s;
      const k = s.size * (.3 + .7 * Math.min(1, wet * 1.7)), bw = brush.width * k, bh = brush.height * k;
      g.globalAlpha = Math.min(1, wet * 3);
      g.drawImage(brush, s.x + s.ox - bw / 2, s.y + s.oy - bh / 2, bw, bh);
      if (s.run) { // Rinnsal: läuft erst herab, wird dann dünner
        const len = s.run * Math.min(1, s.t / .7), rw = 1.2 + 2.6 * Math.min(1, wet * 1.5);
        g.fillRect(s.x + s.rx - rw / 2, s.y + SPONGE.h * .25, rw, len);
        g.beginPath(); g.arc(s.x + s.rx, s.y + SPONGE.h * .25 + len, rw * .85, 0, 7); g.fill();
      }
    }
    spots.length = keep;
    g.globalAlpha = 1;
    c.save();
    c.globalAlpha = .66; c.drawImage(cv, 0, 0);
    c.strokeStyle = '#d5f5ea'; c.lineWidth = 1.6; c.lineCap = 'round'; // Glanzlichter, solange es richtig nass ist
    for (const s of spots) {
      if (!s.glint) continue;
      c.globalAlpha = .3 * Math.max(0, Math.min(1, (1 - s.t / s.life) * 2.2 - .9));
      c.beginPath(); c.moveTo(s.x - s.glint / 2, s.y + s.gy + s.glint * .06); c.lineTo(s.x + s.glint / 2, s.y + s.gy - s.glint * .06); c.stroke();
    }
    c.restore();
  }
}

export class Sponge {
  constructor(board) {
    this.board = board;
    this.own = true;   // der Spieler hat ihn
    this.show = false; // ohne Spieler sichtbar (während Horst ihn wegnimmt)
    this.x = 0; this.y = 0; this.rot = 0;
    this.used = false;
    this.onHorst = null; // wird einmal gerufen, wenn der Spieler versucht, Horst wegzuwischen
    this.rub = 0;        // so weit wurde schon über Horst gerieben (px)
    this.last = null;    // Schwammposition im letzten Bild, solange gedrückt
    this.at = null; this.vx = 0; this.vy = 0; // Ort und Schwung, für die Tropfen
    this.water = 0;      // sammelt sich, bis der nächste Tropfen fällt
    this.pressed = false;
    this.trail = new Trail(); // wird hinter Horst gezeichnet (layers.back) – er ist ja wasserfest
  }

  // Auf Touch-Geräten sitzt der Schwamm über dem Finger, damit man ihn sieht
  get lift() { return input.touch ? 46 : 0; }

  // Dem Spieler aus der Hand nehmen: bleibt dort liegen, wo er war
  drop() { Object.assign(this, { own: false, show: true, x: mouse.x, y: mouse.y - this.lift, rot: .08 }); }

  // Reiben über Horst: Erst ein deutlicher Wisch zählt als Versuch, ein einzelner Klick oder Tipp nicht
  rubHorst() {
    const x = mouse.x, y = mouse.y - this.lift, was = this.last;
    this.last = { x, y };
    if (!this.onHorst || !was || !onHorst(x, y) || !onHorst(was.x, was.y)) return;
    this.rub += Math.hypot(x - was.x, y - was.y);
    if (Math.random() < .12) AU.wipe();
    if (this.rub > 40 * H.s) { this.onHorst(); this.onHorst = null; }
  }

  // n Tropfen von der Unterkante; sie nehmen etwas vom Schwung des Schwamms mit
  drip(x, y, n = 1) {
    for (let i = 0; i < n; i++) spawn({ x: x + rand(-.42, .42) * SPONGE.w, y: y + SPONGE.h * .5, vx: this.vx * .3 + rand(-14, 14),
      vy: Math.max(0, this.vy * .3) + rand(0, 40), life: rand(.7, 1.05), color: WATER, size: rand(4, 6.5), drop: true });
  }

  // Der Schwamm ist nass: Er tropft ständig, in Bewegung stärker
  wet(x, y, dt) {
    const was = this.at;
    this.at = { x, y };
    if (was) { this.vx = (x - was.x) / dt; this.vy = (y - was.y) / dt; }
    this.water += dt * (1.6 + Math.min(Math.hypot(this.vx, this.vy) / 130, 10));
    for (; this.water >= 1; this.water--) this.drip(x, y);
  }

  // Pro Bild: wischen, tropfen und zeichnen
  frame(c, dt) {
    if (!this.own) { if (this.show) { this.wet(this.x, this.y, dt); drawSponge(c, this.x, this.y, this.rot); } return; }
    const x = mouse.x, y = mouse.y - this.lift;
    if (mouse.down) this.trail.press(x, y); else this.trail.lift();
    if (mouse.down && !this.pressed) this.drip(x, y, 4); // aufgedrückt: ein Schwall
    this.pressed = mouse.down;
    if (mouse.down) {
      const n = this.board.wipe(mouse.x, mouse.y, REACH);
      if (n) {
        state.wiped += n; if (Math.random() < .3) AU.wipe();
        for (let i = 0; i < 2; i++) spawn({ x: mouse.x + rand(-26, 26), y: mouse.y + rand(-14, 14), vx: rand(-30, 30), vy: rand(-60, 0), life: .6, color: CHALK, size: rand(2, 4) });
        if (!this.used) { this.used = true; quip(T.act3.spongeHey); }
        this.last = null;
      } else this.rubHorst();
    } else this.last = null;
    if (input.touch && !mouse.down) { this.at = null; return; }
    this.wet(x, y, dt);
    drawSponge(c, x, y, mouse.down ? -.12 : .08);
  }
}
