// AKT III – Rollentausch: Horst rät dein Wort. Und malt dabei dich an den Galgen.
import { T } from '../../i18n/index.js';
import { AU } from '../../fx/audio.js';
import { FX } from '../../fx/choke.js';
import { pick, wait, tween, ease, deferred } from '../../core/util.js';
import { hideCursor } from '../../core/dom.js';
import { state, cutscene } from '../../core/state.js';
import { input, mouse } from '../../core/input.js';
import { VW, VH, SC } from '../../core/view.js';
import { H } from '../../actors/horst.js';
import { cam, pen, layers, addProp, burst, drawPart } from '../../gfx/stage.js';
import { PART } from '../../gfx/shapes.js';
import { BOARD, CHALK } from '../../gfx/palette.js';
import { hud, round } from '../../ui/hud.js';
import { say, quip, sys, sayAll, system } from '../../ui/voice.js';
import { portrait, armsFollowPlayer } from '../common.js';
import { Kneeler } from './kneeler.js';
import { Sponge } from './sponge.js';

// Wort aus der Eingabe: nur A–Z, Umlaute ausgeschrieben, 4–14 Zeichen
function acceptWord(raw) {
  const v = raw.toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'SS').replace(/[^A-Z]/g, '');
  if (v.length >= 4 && v.length <= 14) return v;
  quip(T.act3.length);
  return null;
}
const reactionTo = w => w.includes('HORST') ? T.act3.horst
  : T.act3.insultRe.test(w) ? T.act3.insult
  : T.act3.helpRe.test(w) ? T.act3.help
  : T.act3.plain;

export default {
  id: 'act3', act: 3,
  card: { ...T.act3.card, bg: BOARD, fg: CHALK, mode: 'wipe' },
  backdrop: [2, 10], music: 'a3', ink: CHALK, hud: { secret: true },

  setup(ctx) {
    const g = SC * .4 / 200, gy = VH * .55, s = SC * .0021;
    const dux = Math.min(VW * .58, VW - 172 * g);
    Object.assign(ctx, { g, gy, s, dux });
    H.showAll();
    Object.assign(H, { x: Math.max(30 * s, Math.min(VW * .27, dux - 95 * g)), y: gy, s, hidden: false, face: 1, pose: 'idle' });
  },

  async run(ctx) {
    H.pose = 'cover'; H.look = { x: VW / 2, y: VH * .62 };
    await say(T.act3.intro);
    const word = await hud.askSecret(acceptWord);
    H.pose = 'idle'; H.look = null;
    await say(reactionTo(word));
    hud.setWord(word, { keys: false });
    const du = addProp(portrait(ctx.dux, ctx.gy, ctx.g));
    H.hold = 'chalk'; pen.kind = 'chalk';
    await say(T.act3.rules);
    H.pose = 'shrug';
    await say(T.act3.unfair);
    H.pose = 'idle';
    sys(T.act3.sponge(input.touch), { dur: 9000 });

    const board = new Board(du, ctx);
    await board.play(word);
    await board.aftermath(word);

    H.pose = 'point';
    await say(T.act3.worse);
    cam.shake = 30; AU.boom(); FX.stop();
    tween(du, { y: VH * 1.6, rot: .7 }, 900, ease.in);
    hud.hide();
    await wait(500);
  },
};

// Die Tafel: Horst malt, der Spieler wischt, der Körper des Spielers reagiert (FX).
class Board {
  constructor(du, { g, s, scope }) {
    Object.assign(this, { du, g, s, scope, redraws: 0, said: new Set() });
    this.sponge = new Sponge(du);
    // Wer versucht, Horst selbst wegzuwischen, ist den Schwamm los – sobald Horst die Hand frei hat
    this.caught = deferred();
    this.sponge.onHorst = () => { H.look = mouse; this.caught.resolve(); };
    this.fig = new Kneeler(du);
    // Sprüche zu deinem Zustand – jeder einmal, der erste passende gewinnt
    this.taunts = [
      { id: 'forever', when: () => this.redraws >= 3, lines: [T.act3.forever] },
      { id: 'knees', when: () => FX.dread > .9, lines: [T.act3.knees] },
      { id: 'head', when: () => du.shown(PART.head) > .9, lines: [T.act3.headIn] },
      { id: 'choke', when: () => FX.choke > .3, lines: T.act3.choking },
      { id: 'hands', when: () => FX.handsUp, lines: T.act3.hands },
    ];
  }

