// Werkzeug, Strichzeichnungen und Horst persönlich.
export const TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const hsh = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const ease = {
  lin: t => t,
  io: t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  back: t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
};
export function tween(o, to, ms, e = ease.io) {
  return new Promise(res => {
    const from = {}; for (const k in to) from[k] = o[k];
    const t0 = performance.now();
    const timer = setInterval(step, 16);
    function step() {
      const t = clamp((performance.now() - t0) / ms, 0, 1);
      for (const k in to) o[k] = lerp(from[k], to[k], e(t));
      if (t >= 1) { clearInterval(timer); res(); }
    }
  });
}

let boil = 0;
export const setBoil = v => { boil = v; }; // wechselt alle ~110 ms: lässt die Striche "kochen"

// Wackelige Linie; gibt den Endpunkt des gezeichneten Teils zurück.
export function skLine(c, x0, y0, x1, y1, seed, prog = 1, amp = 1.3) {
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(len / 14));
  const m = Math.max(1, Math.round(n * prog));
  let px = x0, py = y0;
  c.beginPath();
  for (let i = 0; i <= m; i++) {
    const t = Math.min(prog, i / n);
    px = lerp(x0, x1, t) + (hsh(seed + i * 3.1 + boil * 17.3) - .5) * amp * 2;
    py = lerp(y0, y1, t) + (hsh(seed + i * 7.7 + boil * 11.9) - .5) * amp * 2;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.stroke();
  return [px, py];
}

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

// Eine Zeichnung aus Teilen; jedes Teil lässt sich animiert malen und wegwischen.
export class Sketch {
  constructor(parts, o) {
    this.parts = parts.map(strokes => ({
      prog: 0, a: 0, piv: [0, 0], // a: Schwenkwinkel um piv
      strokes: strokes.map(s => { const p = resample(s, 5); return { p, er: new Uint8Array(p.length) }; }),
    }));
    Object.assign(this, { x: 0, y: 0, s: 1, rot: 0, color: '#262a38', lw: 3, alpha: 1, seed: Math.random() * 99, active: -1, jit: .45 }, o);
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
        if (pen && pi === this.active && budget <= 0) { pen.x = X; pen.y = Y; }
      }
    });
    c.restore();
  }
  erFrac(part) {
    let tot = 0, er = 0;
    for (const s of part.strokes) { tot += s.p.length; for (let i = 0; i < s.er.length; i++) er += s.er[i]; }
    return er / tot;
  }
  integrity() {
    let tot = 0, ok = 0;
    for (const p of this.parts) { const n = p.strokes.reduce((a, s) => a + s.p.length, 0); tot += n; ok += n * p.prog * (1 - this.erFrac(p)); }
    return ok / tot;
  }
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

export const GALLOWS = [
  [[[-60, 0], [60, 0]]],
  [[[-30, 0], [-30, -200]]],
  [[[-30, -200], [72, -200]], [[-30, -160], [10, -200]]],
  [[[70, -200], [70, -160]]],
];
// Horsts Porträt von dir.
export const DU = GALLOWS.concat([
  [circ(70, -147, 13)],
  [[[70, -134], [70, -98]]],
  [[[70, -128], [52, -108]]],
  [[[70, -128], [88, -108]]],
  [[[70, -98], [56, -68]]],
  [[[70, -98], [84, -68]]],
  [circ(65, -151, 1.6, 6), circ(75, -151, 1.6, 6), [[70, -150], [79, -143], [70, -143]], [[63, -140], [70, -137], [77, -141]]],
  [[[126, -150], [92, -148]], [[101, -155], [92, -148], [101, -141]],
   [[132, -160], [132, -140]], [[132, -160], [142, -156], [144, -150], [142, -144], [132, -140]],
   [[150, -160], [150, -146], [154, -140], [160, -140], [164, -146], [164, -160]]],
]);

// ---------- Horst ----------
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

