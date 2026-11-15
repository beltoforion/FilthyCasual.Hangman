// Eingabe: Zeiger, Tastatur, Überspringen. Szenen hängen sich über input.on… ein;
// die Regie setzt diese Haken bei jedem Szenenwechsel zurück.
import { lerp } from './util.js';
import { worldX, worldY } from './view.js';
import { skip } from './skip.js';
import { state } from './state.js';
import { H } from '../actors/horst.js';

// Zeiger in Weltkoordinaten; sp = geglättete Geschwindigkeit in px/s
export const mouse = { x: innerWidth / 2, y: innerHeight / 2, sp: 0, down: false, t: 0 };

export const input = {
  touch: matchMedia('(pointer:coarse)').matches, // Finger statt Maus (ändert sich mit der letzten Eingabe)
  lastActive: performance.now(),
  onGuess: null, // (Buchstabe) – Bildschirmtastatur, in Szenen mit keyboard: true auch die echte
  onHit: null,   // () – Klick auf Horst
  onPick: null,  // (x, y) → true, wenn der Klick damit verbraucht ist
  clear() { this.onGuess = this.onHit = this.onPick = null; },
};

// Buchstabe A–Z aus einem Tastendruck, sonst null
export function letterOf(e) {
  if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return null;
  const l = e.key.toUpperCase();
  return /^[A-Z]$/.test(l) ? l : null;
}

export function initInput() {
  addEventListener('pointermove', e => {
    const now = performance.now(), dt = Math.max(1, now - mouse.t);
    const mx = worldX(e.clientX), my = worldY(e.clientY);
    const sp = Math.hypot(mx - mouse.x, my - mouse.y) / dt * 1000;
    mouse.sp = lerp(mouse.sp, sp, .4); mouse.x = mx; mouse.y = my; mouse.t = now; input.lastActive = now;
  });
  addEventListener('pointerdown', e => {
    input.touch = e.pointerType === 'touch';
    mouse.down = true; mouse.x = worldX(e.clientX); mouse.y = worldY(e.clientY); input.lastActive = performance.now();
    skip.fire();
    if (input.onPick && input.onPick(mouse.x, mouse.y)) return;
    if (input.onHit && H.hitTest(mouse.x, mouse.y)) input.onHit();
  });
  addEventListener('pointerup', () => { mouse.down = false; });
  addEventListener('pointercancel', () => { mouse.down = false; });
  addEventListener('keydown', e => {
    input.lastActive = performance.now();
    if (e.target.tagName === 'INPUT') return;
    if (e.key === ' ' || e.key === 'Enter') {
      if (skip.armed) { e.preventDefault(); skip.fire(); }
      return;
    }
    const l = letterOf(e);
    if (l && state.scene?.keyboard === true) input.onGuess?.(l);
  });
}
