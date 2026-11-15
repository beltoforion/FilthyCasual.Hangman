// Horst persönlich: Zustand, Laufen, Posen und Zeichnung.
import { TAU, lerp, clamp, hsh } from '../core/util.js';
import { skLine, boil } from '../gfx/sketch.js';
import { drawFace, gaze } from '../gfx/face.js';
import { drawPencil } from '../gfx/items.js';
import { INK, RED } from '../gfx/palette.js';

// Gelenkwinkel [oben, unten] für Arme (aL/aR) und Beine (lL/lR); fehlende Glieder nehmen idle
export const POSES = {
  idle:  { aL: [-.25, -.1], aR: [.25, .1], lL: [-.2, -.15], lR: [.2, .15] },
  angry: { aL: [-.95, .6], aR: [.95, -.6] },
  point: { aL: [-.95, .6], aR: [1.5, 1.62] },
  up:    { aL: [-2.6, -2.95], aR: [2.6, 2.95] },
  carry: { aL: [-2.3, -3.0], aR: [2.3, 3.0] },
  shrug: { aL: [-.8, -2.0], aR: [.8, 2.0] },
  cross: { aL: [-.5, 1.4], aR: [.5, -1.4] },
  cover: { aL: [-2.2, 2.6], aR: [2.2, -2.6] },
};
const LIMBS = ['aL', 'aR', 'lL', 'lR'];

// Was bei jedem Szenenwechsel zurückgesetzt wird
const RESET = { carry: null, hold: null, reachPt: null, hang: false, look: null, asleep: false, pose: 'idle', brow: .7, mouth: 'frown', alpha: 1, fire: 0, rot: 0 };