export const H = {
  x: 0, y: 0, s: 2, face: 1, color: '#262a38', glow: null, alpha: 1, hidden: true, seed: 42,
  vis: { head: 1, body: 1, armL: 1, armR: 1, legL: 1, legR: 1, face: 1 },
  cur: { aL: [-.25, -.1], aR: [.25, .1], lL: [-.2, -.15], lR: [.2, .15] },
  pose: 'idle', brow: .7, mouth: 'frown', talking: false, look: null, asleep: false,
  carry: null, hold: null, reachPt: null, hang: false, lean: 0, fire: 0, rot: 0,
  moving: false, ph: 0, stun: 0, squash: 0, tx: 0, ty: 0, sp: 0, _wres: null,
  head: null, handR: null, tip: null,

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
    for (const key of ['aL', 'aR', 'lL', 'lR']) {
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
    const s = H.s, v = H.vis, lw = clamp(s * 2.2, 2.5, 10), sq = H.squash;
    const bob = H.moving ? Math.abs(Math.sin(H.ph)) * 4 * s : Math.sin(t * 2.2) * .7 * s;
    c.save();
    if (H.rot) { const py = H.y - 50 * s; c.translate(H.x, py); c.rotate(H.rot); c.translate(-H.x, -py); } // in der Luft trudeln
    if (H.hang) { const py = H.y - 95 * s; c.translate(H.x, py); c.rotate(Math.sin(t * 1.7) * .05); c.translate(-H.x, -py); }
    if (H.stun > 0) c.translate(Math.sin(t * 60) * 3, 0);
    c.globalAlpha = H.alpha; c.strokeStyle = c.fillStyle = H.color; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round';
    if (H.glow) { c.shadowColor = H.glow; c.shadowBlur = 20; }
    const hipX = H.x, hipY = H.y - 32 * s * (1 - sq * .3) - bob;
    const shX = hipX + H.lean * 8 * s, shY = hipY - 34 * s * (1 - sq * .25);
    const hx = shX + H.lean * 3 * s, hy = shY - 14 * s, sd = H.seed;
    H.head = { x: hx, y: hy, r: 13 * s };
    if (H.rot) { // gedreht: Kopfposition mitdrehen, damit Sprechblase und Verdeckung stimmen
      const py = H.y - 50 * s, dx = hx - H.x, dy = hy - py, cr = Math.cos(H.rot), sr = Math.sin(H.rot);
      H.head = { x: H.x + dx * cr - dy * sr, y: py + dx * sr + dy * cr, r: 13 * s };
    }

    const limb = (x, y, a, L, pr, seed) => {
      const kx = x + Math.sin(a[0]) * L * s, ky = y + Math.cos(a[0]) * L * s;
      const ex = kx + Math.sin(a[1]) * L * s, ey = ky + Math.cos(a[1]) * L * s;
      if (pr > 0) {
        let tip = skLine(c, x, y, kx, ky, seed, Math.min(1, pr * 2));
        if (pr > .5) tip = skLine(c, kx, ky, ex, ey, seed + 1, (pr - .5) * 2);
        if (pr < 1) H.tip = tip;
      }
      return [ex, ey];
    };
    limb(hipX, hipY, H.cur.lL, 17, v.legL, sd + 10);
    limb(hipX, hipY, H.cur.lR, 17, v.legR, sd + 20);
    if (v.body > 0) { const tip = skLine(c, shX, shY, hipX, hipY, sd + 30, v.body); if (v.body < 1) H.tip = tip; }
    limb(shX, shY + 4 * s, H.cur.aL, 15, v.armL, sd + 40);
    H.handR = limb(shX, shY + 4 * s, H.cur.aR, 15, v.armR, sd + 50);

    if (v.head > 0) {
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

    if (v.face > 0 && v.head >= 1) {
      c.lineWidth = lw * .7;
      let lx = H.face * 1.5 * s, ly = 0;
      if (H.look) { const dx = H.look.x - hx, dy = H.look.y - hy, d = Math.hypot(dx, dy) || 1; lx = dx / d * 3 * s; ly = dy / d * 2.5 * s; }
      const blink = H.asleep || H.stun > 0 || ((t + sd) % 3.7) < .12;
      for (const sg of [-1, 1]) {
        const ex = hx + sg * 4.6 * s + lx, ey = hy - 1.5 * s + ly;
        c.beginPath();
        if (blink) { c.moveTo(ex - 2 * s, ey); c.lineTo(ex + 2 * s, ey); c.stroke(); }
        else if (H.fire > 0) { // rote, funkelnde Augen: reines Rot mit Schein, darauf ein flackernder Lichtstern
          const f = H.fire, q = Math.min(1, f * 4), tw = .55 + .45 * Math.sin(t * 17 + sg * 2.1), R = (1.7 + 1.6 * f) * s;
          c.save(); c.shadowColor = '#ff0000'; c.shadowBlur = 40 * f;
          c.fillStyle = `rgb(${lerp(38, 255, q) | 0},${lerp(42, 12, q) | 0},${lerp(56, 12, q) | 0})`;
          c.arc(ex, ey, R, 0, TAU); c.fill(); c.fill(); // zweimal: kräftigerer Schein
          c.shadowColor = '#fff'; c.shadowBlur = 10 * f; c.fillStyle = `rgba(255,255,255,${f * (.5 + .5 * tw)})`;
          const gx = ex - R * .25, gy = ey - R * .25, a = R * (.55 + .75 * tw), w = R * .13; // vierzackiger Stern
          c.beginPath();
          c.moveTo(gx, gy - a); c.lineTo(gx + w, gy - w); c.lineTo(gx + a, gy); c.lineTo(gx + w, gy + w);
          c.lineTo(gx, gy + a); c.lineTo(gx - w, gy + w); c.lineTo(gx - a, gy); c.lineTo(gx - w, gy - w);
          c.closePath(); c.fill();
          c.restore();
        }
        else { c.arc(ex, ey, 1.7 * s, 0, TAU); c.fill(); }
        if (!H.asleep) {
          c.beginPath();
          c.moveTo(ex + sg * 3.6 * s, ey - 5 * s - H.brow * 2 * s);
          c.lineTo(ex - sg * 3 * s, ey - 5 * s + H.brow * 2 * s);
          c.stroke();
        }
      }
      const mx = hx + lx * .6, my = hy + 6.5 * s + ly * .5;
      c.beginPath();
      if (H.talking) { c.ellipse(mx, my, 2.6 * s, (.6 + 2.4 * (.5 + .5 * Math.sin(t * 19))) * s, 0, 0, TAU); c.fill(); }
      else if (H.mouth === 'grin') { c.arc(mx, my - 2 * s, 3.6 * s, .15 * Math.PI, .85 * Math.PI); c.stroke(); }
      else if (H.mouth === 'o') { c.arc(mx, my, 1.9 * s, 0, TAU); c.stroke(); }
      else if (H.mouth === 'flat' || H.asleep) { c.moveTo(mx - 3 * s, my); c.lineTo(mx + 3 * s, my); c.stroke(); }
      else { c.arc(mx, my + 3.2 * s, 3.4 * s, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); }
    }

    c.shadowBlur = 0;
    if (H.carry) {
      const w = 15 * s, tx = hx - w / 2, ty = hy - 13 * s - w - 6 * s + Math.sin(t * 9) * 2;
      c.fillStyle = '#fff'; c.lineWidth = lw * .8; c.strokeStyle = '#262a38';
      c.beginPath(); c.rect(tx, ty, w, w); c.fill(); c.stroke();
      c.fillStyle = '#e8334f'; c.font = `${12 * s}px 'Caveat Brush','Comic Sans MS',cursive`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(H.carry, hx, ty + w / 2 + s);
    }
    if (H.hold && H.handR) {
      const [px, py] = H.handR;
      c.save(); c.translate(px, py);
      if (H.hold === 'pen') {
        // Beim Zeichnen zeigt die Spitze immer zur Zeichnung, der Radierer von ihr weg
        if (H.reachPt) c.rotate(Math.atan2(H.reachPt.y - py, H.reachPt.x - px) - Math.PI / 2);
        else c.rotate(-.7);
        drawPencil(c, 9 * s);
      }
      else if (H.hold === 'chalk') { c.rotate(-.5); c.fillStyle = '#fff'; c.fillRect(-1.5 * s, -6 * s, 3 * s, 7 * s); }
      else { c.fillStyle = H.color; c.font = `${17 * s}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✂', 6 * s, -4 * s); }
      c.restore();
    }
    c.restore();
  },
};

// Bleistift, Spitze im Ursprung, Schaft nach oben.
export function drawPencil(c, u) {
  c.lineWidth = Math.max(1.5, u * .12); c.strokeStyle = '#262a38'; c.lineJoin = 'round';
  c.fillStyle = '#f2d9a8'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-u * .28, -u * .7); c.lineTo(u * .28, -u * .7); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#262a38'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-u * .1, -u * .25); c.lineTo(u * .1, -u * .25); c.fill();
  c.fillStyle = '#ffc928'; c.beginPath(); c.rect(-u * .28, -u * 3.2, u * .56, u * 2.5); c.fill(); c.stroke();
  c.fillStyle = '#ef6a84'; c.beginPath(); c.rect(-u * .28, -u * 3.6, u * .56, u * .4); c.fill(); c.stroke();
}