  async play(word) {
    const { du, sponge } = this;
    hideCursor(true);
    FX.start();
    const swing = armsFollowPlayer(du);
    layers.back = (c, t, dt) => { sponge.trail.draw(c, dt); swing(); if (this.fig.on) this.fig.draw(c, dt); };
    let freedSaid = false;
    layers.front = (c, t, dt) => {
      const p = i => du.shown(i);
      FX.dread = (p(PART.floor) + p(PART.post) + p(PART.beam) + p(PART.rope)) / 4;
      // In der Schlinge steckt man nur, solange Pfosten, Balken, Seil und der eigene Kopf stehen.
      // Wischt der Spieler eines davon weg, lassen die Symptome nach, bis Horst nachgemalt hat.
      const noose = [PART.post, PART.beam, PART.rope, PART.head].every(i => p(i) > .5);
      if (FX.noose && !noose && FX.choke > .25 && !freedSaid) { freedSaid = true; quip(T.act3.freed); }
      FX.noose = noose;
      FX.arms = [p(PART.armL) > .5, p(PART.armR) > .5];
      sponge.frame(c, dt);
    };

    // Horst rät nach Buchstabenhäufigkeit. Nach sieben Versuchen guckt er einfach nach.
    const order = [...T.act3.order];
    state.cut = false;
    for (let n = 1; hud.missing() > 0; n++) {
      if (n === 8) {
        await cutscene(async () => { await say(FX.noose ? T.act3.peek1Choke : T.act3.peek1); await say(T.act3.peek2); });
        for (const l of new Set(word)) if (!round.got.has(l)) { hud.guess(l); await this.drawNext(true); }
        break;
      }
      const l = order.shift();
      quip(T.act3.ask(l)); await this.beat(1400);
      quip(pick(hud.guess(l) === 'good' ? T.act3.good : T.act3.bad).replace('%', l));
      await this.beat(450); await this.drawNext(false); await this.beat(350);
      await this.taunt();
    }
    // Die Figur wird immer fertig gemalt – auch wenn das Wort schnell erraten war
    for (let k = 0; k < du.parts.length && du.parts.some(p => p.prog < 1); k++) await this.drawNext(true);
    // Solange der Spieler weiter wegwischt, malt Horst nach – bis ihm der Geduldsfaden reißt
    const wipedAway = () => du.parts.some(p => p.prog >= 1 && du.erFrac(p) > .25);
    for (let k = 0; k < 40 && wipedAway(); k++) { await this.drawNext(true); await this.taunt(); if (!wipedAway()) await this.beat(900); }
    // Ohne Schwamm kann nichts mehr verschwinden: Horst malt in Ruhe alles fertig
    if (!sponge.own) for (let k = 0; k < du.parts.length; k++) await this.drawNext(true);
    await this.beat(500);
    layers.front = null; hideCursor(false); state.cut = true; H.hold = null; system.hide();
  }

  // Pause im Ablauf. Sie endet vorzeitig, wenn der Spieler an Horst herumwischt – dann ist erst der Schwamm dran.
  async beat(ms) {
    await (this.sponge.own ? Promise.race([wait(ms), this.caught.promise]) : wait(ms));
    await this.bust();
  }

  async bust() {
    if (this.sponge.own && !this.sponge.onHorst) await this.takeSponge(true);
  }

