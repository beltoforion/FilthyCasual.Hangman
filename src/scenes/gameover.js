// GAME OVER – der falsche Ausgang: zurück an den Galgen, diesmal endgültig. Kein Abspann.
import { T } from '../i18n/index.js';
import { AU } from '../fx/audio.js';
import { FX } from '../fx/choke.js';
import { wait } from '../core/util.js';
import { dom, restart } from '../core/dom.js';
import { VW, VH, SC } from '../core/view.js';
import { H } from '../actors/horst.js';
import { cam, layers, addProp } from '../gfx/stage.js';
import { horst } from '../ui/voice.js';
import { portrait, armsFollowPlayer } from './common.js';

export default {
  id: 'gameover', act: 5, next: null,
  backdrop: [2, 350], music: 'over', hud: false,

  async run() {
    H.hidden = true; horst.hide();
    cam.shake = 34; AU.boom(); AU.snap();
    const g = SC * .5 / 200;
    const du = addProp(portrait(VW / 2 - 30 * g, VH * .74, g));
    du.parts.forEach(p => { p.prog = 1; });
    layers.back = armsFollowPlayer(du); // die Arme fuchteln im Takt der Spielerhände, wie in Akt III
    FX.start(); FX.dread = 1; FX.noose = true; FX.arms = [true, true];
    await wait(2600);
    dom.over.innerHTML = `<h2>${T.over.title}</h2><p>${T.over.sub}</p><button>${T.over.again}</button>`;
    dom.over.hidden = false; AU.thud();
    dom.over.querySelector('button').onclick = restart;
  },
};
