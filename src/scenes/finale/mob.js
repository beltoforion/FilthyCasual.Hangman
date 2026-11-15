// Die Armee der Unfertigen: alle Galgenmännchen, die je gemalt wurden – in jedem Stadium der Unfertigkeit.
import { TAU, lerp, clamp, rand, pick, shuffle, tween, ease } from '../../core/util.js';
import { mouse } from '../../core/input.js';
import { VW, VH } from '../../core/view.js';
import { AU } from '../../fx/audio.js';
import { H } from '../../actors/horst.js';
import { skLine } from '../../gfx/sketch.js';
import { drawFace, gaze } from '../../gfx/face.js';
import { INK } from '../../gfx/palette.js';
import { cam, burst } from '../../gfx/stage.js';

export const HEAL_GOLD = '#e0a008'; // nachgewachsene Teile
// Reihen von hinten nach vorn: [Größe relativ zu Horst, Höhe über dem Boden]
const ROWS = [[.44, 128], [.55, 92], [.68, 54], [.82, 14]];
const PARTS = 6; // Kopf, Körper, 2 Arme, 2 Beine

// n: wie viele Teile damals gemalt wurden · a: Tiefe (0 hinten … 1 vorn)
// p: wie weit sie jetzt gemalt sind · fix: wie weit die fehlenden Teile nachgewachsen sind · arm: Arm heben
const member = (x, y, s, n, a) => ({ x, y, s, n, a, seed: rand(0, 99), ph: rand(0, TAU), p: 0, fix: 0, arm: 0, brow: .8 });
const blankEye = ink => (c, x, y, u) => { c.fillStyle = '#fff'; c.arc(x, y, 2.4 * u, 0, TAU); c.fill(); c.fillStyle = ink; };

export class Mob {
  constructor({ s, gy, cx }) {
    Object.assign(this, { s, gy, cx });
    this.menace = 0;  // Drohung 0…1: rotes Blatt, schwarze Figuren, leere Augen
    this.chorus = false;
    this.joy = 0; this.cheer = 0; this.glow = 0; // Happy End: Lächeln, Jubeln, warmes Licht
    this.list = [];
    ROWS.forEach(([k, up], r) => {
      const ms = s * k, gap = 46 * ms, cnt = Math.ceil(VW / gap) + 1;
      for (let i = 0; i < cnt; i++) {
        const x = (i + (r % 2) * .5 - .25 + rand(-.18, .18)) * gap;
        if (r === ROWS.length - 1 && Math.abs(x - cx) < 120 * s) continue; // vorn bleibt Platz für Horst und den Einarmigen
        this.list.push(member(x, gy - up * s + rand(-3, 3) * ms, ms, pick([1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]), .5 + r * .13));
      }
    });
    this.one = member(cx + 85 * s, gy - 14 * s, s * .82, 3, .95); // der mit dem einen Arm
    this.list.push(this.one);
  }

  // Erst kratzt es dreimal einzeln, dann steht plötzlich das ganze Blatt voll
  appear() {
    const crowd = shuffle(this.list.filter(m => m !== this.one));
    crowd.unshift(this.one);
    crowd.forEach((m, i) => setTimeout(() => {
      if (i < 3) AU.scratch(350);
      tween(m, { p: 1 }, i < 3 ? 400 : 500, ease.lin);
    }, i < 3 ? i * 560 : 1750 + Math.random() * 1200));
    setTimeout(() => AU.scratch(1500), 1750);
  }

  // Hauen hilft nicht: Wer getroffen wird, zerbröselt, malt sich neu – und bringt jemanden mit
  hit(x, y) {
    let best = null, bd = 1e9;
    for (const m of this.list) {
      if (m.p < 1) continue;
      const d = Math.hypot(x - m.x, y - (m.y - 50 * m.s));
      if (d < 44 * m.s + 12 && d / m.s < bd) { bd = d / m.s; best = m; }
    }
    if (!best) return false;
    AU.thud(); cam.shake = 10; burst(best.x, best.y - 55 * best.s, INK, 16, 260);
    best.p = 0;
    const born = [best];
    if (this.list.length < 260) {
      const nb = member(best.x + pick([-1, 1]) * rand(20, 30) * best.s, best.y + rand(-4, 4) * best.s, best.s, pick([2, 3, 4, 5, 6]), best.a);
      this.list.splice(this.list.indexOf(best), 0, nb); born.push(nb);
    }
    setTimeout(() => { AU.scratch(600); for (const m of born) tween(m, { p: 1 }, 600, ease.lin); }, 450);
    return true;
  }

  // Alle Unfertigen wachsen golden nach, vom Einarmigen aus in einer Welle. Gibt die Dauer in ms zurück.
  healAll() {
    const { one } = this;
    const rest = this.list.filter(m => m !== one && m.n < PARTS && m.p > 0)
      .sort((a, b) => Math.hypot(a.x - one.x, a.y - one.y) - Math.hypot(b.x - one.x, b.y - one.y));
    rest.forEach((m, i) => setTimeout(() => {
      tween(m, { fix: 1 }, 800, ease.lin);
      if (i % 4 === 0) AU.scratch(300);
      if (i % 9 === 0) AU.good();
    }, 200 + i * 38));
    return 200 + rest.length * 38;
  }

