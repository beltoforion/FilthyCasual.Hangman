// Körperreaktionen des Spielers im Rollentausch:
// weiche Knie, sobald der Galgen wächst – Atemnot, sobald der Kopf in der Schlinge steckt.
import { AU } from './audio.js';
import { clamp, lerp, rand } from '../core/util.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1;
const root = document.documentElement.style;
let el = null, vig = null, hands = null, hc = null, spots = [];

// Ein Blutfleck: unregelmäßiger Klecks mit dunklem Rand, Glanzlichtern, Spritzern und Läufern.
function splat(r) {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = r * 5, h = r * 6.4, cx = w / 2, cy = r * 2.3;
  const cv = document.createElement('canvas'); cv.className = 'spot';
  cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
  const c = cv.getContext('2d'); c.scale(dpr, dpr); c.lineCap = c.lineJoin = 'round';

  // Umriss: weiche Lappen plus ein paar ausgerissene Zacken
  const N = 44, lobes = [rand(2, 4) | 0, rand(5, 8) | 0], ph = [rand(0, 7), rand(0, 7)], rad = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2;
    rad.push(r * (.8 + .13 * Math.sin(a * lobes[0] + ph[0]) + .08 * Math.sin(a * lobes[1] + ph[1]) + rand(-.04, .04)));
  }
  for (let k = rand(3, 7) | 0; k > 0; k--) { const i = rand(0, N) | 0, len = rand(.25, .75) * r; rad[i] += len; rad[(i + 1) % N] += len * .35; rad[(i + N - 1) % N] += len * .35; }
  const blob = (sc, ox = 0, oy = 0) => {
    const P = rad.map((q, i) => { const a = i / N * Math.PI * 2; return [cx + ox + Math.cos(a) * q * sc, cy + oy + Math.sin(a) * q * sc]; });
    c.beginPath();
    P.forEach((p, i) => { const n = P[(i + 1) % N], mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2; i ? c.quadraticCurveTo(p[0], p[1], mx, my) : c.moveTo(mx, my); });
    c.closePath();
  };

  // Läufer nach unten, mit Tropfen am Ende
  const drips = [];
  for (let k = rand(1, 4) | 0; k > 0; k--) drips.push({ x: cx + rand(-.55, .55) * r, len: rand(.7, 2.6) * r, w: rand(.05, .11) * r });
  c.fillStyle = '#6d000c';
  for (const d of drips) {
    const y0 = cy + r * .45, y1 = y0 + d.len;
    c.beginPath(); c.moveTo(d.x - d.w * 1.5, y0);
    c.bezierCurveTo(d.x - d.w, y0 + d.len * .3, d.x - d.w * .7, y1 - d.w * 3, d.x - d.w * 1.25, y1);
    c.arc(d.x, y1, d.w * 1.25, Math.PI, 0, true);
    c.bezierCurveTo(d.x + d.w * .7, y1 - d.w * 3, d.x + d.w, y0 + d.len * .3, d.x + d.w * 1.5, y0);
    c.fill();
  }

  // Spritzer rundherum: längliche Tropfen, die vom Zentrum wegzeigen, teils mit Schweif
  for (let k = rand(10, 20) | 0; k > 0; k--) {
    const a = rand(0, Math.PI * 2), dist = rand(1.05, 2.25) * r, len = rand(.04, .16) * r * (dist / r), wd = len * rand(.3, .6);
    const x = cx + Math.cos(a) * dist, y = cy + Math.sin(a) * dist;
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = Math.random() < .5 ? '#7d0010' : '#5e000b';
    c.beginPath(); c.ellipse(0, 0, len, wd, 0, 0, Math.PI * 2); c.fill();
    if (Math.random() < .45) { c.beginPath(); c.moveTo(-len * .6, -wd * .6); c.lineTo(-len * rand(2.5, 5), 0); c.lineTo(-len * .6, wd * .6); c.fill(); }
    c.restore();
  }
  // Feiner Sprühnebel
  c.fillStyle = '#6a000c';
  for (let k = 0; k < 46; k++) { const a = rand(0, Math.PI * 2), dist = rand(.95, 2.45) * r; c.beginPath(); c.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, rand(.5, 2.1), 0, Math.PI * 2); c.fill(); }

  // Hauptklecks: außen dunkel geronnen, innen satt
  const g = c.createRadialGradient(cx - r * .15, cy - r * .2, r * .05, cx, cy, r * 1.25);
  g.addColorStop(0, '#b30016'); g.addColorStop(.45, '#8c0011'); g.addColorStop(.8, '#63000b'); g.addColorStop(1, '#430007');
  blob(1); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(40,0,5,.75)'; c.lineWidth = Math.max(1.2, r * .035); c.stroke();
  // dunklere Pfützen im Inneren
  c.save(); blob(1); c.clip();
  c.fillStyle = 'rgba(52,0,7,.38)'; blob(.62, rand(-.2, .2) * r, rand(0, .3) * r); c.fill();
  c.fillStyle = 'rgba(30,0,4,.3)'; blob(.3, rand(-.3, .3) * r, rand(-.1, .35) * r); c.fill();
  // Glanz: nasse Lichtkante oben links
  c.strokeStyle = 'rgba(255,170,170,.28)'; c.lineWidth = r * .06;
  c.beginPath(); c.arc(cx, cy, r * .58, Math.PI * 1.08, Math.PI * 1.45); c.stroke();
  c.fillStyle = 'rgba(255,225,225,.42)';
  c.beginPath(); c.ellipse(cx - r * .36, cy - r * .4, r * .1, r * .05, -.7, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(cx - r * .16, cy - r * .55, r * .028, 0, Math.PI * 2); c.fill();
  c.restore();
  // Glanzlicht auf den Läufern
  c.strokeStyle = 'rgba(255,190,190,.3)'; c.lineWidth = 1.2;
  for (const d of drips) { const y1 = cy + r * .45 + d.len; c.beginPath(); c.moveTo(d.x - d.w * .35, y1 - d.len * .5); c.lineTo(d.x - d.w * .35, y1 - d.w); c.stroke(); }
  return cv;
}