  // Nächstes fehlendes oder weggewischtes Teil malen
  async drawNext(fast) {
    const { du } = this;
    await this.bust();
    const i = du.parts.findIndex(p => p.prog < 1 || du.erFrac(p) > .25);
    if (i < 0) return;
    if (du.parts[i].prog >= 1) this.redraws++; // war schon gemalt: der Spieler hat es weggewischt
    H.reachPt = pen; await drawPart(du, i, fast ? 380 : 950); H.reachPt = null;
    if (i <= PART.rope) { FX.buckle(1); cam.shake = Math.max(cam.shake, 6); }
  }

  async taunt() {
    await this.bust();
    if (this.sponge.own && this.redraws >= 6) return this.takeSponge();
    const t = this.taunts.find(x => !this.said.has(x.id) && x.when());
    if (!t) return;
    this.said.add(t.id);
    await cutscene(() => sayAll(t.lines));
  }

  // Wer immer wieder wegwischt, verliert den Schwamm. Wer Horst selbst wegwischen will (wipedHorst), verliert ihn sofort.
  takeSponge(wipedHorst = false) {
    const { sponge, s } = this;
    return cutscene(async () => {
      sponge.drop();
      H.look = null;
      if (wipedHorst) {
        Object.assign(H, { pose: 'cross', mouth: 'grin', brow: .3 }); // überlegen, nicht wütend
        await say(T.act3.wipeProof);
        Object.assign(H, { mouth: 'frown', brow: .7 });
      } else {
        H.pose = 'angry';
        await say(T.act3.spongeTake[0], { hold: 700 });
      }
      H.reachPt = sponge; AU.steal(); cam.shake = 8;
      await tween(sponge, { x: H.x + 16 * s, y: H.y - 62 * s, rot: -.5 }, 420, ease.in);
      H.reachPt = null; H.pose = 'cross'; hideCursor(false);
      if (!wipedHorst) await say(T.act3.spongeTake[1]);
      AU.whoosh();
      await tween(sponge, { x: -90, y: VH * .15, rot: -7 }, 520, ease.in); // über die Schulter, weg damit
      sponge.show = false; H.pose = 'idle';
    });
  }

  // Der Spieler hängt jetzt vollständig – Horst lässt das wirken
  async aftermath(word) {
    if (!this.said.has('choke') && FX.noose) { await wait(1800); await sayAll(T.act3.choking); }
    if (!this.said.has('hands') && FX.noose && (FX.arms[0] || FX.arms[1])) { if (!FX.handsUp) await wait(1500); await sayAll(T.act3.hands); }
    await say(T.act3.reveal(word));
    if (!this.redraws) await say(T.act3.portrait);
    if (FX.noose) await this.cutRope();
  }

  // Horst kappt das Seil: fallen, auf die Knie sacken, Luft holen
  async cutRope() {
    const { du, g, fig, scope } = this;
    H.pose = 'cross';
    await say(T.act3.howFeel);
    await wait(1400);
    await say(T.act3.noPull);
    const rope = { x: du.x + 70 * g, y: du.y - 180 * g };
    H.pose = 'idle'; H.reachPt = rope; await wait(500);
    AU.snap(); cam.shake = 10; du.parts[PART.rope].strokes.forEach(st => st.er.fill(1)); burst(rope.x, rope.y, CHALK, 18, 220);
    fig.takeOver();
    FX.noose = false; H.reachPt = null;
    await tween(fig, { drop: 1 }, 340, ease.in);
    AU.thud(); cam.shake = 18; FX.buckle(1.6); burst(du.x + 70 * g, du.y, CHALK, 20, 240);
    await tween(fig, { k: 1 }, 560, ease.io);
    AU.thud(); cam.shake = 7; burst(du.x + 46 * g, du.y, CHALK, 8, 120);
    tween(fig, { calm: 1 }, 6500, ease.lin);
    for (let i = 0; i < 4; i++) scope.after(1700 + i * 1250, () => AU.gasp(.3 - i * .07));
    await wait(4200);
    await say(T.act3.breathe);
  }
}
