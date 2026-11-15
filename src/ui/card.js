// Titelkarten zwischen den Akten.
// Karte: { k: Kopfzeile, h: Titel, p: Untertitel, bg, fg?, mode?: 'wipe', from?: 'horst' }
// from: 'horst' lässt die Karte aus Horsts Gesicht aufgehen statt aus der Bildmitte.
import { AU } from '../fx/audio.js';
import { wait } from '../core/util.js';
import { holdOrSkip } from '../core/skip.js';
import { dom, el } from '../core/dom.js';
import { VW, VH, screenX, screenY } from '../core/view.js';
import { H } from '../actors/horst.js';
import { cam } from '../gfx/stage.js';

const box = dom.card;

export const card = {
  get up() { return box.classList.contains('show') && !box.classList.contains('out'); },

  async in(o) {
    box.className = o.mode || '';
    box.style.setProperty('--cbg', o.bg); box.style.setProperty('--cfg', o.fg || '#fff');
    const [ox, oy] = o.from === 'horst' ? [H.x, H.y - 60 * H.s] : [VW / 2, VH / 2];
    box.style.setProperty('--ox', screenX(ox) + 'px'); box.style.setProperty('--oy', screenY(oy) + 'px');
    box.querySelector('.k').textContent = o.k; box.querySelector('p').textContent = o.p;
    const h = box.querySelector('h1'); h.textContent = '';
    [...o.h].forEach((ch, i) => { const s = el('span', '', ch === ' ' ? ' ' : ch); s.style.animationDelay = (.55 + i * .05) + 's'; h.appendChild(s); });
    void box.offsetWidth;
    box.classList.add('show'); AU.whoosh();
    await wait(950); AU.boom(); cam.shake = 0;
  },

  async out(hold = 2100) {
    await holdOrSkip(hold);
    box.classList.add('out'); AU.whoosh();
    await wait(850); box.className = '';
  },
};
