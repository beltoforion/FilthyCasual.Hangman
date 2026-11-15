// FINALE – Dein Preis, die Armee der Unfertigen und zwei Ausgänge.
// Drei Phasen in einer Szene, weil Bühne und Armee durchgehend stehen bleiben.
import { H } from '../../actors/horst.js';
import { finaleSpot } from '../common.js';
import { prize } from './prize.js';
import { meetArmy } from './army.js';
import { happyEnd } from './happyEnd.js';

export default {
  id: 'finale', act: 5,
  backdrop: [4, 2200], hud: false,

  setup({ jumped }) {
    // Normalerweise bringt Akt IV Horst hierher; beim direkten Sprung stellen wir ihn selbst hin
    if (jumped) { H.showAll(); Object.assign(H, finaleSpot(), { hidden: false }); }
  },

  async run(ctx) {
    if (ctx.part !== 'army') await prize(ctx); // #finale/army überspringt den Preis
    const { mob, choice, menace } = await meetArmy(ctx);
    if (choice === 'over') return 'gameover';
    await happyEnd(mob, menace);
  },
};
