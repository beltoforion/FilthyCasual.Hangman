// Bausteine, die mehrere Szenen teilen.
import { Sketch } from '../gfx/sketch.js';
import { GALLOWS, DU, PART, SHOULDER } from '../gfx/shapes.js';
import { CHALK } from '../gfx/palette.js';
import { FX } from '../fx/choke.js';
import { VW, VH, SC } from '../core/view.js';

export const gallows = (x, y, s, o) => new Sketch(GALLOWS, { x, y, s, ...o });

// Horsts Kreidebild von dir am Galgen
export const portrait = (x, y, s) => new Sketch(DU, { x, y, s, color: CHALK });

// Lässt die Arme der Figur im Takt der Spielerhände (FX) fuchteln. Ergebnis gehört in layers.back.
export function armsFollowPlayer(du) {
  const l = du.parts[PART.armL], r = du.parts[PART.armR];
  l.piv = r.piv = SHOULDER;
  return () => { l.a = FX.swing(0); r.a = FX.swing(1); };
}

// Wo Horst steht, wenn das Finale beginnt (Akt IV läuft dorthin über)
export const finaleSpot = () => ({ x: VW * .3, y: VH * .66, s: SC * .0021 });
