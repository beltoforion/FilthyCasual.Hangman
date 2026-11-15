// AKT II – Der Dieb: Horst klaut Buchstaben und hat Launen.
import { T } from '../i18n/index.js';
import { AU } from '../fx/audio.js';
import { BG } from '../gfx/bg.js';
import { rand, pick, wait, shuffle } from '../core/util.js';
import { dom } from '../core/dom.js';
import { state } from '../core/state.js';
import { input } from '../core/input.js';
import { VW, VH, SC, worldX, worldY } from '../core/view.js';
import { H } from '../actors/horst.js';
import { cam, burst } from '../gfx/stage.js';
import { RED } from '../gfx/palette.js';
import { hud, round } from '../ui/hud.js';
import { say, quip } from '../ui/voice.js';

// Horsts Streiche, der Reihe nach (dann wieder von vorn), sobald seine Wut ein Stück gewachsen ist
const PRANKS = [
  { line: T.act2.prankKeys, async run() { // Tastatur neu sortieren
    const all = shuffle(hud.allKeys()), rows = [...dom.keys.children];
    let i = 0;
    T.keyRows.forEach((row, ri) => { for (let j = 0; j < row.length; j++) { const k = all[i++]; rows[ri].appendChild(k); k.classList.add('jump'); } });
    await wait(700); all.forEach(k => k.classList.remove('jump'));
  } },
  { line: T.act2.prankFlip, async run() { dom.ui.classList.add('flip'); await wait(9000); dom.ui.classList.remove('flip'); } },
  { line: T.act2.prankDark, async run() { dom.dark.classList.add('on'); await wait(10000); dom.dark.classList.remove('on'); } },
  { line: T.act2.prankFlee, async run(k) {
    k.flee = true; await wait(11000); k.flee = false;
    hud.allKeys().forEach(key => { key.style.transform = ''; key._d = 0; });
  } },
];

export default {
  id: 'act2', act: 2,
  card: { ...T.act2.card, bg: RED, from: 'horst' },
  backdrop: [1, 10], music: 'a2', hud: { meter: true }, keyboard: T.gag.phys2, idle: true,

  setup(ctx) {
    BG.rage = 0;
    ctx.s = SC * .0021; ctx.gy = VH * .56;
    H.showAll();
    Object.assign(H, { x: VW * .5, y: ctx.gy, s: ctx.s, hidden: false, pose: 'angry' });
    hud.setWord(T.act2.word);
  },

  async run(ctx) {
    await say(T.act2.intro1);
    await say(T.act2.intro2);
    state.cut = false;
    await thiefRound(ctx);

    state.cut = true;
    H.pose = 'idle'; H.mouth = 'frown';
    await wait(700);
    await H.walkTo(VW * .5, ctx.gy, 420);
    H.face = 1; H.pose = 'cross';
    await say(T.act2.outro1);
    await say(T.act2.outro2);
    await say(T.act2.hits(state.hits));
    H.pose = 'point';
    await say(T.act2.swap);
  },
};

// Raten, während Horst Buchstaben klaut. Endet, wenn das Wort vollständig ist.
async function thiefRound({ s, scope }) {
  const k = { over: false, flee: false, wut: 0, prankLvl: 0, prankBusy: false };

  // Taschenlampe für den Dunkel-Streich folgt dem Zeiger
  const spot = e => { dom.dark.style.setProperty('--mx', e.clientX + 'px'); dom.dark.style.setProperty('--my', e.clientY + 'px'); };
  scope.on(window, 'pointermove', spot);
  scope.on(window, 'pointerdown', spot);
  // Flucht-Streich: Tasten weichen dem Zeiger (jede höchstens zweimal) aus
  scope.on(dom.keys, 'pointerover', e => {
    const key = e.target.closest('.key'); if (!key || !k.flee) return;
    key._d = (key._d || 0) + 1; if (key._d > 2) return;
    key.style.transform = `translate(${rand(-80, 80)}px,${rand(-70, 30)}px) rotate(${rand(-25, 25)}deg)`; AU.blip();
  });

  const release = () => { // getragenen Buchstaben zurückgeben
    const key = hud.key(H.carry); H.carry = null;
    if (key) { key.classList.remove('stolen'); key.classList.add('jump'); setTimeout(() => key.classList.remove('jump'), 650); }
  };
  const prank = async n => {
    if (k.prankBusy || k.over) return;
    k.prankBusy = true; cam.shake = 18; AU.glitch();
    const p = PRANKS[(n - 1) % PRANKS.length];
    quip(p.line);
    await p.run(k);
    k.prankBusy = false;
  };
  const addWut = n => {
    k.wut += n; BG.rage = Math.min(1, k.wut / 9);
    hud.meter((k.wut % 2) / 2);
    if (k.wut >= 2 * (k.prankLvl + 1)) { k.prankLvl++; prank(k.prankLvl); }
  };

  // Horst schleicht zu einer Taste (meist einer gebrauchten), klaut sie und rennt herum
  const thief = async () => {
    await wait(1500);
    while (!k.over) {
      await wait(rand(2400, 4800));
      if (k.over) return;
      if (k.prankBusy) continue;
      const free = hud.allKeys().filter(key => !hud.isUsed(key));
      if (!free.length) continue;
      const need = free.filter(key => round.word.includes(key.dataset.l));
      const key = need.length && Math.random() < .75 ? pick(need) : pick(free);
      const r = key.getBoundingClientRect();
      H.pose = 'idle';
      await H.walkTo(worldX(r.left + r.width / 2), worldY(r.top + 6), 460);
      if (k.over) return;
      if (hud.isUsed(key)) continue;
      const l = key.dataset.l;
      H.carry = l; key.classList.add('stolen'); H.pose = 'carry'; H.mouth = 'grin'; AU.steal();
      quip(pick(T.act2.steal).replace('%', l));
      const t0 = performance.now();
      while (H.carry && !k.over && performance.now() - t0 < 11000) {
        await H.walkTo(rand(.1, .9) * VW, rand(.26, .56) * VH, VW * .2 + 130);
        if (H.stun > 0) await wait(900);
      }
      if (k.over) return;
      if (H.carry) { release(); quip(T.act2.pity); }
      H.pose = 'angry'; H.mouth = 'frown';
    }
  };

  const done = new Promise(res => {
    input.onGuess = l => {
      if (k.over) return;
      if (H.carry === l) { quip(T.act2.carrying(l)); return; }
      const r = hud.guess(l);
      if (!r) return;
      if (r === 'bad') {
        state.wrong++; cam.shake = 8; addWut(1);
        quip(pick(T.act2.wrong(l)));
        return;
      }
      const m = hud.missing();
      if (m === 0) { k.over = true; res(); }
      else if (m === 5) quip(T.act2.dawn);
      else if (m === 2) quip(T.act2.almost);
      else if (Math.random() < .4) quip(pick(T.act2.lucky));
    };
  });
  input.onHit = () => {
    if (k.over || H.stun > 0) return;
    state.hits++; AU.thud(); cam.shake = 12; burst(H.x, H.y - 50 * s, RED, 16); H.stun = 1; H.squash = 1;
    if (H.carry) {
      const l = H.carry; release(); H.stopWalk();
      quip(pick(T.act2.hitCarry).replace('%', l));
    } else quip(pick(T.act2.hit));
    addWut(.5);
  };
  thief();
  await done;

  input.onGuess = input.onHit = null; H.stopWalk();
  if (H.carry) release();
  dom.ui.classList.remove('flip'); dom.dark.classList.remove('on'); k.flee = false;
}