function build() {
  el = document.createElement('div'); el.id = 'choke';
  vig = document.createElement('div'); vig.className = 'vig'; el.appendChild(vig);
  hands = document.createElement('canvas'); hands.className = 'hands'; hc = hands.getContext('2d'); el.appendChild(hands);
  // Blutflecken: bevorzugt am Rand, damit das Wort lesbar bleibt
  for (let i = 0; i < 14; i++) {
    const s = splat(rand(16, 58));
    let x = rand(4, 96), y = rand(4, 80);
    if (Math.random() < .75) { if (Math.random() < .5) x = Math.random() < .5 ? rand(2, 17) : rand(83, 98); else y = Math.random() < .5 ? rand(2, 15) : rand(70, 84); }
    s.style.left = x + '%'; s.style.top = y + '%';
    el.appendChild(s); spots.push(s);
  }
  document.body.appendChild(el);
}

// Die Hände des Spielers: schlagen von unten ins Bild und greifen ins Leere.
function drawHands(t, ch, raise) { // t: aufintegrierte Phase, raise: [links, rechts]
  const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
  if (hands.width !== Math.round(W * dpr) || hands.height !== Math.round(H * dpr)) { hands.width = Math.round(W * dpr); hands.height = Math.round(H * dpr); }
  const c = hc; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  const U = Math.min(H, W * 1.6) * .042;
  const weak = clamp((ch - .82) / .18, 0, 1);              // kurz vor Schluss erlahmen die Arme
  c.lineCap = c.lineJoin = 'round';
  for (const side of [-1, 1]) {
    const up = raise[side < 0 ? 0 : 1] * (1 - .3 * weak);
    if (up < .01) continue;
    const ph = side < 0 ? 0 : 2.4, amp = .3 + 1.15 * ch;
    const ex = W / 2 + side * W * .3, ey = H + U * 5;      // Ellbogen, außerhalb des Bildes
    const wx = W / 2 + side * W * (.2 + .09 * Math.sin(t * .53 + ph)) + Math.sin(t * 1.31 + ph * 2) * U * 2.4 * amp
      + (Math.random() - .5) * U * .25 * ch;
    const wy = H * (1.08 - up * (.5 + .15 * Math.sin(t * .71 + ph * 1.7))) + Math.cos(t * 1.9 + ph) * U * 1.6 * amp;
    const a = Math.atan2(wy - ey, wx - ex) + Math.sin(t * 1.13 + ph) * .4 - side * .12;
    const ca = Math.cos(a), sa = Math.sin(a), P = (x, y) => [wx + x * ca - y * sa, wy + x * sa + y * ca];
    // Striche: [von, bis, Breite] – erst dunkel und breiter (Kontur), dann hautfarben
    const L = [[[ex, ey], [wx, wy], U * 2.5], [P(0, 0), P(U * 1.9, 0), U * 3.1]];
    const joints = [];
    for (let i = 0; i < 4; i++) {
      const open = .5 + .5 * Math.sin(t * 1.7 + ph + i * .5), th = (i - 1.5) * side * (.1 + .17 * open);
      const b = P(U * 2.5, (i - 1.5) * side * U * .82), l1 = U * (i === 1 ? 1.75 : i === 3 ? 1.25 : 1.55), l2 = l1 * .85;
      const a1 = a + th, a2 = a1 - side * (1 - open) * 1.15;
      const m = [b[0] + Math.cos(a1) * l1, b[1] + Math.sin(a1) * l1], e = [m[0] + Math.cos(a2) * l2, m[1] + Math.sin(a2) * l2];
      L.push([b, m, U * .8], [m, e, U * .72]); joints.push([m, a1], [b, a1]);
    }
    { // Daumen, zur Bildmitte hin
      const open = .5 + .5 * Math.sin(t * 1.4 + ph + 2), b = P(U * .7, -side * U * 1.35);
      const a1 = a - side * (1.05 - .35 * open), a2 = a1 + side * (.25 + (1 - open) * .7);
      const m = [b[0] + Math.cos(a1) * U * 1.3, b[1] + Math.sin(a1) * U * 1.3], e = [m[0] + Math.cos(a2) * U * 1.05, m[1] + Math.sin(a2) * U * 1.05];
      L.push([b, m, U * .95], [m, e, U * .82]); joints.push([m, a1]);
    }
    const pass = (col, grow) => { c.strokeStyle = col; for (const [p, q, w] of L) { c.lineWidth = w + grow; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); } };
    pass('#17110d', U * .34); pass('#e7bf9f', 0);
    // Schattierung an der Außenkante des Unterarms und Knöchelfalten
    c.strokeStyle = 'rgba(150,95,70,.5)'; c.lineWidth = U * .5;
    const nx = -Math.sin(Math.atan2(wy - ey, wx - ex)) * U * .8 * side, ny = Math.cos(Math.atan2(wy - ey, wx - ex)) * U * .8 * side;
    c.beginPath(); c.moveTo(ex + nx, ey + ny); c.lineTo(wx + nx, wy + ny); c.stroke();
    c.strokeStyle = 'rgba(95,55,40,.6)'; c.lineWidth = Math.max(1.2, U * .09);
    for (const [p, ang] of joints) { c.beginPath(); c.arc(p[0], p[1], U * .27, ang + Math.PI / 2 - .9, ang + Math.PI / 2 + .9); c.stroke(); }
  }
}

