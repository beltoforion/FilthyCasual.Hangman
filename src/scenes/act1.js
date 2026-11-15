// AKT I – Ein ganz normales Hangman. Bis der Kopf aufwacht.
import { T } from '../i18n/index.js';
import { AU } from '../fx/audio.js';
import { pick, wait, tween, ease } from '../core/util.js';
import { state } from '../core/state.js';
import { input } from '../core/input.js';
import { VW, VH, SC } from '../core/view.js';
import { H } from '../actors/horst.js';
import { cam, pen, addProp, burst, drawPart, topple } from '../gfx/stage.js';
import { INK, GOLD } from '../gfx/palette.js';
import { PART } from '../gfx/shapes.js';
import { hud } from '../ui/hud.js';
import { say, sys, sysSay } from '../ui/voice.js';
import { gallows } from './common.js';

// Horst-Teile mit Kratzgeräusch malen
const scribble = (to, ms) => { AU.scratch(ms); return tween(H.vis, to, ms, ease.lin); };

export default {
  id: 'act1', act: 1,
  backdrop: [0, 1400], music: 'a1', hud: {}, keyboard: true,

  async run() {
    H.hidden = true; state.cut = false;
    const g = SC * .42 / 200, gx = VW / 2 - 20 * g, gy = VH * .56;
    const k = { g, gx, gy, gal: addProp(gallows(gx, gy, g)) };
    hud.setWord(pick(T.act1.words));
    sys(T.act1.intro);
    const { wrong, early } = await guessRound(k.gal);
    state.cut = true;
    if (early) {
      await sysSay(T.act1.early);
      for (let i = wrong; i < 4; i++) await drawPart(k.gal, i, 280);
    } else await sysSay(T.act1.fifth);
    for (const step of [wakeUp, growBody, fall, stealPen, confront, kickGallows]) await step(k);
  },
};

// Normales Raten: Jeder Fehler malt ein Galgenteil. Endet beim fünften Fehler – oder wenn es zu gut läuft.
function guessRound(gal) {
  let wrong = 0, busy = false;
  return new Promise(res => {
    input.onGuess = async l => {
      if (busy) return;
      const r = hud.guess(l);
      if (!r) return;
      if (r === 'bad') {
        wrong++; state.wrong++;
        if (wrong >= 5) { input.onGuess = null; return res({ wrong, early: false }); }
        busy = true; await drawPart(gal, wrong - 1, 650); busy = false;
        sys(T.act1.wrong[wrong - 1]);
      } else if (hud.missing() <= 2) { input.onGuess = null; res({ wrong, early: true }); }
    };
  });
}

// Der Kopf. Und damit das Problem.
async function wakeUp({ g, gx, gy }) {
  Object.assign(H, { x: gx + 70 * g, y: gy - 67 * g, s: g, hidden: false, hang: true, asleep: true });
  H.setVis(0);
  pen.on = true;
  await scribble({ head: 1 }, 800);
  pen.on = false;
  await sysSay(T.act1.headDone, { hold: 500 });
  AU.music(null);
  await wait(600); H.vis.face = 1; await wait(900);
  H.asleep = false; H.brow = -.4; H.mouth = 'o'; AU.blip();
  await wait(500);
  await say(state.visits > 1 ? T.act1.wakeAgain : T.act1.wake);
  H.look = { x: H.x, y: -9999 };
  await say(T.act1.rope);
  H.look = { x: H.x, y: 9999 };
  await say(T.act1.nothing);
  H.look = null; H.brow = 1; H.mouth = 'frown'; cam.shake = 12; AU.thud();
  await say(T.act1.gallows);
}

// Das System malt stur weiter – und gibt dem Verurteilten Arme
async function growBody() {
  await sysSay(T.act1.sysSpeaks);
  pen.on = true;
  await scribble({ body: 1 }, 600);
  await say(T.act1.hey, { hold: 900 });
  AU.scratch(700);
  await tween(H.vis, { armL: 1 }, 350, ease.lin);
  await tween(H.vis, { armR: 1 }, 350, ease.lin);
  pen.on = false; H.pose = 'shrug';
  await say(T.act1.arms);
}

// Mit Armen reißt er das Seil ab und plumpst herunter
async function fall({ g, gy, gal }) {
  H.pose = 'up'; await wait(550);
  AU.snap(); await tween(gal.parts[PART.rope], { prog: 0 }, 250);
  H.hang = false;
  await tween(H, { y: gy + 32 * g }, 420, ease.in);
  AU.thud(); cam.shake = 16; burst(H.x, gy, INK, 16, 200); H.pose = 'idle'; H.squash = 1;
  await say(T.act1.ouch);
}

// Er schnappt sich den Bleistift und malt sich selbst Beine
async function stealPen({ g, gx, gy }) {
  await sysSay(T.act1.sysLeave);
  pen.x = gx + 70 * g; pen.y = gy - 200 * g; pen.on = true;
  await tween(pen, { x: H.x + 40 * g, y: gy - 30 * g }, 900);
  H.reachPt = pen; await wait(350);
  pen.on = false; H.reachPt = null; H.hold = 'pen'; AU.steal();
  await say(T.act1.gimme, { hold: 800 });
  await Promise.all([scribble({ legL: 1, legR: 1 }, 800), tween(H, { y: gy }, 800)]);
  H.pose = 'angry';
  await sysSay(T.act1.sysPen, { hold: 700 });
}

// Nahaufnahme: Horst spricht direkt mit dir
async function confront({ g }) {
  await tween(cam, { x: H.x, y: H.y - 62 * g, z: 2.3 }, 900);
  H.look = { x: H.x, y: H.y - 60 * g }; // direkt in die Kamera
  H.pose = 'point';
  await say(T.act1.you(input.touch));
  const d = new Date();
  await say(T.act1.time(d.getHours(), d.getMinutes()));
  H.pose = 'angry';
  await say(T.act1.name);
  H.pose = 'cross'; H.hold = null; AU.snap(); burst(H.x + 12 * g, H.y - 50 * g, GOLD, 18, 240);
  await sysSay(T.act1.sysPen2, { hold: 800 });
  await say(T.act1.neck);
  await tween(cam, { x: VW / 2, y: VH / 2, z: 1 }, 700);
}

async function kickGallows({ g, gx, gy, gal }) {
  H.look = null; H.face = -1; H.pose = 'idle';
  await H.walkTo(gx + 30 * g, gy, 300);
  topple(gal, -1);
  await wait(900);
  H.face = 1; H.pose = 'angry';
  await say(T.act1.rules);
}