  // Die neun Nächststehenden scharen sich vor Horst
  gather() {
    const { cx, gy, s } = this;
    const crew = this.list.filter(m => m.p > 0).sort((a, b) => Math.hypot(a.x - cx, (a.y - gy) * 2.5) - Math.hypot(b.x - cx, (b.y - gy) * 2.5)).slice(0, 9);
    crew.forEach((m, i) => {
      this.list.splice(this.list.indexOf(m), 1); this.list.push(m); // nach vorn holen
      tween(m, { x: cx + (i - (crew.length - 1) / 2) * 15 * s + rand(-2, 2) * s, y: gy + (i % 2 ? 9 : 2) * s, s: s * .82, a: 1 }, 900);
    });
  }

  draw(c, t) {
    c.lineCap = c.lineJoin = 'round';
    // Drohung: Das Blatt läuft blutrot an, die Figuren werden schwarz, wachsen und rücken näher
    const rk = .9 * this.menace;
    const paper = `rgb(${lerp(250, 120, rk) | 0},${lerp(250, 10, rk) | 0},${lerp(250, 20, rk) | 0})`;
    if (this.menace > .01) { c.fillStyle = `rgba(120,10,20,${rk})`; c.fillRect(-VW, -VH, VW * 3, VH * 3); }
    for (const m of this.list) if (m.p > 0) this.#drawOne(c, t, m, paper);
    // Auch Horsts Kopf deckt seine Hinterleute
    if (H.head && this.list.some(m => m.p > 0)) { c.fillStyle = paper; c.beginPath(); c.arc(H.head.x, H.head.y, H.head.r, 0, TAU); c.fill(); }
  }

  #drawOne(c, t, m, paper) {
    const mn = this.menace;
    // Tiefe über die Strichfarbe (hinten blasser), nicht über Transparenz – sonst scheinen die Hinterleute durch
    const ch = (v, d) => lerp(lerp(250, v, m.a), d, mn) | 0, ink = `rgb(${ch(38, 8)},${ch(42, 4)},${ch(56, 8)})`;
    const u = m.s * (1 + .2 * mn), sd = m.seed;
    // Teil k: gemalt (k < n) oder golden nachgewachsen
    const pr = k => m.n > k ? clamp(m.p * m.n - k, 0, 1) : clamp(m.fix * (PARTS - m.n) - (k - m.n), 0, 1);
    const x = m.x + Math.sin(t * 1.1 + m.ph) * .8 * u + rand(-1, 1) * mn * .9 * u;
    const hipY = m.y + mn * 12 * m.s - 32 * u - Math.abs(Math.sin(t * 7 + m.ph)) * 7 * u * this.cheer, shY = hipY - 34 * u, hy = shY - 14 * u;
    const lw = clamp(u * 2.2, 1.6, 10);
    c.lineWidth = lw;
    const wv = this.cheer * (2.25 + .3 * Math.sin(t * 9 + m.ph)); // jubeln: Arme hoch
    const line = (k, x0, y0, a, L, seed) => {
      const q = pr(k); c.strokeStyle = k >= m.n ? HEAL_GOLD : ink;
      if (q > 0) skLine(c, x0, y0, x0 + Math.sin(a) * L * u, y0 + Math.cos(a) * L * u, seed, q, .8);
    };
    line(1, x, shY, 0, 34, sd);
    line(2, x, shY + 4 * u, -.35 - Math.max(wv, m.arm * (2.3 + Math.sin(t * 11) * .35)), 29, sd + 1);
    line(3, x, shY + 4 * u, .35 + wv, 29, sd + 2);
    line(4, x, hipY, -.22, 33, sd + 3);
    line(5, x, hipY, .22, 33, sd + 4);
    // Der Kopf deckt alles, was hinter ihm steht
    const hp = pr(0);
    c.strokeStyle = ink;
    c.beginPath(); c.arc(x, hy, 13 * u, -1.6, -1.6 + TAU * hp);
    if (hp >= 1) { c.fillStyle = paper; c.fill(); }
    c.stroke();
    if (hp < 1) return;
    // Gesicht: Alle Augen folgen dem Zeiger
    c.fillStyle = ink;
    const [lx, ly] = gaze(x, hy, mouse, u);
    drawFace(c, {
      x, y: hy, u, lw, lx, ly,
      blink: ((t + sd) % 4.1) < .12,
      brow: (m.brow + mn * 1.1) * (1 - this.joy) - .45 * this.joy,
      mouth: this.chorus ? 'talk' : this.joy > .5 ? 'grin' : 'flat', talk: t * 19 + m.ph,
      eye: mn > .45 ? blankEye(ink) : undefined,
    });
  }
}
