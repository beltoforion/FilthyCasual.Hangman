// Bühne: Zeichenfläche, Kamera, Requisiten, Ebenen, Partikel und die Bildschleife.
//
// Zeichenreihenfolge pro Bild:  props → layers.back → Horst → Partikel → layers.front → Bleistift → tickers
// props und layers gehören der laufenden Szene und werden bei jedem Szenenwechsel geleert (resetStage).
import { BG } from './bg.js';
import { FX } from '../fx/choke.js';
import { AU } from '../fx/audio.js';
import { H } from '../actors/horst.js';
import { setBoil } from './sketch.js';
import { drawPencil } from './items.js';
import { INK } from './palette.js';
import { dom } from '../core/dom.js';
import { state } from '../core/state.js';
import { mouse, input } from '../core/input.js';
import { VW, VH, RW, RH, VK, DPR, measure, fitWorld } from '../core/view.js';
import { TAU, rand, clamp, tween, ease } from '../core/util.js';

const c = dom.stage.getContext('2d');

export const cam = { x: VW / 2, y: VH / 2, z: 1, shake: 0 };
// Der Bleistift des Systems. kind 'pencil' wird gezeichnet; bei 'chalk' hält Horst die Kreide selbst.
export const pen = { x: 0, y: 0, on: false, kind: 'pencil' };
export const props = [];                         // Objekte mit draw(c, pen), z. B. Sketch
export const layers = { back: null, front: null }; // (c, t, dt) => void – hinter bzw. vor Horst
const bits = [];                                 // Partikel
const tickers = [];                              // dauerhafte Aufgaben nach jedem Bild (z. B. Sprechblase platzieren)

export const addTicker = fn => { tickers.push(fn); };
export function addProp(p) { props.push(p); return p; }
export function centerCam() { cam.x = VW / 2; cam.y = VH / 2; cam.z = 1; }

// Ein Partikel: { x, y, vx, vy, life, max?, color, size }
export function spawn(b) { bits.push({ max: b.life, ...b }); }
export function burst(x, y, color, n = 14, sp = 260) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(.3, 1) * sp;
    spawn({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: rand(.4, .9), max: .9, color, size: rand(2, 6) });
  }
}

// Neue Szene: leere Bühne, Welt passgenau aufs Fenster, Horst in Grundhaltung
export function resetStage() {
  props.length = 0; bits.length = 0; layers.back = layers.front = null; input.clear();
  fitWorld(); centerCam();
  pen.on = false; pen.kind = 'pencil';
  H.reset();
}

// Teil i einer Skizze mit dem Bleistift malen
export async function drawPart(sk, i, ms = 700) {
  const p = sk.parts[i];
  p.strokes.forEach(s => s.er.fill(0));
  p.prog = .001; sk.active = i; pen.on = true; AU.scratch(ms);
  await tween(p, { prog: 1 }, ms, ease.lin);
  pen.on = false; sk.active = -1;
}

// Skizze umkippen lassen (dir −1 nach links, 1 nach rechts), mit Aufprall
export function topple(sk, dir) {
  return tween(sk, { rot: dir * 1.52 }, 500, ease.in).then(() => {
    AU.boom(); cam.shake = 25; burst(sk.x + dir * 115 * sk.s, sk.y, INK, 30, 380);
  });
}

function resize() {
  measure();
  if (state.act < 1) { fitWorld(); centerCam(); }
  dom.stage.width = RW * DPR; dom.stage.height = RH * DPR;
  BG.resize();
}

function drawBits(dt) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i]; b.life -= dt;
    if (b.life <= 0) { bits.splice(i, 1); continue; }
    b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    c.globalAlpha = clamp(b.life / b.max * 1.5, 0, 1); c.fillStyle = b.color;
    if (b.drop) { c.beginPath(); c.ellipse(b.x, b.y, b.size * .5, b.size * .5 + Math.min(Math.abs(b.vy) * .012, b.size), 0, 0, TAU); c.fill(); } // Wassertropfen
    else c.fillRect(b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
  }
  c.globalAlpha = 1;
}

let last = 0;
function drawFrame(now) {
  const t = now / 1000, dt = Math.min(.05, t - last || .016); last = t;
  setBoil(Math.floor(now / 110));
  mouse.sp *= .9;
  H.update(dt);
  FX.update(dt, t);
  BG.render(t);
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.clearRect(0, 0, RW, RH);
  cam.shake *= .88;
  c.translate(RW / 2 + rand(-1, 1) * cam.shake, RH / 2 + rand(-1, 1) * cam.shake);
  c.scale(cam.z * VK, cam.z * VK); c.translate(-cam.x, -cam.y);
  for (const p of props) p.draw(c, pen);
  layers.back?.(c, t, dt);
  H.draw(c, t);
  if (pen.on && H.tip && pen.kind === 'pencil') { pen.x = H.tip[0]; pen.y = H.tip[1]; }
  drawBits(dt);
  layers.front?.(c, t, dt);
  if (pen.on && pen.kind === 'pencil') { c.save(); c.translate(pen.x, pen.y); c.rotate(.6 + Math.sin(t * 30) * .06); drawPencil(c, 22); c.restore(); }
  for (const fn of tickers) fn();
}
function frame(now) {
  try { drawFrame(now); } finally { requestAnimationFrame(frame); } // ein Fehler darf die Schleife nicht anhalten
}

export function initStage() {
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}
