// Finale, Teil 2 – Die anderen: Horsts Armee taucht auf, dann gibt es zwei Ausgänge. Einer davon ist keiner.
import { T } from '../../i18n/index.js';
import { AU } from '../../fx/audio.js';
import { lerp, clamp, smooth, wait, tween } from '../../core/util.js';
import { dom } from '../../core/dom.js';
import { state } from '../../core/state.js';
import { update } from '../../core/store.js';
import { input } from '../../core/input.js';
import { VW, VH, SC } from '../../core/view.js';
import { H } from '../../actors/horst.js';
import { cam, layers, centerCam } from '../../gfx/stage.js';
import { say, quip, horst } from '../../ui/voice.js';
import { Mob } from './mob.js';

const A = T.finale.army;

// Gibt { mob, choice: 'sorry' | 'over', menace } zurück
export async function meetArmy({ scope }) {
  const s = SC * .0021, gy = VH * .66, cx = VW * .5;
  const mob = new Mob({ s, gy, cx });
  layers.back = (c, t) => mob.draw(c, t);
  let hits = 0, hitSaid = false, free = false;
  input.onPick = (x, y) => {
    if (!mob.hit(x, y)) return false;
    hits++;
    if (free && !hitSaid) { hitSaid = true; quip(A.hit); }
    return true;
  };

  await H.walkTo(cx, gy, 300);
  H.face = 1; H.pose = 'idle'; H.brow = .7;
  await say(T.finale.forNow);
  H.pose = 'cross'; H.mouth = 'grin'; H.brow = .5;
  AU.music('army');
  await say(A.notAlone);
  state.army = true;
  update(st => { st.met = 1; });
  mob.appear();
  await wait(3500);
  AU.boom(); cam.shake = 16;
  await wait(900);
  H.pose = 'idle'; H.mouth = 'frown'; H.brow = .7;
  await say(A.everywhere);
  H.pose = 'point';
  tween(mob.one, { arm: 1 }, 350);
  await say(A.oneArm);
  tween(mob.one, { arm: 0 }, 500);
  H.pose = 'idle';
  if (hits) { hitSaid = true; H.pose = 'shrug'; await say(A.hit); }
  H.pose = 'point'; H.brow = 1;
  await say(T.finale.nextTime);
  H.pose = 'cross'; free = true;

  const menace = startMenace(mob, scope);
  const choice = await chooseExit(mob, menace, scope);
  input.onPick = null;
  return { mob, choice, menace };
}

// Je näher am falschen Knopf, desto näher an Horsts Gesicht: Zoom, feuerrote Augen, Zittern, Herzschlag.
// Mit Abstand klingt alles wieder ab. menace.target (0…1) wird von außen gesetzt.
function startMenace(mob, scope) {
  const m = { target: 0 };
  const stopFollow = scope.every(30, () => {
    mob.menace = lerp(mob.menace, m.target, m.target > mob.menace ? .12 : .06);
    if (mob.menace < .004 && !m.target) mob.menace = 0;
    const k = mob.menace, e = smooth(k);
    cam.z = lerp(1, 4.4, e);
    if (H.head) { cam.x = lerp(VW / 2, H.head.x, e); cam.y = lerp(VH / 2, H.head.y - 3 * H.s, e); }
    H.fire = clamp((k - .2) / .6, 0, 1);
    if (k > .05) { H.brow = lerp(.7, 1.7, k); H.mouth = 'frown'; H.look = H.head ? { x: H.head.x, y: H.head.y } : null; }
    else H.look = null;
    if (k > .3) cam.shake = Math.max(cam.shake, k * 3.5);
  });
  const stopPulse = scope.every(560, () => { if (mob.menace > .25) AU.heart(.15 + .35 * mob.menace); });
  // Die Dunkelheit kriecht von den Rändern herein
  layers.front = c => {
    if (mob.menace < .01) return;
    const gr = c.createRadialGradient(cam.x, cam.y, VH * .22 / cam.z, cam.x, cam.y, Math.max(VW, VH) * .72 / cam.z);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${.92 * mob.menace})`);
    c.fillStyle = gr; c.fillRect(-VW, -VH, VW * 3, VH * 3);
  };
  m.stopPulse = stopPulse;
  // Alles abschalten und die Kamera zurücksetzen
  m.stop = () => {
    stopFollow(); stopPulse(); m.target = 0; mob.menace = 0;
    H.fire = 0; H.look = null; centerCam();
  };
  return m;
}

// Zwei Türen. Erster Klick öffnet eine, zweiter geht hindurch; es ist immer nur eine offen.
// Steht die falsche offen, wird es bedrohlich – erst eine Warnung, dann der Chor.
async function chooseExit(mob, menace, scope) {
  const doors = { sorry: dom.sorry, over: dom.dunno };
  for (const d of Object.values(doors)) d.classList.remove('open');
  dom.outs.hidden = false;
  quip(A.choose);
  let lastChorus = 0, nagged = false, warned = false, open = null;
  const t0 = performance.now();
  // Alle sagen es gleichzeitig – die Blase hängt an Horsts Kopf, damit sie auch im Zoom richtig sitzt
  const chorus = () => {
    const now = performance.now();
    if (now - lastChorus < 5500) return;
    lastChorus = now; mob.chorus = true; cam.shake = 8; AU.boom();
    horst.quip(A.chorus, { dur: 2800, onEnd: () => { mob.chorus = false; } });
  };
  const setOpen = key => {
    open = key;
    for (const [k, d] of Object.entries(doors)) d.classList.toggle('open', k === key);
    menace.target = key === 'over' ? 1 : 0;
    if (key !== 'over') return;
    if (!warned) { warned = true; lastChorus = performance.now(); H.pose = 'point'; H.brow = 1; quip(A.warn); }
    else chorus();
  };
  const offs = [
    // Irgendwo anders hinklicken schließt die offene Tür wieder
    scope.on(window, 'pointerdown', e => { if (open && !e.target.closest?.('.door')) { AU.creak(); setOpen(null); } }),
    scope.every(1000, () => {
      if (open === 'over') chorus(); // solange die falsche Tür offen steht, wird der Chor nicht leiser
      else if (!nagged && performance.now() - t0 > 18000 && !mob.chorus && !horst.on) { nagged = true; quip(A.nag); }
    }),
    menace.stopPulse,
  ];
  const choice = await new Promise(r => {
    for (const [k, d] of Object.entries(doors)) {
      d.onclick = () => { if (open === k) r(k); else { AU.creak(); setOpen(k); } };
    }
  });
  offs.forEach(off => off());
  dom.outs.hidden = true; dom.sorry.onclick = dom.dunno.onclick = null;
  for (const d of Object.values(doors)) d.classList.remove('open');
  menace.target = 0; mob.chorus = false;
  return choice;
}
