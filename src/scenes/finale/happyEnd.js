// Finale, Teil 3 – Happy End: Horst repariert seine Leute, alle werden ganz, und er wird hochgeworfen.
import { T } from '../../i18n/index.js';
import { AU } from '../../fx/audio.js';
import { TAU, rand, pick, wait, tween, ease } from '../../core/util.js';
import { VW, VH } from '../../core/view.js';
import { H } from '../../actors/horst.js';
import { cam, layers, burst } from '../../gfx/stage.js';
import { RED, GOLD, PINK } from '../../gfx/palette.js';
import { say, horst } from '../../ui/voice.js';
import { HEAL_GOLD } from './mob.js';

const A = T.finale.army;
const PARTY = [RED, GOLD, '#4a8f6c', '#3b82d6', PINK];

// n Konfettiwolken im Abstand von ms über der Menge, jede beepEvery-te mit Ton
function confetti(mob, n, ms, beepEvery) {
  for (let i = 0; i < n; i++) setTimeout(() => {
    burst(rand(.08, .92) * VW, mob.gy - rand(60, 190) * mob.s, pick(PARTY), 18, 300);
    if (i % beepEvery === 0) AU.good();
  }, i * ms);
}

// Warmes Licht von oben mit aufsteigenden Funken
function goldenGlow(mob) {
  const motes = Array.from({ length: 70 }, () => ({ x: rand(0, VW), y: rand(0, VH), r: rand(1.5, 4), ph: rand(0, TAU), v: rand(8, 26) }));
  return (c, t, dt) => {
    if (mob.glow < .01) return;
    const gr = c.createRadialGradient(VW / 2, VH * .25, 0, VW / 2, VH * .25, Math.max(VW, VH) * .8);
    gr.addColorStop(0, `rgba(255,214,120,${.38 * mob.glow})`); gr.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = gr; c.fillRect(-VW, -VH, VW * 3, VH * 3);
    c.fillStyle = GOLD;
    for (const m of motes) {
      m.y -= m.v * dt; if (m.y < -10) { m.y = VH + 10; m.x = rand(0, VW); }
      c.globalAlpha = mob.glow * (.4 + .35 * Math.sin(t * 2 + m.ph));
      c.beginPath(); c.arc(m.x + Math.sin(t + m.ph) * 12, m.y, m.r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  };
}

export async function happyEnd(mob, menace) {
  const { s, gy, cx, one } = mob;
  horst.cancel();  // angefangene Sprechblase abräumen
  AU.music('happy');
  await wait(600); // eine eventuelle Drohung klingt erst ab
  menace.stop();

  // Alle jubeln
  tween(mob, { joy: 1, cheer: 1 }, 350);
  H.pose = 'idle'; H.brow = -.3; H.mouth = 'o';
  confetti(mob, 9, 230, 3);
  await wait(3000);
  H.pose = 'shrug'; H.brow = .2; H.mouth = 'flat';
  await say(A.sorry);
  tween(mob, { cheer: 0 }, 700);

  // Horst repariert den Einarmigen eigenhändig …
  H.pose = 'idle'; H.hold = 'pen';
  await H.walkTo(one.x - 36 * s, gy, 300);
  H.face = 1; H.reachPt = { x: one.x + 6 * one.s, y: one.y - 58 * one.s };
  await wait(300);
  AU.scratch(1000);
  await tween(one, { fix: 1 }, 1000, ease.lin);
  H.reachPt = null; H.hold = null; AU.good(); burst(one.x + 12 * one.s, one.y - 55 * one.s, HEAL_GOLD, 14, 200);
  await wait(900);

  // … und dann werden alle ganz
  layers.front = goldenGlow(mob);
  tween(mob, { glow: 1 }, 3000);
  const healMs = mob.healAll();
  await H.walkTo(cx, gy, 240);
  H.face = 1;
  await wait(Math.max(0, healMs - 800) + 1300);
  tween(mob, { cheer: 1 }, 500);
  confetti(mob, 6, 260, 2);
  H.brow = -.3; H.mouth = 'o';
  mob.gather();
  await wait(1100);
  await toss(mob);
  layers.front = null;
}

// Die Mannschaft lässt ihren Trainer hochleben: Horst liegt waagerecht auf ihren Händen
// und wird rücklings in die Luft geworfen, Arme und Beine rudern.
async function toss(mob) {
  const { s, gy, cx } = mob;
  const LIE = -Math.PI / 2, yHands = gy - 22 * s; // Drehpunkt liegt 50 Einheiten über H.y: Rücken auf Höhe der Hände
  H.pose = 'up'; AU.whoosh();
  await Promise.all([tween(H, { y: yHands, rot: LIE }, 450, ease.out), tween(H, { x: cx }, 450)]);
  let tossing = true;
  const flail = ['up', 'shrug', 'carry', 'angry'];
  const loop = (async () => {
    for (let n = 0; tossing; n++) {
      AU.whoosh(); H.mouth = n ? 'grin' : 'o'; H.brow = n ? -.3 : -.6; H.pose = flail[n % flail.length];
      tween(H, { rot: LIE + (n % 2 ? 1 : -1) * rand(.12, .3) }, 500);
      await tween(H, { y: yHands - rand(125, 170) * s }, 500, ease.out);
      H.pose = flail[(n + 2) % flail.length];
      tween(H, { rot: LIE }, 440);
      await tween(H, { y: yHands }, 440, ease.in);
      AU.thud(); cam.shake = 5;
      if (n % 2 === 0) burst(H.x, yHands - 50 * s, pick(PARTY), 14, 260);
      await wait(110);
    }
  })();
  await wait(4600);
  // Selbst jetzt noch: Horst bleibt Horst
  H.brow = 1; cam.shake = 10;
  await say(A.out, { hold: 2200 });
  tossing = false; await loop;
  H.rot = 0;
}