export const H = {
  // Ort und Aussehen
  x: 0, y: 0, s: 2, face: 1, color: INK, glow: null, alpha: 1, hidden: true, seed: 42,
  vis: { head: 1, body: 1, armL: 1, armR: 1, legL: 1, legR: 1, face: 1 }, // wie weit jedes Teil gemalt ist
  cur: { aL: [-.25, -.1], aR: [.25, .1], lL: [-.2, -.15], lR: [.2, .15] },
  // Mimik und Haltung
  pose: 'idle', brow: .7, mouth: 'frown', talking: false, look: null, asleep: false, fire: 0,
  carry: null,   // getragener Buchstabe
  hold: null,    // 'pen' | 'chalk' | 'scissors'
  reachPt: null, // Punkt, nach dem der rechte Arm greift
  hang: false, lean: 0, rot: 0, stun: 0, squash: 0,
  // Laufen
  moving: false, ph: 0, tx: 0, ty: 0, sp: 0, _wres: null,
  // Beim Zeichnen ermittelt
  head: null, handR: null, tip: null,

  reset() { Object.assign(H, RESET); H.stopWalk(); },
  setVis(v) { for (const k in H.vis) H.vis[k] = v; },
  showAll() { H.setVis(1); },
  hitTest(x, y) { return !H.hidden && Math.hypot(x - H.x, y - (H.y - 48 * H.s)) < 46 * H.s + 18; },

  // Läuft mit sp px/s nach (x, y); löst true aus, wenn er ankommt, false bei Abbruch
  walkTo(x, y, sp) {
    return new Promise(res => { if (H._wres) H._wres(false); H.tx = x; H.ty = y; H.sp = sp; H._wres = res; });
  },
  stopWalk() { if (H._wres) { const r = H._wres; H._wres = null; H.moving = false; r(false); } },

  update(dt) {
    if (H.stun > 0) H.stun -= dt;
    H.squash = Math.max(0, H.squash - dt * 3);
    if (H._wres && H.stun <= 0) {
      const dx = H.tx - H.x, dy = H.ty - H.y, d = Math.hypot(dx, dy), step = H.sp * dt;
      if (d <= step) { H.x = H.tx; H.y = H.ty; const r = H._wres; H._wres = null; H.moving = false; r(true); }
      else {
        H.x += dx / d * step; H.y += dy / d * step; H.moving = true;
        if (Math.abs(dx) > 2) H.face = dx > 0 ? 1 : -1;
        H.ph += dt * H.sp * .035;
      }
    } else H.moving = false;

    const tg = POSES[H.pose] || POSES.idle, k = 1 - Math.exp(-dt * 14);
    for (const key of LIMBS) {
      let a = tg[key] || POSES.idle[key];
      if (H.moving) {
        const ph = H.ph + (key[1] === 'R' ? Math.PI : 0);
        if (key[0] === 'l') { const a1 = Math.sin(ph) * .7; a = [a1, a1 - H.face * Math.max(0, Math.cos(ph)) * .8]; }
        else if (H.pose === 'idle' || H.pose === 'angry') { const a1 = -Math.sin(ph) * .6; a = [a1, a1 + H.face * .5]; }
      }
      if (key === 'aR' && H.reachPt) {
        const an = Math.atan2(H.reachPt.x - H.x, H.reachPt.y - (H.y - 62 * H.s));
        a = [an, an];
      }
      H.cur[key][0] = lerp(H.cur[key][0], a[0], k);
      H.cur[key][1] = lerp(H.cur[key][1], a[1], k);
    }
    H.lean = lerp(H.lean, H.moving ? H.face * .5 : 0, k);
  },

  draw(c, t) {
    if (H.hidden) return;
    H.tip = null;
    const s = H.s, lw = clamp(s * 2.2, 2.5, 10), sq = H.squash;
    const bob = H.moving ? Math.abs(Math.sin(H.ph)) * 4 * s : Math.sin(t * 2.2) * .7 * s;
    c.save();
    if (H.rot) rotateAbout(c, H.x, H.y - 50 * s, H.rot);                    // in der Luft trudeln
    if (H.hang) rotateAbout(c, H.x, H.y - 95 * s, Math.sin(t * 1.7) * .05); // am Seil baumeln
    if (H.stun > 0) c.translate(Math.sin(t * 60) * 3, 0);
    c.globalAlpha = H.alpha; c.strokeStyle = c.fillStyle = H.color; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round';
    if (H.glow) { c.shadowColor = H.glow; c.shadowBlur = 20; }

    const hipX = H.x, hipY = H.y - 32 * s * (1 - sq * .3) - bob;
    const shX = hipX + H.lean * 8 * s, shY = hipY - 34 * s * (1 - sq * .25);
    const hx = shX + H.lean * 3 * s, hy = shY - 14 * s;
    H.head = { x: hx, y: hy, r: 13 * s };
    if (H.rot) { // gedreht: Kopfposition mitdrehen, damit Sprechblase und Verdeckung stimmen
      const py = H.y - 50 * s, dx = hx - H.x, dy = hy - py, cr = Math.cos(H.rot), sr = Math.sin(H.rot);
      H.head = { x: H.x + dx * cr - dy * sr, y: py + dx * sr + dy * cr, r: 13 * s };
    }

    drawBody(c, hipX, hipY, shX, shY);
    drawHead(c, t, hx, hy);
    if (H.vis.face > 0 && H.vis.head >= 1) {
      const [lx, ly] = H.look ? gaze(hx, hy, H.look, s) : [H.face * 1.5 * s, 0];
      drawFace(c, {
        x: hx, y: hy, u: s, lw, lx, ly,
        blink: H.asleep || H.stun > 0 || ((t + H.seed) % 3.7) < .12,
        brow: H.asleep ? null : H.brow,
        mouth: H.talking ? 'talk' : H.asleep ? 'flat' : H.mouth, talk: t * 19,
        eye: H.fire > 0 ? fireEye(H.fire, t) : undefined,
      });
    }
    c.shadowBlur = 0;
    if (H.carry) drawCarry(c, t, hx, hy, lw);
    if (H.hold && H.handR) drawHeld(c);
    c.restore();
  },
};

function rotateAbout(c, x, y, a) { c.translate(x, y); c.rotate(a); c.translate(-x, -y); }

// Ein Glied aus zwei Segmenten, gemalt bis zum Anteil pr; merkt sich die Stiftspitze, solange es unfertig ist
function limb(c, x, y, a, L, pr, seed) {
  const s = H.s;
  const kx = x + Math.sin(a[0]) * L * s, ky = y + Math.cos(a[0]) * L * s;
  const ex = kx + Math.sin(a[1]) * L * s, ey = ky + Math.cos(a[1]) * L * s;
  if (pr > 0) {
    let tip = skLine(c, x, y, kx, ky, seed, Math.min(1, pr * 2));
    if (pr > .5) tip = skLine(c, kx, ky, ex, ey, seed + 1, (pr - .5) * 2);
    if (pr < 1) H.tip = tip;
  }
  return [ex, ey];
}

function drawBody(c, hipX, hipY, shX, shY) {
  const s = H.s, v = H.vis, sd = H.seed;
  limb(c, hipX, hipY, H.cur.lL, 17, v.legL, sd + 10);
  limb(c, hipX, hipY, H.cur.lR, 17, v.legR, sd + 20);
  if (v.body > 0) { const tip = skLine(c, shX, shY, hipX, hipY, sd + 30, v.body); if (v.body < 1) H.tip = tip; }
  limb(c, shX, shY + 4 * s, H.cur.aL, 15, v.armL, sd + 40);
  H.handR = limb(c, shX, shY + 4 * s, H.cur.aR, 15, v.armR, sd + 50);
}