export const FX = {
  dread: 0,      // Ziel 0…1: wie viel Galgen steht schon
  noose: false,  // Kopf steckt in der Schlinge
  choke: 0,      // 0…1: Atemnot, steigt in der Schlinge, fällt außerhalb
  active: false,
  _d: 0, _dip: 0, _beat: 0, _dub: -1, _pulse: 0, _breath: 0, _was: false, _shown: 0, _raise: [0, 0], _hp: 0, _blood: 0,
  arms: [false, false], // hat die Figur am Galgen schon einen linken/rechten Arm?
  get handsUp() { return Math.max(this._raise[0], this._raise[1]) > .5; },

  // Schwenkwinkel für den Arm der Galgenfigur, im Takt der Spielerhände (i: 0 links, 1 rechts)
  swing(i) {
    const r = this._raise[i];
    return r < .01 ? 0 : (i ? -1 : 1) * r * (1.35 + .8 * Math.sin(this._hp * 1.9 + (i ? 2.4 : 0)) + .12 * Math.sin(this._hp * 5.3 + i));
  },
  start() { if (!el) build(); this.active = true; document.body.classList.add('fx'); },
  stop() { this.dread = 0; this.noose = false; this.active = false; this.arms = [false, false]; },
  // Die Knie geben kurz nach
  buckle(k = 1) { this._dip = Math.max(this._dip, k); AU.heart(.35, 0); },

  update(dt, t) {
    if (!el || (!this.active && this._d < .004 && this.choke < .004 && this._dip < .01 && this._raise[0] < .01 && this._raise[1] < .01)) {
      if (el && document.body.classList.contains('fx') && !this.active) this.clear();
      return;
    }
    this._d = lerp(this._d, this.dread, 1 - Math.exp(-dt * 1.5));
    this.choke = clamp(this.choke + (this.noose ? dt / 15 : -dt / 2.2), 0, 1);
    const d = this._d, ch = this.choke;

    // Aufatmen, wenn die Schlinge sich löst
    if (this._was && !this.noose && ch > .2) { AU.relief(); this._breath = 1.6; }
    this._was = this.noose;

    // Herzschlag: schneller mit Angst und Atemnot
    if (d > .06 || ch > .02) {
      this._beat += dt * (62 + 46 * d + 74 * ch) / 60;
      if (this._beat >= 1) {
        this._beat -= 1; this._pulse = 1;
        AU.heart(.14 + .2 * d + .3 * ch, .24 - .08 * ch);
        if (ch > .15 && navigator.vibrate) { try { navigator.vibrate([18, 70, 18]); } catch (e) {} }
      }
    }
    this._pulse = Math.max(0, this._pulse - dt * 3.2);

    // Ringen um Luft: Züge werden kürzer und hektischer
    if (ch > .06 && this.noose) {
      this._breath -= dt;
      if (this._breath <= 0) { this._breath = lerp(2.3, .8, ch) * rand(.85, 1.15); AU.gasp(ch); this._pulse = Math.max(this._pulse, .6); }
    }

    // Weiche Knie: Zittern, Schwanken, gelegentliches Einknicken
    if (this.active && Math.random() < d * dt * .28) this.buckle(rand(.35, .7));
    this._dip = Math.max(0, this._dip - dt * 2.4);
    const A = d * (1 + ch * .8) * calm, dip = this._dip * this._dip * calm;
    const kx = (Math.sin(t * 9.7) * 1.6 + Math.sin(t * 23.3) * 1.1 + Math.sin(t * 2.1) * 3) * A;
    const ky = (Math.sin(t * 11.9) * 1.3 + Math.sin(t * 27.1) * .9) * A + dip * 26;
    const kr = (Math.sin(t * 1.7) * .5 + Math.sin(t * 8.3) * .18) * A - dip * .6;
    root.setProperty('--kx', kx.toFixed(2) + 'px'); root.setProperty('--ky', ky.toFixed(2) + 'px');
    root.setProperty('--kr', kr.toFixed(3) + 'deg'); root.setProperty('--ks', (1 + .035 * Math.min(1, A + dip)).toFixed(4));

    // Sicht: unscharf, Tunnelblick, rot
    const p = this._pulse;
    root.setProperty('--blur', ((ch * 6 + ch * p * 3) * (calm < 1 ? .5 : 1)).toFixed(2) + 'px');
    root.setProperty('--uiblur', (ch * 1.3 + ch * p * .9).toFixed(2) + 'px');
    root.setProperty('--tun', (ch * (.82 + .18 * p)).toFixed(3));
    vig.style.opacity = clamp(ch * 1.6, 0, 1).toFixed(3);
    // Hände: kommen hoch, sobald die Luft knapp wird, und fallen beim Aufatmen herunter
    // Erst wenn Horst der Figur Arme gemalt hat, hat der Spieler welche zum Fuchteln.
    for (const i of [0, 1]) {
      const on = this.noose && this.arms[i];
      this._raise[i] = lerp(this._raise[i], on ? clamp(ch * 4, 0, 1) : 0, 1 - Math.exp(-dt * (on ? 1.6 : 5)));
    }
    // Tempo: anfangs zögerlich, mit der Atemnot immer panischer, am Ende erlahmend.
    // Als Phase aufintegriert, damit Tempowechsel keine Sprünge erzeugen.
    const weak = clamp((ch - .82) / .18, 0, 1);
    this._hp += dt * (1.3 + 9 * ch * ch) * (1 - .45 * weak) * (calm < 1 ? .5 : 1);
    drawHands(this._hp, ch, this._raise);
    // Blut kommt erst, wenn die Figur beide Arme hat. Dann holt es Fleck für Fleck zur Atemnot auf;
    // lässt die Atemnot nach, geht es mit ihr zurück.
    this._blood = Math.min(ch, this._blood + (this.arms[0] && this.arms[1] ? dt * .09 : 0));
    const n = Math.round(this._blood * spots.length);
    if (n !== this._shown) { spots.forEach((s, i) => s.classList.toggle('on', i < n)); this._shown = n; }
  },

  clear() {
    document.body.classList.remove('fx'); vig.style.opacity = 0; this._shown = 0; this._blood = 0; this._raise = [0, 0];
    hc.setTransform(1, 0, 0, 1, 0, 0); hc.clearRect(0, 0, hands.width, hands.height);
    spots.forEach(s => s.classList.remove('on'));
    for (const k of ['--kx', '--ky', '--kr', '--ks', '--blur', '--uiblur', '--tun']) root.removeProperty(k);
  },
};
