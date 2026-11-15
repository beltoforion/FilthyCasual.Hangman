// AKT IV – Das letzte Wort: Buchstaben fangen im Nichts.
import { T } from '../i18n/index.js';
import { AU } from '../fx/audio.js';
import { BG } from '../gfx/bg.js';
import { TAU, clamp, rand, pick, wait, tween, ease, deferred } from '../core/util.js';
import { state } from '../core/state.js';
import { mouse, input } from '../core/input.js';
import { VW, VH, SC } from '../core/view.js';
import { H } from '../actors/horst.js';
import { cam, layers, burst } from '../gfx/stage.js';
import { NEON, PINK, NIGHT } from '../gfx/palette.js';
import { hud, round } from '../ui/hud.js';
import { say, quip } from '../ui/voice.js';
import { finaleSpot } from './common.js';

export default {
  id: 'act4', act: 4,
  card: { ...T.act4.card, bg: NIGHT, fg: NEON },
  backdrop: [3, 10], music: 'a4', ink: PINK, glow: PINK, hud: {}, keyboard: T.gag.phys4, idle: true,

  setup(ctx) {
    ctx.s0 = SC * .0085;
    H.showAll();
    Object.assign(H, { x: VW / 2, y: VH * .4 + 80 * ctx.s0, s: ctx.s0, hidden: false, face: 1, pose: 'cross', alpha: .92, look: mouse });
    hud.setWord(T.act4.word, { keys: false });
  },

  async run({ s0 }) {
    await say(T.act4.intro1);
    await say(T.act4.intro2);

    const swarm = new Swarm(round.word);
    layers.front = (c, t, dt) => swarm.frame(c, t, dt);
    let wrong = 0, hinted = false;
    const done = deferred();
    input.onPick = (x, y) => {
      const l = swarm.at(x, y);
      if (!l) return false;
      l.alive = false;
      if (l.good) {
        hud.guess(l.ch); burst(l.x, l.y, NEON, 22, 320);
        const ms = T.act4.milestones[round.got.size];
        if (hud.missing() === 0) { input.onPick = null; done.resolve(); }
        else if (ms) { if (ms.brow != null) H.brow = ms.brow; if (ms.mouth) H.mouth = ms.mouth; quip(ms.text); }
      } else {
        wrong++; state.wrong++; AU.bad(); cam.shake = 18; burst(l.x, l.y, PINK, 22, 320);
        tween(H, { s: Math.min(s0 * 1.22, H.s * 1.04) }, 400, ease.back); // Horst wächst
        swarm.scatter();
        if (wrong >= 2 && !hinted) { hinted = true; quip(T.act4.hint(input.touch), { dur: 6500 }); }
        else quip(pick(T.act4.wrong));
      }
      return true;
    };
    state.cut = false;
    await done.promise;
    state.cut = true;
    swarm.popAll();
    layers.front = null; AU.music(null);

    H.look = null; H.brow = -.6; H.mouth = 'flat'; H.pose = 'idle';
    await wait(900);
    await say(T.act4.spelled);
    await say('…', { hold: 1400 });
    await say(T.act4.nicest);
    H.brow = 1; H.mouth = 'frown'; H.pose = 'cross'; cam.shake = 14; AU.thud();
    await say(T.act4.declined, { hold: 1500 });
    await say(T.act4.won);
    await say(T.act4.prize);

    // Überleitung: Horst schrumpft auf Normalmaß, das Nichts wird zum leeren Blatt
    hud.hide(); BG.to(4, 2200); AU.boom(); cam.shake = 20;
    await tween(H, { ...finaleSpot(), alpha: 1 }, 1800);
  },
};

// Alle 26 Buchstaben schweben frei herum. Die richtigen fliehen vor schnellen Zeigern,
// die falschen laufen dem Zeiger nach.
class Swarm {
  constructor(word) {
    const R = this.R = clamp(SC * .034, 20, 34);
    this.letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(ch => ({
      ch, good: word.includes(ch), alive: true, x: rand(R, VW - R), y: rand(VH * .09, VH * .76),
      vx: rand(-60, 60), vy: rand(-60, 60), ph: rand(0, TAU),
    }));
  }

  frame(c, t, dt) {
    const R = this.R;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${R * 1.25}px 'Caveat Brush','Comic Sans MS',cursive`;
    for (const l of this.letters) {
      if (!l.alive) continue;
      const scared = this.move(l, t, dt);
      const jx = scared ? rand(-2.5, 2.5) : 0, jy = scared ? rand(-2.5, 2.5) : 0;
      c.save(); c.translate(l.x + jx, l.y + jy); c.rotate(Math.sin(t * 1.3 + l.ph) * .18);
      c.shadowColor = NEON; c.shadowBlur = 16;
      c.fillStyle = 'rgba(18,6,43,.72)'; c.strokeStyle = NEON; c.lineWidth = 2.5;
      c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = NEON; c.fillText(l.ch, 0, R * .08);
      c.restore();
    }
  }

  // Bewegt einen Buchstaben; true, wenn er gerade erschrickt
  move(l, t, dt) {
    const R = this.R, top = VH * .09, bot = VH * .76;
    const dx = l.x - mouse.x, dy = l.y - mouse.y, d = Math.hypot(dx, dy) || 1;
    let scared = false;
    if (l.good) {
      if (d < 210 && (mouse.sp > 170 || (input.touch && mouse.down))) { const a = (1 - d / 210) * 3200; l.vx += dx / d * a * dt; l.vy += dy / d * a * dt; scared = true; }
    } else if (d < 280 && d > R) { l.vx -= dx / d * 240 * dt; l.vy -= dy / d * 240 * dt; }
    l.vx += Math.cos(t * .7 + l.ph) * 30 * dt; l.vy += Math.sin(t * .9 + l.ph * 2) * 30 * dt;
    const sp = Math.hypot(l.vx, l.vy), cruise = 55;
    if (sp > cruise) { const f = Math.max(cruise / sp, 1 - dt * 2.2); l.vx *= f; l.vy *= f; }
    l.x += l.vx * dt; l.y += l.vy * dt;
    if (l.x < R) { l.x = R; l.vx = Math.abs(l.vx); } if (l.x > VW - R) { l.x = VW - R; l.vx = -Math.abs(l.vx); }
    if (l.y < top) { l.y = top; l.vy = Math.abs(l.vy); } if (l.y > bot) { l.y = bot; l.vy = -Math.abs(l.vy); }
    return scared;
  }

  // Nächster lebender Buchstabe unter (x, y)
  at(x, y) {
    let best = null, bd = this.R + 10;
    for (const l of this.letters) { if (!l.alive) continue; const d = Math.hypot(l.x - x, l.y - y); if (d < bd) { bd = d; best = l; } }
    return best;
  }
  scatter() { for (const l of this.letters) { l.vx += rand(-500, 500); l.vy += rand(-500, 500); } }
  popAll() { for (const l of this.letters) if (l.alive) { l.alive = false; burst(l.x, l.y, NEON, 6, 200); } }
}
