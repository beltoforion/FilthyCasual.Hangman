// Horst bemerkt, was du außerhalb des Spiels tust: Fenster ziehen, Rechtsklick, Tab wechseln, nichts tun …
import { T } from '../i18n/index.js';
import { pick } from '../core/util.js';
import { state } from '../core/state.js';
import { input, letterOf } from '../core/input.js';
import { H } from '../actors/horst.js';
import { quip } from './voice.js';

const done = new Set();

// Einmaliger Spruch – aber nie mitten in einer Zwischensequenz oder ohne Horst im Bild
export function gag(id, text) {
  if (done.has(id) || state.cut || H.hidden) return;
  done.add(id);
  quip(text);
}

export function initGags() {
  addEventListener('resize', () => { if (!input.touch) gag('resize', T.gag.resize); });
  addEventListener('contextmenu', e => { e.preventDefault(); gag('ctx', T.gag.ctx); });
  document.addEventListener('visibilitychange', () => {
    if (state.act < 1) return;
    if (document.hidden) document.title = state.army ? T.tabArmy : pick(T.tabAway);
    else { document.title = T.title; gag('tab', T.gag.tab); }
  });
  // Echte Tastatur in Szenen, die sie nicht wollen (scene.keyboard ist dann ein Spruch)
  addEventListener('keydown', e => {
    const kb = state.scene?.keyboard;
    if (typeof kb === 'string' && letterOf(e)) gag('kb:' + state.scene.id, kb);
  });
  // Leerlauf: Szenen mit idle: true lassen Horst nach 20 s Untätigkeit nörgeln
  setInterval(() => {
    if (!state.cut && state.scene?.idle && performance.now() - input.lastActive > 20000) {
      input.lastActive = performance.now();
      quip(pick(T.idle));
    }
  }, 2000);
}
