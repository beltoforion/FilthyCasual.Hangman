// Finale, Teil 1 – Dein Preis: ein Galgen für deinen Mauszeiger.
import { T } from '../../i18n/index.js';
import { AU } from '../../fx/audio.js';
import { wait, tween, ease, lerp, clamp } from '../../core/util.js';
import { dom, hideCursor } from '../../core/dom.js';
import { input } from '../../core/input.js';
import { VW, VH, SC } from '../../core/view.js';
import { H } from '../../actors/horst.js';
import { cam, pen, layers, addProp, burst, drawPart, topple } from '../../gfx/stage.js';
import { INK } from '../../gfx/palette.js';
import { say, quip } from '../../ui/voice.js';
import { gallows } from '../common.js';
import { RopedCursor } from './rope.js';

export async function prize({ scope }) {
  const s = SC * .0021, gy = VH * .66, g = SC * .5 / 200, gx = VW * .52;
  AU.music('prize');
  H.hold = 'pen';
  const gal = addProp(gallows(gx, gy, g, { lw: Math.max(3, g * 2) }));
  // Horst malt selbst: Er läuft (und klettert in die Luft) der Strichspitze hinterher, der Stift sitzt auf der Linie
  const reach = P => {
    const dx = lerp(12, 26, clamp((gy - P.y) / (60 * s), 0, 1)) * s;
    return [P.x - dx, Math.min(gy, P.y + 97 * s)];
  };
  Object.assign(pen, { x: gx - 60 * g, y: gy });
  await H.walkTo(...reach(pen), 320);
  pen.kind = 'chalk'; H.reachPt = pen; H.face = 1;
  // Weich nachlaufen: Tempo wächst mit dem Abstand, so bleibt er in Bewegung und die Beine laufen mit
  const stopFollow = scope.every(16, () => {
    const [x, y] = reach(pen);
    H.walkTo(x, y, Math.max(60, Math.hypot(x - H.x, y - H.y) * 7));
  });
  for (let i = 0; i < 3; i++) await drawPart(gal, i, 1100);
  stopFollow(); H.reachPt = null;
  await H.walkTo(H.x, gy, 420); // wieder runter auf den Boden
  pen.kind = 'pencil'; H.hold = null; H.pose = 'angry';
  await say(T.finale.prize);
  await say(T.finale.tryIt(input.touch));

  // Der Mauszeiger kommt ans Seil
  const A = { x: gx + 70 * g, y: gy - 200 * g };
  const cursor = new RopedCursor(A, SC * .2, Math.max(3, g * 2));
  const t0 = performance.now();
  hideCursor(true); AU.whoosh(); cam.shake = 10;
  layers.front = (c, t, dt) => cursor.frame(c, t, dt);
  H.mouth = 'grin'; H.brow = .4;
  await say(T.finale.fits(input.touch), { hold: 1200 });
  dom.exit.hidden = false;
  scope.defer(() => { dom.exit.hidden = true; });
  await say(T.finale.exit(input.touch));

  // Zappeln lassen – mit Kommentar
  const lines = T.finale.strain, tq = performance.now();
  let qi = 0;
  while (cursor.strain < 5 && performance.now() - tq < 15000) {
    await wait(300);
    if (qi < lines.length && cursor.strain > 1.2 + qi * 1.4) quip(lines[qi++]);
  }
  H.mouth = 'frown'; H.brow = .2; H.pose = 'cross';
  await say(T.finale.secs(Math.round((performance.now() - t0) / 1000)));
  H.pose = 'shrug';
  await say(T.finale.human);

  // Abschneiden
  H.pose = 'idle'; H.hold = 'scissors';
  await H.walkTo(A.x - 22 * s, A.y + 95 * s + 20, 300);
  H.reachPt = A; await wait(500);
  AU.snap(); cursor.cut(); H.reachPt = null; H.hold = null;
  await wait(1700);
  dom.exit.hidden = true;

  // Aufheben (nach 30 s geht es zur Not ohne weiter)
  await H.walkTo(VW * .4, gy, 300);
  H.pose = 'angry'; H.brow = .7;
  cursor.grab = true;
  cursor.picked.promise.then(() => { AU.steal(); burst(cursor.x + 6, cursor.y + 10, INK, 10, 160); layers.front = null; hideCursor(false); });
  await say(T.finale.pickUp);
  const stopNag = scope.after(8000, () => { if (cursor.grab) quip(T.finale.pickNag); });
  await Promise.race([cursor.picked.promise, wait(30000)]);
  stopNag();
  if (cursor.grab) cursor.pickUp();
  await wait(400);

  // Der Galgen hat ausgedient – weg damit, wie in Akt I
  H.pose = 'idle';
  await H.walkTo(gx - 55 * g, gy, 320);
  topple(gal, 1);
  await wait(800);
  tween(gal, { y: VH * 1.5, alpha: 0 }, 600, ease.in);
}