function drawHead(c, t, hx, hy) {
  const s = H.s, v = H.vis, sd = H.seed;
  if (v.head <= 0) return;
  const n = 22, m = Math.max(1, Math.round(n * v.head));
  let X = 0, Y = 0;
  c.beginPath();
  for (let i = 0; i <= m; i++) {
    const a = -1.6 + i / n * TAU, j = (hsh(sd + i * 2.3 + boil * 13) - .5) * 1.2;
    X = hx + Math.cos(a) * (13 * s + j); Y = hy + Math.sin(a) * (13 * s + j);
    i ? c.lineTo(X, Y) : c.moveTo(X, Y);
  }
  c.stroke();
  if (v.head < 1) H.tip = [X, Y];
  else for (let i = -1; i <= 1; i++) // drei Haare, sein ganzer Stolz
    skLine(c, hx + i * 3.2 * s, hy - 12.6 * s, hx + i * 5.5 * s + Math.sin(t * 3 + i) * s, hy - 18.5 * s, sd + 70 + i, 1, .8);
}

// Rote, funkelnde Augen: reines Rot mit Schein, darauf ein flackernder vierzackiger Lichtstern
const fireEye = (f, t) => (c, ex, ey, s, sg) => {
  const q = Math.min(1, f * 4), tw = .55 + .45 * Math.sin(t * 17 + sg * 2.1), R = (1.7 + 1.6 * f) * s;
  c.save(); c.shadowColor = '#ff0000'; c.shadowBlur = 40 * f;
  c.fillStyle = `rgb(${lerp(38, 255, q) | 0},${lerp(42, 12, q) | 0},${lerp(56, 12, q) | 0})`;
  c.arc(ex, ey, R, 0, TAU); c.fill(); c.fill(); // zweimal: kräftigerer Schein
  c.shadowColor = '#fff'; c.shadowBlur = 10 * f; c.fillStyle = `rgba(255,255,255,${f * (.5 + .5 * tw)})`;
  const gx = ex - R * .25, gy = ey - R * .25, a = R * (.55 + .75 * tw), w = R * .13;
  c.beginPath();
  c.moveTo(gx, gy - a); c.lineTo(gx + w, gy - w); c.lineTo(gx + a, gy); c.lineTo(gx + w, gy + w);
  c.lineTo(gx, gy + a); c.lineTo(gx - w, gy + w); c.lineTo(gx - a, gy); c.lineTo(gx - w, gy - w);
  c.closePath(); c.fill();
  c.restore();
};

// Geklauter Buchstabe als Kärtchen über dem Kopf
function drawCarry(c, t, hx, hy, lw) {
  const s = H.s, w = 15 * s, tx = hx - w / 2, ty = hy - 13 * s - w - 6 * s + Math.sin(t * 9) * 2;
  c.fillStyle = '#fff'; c.lineWidth = lw * .8; c.strokeStyle = INK;
  c.beginPath(); c.rect(tx, ty, w, w); c.fill(); c.stroke();
  c.fillStyle = RED; c.font = `${12 * s}px 'Caveat Brush','Comic Sans MS',cursive`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(H.carry, hx, ty + w / 2 + s);
}

// Was Horst in der rechten Hand hält
function drawHeld(c) {
  const s = H.s, [px, py] = H.handR, u = 10 * s, P = H.reachPt;
  c.save(); c.translate(px, py);
  if (H.hold === 'pen' && P && Math.hypot(P.x - px, P.y - py) < 3.3 * u) {
    // Beim Zeichnen sitzt die Spitze auf der Linie, der Schaft liegt in der Hand
    c.translate(P.x - px, P.y - py); c.rotate(Math.atan2(px - P.x, P.y - py));
    drawPencil(c, u);
  } else if (H.hold === 'pen') {
    // Gegriffen am Schaft; zeigt Horst auf etwas, zeigt die Spitze dorthin
    c.rotate(P ? Math.atan2(px - P.x, P.y - py) : -.7); c.translate(0, 1.9 * u);
    drawPencil(c, u);
  } else if (H.hold === 'chalk') {
    c.rotate(-.5); c.fillStyle = '#fff'; c.fillRect(-1.5 * s, -6 * s, 3 * s, 7 * s);
  } else {
    c.fillStyle = H.color; c.font = `${17 * s}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✂', 6 * s, -4 * s);
  }
  c.restore();
}
