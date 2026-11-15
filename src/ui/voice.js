// Stimmen: Horsts Sprechblase und die grüne SYSTEM-Zeile.
//
//   await say(text)     Horst spricht, blockierend (Klick/Leertaste spult vor)
//   quip(text)          Horst spricht nebenbei, das Spiel läuft weiter
//   await sysSay(text)  / sys(text)  dasselbe für das System
import { AU } from '../fx/audio.js';
import { skip, holdOrSkip } from '../core/skip.js';
import { wait, clamp } from '../core/util.js';
import { dom } from '../core/dom.js';
import { RW, RH, VK } from '../core/view.js';
import { H } from '../actors/horst.js';
import { cam, addTicker } from '../gfx/stage.js';

// Tippt text Zeichen für Zeichen in el. Ein neuer Text im selben Element bricht den alten ab (→ false).
async function typeInto(el, text, voice, blocking) {
  const my = el._tok = (el._tok || 0) + 1;
  let fast = false;
  if (blocking) skip.arm(() => { fast = true; });
  for (let i = 0; i < text.length; i++) {
    if (el._tok !== my) return false;
    el.textContent = text.slice(0, i + 1);
    if (!fast) {
      if (i % 2 === 0 && text[i] !== ' ') AU.voice(voice);
      await wait('.?!…'.includes(text[i]) ? 150 : text[i] === ',' ? 90 : 24);
    }
  }
  if (blocking) skip.disarm();
  return el._tok === my;
}

// Mindest-Lesezeit eines Textes, gerechnet ab Beginn des Tippens
const readMs = line => 700 + line.length * 45;

// Ein Sprechkanal. holdMs/holdPerChar: Standzeit nach say, quipMs: Standzeit nach quip (+40 ms pro Zeichen)
// Ein neuer Text verdrängt den alten erst, wenn der lange genug lesbar war; bis dahin wartet er
// (bei quip wartet nur der neueste, ältere wartende fallen weg).
function channel(box, text, { voice, holdMs, holdPerChar, quipMs, onStart = () => {}, onTyped = () => {} }) {
  const show = () => { box.classList.add('on'); onStart(); };
  const hide = () => box.classList.remove('on');
  let readyAt = 0;      // ab hier darf der aktuelle Text verdrängt werden
  let queued = null;    // wartender quip { line, o }
  let flushing = false;
  const begin = line => { readyAt = performance.now() + readMs(line); };
  const untilReadable = async () => { let d; while ((d = readyAt - performance.now()) > 0) await wait(d); };
  const dropQueued = () => { const q = queued; queued = null; q?.o.onEnd?.(); };

  function showQuip(line, { dur, onEnd } = {}) {
    show(); begin(line);
    typeInto(text, line, voice, false).then(ok => {
      if (!ok) return onEnd?.();
      onTyped();
      const tok = text._tok;
      setTimeout(() => { onEnd?.(); if (text._tok === tok) hide(); }, dur ?? quipMs + line.length * 40);
    });
  }

  return {
    get on() { return box.classList.contains('on'); },
    hide() { queued = null; readyAt = 0; hide(); },
    async say(line, { hold } = {}) {
      dropQueued();
      await untilReadable();
      dropQueued();
      show(); begin(line);
      const t0 = performance.now();
      await typeInto(text, line, voice, true);
      onTyped();
      const total = hold ?? holdMs + line.length * holdPerChar;
      await holdOrSkip(total, readMs(line) - (performance.now() - t0));
      hide();
    },
    // onEnd wird gerufen, wenn der Text wieder verschwindet oder von einem neuen verdrängt wurde
    quip(line, o = {}) {
      if (performance.now() >= readyAt && !queued) return showQuip(line, o);
      dropQueued(); queued = { line, o };
      if (flushing) return;
      flushing = true;
      (async () => {
        while (queued) {
          await untilReadable();
          const q = queued; queued = null;
          if (q) showQuip(q.line, q.o);
        }
        flushing = false;
      })();
    },
    // Laufenden Text abbrechen und sofort schließen
    cancel() { queued = null; readyAt = 0; text._tok = (text._tok || 0) + 1; hide(); onTyped(); },
  };
}

export const horst = channel(dom.bubble, dom.bubbleText, {
  voice: 'h', holdMs: 950, holdPerChar: 44, quipMs: 1500,
  onStart: () => { H.talking = true; }, onTyped: () => { H.talking = false; },
});
export const system = channel(dom.sys, dom.sys, { voice: 's', holdMs: 900, holdPerChar: 40, quipMs: 3500 });

export const say = (text, o) => horst.say(text, o);
export const quip = (text, o) => horst.quip(text, o);
export const sys = (text, o) => system.quip(text, o);
export const sysSay = (text, o) => system.say(text, o);
export async function sayAll(lines) { for (const l of lines) await say(l); }

// Sprechblase über Horsts Kopf halten (oder darunter, wenn oben kein Platz ist)
addTicker(() => {
  const hd = H.head, bub = dom.bubble;
  if (!horst.on || !hd) return;
  const z = cam.z * VK, sx = (hd.x - cam.x) * z + RW / 2, sy = (hd.y - cam.y) * z + RH / 2, r = hd.r * z;
  const bw = bub.offsetWidth, bh = bub.offsetHeight;
  const x = clamp(sx - bw / 2, 10, Math.max(10, RW - bw - 10));
  let y = sy - r - bh - 30 - (H.carry ? 22 * H.s * z : 0), below = false;
  if (y < 8) { y = Math.max(8, Math.min(RH - bh - 8, sy + r + 26)); below = true; }
  bub.style.transform = `translate(${x}px,${y}px)`;
  bub.classList.toggle('below', below);
  bub.style.setProperty('--tx', clamp(sx - x, 24, bw - 24) + 'px');
});
