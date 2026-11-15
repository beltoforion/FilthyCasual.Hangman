// Regie: spielt die Szenen nacheinander ab.
//
// Eine Szene ist ein schlichtes Objekt (Vorlage: src/scenes/README.md):
//
//   id         eindeutiger Name, z. B. 'act2' – für Sprünge und #id in der URL
//   act        Aktnummer: body[data-act] (CSS) und Aktname aus T.acts
//   card       Titelkarte, die VOR der Szene aufgeht (siehe ui/card.js)
//   backdrop   Hintergrund-Shader [szene, ms] (siehe gfx/bg.js)
//   music      Track aus fx/audio.js; null = Stille, weglassen = unverändert
//   ink, glow  Horsts Strichfarbe und Leuchten
//   hud        false = Spielfläche aus · { meter?, secret? } = Spielfläche an (siehe ui/hud.js)
//   keyboard   true = echte Tastatur rät mit · Text = Horst lästert einmal darüber
//   idle       true = Horst nörgelt nach 20 s Untätigkeit
//   next       id der Folgeszene, null = Ende; weglassen = nächste in der Liste
//   setup(ctx) baut die Szene auf, solange die Titelkarte noch steht
//   run(ctx)   der Ablauf. Gibt er eine Szenen-id zurück, geht es dort weiter.
//
// ctx = { scope, jumped }: scope räumt Listener und Timer am Szenenende ab (core/scope.js),
// jumped ist true, wenn die Szene per URL-Sprung direkt betreten wurde; part ist dann der optionale
// Abschnitt aus der URL (#finale/army → 'army'), ab dem die Szene beginnen soll.
import { Scope } from './scope.js';
import { state } from './state.js';
import { dom } from './dom.js';
import { T } from '../i18n/index.js';
import { H } from '../actors/horst.js';
import { BG } from '../gfx/bg.js';
import { AU } from '../fx/audio.js';
import { INK } from '../gfx/palette.js';
import { resetStage } from '../gfx/stage.js';
import { hud } from '../ui/hud.js';
import { card } from '../ui/card.js';

// Gemeinsamer Rahmen jeder Szene
function enter(scene) {
  state.scene = scene; state.cut = true;
  state.act = scene.act ?? state.act;
  document.body.dataset.act = state.act;
  dom.actlabel.textContent = T.acts[state.act] || '';
  H.color = scene.ink ?? INK; H.glow = scene.glow ?? null;
  resetStage();
  if (scene.backdrop) BG.to(...scene.backdrop);
  if ('music' in scene) AU.music(scene.music);
  if (scene.hud === false) hud.hide(); else if (scene.hud) hud.show(scene.hud);
}

async function runScene(scene, jumped, part) {
  enter(scene);
  const scope = new Scope(), ctx = { scope, jumped, part: jumped ? part : undefined };
  try {
    await scene.setup?.(ctx);
    if (card.up) await card.out();
    return await scene.run(ctx);
  } finally {
    scope.dispose();
  }
}

// scenes: Hauptablauf in Reihenfolge · branches: Szenen, die nur per id erreicht werden
// jump: { to: Index oder id, part, card } – nach der ersten Szene direkt dorthin (zum Testen)
export async function play(scenes, { branches = [], jump = null } = {}) {
  const byId = new Map([...scenes, ...branches].map(s => [s.id, s]));
  const find = ref => typeof ref === 'number' ? scenes[ref] : byId.get(ref);
  const following = s => 'next' in s ? (s.next && byId.get(s.next)) : scenes[scenes.indexOf(s) + 1];

  let scene = scenes[0], jumped = false;
  while (scene) {
    const result = await runScene(scene, jumped, jump?.part);
    let next = typeof result === 'string' ? byId.get(result) : following(scene);
    jumped = false;
    if (jump && scene === scenes[0]) {
      const target = find(jump.to);
      if (target && target !== next && target !== scenes[0]) { next = target; jumped = true; }
    }
    const intro = jumped ? jump.card : next?.card;
    if (intro) await card.in(intro);
    scene = next;
  }
}
