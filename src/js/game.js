// Regie. Offiziell: das Spiel. Tatsächlich: Horst.
import { AU } from './audio.js';
import { BG } from './bg.js';
import { H, Sketch, GALLOWS, DU, TAU, lerp, clamp, rand, pick, wait, ease, tween, drawPencil, setBoil, skLine } from './horst.js';
import { FX } from './fx.js';
import { T } from '../i18n/index.js';

const $ = s => document.querySelector(s);

// Statische Texte aus index.html in der gewählten Sprache setzen
document.documentElement.lang = T.lang;
$('#meter span').textContent = T.ui.meter;
$('#secret button').textContent = T.ui.submit;
$('#secretIn').placeholder = T.ui.placeholder;
$('#exit').textContent = T.ui.exit;
$('#start').textContent = T.ui.start;
$('#fs').textContent = T.ui.fsOff;
$('#mute').textContent = T.ui.soundOn;
const stage = $('#stage'), c = stage.getContext('2d');
const ui = $('#ui'), wordEl = $('#word'), keysEl = $('#keys'), sysEl = $('#system'), bub = $('#bubble'), bubT = $('#bubble span');
const card = $('#card'), dark = $('#dark'), meter = $('#meter'), form = $('#secret'), exitBtn = $('#exit');

// VW/VH/SC: Größe der Szene ("Welt"). Sie wird zu Beginn jedes Akts festgelegt und bleibt dann stehen.
// RW/RH: echte Fenstergröße. Ändert sie sich mitten im Akt, wird die Szene mit Faktor VK eingepasst.
let VW = innerWidth, VH = innerHeight, DPR = 1, SC = Math.min(innerHeight, innerWidth * 1.6);
let RW = VW, RH = VH, VK = 1;
const wx = x => (x - RW / 2) / VK + VW / 2, wy = y => (y - RH / 2) / VK + VH / 2; // Fenster → Szene
const sx = x => (x - VW / 2) * VK + RW / 2, sy = y => (y - VH / 2) * VK + RH / 2; // Szene → Fenster
let touch = matchMedia('(pointer:coarse)').matches;
const G = { act: 0, wrong: 0, hits: 0, wiped: 0, t0: 0, visits: 0, phys: false, cut: true, strain: 0 };
const mouse = { x: VW / 2, y: VH / 2, sp: 0, down: false, t: 0 };
const cam = { x: VW / 2, y: VH / 2, z: 1, shake: 0 };
const pen = { x: 0, y: 0, on: false, kind: 'pencil' };
const props = [], bits = [];
let hookBack = null, hookFront = null, onGuess = null, onHit = null, onPick = null;
let cur = null, lastInput = performance.now();
const once = new Set();
// Enter im Wortfeld darf die Seite nie neu laden – auch nicht, bevor Horst ausgeredet hat
form.addEventListener('submit', e => e.preventDefault());

console.log('%cHorst: %c' + T.console,'color:#e8334f;font-weight:bold', '');

function resize() {
  DPR = Math.min(devicePixelRatio || 1, 2); RW = innerWidth; RH = innerHeight;
  stage.width = RW * DPR; stage.height = RH * DPR; BG.resize();
  if (G.act < 1) { fitWorld(); cam.x = VW / 2; cam.y = VH / 2; }
  VK = Math.min(RW / VW, RH / VH);
}
// Szene auf die aktuelle Fenstergröße setzen (nur zwischen den Akten)
function fitWorld() { VW = RW; VH = RH; SC = Math.min(VH, VW * 1.6); VK = 1; }
addEventListener('resize', () => { resize(); if (!touch) gag('resize', T.gag.resize); });
resize();

// ---------- Eingabe ----------
let skipRes = null;
const trySkip = () => { if (skipRes) skipRes(); };
addEventListener('pointermove', e => {
  const now = performance.now(), dt = Math.max(1, now - mouse.t);
  const mx = wx(e.clientX), my = wy(e.clientY);
  const sp = Math.hypot(mx - mouse.x, my - mouse.y) / dt * 1000;
  mouse.sp = lerp(mouse.sp, sp, .4); mouse.x = mx; mouse.y = my; mouse.t = now; lastInput = now;
  dark.style.setProperty('--mx', e.clientX + 'px'); dark.style.setProperty('--my', e.clientY + 'px');
});
addEventListener('pointerdown', e => {
  touch = e.pointerType === 'touch';
  mouse.down = true; mouse.x = wx(e.clientX); mouse.y = wy(e.clientY); lastInput = performance.now();
  dark.style.setProperty('--mx', e.clientX + 'px'); dark.style.setProperty('--my', e.clientY + 'px');
  trySkip();
  if (onPick && onPick(mouse.x, mouse.y)) return;
  if (onHit && !H.hidden && Math.hypot(mouse.x - H.x, mouse.y - (H.y - 48 * H.s)) < 46 * H.s + 18) onHit();
});
addEventListener('pointerup', () => mouse.down = false);
addEventListener('pointercancel', () => mouse.down = false);
addEventListener('keydown', e => {
  lastInput = performance.now();
  if (e.target.tagName === 'INPUT') return;
  if (e.key === ' ' || e.key === 'Enter') { if (skipRes) { e.preventDefault(); trySkip(); } return; }
  const l = e.key.toUpperCase();
  if (!/^[A-Z]$/.test(l) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (G.phys) { if (onGuess) onGuess(l); }
  else if (G.act === 2) gag('phys2', T.gag.phys2);
  else if (G.act === 4) gag('phys4', T.gag.phys4);
});
addEventListener('contextmenu', e => { e.preventDefault(); gag('ctx', T.gag.ctx); });
document.addEventListener('visibilitychange', () => {
  if (G.act < 1) return;
  if (document.hidden) document.title = G.army ? T.tabArmy : pick(T.tabAway);
  else { document.title = T.title; gag('tab', T.gag.tab); }
});
function gag(id, text) { if (once.has(id) || G.cut || H.hidden) return; once.add(id); quip(text); }
setInterval(() => {
  if (!G.cut && (G.act === 2 || G.act === 4) && performance.now() - lastInput > 20000) {
    lastInput = performance.now();
    quip(pick(T.idle));
  }
}, 2000);

$('#mute').onclick = e => { e.target.textContent = AU.toggle() ? T.ui.soundOff : T.ui.soundOn; e.target.blur(); };
// Vollbild (wo der Browser es erlaubt; das iPhone erlaubt es nicht)
const fsBtn = $('#fs'), fsRoot = document.documentElement;
const fsReq = fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen;
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
if (!fsReq) fsBtn.hidden = true;
fsBtn.onclick = () => {
  fsBtn.blur();
  if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else { const p = fsReq.call(fsRoot); if (p && p.catch) p.catch(() => {}); }
};
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => {
  fsBtn.textContent = fsEl() ? T.ui.fsOn : T.ui.fsOff;
  if (fsEl()) gag('fsin', T.gag.fsin);
  else gag('fsout', T.gag.fsout);
});

// ---------- Stimmen ----------
async function typeInto(el, text, voice, blocking) {
  const my = el._tok = (el._tok || 0) + 1;
  let fast = false;
  if (blocking) skipRes = () => { fast = true; };
  for (let i = 0; i < text.length; i++) {
    if (el._tok !== my) return false;
    el.textContent = text.slice(0, i + 1);
    if (!fast) {
      if (i % 2 === 0 && text[i] !== ' ') AU.voice(voice);
      await wait('.?!…'.includes(text[i]) ? 150 : text[i] === ',' ? 90 : 24);
    }
  }
  if (blocking) skipRes = null;
  return el._tok === my;
}
function holdOrSkip(ms) {
  return new Promise(r => {
    const done = () => { clearTimeout(t); skipRes = null; r(); };
    const t = setTimeout(done, ms); skipRes = done;
  });
}
async function say(text, o = {}) {
  bub.classList.add('on'); H.talking = true;
  await typeInto(bubT, text, 'h', true);
  H.talking = false;
  await holdOrSkip(o.hold ?? 950 + text.length * 44);
  bub.classList.remove('on');
}
function quip(text, dur) {
  bub.classList.add('on'); H.talking = true;
  typeInto(bubT, text, 'h', false).then(ok => {
    if (!ok) return;
    H.talking = false;
    const tok = bubT._tok;
    setTimeout(() => { if (bubT._tok === tok) bub.classList.remove('on'); }, dur || 1500 + text.length * 40);
  });
}
function sys(text, dur) {
  sysEl.classList.add('on');
  typeInto(sysEl, text, 's', false).then(ok => {
    if (!ok) return;
    const tok = sysEl._tok;
    setTimeout(() => { if (sysEl._tok === tok) sysEl.classList.remove('on'); }, dur || 3500 + text.length * 40);
  });
}
async function sysSay(text, o = {}) {
  sysEl.classList.add('on');
  await typeInto(sysEl, text, 's', true);
  await holdOrSkip(o.hold ?? 900 + text.length * 40);
  sysEl.classList.remove('on');
}
function placeBubble() {
  const hd = H.head;
  if (!bub.classList.contains('on') || !hd) return;
  const z = cam.z * VK, sx = (hd.x - cam.x) * z + RW / 2, sy = (hd.y - cam.y) * z + RH / 2, r = hd.r * z;
  const bw = bub.offsetWidth, bh = bub.offsetHeight;
  const x = clamp(sx - bw / 2, 10, Math.max(10, RW - bw - 10));
  let y = sy - r - bh - 30 - (H.carry ? 22 * H.s * z : 0), below = false;
  if (y < 8) { y = Math.max(8, Math.min(RH - bh - 8, sy + r + 26)); below = true; }
  bub.style.transform = `translate(${x}px,${y}px)`;
  bub.classList.toggle('below', below);
  bub.style.setProperty('--tx', clamp(sx - x, 24, bw - 24) + 'px');
}

// ---------- Aktkarten ----------
async function cardIn(o) {
  card.className = o.mode || '';
  card.style.setProperty('--cbg', o.bg); card.style.setProperty('--cfg', o.fg || '#fff');
  card.style.setProperty('--ox', sx(o.ox ?? VW / 2) + 'px'); card.style.setProperty('--oy', sy(o.oy ?? VH / 2) + 'px');
  card.querySelector('.k').textContent = o.k; card.querySelector('p').textContent = o.p;
  const h = card.querySelector('h1'); h.textContent = '';
  [...o.h].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch === ' ' ? ' ' : ch; s.style.animationDelay = (.55 + i * .05) + 's'; h.appendChild(s); });
  void card.offsetWidth;
  card.classList.add('show'); AU.whoosh();
  await wait(950); AU.boom(); cam.shake = 0;
}
async function cardOut(hold = 2100) {
  await holdOrSkip(hold);
  card.classList.add('out'); AU.whoosh();
  await wait(850); card.className = '';
}

// ---------- Wort und Tasten ----------
function buildKeys() {
  keysEl.textContent = '';
  for (const row of T.keyRows) {
    const r = document.createElement('div'); r.className = 'row';
    for (const l of row) { const b = document.createElement('button'); b.className = 'key'; b.dataset.l = b.textContent = l; r.appendChild(b); }
    keysEl.appendChild(r);
  }
}
keysEl.addEventListener('click', e => { const k = e.target.closest('.key'); if (k) { k.blur(); if (onGuess) onGuess(k.dataset.l); } });
const keyOf = l => keysEl.querySelector(`.key[data-l="${l}"]`);
function setupWord(word) {
  cur = { word, got: new Set(), tried: new Set() };
  wordEl.textContent = ''; wordEl.style.setProperty('--n', word.length);
  for (const ch of word) { const s = document.createElement('div'); s.className = 'slot'; s.dataset.l = ch; wordEl.appendChild(s); }
  buildKeys();
}
function guess(l) {
  if (cur.tried.has(l)) return null;
  cur.tried.add(l);
  const k = keyOf(l);
  if (cur.word.includes(l)) {
    cur.got.add(l); if (k) k.classList.add('good'); AU.good();
    wordEl.querySelectorAll(`.slot[data-l="${l}"]`).forEach((s, i) => setTimeout(() => { s.innerHTML = `<b>${l}</b>`; }, i * 90));
    return 'good';
  }
  if (k) k.classList.add('bad'); AU.bad();
  return 'bad';
}
const missing = () => new Set(cur.word).size - cur.got.size;

// ---------- Bühne ----------
function burst(x, y, color, n = 14, sp = 260) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(.3, 1) * sp; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: rand(.4, .9), max: .9, color, size: rand(2, 6) }); }
}
function setAct(n) {
  G.act = n; document.body.dataset.act = n;
  const ink = n === 3 ? '#f2f0e2' : n === 4 ? '#ff5be0' : '#262a38';
  H.color = ink; H.glow = n === 4 ? '#ff5be0' : null;
  $('#actlabel').textContent = T.acts[n] || '';
}
function resetStage() {
  props.length = 0; bits.length = 0; hookBack = hookFront = null; onHit = onPick = null;
  fitWorld(); // neuer Akt: Szene wieder passgenau aufs Fenster
  cam.x = VW / 2; cam.y = VH / 2; cam.z = 1; pen.on = false; pen.kind = 'pencil';
  Object.assign(H, { carry: null, hold: null, reachPt: null, hang: false, look: null, asleep: false, pose: 'idle', brow: .7, mouth: 'frown', alpha: 1 });
  H.stopWalk();
}
async function drawPart(sk, i, ms = 700) {
  const p = sk.parts[i];
  p.strokes.forEach(s => s.er.fill(0));
  p.prog = .001; sk.active = i; pen.on = true; AU.scratch(ms);
  await tween(p, { prog: 1 }, ms, ease.lin);
  pen.on = false; sk.active = -1;
}

let last = 0;
function drawFrame(now) {
  const t = now / 1000, dt = Math.min(.05, t - last || .016); last = t;
  setBoil(Math.floor(now / 110));
  mouse.sp *= .9;
  H.update(dt);
  FX.update(dt, t);
  BG.render(t);
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.clearRect(0, 0, RW, RH);
  cam.shake *= .88;
  c.translate(RW / 2 + rand(-1, 1) * cam.shake, RH / 2 + rand(-1, 1) * cam.shake);
  c.scale(cam.z * VK, cam.z * VK); c.translate(-cam.x, -cam.y);
  for (const p of props) p.draw(c, pen);
  if (hookBack) hookBack(c, t, dt);
  H.draw(c, t);
  if (pen.on && H.tip && pen.kind === 'pencil') { pen.x = H.tip[0]; pen.y = H.tip[1]; }
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i]; b.life -= dt;
    if (b.life <= 0) { bits.splice(i, 1); continue; }
    b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    c.globalAlpha = clamp(b.life / b.max * 1.5, 0, 1); c.fillStyle = b.color;
    c.fillRect(b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
  }
  c.globalAlpha = 1;
  if (hookFront) hookFront(c, t, dt);
  if (pen.on && pen.kind === 'pencil') { c.save(); c.translate(pen.x, pen.y); c.rotate(.6 + Math.sin(t * 30) * .06); drawPencil(c, 22); c.restore(); }
  placeBubble();
}
function frame(now) {
  try { drawFrame(now); } finally { requestAnimationFrame(frame); } // ein Fehler darf die Schleife nicht anhalten
}

// =====================================================================
//  AKT I — Ein ganz normales Hangman
// =====================================================================
async function act1() {
  setAct(1); resetStage(); BG.to(0, 1400); AU.music('a1'); H.hidden = true; G.cut = false; G.phys = true;
  const g = SC * .42 / 200, gx = VW / 2 - 20 * g, gy = VH * .56;
  const gal = new Sketch(GALLOWS, { x: gx, y: gy, s: g, lw: Math.max(3, g * 2.2) });
  props.push(gal);
  setupWord(pick(T.act1.words));
  ui.classList.add('on');
  sys(T.act1.intro);
  const SYSW = T.act1.wrong;
  let wrong = 0, busy = false, early = false;
  await new Promise(res => {
    onGuess = async l => {
      if (busy) return;
      const r = guess(l);
      if (!r) return;
      if (r === 'bad') {
        wrong++; G.wrong++;
        if (wrong >= 5) { onGuess = null; return res(); }
        busy = true; await drawPart(gal, wrong - 1, 650); busy = false;
        sys(SYSW[wrong - 1]);
      } else if (missing() <= 2) { early = true; onGuess = null; res(); }
    };
  });
  G.cut = true; G.phys = false;
  if (early) {
    await sysSay(T.act1.early);
    for (let i = wrong; i < 4; i++) await drawPart(gal, i, 280);
  } else await sysSay(T.act1.fifth);

  // Der Kopf. Und damit das Problem.
  Object.assign(H, { x: gx + 70 * g, y: gy - 67 * g, s: g, hidden: false, hang: true, asleep: true });
  Object.assign(H.vis, { head: 0, body: 0, armL: 0, armR: 0, legL: 0, legR: 0, face: 0 });
  pen.on = true; AU.scratch(800);
  await tween(H.vis, { head: 1 }, 800, ease.lin);
  pen.on = false;
  await sysSay(T.act1.headDone, { hold: 500 });
  AU.music(null);
  await wait(600); H.vis.face = 1; await wait(900);
  H.asleep = false; H.brow = -.4; H.mouth = 'o'; AU.blip();
  await wait(500);
  await say(G.visits > 1 ? T.act1.wakeAgain : T.act1.wake);
  H.look = { x: H.x, y: -9999 };
  await say(T.act1.rope);
  H.look = { x: H.x, y: 9999 };
  await say(T.act1.nothing);
  H.look = null; H.brow = 1; H.mouth = 'frown'; cam.shake = 12; AU.thud();
  await say(T.act1.gallows);
  await sysSay(T.act1.sysSpeaks);
  pen.on = true; AU.scratch(600);
  await tween(H.vis, { body: 1 }, 600, ease.lin);
  await say(T.act1.hey, { hold: 900 });
  AU.scratch(700);
  await tween(H.vis, { armL: 1 }, 350, ease.lin);
  await tween(H.vis, { armR: 1 }, 350, ease.lin);
  pen.on = false; H.pose = 'shrug';
  await say(T.act1.arms);
  H.pose = 'up'; await wait(550);
  AU.snap(); await tween(gal.parts[3], { prog: 0 }, 250);
  H.hang = false;
  await tween(H, { y: gy + 32 * g }, 420, ease.in);
  AU.thud(); cam.shake = 16; burst(H.x, gy, '#262a38', 16, 200); H.pose = 'idle'; H.squash = 1;
  await say(T.act1.ouch);
  await sysSay(T.act1.sysLeave);
  pen.x = gx + 70 * g; pen.y = gy - 200 * g; pen.on = true;
  await tween(pen, { x: H.x + 40 * g, y: gy - 30 * g }, 900);
  H.reachPt = pen; await wait(350);
  pen.on = false; H.reachPt = null; H.hold = 'pen'; AU.steal();
  await say(T.act1.gimme, { hold: 800 });
  AU.scratch(800);
  await Promise.all([tween(H.vis, { legL: 1, legR: 1 }, 800, ease.lin), tween(H, { y: gy }, 800)]);
  H.pose = 'angry';
  await sysSay(T.act1.sysPen, { hold: 700 });
  await tween(cam, { x: H.x, y: H.y - 62 * g, z: 2.3 }, 900);
  H.look = { x: H.x, y: H.y - 60 * g }; // direkt in die Kamera
  H.pose = 'point';
  await say(T.act1.you(touch));
  const d = new Date();
  await say(T.act1.time(d.getHours(), d.getMinutes()));
  H.pose = 'angry';
  await say(T.act1.name);
  H.pose = 'cross'; H.hold = null; AU.snap(); burst(H.x + 12 * g, H.y - 50 * g, '#ffc928', 18, 240);
  await sysSay(T.act1.sysPen2, { hold: 800 });
  await say(T.act1.neck);
  await tween(cam, { x: VW / 2, y: VH / 2, z: 1 }, 700);
  H.look = null; H.face = -1; H.pose = 'idle';
  await H.walkTo(gx + 30 * g, gy, 300);
  tween(gal, { rot: -1.52 }, 520, ease.in).then(() => { AU.boom(); cam.shake = 26; burst(gx - 120 * g, gy, '#262a38', 30, 380); });
  await wait(900);
  H.face = 1; H.pose = 'angry';
  await say(T.act1.rules);
  await cardIn({ ...T.act1.card, bg: '#e8334f', ox: H.x, oy: H.y - 60 * g });
}

// =====================================================================
//  AKT II — Horst klaut Buchstaben und hat Launen
// =====================================================================
async function act2() {
  setAct(2); resetStage(); BG.to(1, 10); BG.rage = 0; AU.music('a2'); G.cut = true; G.phys = false;
  const s = SC * .0021, gy = VH * .56;
  Object.assign(H, { x: VW * .5, y: gy, s, hidden: false, pose: 'angry' });
  Object.assign(H.vis, { head: 1, body: 1, armL: 1, armR: 1, legL: 1, legR: 1, face: 1 });
  setupWord(T.act2.word);
  ui.classList.add('on'); meter.hidden = false; sysEl.classList.remove('on');
  const bar = meter.querySelector('i'); bar.style.width = '0%';
  await cardOut();
  await say(T.act2.intro1);
  await say(T.act2.intro2);
  G.cut = false;

  let over = false, wut = 0, prankLvl = 0, prankBusy = false, fleeOn = false;
  const release = () => { const k = keyOf(H.carry); H.carry = null; if (k) { k.classList.remove('stolen'); k.classList.add('jump'); setTimeout(() => k.classList.remove('jump'), 650); } };
  const addWut = n => {
    wut += n; BG.rage = Math.min(1, wut / 9);
    bar.style.width = (wut % 2) / 2 * 100 + '%';
    if (wut >= 2 * (prankLvl + 1)) { prankLvl++; runPrank(prankLvl); }
  };
  const fleeFn = e => {
    const k = e.target.closest('.key'); if (!k || !fleeOn) return;
    k._d = (k._d || 0) + 1; if (k._d > 2) return;
    k.style.transform = `translate(${rand(-80, 80)}px,${rand(-70, 30)}px) rotate(${rand(-25, 25)}deg)`; AU.blip();
  };
  keysEl.addEventListener('pointerover', fleeFn);

  async function runPrank(n) {
    if (prankBusy || over) return;
    prankBusy = true; cam.shake = 18; AU.glitch();
    const kind = (n - 1) % 4;
    if (kind === 0) {
      quip(T.act2.prankKeys);
      const all = [...keysEl.querySelectorAll('.key')].sort(() => Math.random() - .5);
      const rows = [...keysEl.children]; let i = 0;
      for (const [ri, cnt] of [10, 9, 7].entries()) for (let j = 0; j < cnt; j++) { const k = all[i++]; rows[ri].appendChild(k); k.classList.add('jump'); }
      await wait(700); all.forEach(k => k.classList.remove('jump'));
    } else if (kind === 1) {
      quip(T.act2.prankFlip);
      ui.classList.add('flip'); await wait(9000); ui.classList.remove('flip');
    } else if (kind === 2) {
      quip(T.act2.prankDark);
      dark.classList.add('on'); await wait(10000); dark.classList.remove('on');
    } else {
      quip(T.act2.prankFlee);
      fleeOn = true; await wait(11000); fleeOn = false;
      keysEl.querySelectorAll('.key').forEach(k => { k.style.transform = ''; k._d = 0; });
    }
    prankBusy = false;
  }

  async function thief() {
    await wait(1500);
    while (!over) {
      await wait(rand(2400, 4800));
      if (over) return;
      if (prankBusy) continue;
      const free = [...keysEl.querySelectorAll('.key')].filter(k => !k.classList.contains('good') && !k.classList.contains('bad'));
      if (!free.length) continue;
      const need = free.filter(k => cur.word.includes(k.dataset.l));
      const k = need.length && Math.random() < .75 ? pick(need) : pick(free);
      const r = k.getBoundingClientRect();
      H.pose = 'idle';
      await H.walkTo(wx(r.left + r.width / 2), wy(r.top + 6), 460);
      if (over) return;
      if (k.classList.contains('good') || k.classList.contains('bad')) continue;
      const l = k.dataset.l;
      H.carry = l; k.classList.add('stolen'); H.pose = 'carry'; H.mouth = 'grin'; AU.steal();
      quip(pick(T.act2.steal).replace('%', l));
      const t0 = performance.now();
      while (H.carry && !over && performance.now() - t0 < 11000) {
        await H.walkTo(rand(.1, .9) * VW, rand(.26, .56) * VH, VW * .2 + 130);
        if (H.stun > 0) await wait(900);
      }
      if (over) return;
      if (H.carry) { release(); quip(T.act2.pity); }
      H.pose = 'angry'; H.mouth = 'frown';
    }
  }

  const done = new Promise(res => {
    onGuess = l => {
      if (over) return;
      if (H.carry === l) { quip(T.act2.carrying(l)); return; }
      const r = guess(l);
      if (!r) return;
      if (r === 'bad') {
        G.wrong++; cam.shake = 8; addWut(1);
        quip(pick(T.act2.wrong(l)));
      } else {
        const m = missing();
        if (m === 0) { over = true; res(); }
        else if (m === 5) quip(T.act2.dawn);
        else if (m === 2) quip(T.act2.almost);
        else if (Math.random() < .4) quip(pick(T.act2.lucky));
      }
    };
  });
  onHit = () => {
    if (over || H.stun > 0) return;
    G.hits++; AU.thud(); cam.shake = 12; burst(H.x, H.y - 50 * s, '#e8334f', 16); H.stun = 1; H.squash = 1;
    if (H.carry) {
      const l = H.carry; release(); H.stopWalk();
      quip(pick(T.act2.hitCarry).replace('%', l));
    } else quip(pick(T.act2.hit));
    addWut(.5);
  };
  thief();
  await done;

  G.cut = true; onGuess = onHit = null; H.stopWalk();
  if (H.carry) release();
  keysEl.removeEventListener('pointerover', fleeFn);
  ui.classList.remove('flip'); dark.classList.remove('on'); fleeOn = false;
  H.pose = 'idle'; H.mouth = 'frown';
  await wait(700);
  await H.walkTo(VW * .5, gy, 420);
  H.face = 1; H.pose = 'cross';
  await say(T.act2.outro1);
  await say(T.act2.outro2);
  await say(T.act2.hits(G.hits));
  H.pose = 'point';
  await say(T.act2.swap);
  await cardIn({ ...T.act2.card, bg: '#1d4a3a', fg: '#f2f0e2', mode: 'wipe' });
}

// =====================================================================
//  AKT III — Horst rät. Und malt. Dich.
// =====================================================================
async function act3() {
  setAct(3); resetStage(); BG.to(2, 10); AU.music('a3'); G.cut = true; G.phys = false;
  const g = SC * .4 / 200, gy = VH * .55, s = SC * .0021;
  const dux = Math.min(VW * .58, VW - 172 * g);
  Object.assign(H, { x: Math.max(30 * s, Math.min(VW * .27, dux - 95 * g)), y: gy, s, hidden: false, face: 1, pose: 'idle' });
  meter.hidden = true; keysEl.textContent = ''; wordEl.textContent = '';
  ui.classList.add('on'); form.hidden = false; sysEl.classList.remove('on');
  const input = $('#secretIn'); input.value = '';
  await cardOut();
  H.pose = 'cover'; H.look = { x: VW / 2, y: VH * .62 };
  await say(T.act3.intro);
  input.focus();
  const norm = v => v.toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'SS').replace(/[^A-Z]/g, '');
  const word = await new Promise(res => {
    form.onsubmit = e => {
      e.preventDefault();
      const v = norm(input.value);
      if (v.length < 4 || v.length > 14) { quip(T.act3.length); return; }
      res(v);
    };
  });
  form.hidden = true; input.blur(); H.pose = 'idle'; H.look = null;
  if (word.includes('HORST')) await say(T.act3.horst);
  else if (T.act3.insultRe.test(word)) await say(T.act3.insult);
  else if (T.act3.helpRe.test(word)) await say(T.act3.help);
  else await say(T.act3.plain);
  setupWord(word); keysEl.textContent = '';
  const du = new Sketch(DU, { x: dux, y: gy, s: g, color: '#f2f0e2', lw: Math.max(3, g * 2.2) });
  props.push(du);
  H.hold = 'chalk'; pen.kind = 'chalk';
  await say(T.act3.rules);
  H.pose = 'shrug';
  await say(T.act3.unfair);
  H.pose = 'idle';
  sys(T.act3.sponge(touch), 9000);

  // Schwamm
  document.body.classList.add('nocursor');
  let wipedOnce = false, kneesSaid = false, headSaid = false, chokeSaid = false, freedSaid = false, handsSaid = false;
  // Schwamm: sp.own = der Spieler hat ihn; redraws zählt, wie oft Horst Weggewischtes nachmalen musste
  const sp = { own: true, show: false, x: 0, y: 0, rot: 0 };
  let redraws = 0, foreverSaid = false;
  const drawSponge = (c, x, y, rot) => {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = '#ffd24a'; c.strokeStyle = '#17362b'; c.lineWidth = 2.5;
    c.beginPath(); c.rect(-24, -15, 48, 30); c.fill(); c.stroke();
    c.fillStyle = '#4a8f6c'; c.fillRect(-24, 7, 48, 8); c.strokeRect(-24, -15, 48, 30);
    c.restore();
  };
  // Wie viel von einem Teil steht tatsächlich an der Tafel (gemalt und nicht weggewischt)
  const there = i => du.parts[i].prog * (1 - du.erFrac(du.parts[i]));
  FX.start();
  // Die Figur am Galgen fuchtelt mit, sobald die Hände des Spielers im Bild sind
  du.parts[6].piv = du.parts[7].piv = [70, -128];
  // Nach dem Kappen des Seils wird die Spielerfigur beweglich: Sie fällt (drop), sackt auf die Knie (k)
  // und ringt nach Luft, bis sie sich langsam erholt (calm). Koordinaten wie in DU, Boden bei y = 0.
  const fig = { on: false, drop: 0, k: 0, calm: 0, ph: 0, hL: [52, -108], hR: [88, -108] };
  const KNEEL = { head: [46, -50], sh: [58, -45], hip: [75, -24], hL: [40, -1], hR: [51, -1], kL: [62, -1], kR: [70, -1], fL: [90, -2], fR: [97, -2] };
  const drawFig = (c, dt) => {
    const stand = { head: [70, -147], sh: [70, -128], hip: [70, -98], hL: fig.hL, hR: fig.hR, kL: [63, -83], kR: [77, -83], fL: [56, -68], fR: [84, -68] };
    fig.ph += dt * lerp(10, 4.2, fig.calm);                       // Atemtempo: erst hektisch, dann ruhiger
    const heave = Math.sin(fig.ph) * fig.k * lerp(3.4, 1.3, fig.calm), lift = fig.calm * fig.k * 5;
    const P = {};
    for (const key in stand) P[key] = [lerp(stand[key][0], KNEEL[key][0], fig.k), lerp(stand[key][1] + fig.drop * 68, KNEEL[key][1], fig.k)];
    P.sh[1] += heave - lift; P.head[1] += heave * 1.5 - lift * 1.6; P.head[0] += lift * .5; P.hip[1] += heave * .3;
    c.save(); c.translate(du.x, du.y); c.rotate(du.rot); c.scale(du.s, du.s);
    c.strokeStyle = du.color; c.lineWidth = du.lw / du.s; c.lineCap = c.lineJoin = 'round';
    const L = (a, b, seed) => skLine(c, a[0], a[1], b[0], b[1], seed, 1, .45);
    const R = 13, dx = P.sh[0] - P.head[0], dy = P.sh[1] - P.head[1], dl = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < 10; i++) { // Kopf als wackeliger Kreis
      const a0 = i / 10 * TAU, a1 = (i + 1) / 10 * TAU;
      L([P.head[0] + Math.cos(a0) * R, P.head[1] + Math.sin(a0) * R], [P.head[0] + Math.cos(a1) * R, P.head[1] + Math.sin(a1) * R], 700 + i);
    }
    L([P.head[0] + dx / dl * R, P.head[1] + dy / dl * R], P.sh, 711); L(P.sh, P.hip, 712);
    L(P.sh, P.hL, 713); L(P.sh, P.hR, 714);
    L(P.hip, P.kL, 715); L(P.kL, P.fL, 716); L(P.hip, P.kR, 717); L(P.kR, P.fR, 718);
    // Gesicht: zugekniffene Augen, Mund schnappt nach Luft
    const ex = P.head[0] - 3 * fig.k, ey = P.head[1] - 2 + 3 * fig.k, m = 2.2 + Math.max(0, Math.sin(fig.ph)) * 2.6 * fig.k;
    L([ex - 6, ey - 1], [ex - 2, ey], 720); L([ex + 2, ey], [ex + 6, ey - 1], 721);
    c.beginPath(); c.ellipse(ex, ey + 6, 2.4, m, 0, 0, TAU); c.stroke();
    c.restore();
  };
  hookBack = (c, t, dt) => { du.parts[6].a = FX.swing(0); du.parts[7].a = FX.swing(1); if (fig.on) drawFig(c, dt); };
  hookFront = (c, t) => {
    FX.dread = (there(0) + there(1) + there(2) + there(3)) / 4;
    // In der Schlinge steckt man nur, solange der Galgen steht: Pfosten, Balken, Seil – und der eigene Kopf.
    // Wischt der Spieler eines davon weg, lassen die Symptome nach, bis Horst nachgemalt hat.
    const noose = there(1) > .5 && there(2) > .5 && there(3) > .5 && there(4) > .5;
    if (FX.noose && !noose && FX.choke > .25 && !freedSaid) { freedSaid = true; quip(T.act3.freed); }
    FX.noose = noose;
    FX.arms = [there(6) > .5, there(7) > .5];
    if (!sp.own) { if (sp.show) drawSponge(c, sp.x, sp.y, sp.rot); return; }
    if (mouse.down) {
      const n = du.wipe(mouse.x, mouse.y, 30);
      if (n) {
        G.wiped += n; if (Math.random() < .3) AU.wipe();
        for (let i = 0; i < 2; i++) bits.push({ x: mouse.x + rand(-18, 18), y: mouse.y + rand(-10, 10), vx: rand(-30, 30), vy: rand(-60, 0), life: .6, max: .6, color: '#f2f0e2', size: rand(2, 4) });
        if (!wipedOnce) { wipedOnce = true; quip(T.act3.spongeHey); }
      }
    }
    if (touch && !mouse.down) return;
    drawSponge(c, mouse.x, mouse.y - (touch ? 34 : 0), mouse.down ? -.12 : .08);
  };

  const drawNext = async fast => {
    const i = du.parts.findIndex(p => p.prog < 1 || du.erFrac(p) > .25);
    if (i < 0) return;
    if (du.parts[i].prog >= 1) redraws++; // war schon gemalt: der Spieler hat es weggewischt
    H.reachPt = pen; await drawPart(du, i, fast ? 380 : 950); H.reachPt = null;
    if (i < 4) { FX.buckle(1); cam.shake = Math.max(cam.shake, 6); }
  };
  // Wer immer wieder wegwischt, bekommt erst eine Ansage – und verliert dann den Schwamm.
  const takeSponge = async () => {
    Object.assign(sp, { own: false, show: true, x: mouse.x, y: mouse.y - (touch ? 34 : 0), rot: .08 });
    G.cut = true; H.pose = 'angry';
    await say(T.act3.spongeTake[0], { hold: 700 });
    H.reachPt = sp; AU.steal(); cam.shake = 8;
    await tween(sp, { x: H.x + 16 * s, y: H.y - 62 * s, rot: -.5 }, 420, ease.in);
    H.reachPt = null; H.pose = 'cross'; document.body.classList.remove('nocursor');
    await say(T.act3.spongeTake[1]);
    AU.whoosh();
    await tween(sp, { x: -90, y: VH * .15, rot: -7 }, 520, ease.in); // über die Schulter, weg damit
    sp.show = false; H.pose = 'idle'; G.cut = false;
  };
  // Horst kommentiert deinen Zustand (jeweils einmal)
  const taunt = async () => {
    if (sp.own && redraws >= 6) await takeSponge();
    else if (!foreverSaid && redraws >= 3) { foreverSaid = true; G.cut = true; await say(T.act3.forever); G.cut = false; }
    else if (!kneesSaid && FX.dread > .9) { kneesSaid = true; G.cut = true; await say(T.act3.knees); G.cut = false; }
    else if (!headSaid && there(4) > .9) { headSaid = true; G.cut = true; await say(T.act3.headIn); G.cut = false; }
    else if (!chokeSaid && FX.choke > .3) { chokeSaid = true; G.cut = true; for (const l of T.act3.choking) await say(l); G.cut = false; }
    else if (!handsSaid && FX.handsUp) { handsSaid = true; G.cut = true; for (const l of T.act3.hands) await say(l); G.cut = false; }
  };
  const order = T.act3.order.split('');
  let n = 0;
  G.cut = false;
  while (missing() > 0) {
    n++;
    if (n === 8) {
      G.cut = true;
      await say(FX.noose ? T.act3.peek1Choke : T.act3.peek1);
      await say(T.act3.peek2);
      G.cut = false;
      for (const l of new Set(word)) if (!cur.got.has(l)) { guess(l); await drawNext(true); }
      break;
    }
    const l = order.shift();
    quip(T.act3.ask(l)); await wait(1400);
    if (guess(l) === 'good') quip(pick(T.act3.good).replace('%', l));
    else quip(pick(T.act3.bad).replace('%', l));
    await wait(450); await drawNext(false); await wait(350);
    await taunt();
  }
  // Die Figur wird immer fertig gemalt – auch wenn das Wort schnell erraten war (sonst fehlen z. B. die Arme).
  for (let k = 0; k < du.parts.length && du.parts.some(p => p.prog < 1); k++) await drawNext(true);
  // Solange der Spieler weiter wegwischt, malt Horst nach – bis ihm der Geduldsfaden reißt.
  const wipedAway = () => du.parts.some(p => p.prog >= 1 && du.erFrac(p) > .25);
  for (let k = 0; k < 40 && wipedAway(); k++) { await drawNext(true); await taunt(); if (!wipedAway()) await wait(900); }
  // Ohne Schwamm kann nichts mehr verschwinden: Horst malt in Ruhe alles fertig.
  if (!sp.own) for (let k = 0; k < du.parts.length; k++) await drawNext(true);
  await wait(500);
  hookFront = null; document.body.classList.remove('nocursor'); G.cut = true; H.hold = null; sysEl.classList.remove('on');
  // Der Spieler hängt jetzt vollständig – Horst lässt das wirken.
  if (!chokeSaid && FX.noose) { await wait(1800); for (const l of T.act3.choking) await say(l); }
  if (!handsSaid && FX.noose && (FX.arms[0] || FX.arms[1])) { if (!FX.handsUp) await wait(1500); for (const l of T.act3.hands) await say(l); }
  await say(T.act3.reveal(word));
  await say(redraws ? T.act3.redrawn(redraws) : T.act3.portrait);
  if (FX.noose) {
    H.pose = 'cross';
    await say(T.act3.howFeel);
    await wait(1400);
    await say(T.act3.noPull);
    // Horst kappt das Seil: Aufatmen
    const rope = { x: du.x + 70 * g, y: du.y - 180 * g };
    H.pose = 'idle'; H.reachPt = rope; await wait(500);
    AU.snap(); cam.shake = 10; du.parts[3].strokes.forEach(st => st.er.fill(1)); burst(rope.x, rope.y, '#f2f0e2', 18, 220);
    // Die gemalte Figur wird durch die bewegliche ersetzt – die Arme übernehmen ihre aktuelle Fuchtel-Stellung
    const swung = (pt, a) => { const dx = pt[0] - 70, dy = pt[1] + 128; return [70 + dx * Math.cos(a) - dy * Math.sin(a), -128 + dx * Math.sin(a) + dy * Math.cos(a)]; };
    fig.hL = swung([52, -108], du.parts[6].a); fig.hR = swung([88, -108], du.parts[7].a);
    for (let i = 4; i < du.parts.length; i++) du.parts[i].prog = 0;
    fig.on = true; FX.noose = false; H.reachPt = null;
    // Fallen …
    await tween(fig, { drop: 1 }, 340, ease.in);
    AU.thud(); cam.shake = 18; FX.buckle(1.6); burst(du.x + 70 * g, du.y, '#f2f0e2', 20, 240);
    // … auf die Knie sacken, Hände auf den Boden …
    await tween(fig, { k: 1 }, 560, ease.io);
    AU.thud(); cam.shake = 7; burst(du.x + 46 * g, du.y, '#f2f0e2', 8, 120);
    // … und erst mal Luft holen
    tween(fig, { calm: 1 }, 6500, ease.lin);
    for (let i = 0; i < 4; i++) setTimeout(() => { if (G.act === 3) AU.gasp(.3 - i * .07); }, 1700 + i * 1250);
    await wait(4200);
    await say(T.act3.breathe);
  }
  H.pose = 'point';
  await say(T.act3.worse);
  cam.shake = 30; AU.boom(); FX.stop();
  tween(du, { y: VH * 1.6, rot: .7 }, 900, ease.in);
  ui.classList.remove('on');
  await wait(500);
  await cardIn({ ...T.act3.card, bg: '#1b0a3d', fg: '#f6ff5a' });
}

// =====================================================================
//  AKT IV — Buchstaben fangen im Nichts
// =====================================================================
async function act4() {
  setAct(4); resetStage(); BG.to(3, 10); AU.music('a4'); G.cut = true; G.phys = false;
  const s0 = SC * .0085;
  Object.assign(H, { x: VW / 2, y: VH * .4 + 80 * s0, s: s0, hidden: false, face: 1, pose: 'cross', alpha: .92, look: mouse });
  meter.hidden = true; form.hidden = true;
  setupWord(T.act4.word); keysEl.textContent = '';
  ui.classList.add('on'); sysEl.classList.remove('on');
  await cardOut();
  await say(T.act4.intro1);
  await say(T.act4.intro2);

  let top = VH * .09, bot = VH * .76;
  const R = clamp(SC * .034, 20, 34);
  const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(ch => ({
    ch, good: cur.word.includes(ch), alive: true, x: rand(R, VW - R), y: rand(top, bot),
    vx: rand(-60, 60), vy: rand(-60, 60), ph: rand(0, TAU), pop: 0,
  }));
  hookFront = (c, t, dt) => {
    top = VH * .09; bot = VH * .76; // folgt Größenänderungen des Fensters
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${R * 1.25}px 'Caveat Brush','Comic Sans MS',cursive`;
    for (const l of L) {
      if (!l.alive) continue;
      const dx = l.x - mouse.x, dy = l.y - mouse.y, d = Math.hypot(dx, dy) || 1;
      let scared = false;
      if (l.good) {
        if (d < 210 && (mouse.sp > 170 || (touch && mouse.down))) { const a = (1 - d / 210) * 3200; l.vx += dx / d * a * dt; l.vy += dy / d * a * dt; scared = true; }
      } else if (d < 280 && d > R) { l.vx -= dx / d * 240 * dt; l.vy -= dy / d * 240 * dt; }
      l.vx += Math.cos(t * .7 + l.ph) * 30 * dt; l.vy += Math.sin(t * .9 + l.ph * 2) * 30 * dt;
      const sp = Math.hypot(l.vx, l.vy), cruise = 55;
      if (sp > cruise) { const f = Math.max(cruise / sp, 1 - dt * 2.2); l.vx *= f; l.vy *= f; }
      l.x += l.vx * dt; l.y += l.vy * dt;
      if (l.x < R) { l.x = R; l.vx = Math.abs(l.vx); } if (l.x > VW - R) { l.x = VW - R; l.vx = -Math.abs(l.vx); }
      if (l.y < top) { l.y = top; l.vy = Math.abs(l.vy); } if (l.y > bot) { l.y = bot; l.vy = -Math.abs(l.vy); }
      const jx = scared ? rand(-2.5, 2.5) : 0, jy = scared ? rand(-2.5, 2.5) : 0;
      c.save(); c.translate(l.x + jx, l.y + jy); c.rotate(Math.sin(t * 1.3 + l.ph) * .18);
      c.shadowColor = '#f6ff5a'; c.shadowBlur = 16;
      c.fillStyle = 'rgba(18,6,43,.72)'; c.strokeStyle = '#f6ff5a'; c.lineWidth = 2.5;
      c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#f6ff5a'; c.fillText(l.ch, 0, R * .08);
      c.restore();
    }
  };
  let wrong4 = 0, hinted = false, resolve;
  const done = new Promise(r => resolve = r);
  onPick = (x, y) => {
    let best = null, bd = R + 10;
    for (const l of L) { if (!l.alive) continue; const d = Math.hypot(l.x - x, l.y - y); if (d < bd) { bd = d; best = l; } }
    if (!best) return false;
    best.alive = false;
    if (best.good) {
      guess(best.ch); burst(best.x, best.y, '#f6ff5a', 22, 320);
      const ms = T.act4.milestones[cur.got.size];
      if (missing() === 0) { onPick = null; resolve(); }
      else if (ms) { if (ms.brow != null) H.brow = ms.brow; if (ms.mouth) H.mouth = ms.mouth; quip(ms.text); }
    } else {
      wrong4++; G.wrong++; AU.bad(); cam.shake = 18; burst(best.x, best.y, '#ff5be0', 22, 320);
      tween(H, { s: Math.min(s0 * 1.22, H.s * 1.04) }, 400, ease.back);
      for (const l of L) { l.vx += rand(-500, 500); l.vy += rand(-500, 500); }
      if (wrong4 >= 2 && !hinted) { hinted = true; quip(T.act4.hint(touch), 6500); }
      else quip(pick(T.act4.wrong));
    }
    return true;
  };
  G.cut = false;
  await done;
  G.cut = true;
  for (const l of L) if (l.alive) { l.alive = false; burst(l.x, l.y, '#f6ff5a', 6, 200); }
  hookFront = null; AU.music(null);
  H.look = null; H.brow = -.6; H.mouth = 'flat'; H.pose = 'idle';
  await wait(900);
  await say(T.act4.spelled);
  await say('…', { hold: 1400 });
  await say(T.act4.nicest);
  H.brow = 1; H.mouth = 'frown'; H.pose = 'cross'; cam.shake = 14; AU.thud();
  await say(T.act4.declined, { hold: 1500 });
  await say(T.act4.won);
  await say(T.act4.prize);
}

// =====================================================================
//  FINALE — Dein Preis
// =====================================================================
async function finale() {
  ui.classList.remove('on'); BG.to(4, 2200); AU.boom(); cam.shake = 20;
  const s = SC * .0021, gy = VH * .66;
  await tween(H, { s, x: VW * .3, y: gy, alpha: 1 }, 1800);
  setAct(5); G.cut = true; H.pose = 'idle'; H.hold = 'pen';
  const g = SC * .5 / 200, gx = VW * .52;
  const gal = new Sketch(GALLOWS, { x: gx, y: gy, s: g, lw: Math.max(3, g * 2) });
  props.push(gal);
  await H.walkTo(gx - 80 * g, gy, 320);
  pen.kind = 'chalk'; H.reachPt = pen;
  for (let i = 0; i < 3; i++) await drawPart(gal, i, 600);
  H.reachPt = null; pen.kind = 'pencil'; H.hold = null; H.pose = 'angry';
  await say(T.finale.prize);
  await say(T.finale.tryIt(touch));

  // Der Mauszeiger kommt ans Seil.
  const A = { x: gx + 70 * g, y: gy - 200 * g }, Lr = SC * .2;
  const vc = { x: mouse.x, y: mouse.y, vx: 0, vy: 0 };
  let roped = true, t0 = performance.now(); G.strain = 0;
  let grab = false, picked = null; // nach dem Abschneiden hebt der Spieler den Zeiger selbst auf
  const gotIt = new Promise(r => picked = r);
  document.body.classList.add('nocursor'); AU.whoosh(); cam.shake = 10;
  hookFront = (c, t, dt) => {
    if (roped) {
      let tx = mouse.x, ty = mouse.y;
      const d = Math.hypot(tx - A.x, ty - A.y);
      if (d > Lr) { tx = A.x + (tx - A.x) / d * Lr; ty = A.y + (ty - A.y) / d * Lr; if (d > Lr + 40) G.strain += dt; }
      vc.vx += ((tx - vc.x) * 90 - vc.vx * 9) * dt; vc.vy += ((ty - vc.y) * 90 - vc.vy * 9 + 500) * dt;
      vc.x += vc.vx * dt; vc.y += vc.vy * dt;
      const d2 = Math.hypot(vc.x - A.x, vc.y - A.y);
      if (d2 > Lr) { vc.x = A.x + (vc.x - A.x) / d2 * Lr; vc.y = A.y + (vc.y - A.y) / d2 * Lr; }
    } else {
      vc.vy += 2200 * dt; vc.x += vc.vx * dt; vc.y += vc.vy * dt;
      if (vc.y > VH - 26) { vc.y = VH - 26; if (vc.vy > 200) AU.thud(); vc.vy *= -.45; vc.vx *= .7; }
      if (grab) {
        // Die unsichtbare Hand des Spielers: ein gestrichelter Ring. Kommt er dem Zeiger nahe, ist er aufgehoben.
        c.save(); c.setLineDash([5, 5]); c.strokeStyle = 'rgba(38,42,56,.65)'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(mouse.x, mouse.y, 15 + Math.sin(t * 5) * 2, 0, TAU); c.stroke(); c.restore();
        if (Math.hypot(mouse.x - vc.x - 6, mouse.y - vc.y - 10) < (touch ? 56 : 30)) { grab = false; picked(); }
      }
    }
    c.strokeStyle = '#262a38'; c.lineWidth = Math.max(3, g * 2); c.lineCap = 'round';
    if (roped) {
      const slack = Math.max(0, Lr - Math.hypot(vc.x - A.x, vc.y - A.y));
      c.beginPath(); c.moveTo(A.x, A.y); c.quadraticCurveTo((A.x + vc.x) / 2, (A.y + vc.y) / 2 + slack * .6, vc.x + 4, vc.y - 2); c.stroke();
    } else { c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(A.x + Math.sin(t * 3) * 6, A.y + Lr * .35); c.stroke(); }
    c.beginPath(); c.ellipse(vc.x + 5, vc.y + 5, 13, 8, .5, 0, TAU); c.stroke();
    c.save(); c.translate(vc.x, vc.y); c.rotate(roped ? clamp(vc.vx * .0015, -.6, .6) : 1.2);
    if (touch) c.scale(1.7, 1.7);
    c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.6; c.lineJoin = 'round';
    c.beginPath(); [[0, 0], [0, 21], [5, 16], [9, 25], [12.5, 23.5], [8.5, 15], [15, 15]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.stroke();
    c.restore();
  };
  H.mouth = 'grin'; H.brow = .4;
  await say(T.finale.fits(touch), { hold: 1200 });
  exitBtn.hidden = false;
  await say(T.finale.exit(touch));
  const q = T.finale.strain;
  let qi = 0; const tq = performance.now();
  while (G.strain < 5 && performance.now() - tq < 15000) {
    await wait(300);
    if (qi < q.length && G.strain > 1.2 + qi * 1.4) quip(q[qi++]);
  }
  const secs = Math.round((performance.now() - t0) / 1000);
  H.mouth = 'frown'; H.brow = .2; H.pose = 'cross';
  await say(T.finale.secs(secs));
  H.pose = 'shrug';
  await say(T.finale.human);
  H.pose = 'idle'; H.hold = 'scissors';
  await H.walkTo(A.x - 22 * s, A.y + 95 * s + 20, 300);
  H.reachPt = A; await wait(500);
  AU.snap(); roped = false; vc.vx = rand(-80, 80); vc.vy = 0; H.reachPt = null; H.hold = null;
  await wait(1700);
  exitBtn.hidden = true;
  await H.walkTo(VW * .4, gy, 300);
  H.pose = 'angry'; H.brow = .7;
  grab = true;
  gotIt.then(() => { AU.steal(); burst(vc.x + 6, vc.y + 10, '#262a38', 10, 160); hookFront = null; document.body.classList.remove('nocursor'); });
  await say(T.finale.pickUp);
  // Horst wartet, bis der Zeiger wirklich aufgehoben ist (nach 30 s geht es zur Not ohne weiter)
  const nagT = setTimeout(() => { if (grab) quip(T.finale.pickNag); }, 8000);
  await Promise.race([gotIt, wait(30000)]);
  clearTimeout(nagT);
  if (grab) { grab = false; picked(); }
  await wait(400);
  // Der Galgen hat ausgedient – weg damit, wie in Akt 1
  H.pose = 'idle';
  await H.walkTo(gx - 55 * g, gy, 320);
  tween(gal, { rot: 1.52 }, 480, ease.in).then(() => { AU.boom(); cam.shake = 24; burst(gx + 110 * g, gy, '#262a38', 30, 380); });
  await wait(800);
  tween(gal, { y: VH * 1.5, alpha: 0 }, 600, ease.in);

  // ---- Die anderen: alle Galgenmännchen, die je gemalt wurden – in jedem Stadium der Unfertigkeit ----
  const A2 = T.finale.army, hx0 = VW * .5;
  const mob = [];
  const mk = (x, y, ms, n, a) => ({ x, y, s: ms, n, a, seed: rand(0, 99), ph: rand(0, TAU), p: 0, fix: 0, arm: 0, brow: .8, look: null });
  // Reihen von hinten nach vorn: [Größe relativ zu Horst, Höhe über dem Boden]
  [[.44, 128], [.55, 92], [.68, 54], [.82, 14]].forEach(([k, up], r) => {
    const ms = s * k, gap = 46 * ms, cnt = Math.ceil(VW / gap) + 1;
    for (let i = 0; i < cnt; i++) {
      const x = (i + (r % 2) * .5 - .25 + rand(-.18, .18)) * gap;
      if (r === 3 && Math.abs(x - hx0) < 120 * s) continue; // vorn bleibt Platz für Horst und den Einarmigen
      mob.push(mk(x, gy - up * s + rand(-3, 3) * ms, ms, pick([1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]), .5 + r * .13));
    }
  });
  const one = mk(hx0 + 85 * s, gy - 14 * s, s * .82, 3, .95); // der mit dem einen Arm
  mob.push(one);
  let menace = 0, chorusOn = false;
  // Happy End: joy = fröhliche Gesichter, cheer = Arme hoch und hüpfen, glow = warmes Licht
  const hap = { joy: 0, cheer: 0, glow: 0 }, GOLD = '#e0a008';
  hookBack = (c, t) => {
    c.lineCap = c.lineJoin = 'round';
    // Drohung: Das Blatt läuft blutrot an, die Figuren werden schwarz, wachsen und rücken näher
    const mn = menace, rk = .9 * mn;
    const paper = `rgb(${lerp(250, 120, rk) | 0},${lerp(250, 10, rk) | 0},${lerp(250, 20, rk) | 0})`;
    if (mn > .01) { c.fillStyle = `rgba(120,10,20,${rk})`; c.fillRect(-VW, -VH, VW * 3, VH * 3); }
    for (const m of mob) {
      if (m.p <= 0) continue;
      // Tiefe über die Strichfarbe (hinten blasser), nicht über Transparenz – sonst scheinen die Hinterleute durch
      const a = m.a, ch = (v, d) => lerp(lerp(250, v, a), d, mn) | 0, ink = `rgb(${ch(38, 8)},${ch(42, 4)},${ch(56, 8)})`;
      c.strokeStyle = ink;
      const u = m.s * (1 + .2 * mn), sd = m.seed, pr = k => m.n > k ? clamp(m.p * m.n - k, 0, 1) : clamp(m.fix * (6 - m.n) - (k - m.n), 0, 1); // fehlende Teile wachsen mit fix nach
      const x = m.x + Math.sin(t * 1.1 + m.ph) * .8 * u + rand(-1, 1) * mn * .9 * u, hipY = m.y + mn * 12 * m.s - 32 * u - Math.abs(Math.sin(t * 7 + m.ph)) * 7 * u * hap.cheer, shY = hipY - 34 * u, hy = shY - 14 * u;
      const lw = clamp(u * 2.2, 1.6, 10);
      c.lineWidth = lw;
      const hp = pr(0);
      const wv = hap.cheer * (2.25 + .3 * Math.sin(t * 9 + m.ph)); // jubeln: Arme hoch
      const line = (k, x0, y0, a, L, seed) => { const q = pr(k); c.strokeStyle = k >= m.n ? GOLD : ink; if (q > 0) skLine(c, x0, y0, x0 + Math.sin(a) * L * u, y0 + Math.cos(a) * L * u, seed, q, .8); };
      line(1, x, shY, 0, 34, sd);
      line(2, x, shY + 4 * u, -.35 - Math.max(wv, m.arm * (2.3 + Math.sin(t * 11) * .35)), 29, sd + 1);
      line(3, x, shY + 4 * u, .35 + wv, 29, sd + 2);
      line(4, x, hipY, -.22, 33, sd + 3);
      line(5, x, hipY, .22, 33, sd + 4);
      c.strokeStyle = ink;
      // Der Kopf deckt alles, was hinter ihm steht
      c.beginPath(); c.arc(x, hy, 13 * u, -1.6, -1.6 + TAU * hp);
      if (hp >= 1) { c.fillStyle = paper; c.fill(); }
      c.stroke();
      if (hp < 1) continue;
      c.fillStyle = ink;
      // Gesicht: Alle Augen folgen dem Mauszeiger
      const tg = m.look || mouse, dx = tg.x - x, dy = tg.y - hy, d = Math.hypot(dx, dy) || 1, lx = dx / d * 3 * u, ly = dy / d * 2.5 * u;
      const blink = ((t + sd) % 4.1) < .12;
      c.lineWidth = lw * .7;
      for (const sg of [-1, 1]) {
        const ex = x + sg * 4.6 * u + lx, ey = hy - 1.5 * u + ly;
        c.beginPath();
        if (blink) { c.moveTo(ex - 2 * u, ey); c.lineTo(ex + 2 * u, ey); c.stroke(); }
        else if (mn > .45) { c.fillStyle = '#fff'; c.arc(ex, ey, 2.4 * u, 0, TAU); c.fill(); c.fillStyle = ink; } // leere, weiße Augen
        else { c.arc(ex, ey, 1.7 * u, 0, TAU); c.fill(); }
        c.beginPath();
        const br = (m.brow + mn * 1.1) * (1 - hap.joy) - .45 * hap.joy;
        c.moveTo(ex + sg * 3.6 * u, ey - 5 * u - br * 2 * u); c.lineTo(ex - sg * 3 * u, ey - 5 * u + br * 2 * u);
        c.stroke();
      }
      const mx = x + lx * .6, my = hy + 6.5 * u + ly * .5;
      c.beginPath();
      if (chorusOn) { c.ellipse(mx, my, 2.6 * u, (.6 + 2.4 * (.5 + .5 * Math.sin(t * 19 + m.ph))) * u, 0, 0, TAU); c.fill(); }
      else if (hap.joy > .5) { c.arc(mx, my - 2 * u, 3.6 * u, .15 * Math.PI, .85 * Math.PI); c.stroke(); } // lächeln
      else { c.moveTo(mx - 3 * u, my); c.lineTo(mx + 3 * u, my); c.stroke(); }
    }
    // Auch Horsts Kopf deckt seine Hinterleute
    if (H.head && mob.some(m => m.p > 0)) { c.fillStyle = paper; c.beginPath(); c.arc(H.head.x, H.head.y, H.head.r, 0, TAU); c.fill(); }
  };

  // Hauen hilft nicht: Wer getroffen wird, zerbröselt, malt sich neu – und bringt jemanden mit.
  let mobHits = 0, hitSaid = false, free = false;
  onPick = (x, y) => {
    let best = null, bd = 1e9;
    for (const m of mob) {
      if (m.p < 1) continue;
      const d = Math.hypot(x - m.x, y - (m.y - 50 * m.s));
      if (d < 44 * m.s + 12 && d / m.s < bd) { bd = d / m.s; best = m; }
    }
    if (!best) return false;
    mobHits++; AU.thud(); cam.shake = 10; burst(best.x, best.y - 55 * best.s, '#262a38', 16, 260);
    best.p = 0;
    const born = [best];
    if (mob.length < 260) {
      const nb = mk(best.x + pick([-1, 1]) * rand(20, 30) * best.s, best.y + rand(-4, 4) * best.s, best.s, pick([2, 3, 4, 5, 6]), best.a);
      mob.splice(mob.indexOf(best), 0, nb); born.push(nb);
    }
    setTimeout(() => { AU.scratch(600); for (const m of born) tween(m, { p: 1 }, 600, ease.lin); }, 450);
    if (free && !hitSaid) { hitSaid = true; quip(A2.hit); }
    return true;
  };

  await H.walkTo(hx0, gy, 300);
  H.face = 1; H.pose = 'idle'; H.brow = .7;
  await say(T.finale.forNow);
  H.pose = 'cross'; H.mouth = 'grin'; H.brow = .5;
  await say(A2.notAlone);
  // Erst kratzt es dreimal einzeln, dann steht plötzlich das ganze Blatt voll
  G.army = true;
  try { const st = JSON.parse(localStorage.getItem('horst') || '{}'); st.met = 1; localStorage.setItem('horst', JSON.stringify(st)); } catch (e) {}
  const crowd = mob.filter(m => m !== one).sort(() => Math.random() - .5);
  crowd.unshift(one);
  crowd.forEach((m, i) => setTimeout(() => {
    if (i < 3) AU.scratch(350);
    tween(m, { p: 1 }, i < 3 ? 400 : 500, ease.lin);
  }, i < 3 ? i * 560 : 1750 + Math.random() * 1200));
  setTimeout(() => AU.scratch(1500), 1750);
  await wait(3500);
  AU.boom(); cam.shake = 16;
  await wait(900);
  H.pose = 'idle'; H.mouth = 'frown'; H.brow = .7;
  await say(A2.everywhere);
  H.pose = 'point';
  tween(one, { arm: 1 }, 350);
  await say(A2.oneArm);
  tween(one, { arm: 0 }, 500);
  H.pose = 'idle';
  if (mobHits) { hitSaid = true; H.pose = 'shrug'; await say(A2.hit); }
  H.pose = 'point'; H.brow = 1;
  await say(T.finale.nextTime);
  // Zwei Ausgänge. Einer davon ist keiner.
  H.pose = 'cross'; free = true;
  const outs = $('#outs'), sorry = $('#sorry'), dunno = $('#dunno');
  sorry.textContent = T.ui.sorry; dunno.textContent = T.ui.dunno;
  dunno.style.cssText = ''; dunno.hidden = false; outs.hidden = false;
  quip(A2.choose);
  let lastChorus = 0, nagged = false, warned = false;
  const tOuts = performance.now();
  // Alle sagen es gleichzeitig – die Blase hängt an Horsts Kopf, damit sie auch im Zoom richtig sitzt
  const chorus = () => {
    const now = performance.now();
    if (now - lastChorus < 5500) return;
    lastChorus = now; chorusOn = true; cam.shake = 8; AU.boom();
    bub.classList.add('on'); H.talking = true;
    typeInto(bubT, A2.chorus, 'h', false).then(ok => {
      H.talking = false;
      if (!ok) { chorusOn = false; return; }
      const tok = bubT._tok;
      setTimeout(() => { chorusOn = false; if (bubT._tok === tok) bub.classList.remove('on'); }, 2800);
    });
  };
  const near = e => {
    // Abstand zum Rand des Knopfs: ab 300 px wird es ungemütlich, 40 px davor ist die Drohung voll da
    const r = dunno.getBoundingClientRect();
    const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
    const k = clamp(1 - (d - 40) / 260, 0, 1);
    G.menace = k;
    if (k > .3) { if (!warned) { warned = true; lastChorus = performance.now(); H.pose = 'point'; H.brow = 1; quip(A2.warn); } else chorus(); }
  };
  G.menace = 0;
  // Je näher am Knopf, desto näher an Horsts Gesicht: Zoom, feuerrote Augen, Zittern. Mit Abstand klingt alles wieder ab.
  const follow = setInterval(() => {
    menace = lerp(menace, G.menace, G.menace > menace ? .12 : .06);
    if (menace < .004 && !G.menace) menace = 0;
    const e = menace * menace * (3 - 2 * menace);
    cam.z = lerp(1, 4.4, e);
    if (H.head) { cam.x = lerp(VW / 2, H.head.x, e); cam.y = lerp(VH / 2, H.head.y - 3 * H.s, e); }
    H.fire = clamp((menace - .2) / .6, 0, 1);
    if (menace > .05) { H.brow = lerp(.7, 1.7, menace); H.mouth = 'frown'; H.look = H.head ? { x: H.head.x, y: H.head.y } : null; }
    else H.look = null;
    if (menace > .3) cam.shake = Math.max(cam.shake, menace * 3.5);
  }, 30);
  const pulse = setInterval(() => { if (menace > .25) AU.heart(.15 + .35 * menace); }, 560);
  // Die Dunkelheit kriecht von den Rändern herein
  hookFront = c => {
    if (menace < .01) return;
    const gr = c.createRadialGradient(cam.x, cam.y, VH * .22 / cam.z, cam.x, cam.y, Math.max(VW, VH) * .72 / cam.z);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${.92 * menace})`);
    c.fillStyle = gr; c.fillRect(-VW, -VH, VW * 3, VH * 3);
  };
  addEventListener('pointermove', near); addEventListener('pointerdown', near);
  const nag = setInterval(() => { if (!nagged && performance.now() - tOuts > 18000 && !chorusOn && !bub.classList.contains('on')) { nagged = true; quip(A2.nag); } }, 1000);
  const choice = await new Promise(r => { sorry.onclick = () => r('sorry'); dunno.onclick = () => r('over'); });
  removeEventListener('pointermove', near); removeEventListener('pointerdown', near); clearInterval(nag); clearInterval(pulse);
  outs.hidden = true; sorry.onclick = dunno.onclick = null; onPick = null; G.menace = 0; chorusOn = false;
  if (choice === 'over') {
    // Falscher Knopf: zurück an den Galgen, diesmal endgültig
    clearInterval(follow); menace = 0; hookFront = hookBack = null; H.fire = 0; H.look = null; H.hidden = true;
    bub.classList.remove('on'); cam.x = VW / 2; cam.y = VH / 2; cam.z = 1; cam.shake = 34;
    AU.music(null); AU.boom(); AU.snap();
    props.length = 0; BG.to(2, 350);
    const du = new Sketch(DU, { x: VW / 2 - 30 * g, y: VH * .74, s: g, color: '#f2f0e2', lw: Math.max(3, g * 2.2) });
    du.parts.forEach(p => p.prog = 1);
    props.push(du);
    // Die Arme der Figur fuchteln im Takt der Spielerhände, wie in Akt 3
    du.parts[6].piv = du.parts[7].piv = [70, -128];
    hookBack = () => { du.parts[6].a = FX.swing(0); du.parts[7].a = FX.swing(1); };
    FX.start(); FX.dread = 1; FX.noose = true; FX.arms = [true, true];
    await wait(2600);
    const ov = $('#over');
    ov.innerHTML = `<h2>${T.over.title}</h2><p>${T.over.sub}</p><button>${T.over.again}</button>`;
    ov.hidden = false; AU.thud();
    ov.querySelector('button').onclick = () => location.reload();
    return 'over';
  }
  // ---- Happy End ----
  bubT._tok = (bubT._tok || 0) + 1; bub.classList.remove('on'); H.talking = false; // angefangene Sprechblase abräumen
  await wait(600); // eine eventuelle Drohung klingt erst ab
  clearInterval(follow); menace = 0; H.fire = 0; H.look = null; cam.x = VW / 2; cam.y = VH / 2; cam.z = 1;
  // Alle jubeln
  const party = ['#e8334f', '#ffc928', '#4a8f6c', '#3b82d6', '#ff5be0'];
  tween(hap, { joy: 1, cheer: 1 }, 350);
  H.pose = 'idle'; H.brow = -.3; H.mouth = 'o';
  for (let i = 0; i < 9; i++) setTimeout(() => { burst(rand(.08, .92) * VW, gy - rand(60, 190) * s, pick(party), 18, 300); if (i % 3 === 0) AU.good(); }, i * 230);
  await wait(3000);
  H.pose = 'shrug'; H.brow = .2; H.mouth = 'flat';
  await say(A2.sorry);
  tween(hap, { cheer: 0 }, 700);
  // Horst repariert den Einarmigen eigenhändig …
  H.pose = 'idle'; H.hold = 'pen';
  await H.walkTo(one.x - 36 * s, gy, 300);
  H.face = 1; H.reachPt = { x: one.x + 6 * one.s, y: one.y - 58 * one.s };
  await wait(300);
  AU.scratch(1000);
  await tween(one, { fix: 1 }, 1000, ease.lin);
  H.reachPt = null; H.hold = null; AU.good(); burst(one.x + 12 * one.s, one.y - 55 * one.s, GOLD, 14, 200);
  await wait(900);
  // … und dann werden alle ganz: Die fehlenden Teile wachsen golden nach, von Horst aus in einer Welle
  const motes = Array.from({ length: 70 }, () => ({ x: rand(0, VW), y: rand(0, VH), r: rand(1.5, 4), ph: rand(0, TAU), v: rand(8, 26) }));
  hookFront = (c, t, dt) => {
    if (hap.glow < .01) return;
    const gr = c.createRadialGradient(VW / 2, VH * .25, 0, VW / 2, VH * .25, Math.max(VW, VH) * .8);
    gr.addColorStop(0, `rgba(255,214,120,${.38 * hap.glow})`); gr.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = gr; c.fillRect(-VW, -VH, VW * 3, VH * 3);
    c.fillStyle = '#ffc928';
    for (const m of motes) {
      m.y -= m.v * dt; if (m.y < -10) { m.y = VH + 10; m.x = rand(0, VW); }
      c.globalAlpha = hap.glow * (.4 + .35 * Math.sin(t * 2 + m.ph));
      c.beginPath(); c.arc(m.x + Math.sin(t + m.ph) * 12, m.y, m.r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  };
  tween(hap, { glow: 1 }, 3000);
  const rest = mob.filter(m => m !== one && m.n < 6 && m.p > 0).sort((a, b) => Math.hypot(a.x - one.x, a.y - one.y) - Math.hypot(b.x - one.x, b.y - one.y));
  rest.forEach((m, i) => setTimeout(() => {
    tween(m, { fix: 1 }, 800, ease.lin);
    if (i % 4 === 0) AU.scratch(300);
    if (i % 9 === 0) AU.good();
  }, 200 + i * 38));
  await H.walkTo(hx0, gy, 240);
  H.face = 1;
  await wait(Math.max(0, 200 + rest.length * 38 - 800) + 1300);
  tween(hap, { cheer: 1 }, 500);
  for (let i = 0; i < 6; i++) setTimeout(() => { burst(rand(.08, .92) * VW, gy - rand(60, 190) * s, pick(party), 18, 300); if (i % 2 === 0) AU.good(); }, i * 260);
  H.brow = -.3; H.mouth = 'o';
  // Die Nächststehenden scharen sich um Horst …
  const crew = mob.filter(m => m.p > 0).sort((a, b) => Math.hypot(a.x - hx0, (a.y - gy) * 2.5) - Math.hypot(b.x - hx0, (b.y - gy) * 2.5)).slice(0, 9);
  crew.forEach((m, i) => {
    mob.splice(mob.indexOf(m), 1); mob.push(m); // nach vorn holen
    tween(m, { x: hx0 + (i - (crew.length - 1) / 2) * 15 * s + rand(-2, 2) * s, y: gy + (i % 2 ? 9 : 2) * s, s: s * .82, a: 1 }, 900);
  });
  await wait(1100);
  // … und lassen ihn hochleben wie eine Mannschaft ihren Trainer: Horst liegt waagerecht auf ihren Händen
  // und wird rücklings in die Luft geworfen, Arme und Beine rudern.
  const LIE = -Math.PI / 2, yHands = gy - 22 * s; // Drehpunkt liegt 50 Einheiten über H.y: Rücken auf Höhe der hochgereckten Hände
  H.pose = 'up'; AU.whoosh();
  await Promise.all([tween(H, { y: yHands, rot: LIE }, 450, ease.out), tween(H, { x: hx0 }, 450)]);
  let tossing = true;
  const flail = ['up', 'shrug', 'carry', 'angry'];
  const tossLoop = (async () => {
    for (let n = 0; tossing; n++) {
      AU.whoosh(); H.mouth = n ? 'grin' : 'o'; H.brow = n ? -.3 : -.6; H.pose = flail[n % flail.length];
      tween(H, { rot: LIE + (n % 2 ? 1 : -1) * rand(.12, .3) }, 500);
      await tween(H, { y: yHands - rand(125, 170) * s }, 500, ease.out);
      H.pose = flail[(n + 2) % flail.length];
      tween(H, { rot: LIE }, 440);
      await tween(H, { y: yHands }, 440, ease.in);
      AU.thud(); cam.shake = 5;
      if (n % 2 === 0) burst(H.x, yHands - 50 * s, pick(party), 14, 260);
      await wait(110);
    }
  })();
  await wait(4600);
  // Selbst jetzt noch: Horst bleibt Horst
  H.brow = 1; cam.shake = 10;
  await say(A2.out, { hold: 2200 });
  tossing = false; await tossLoop;
  H.rot = 0;
  hookFront = null;
}

// =====================================================================
//  Abspann
// =====================================================================
async function credits() {
  const C = T.credits;
  AU.music('end'); document.title = C.title;
  const el = $('#credits'), roll = el.querySelector('.roll');
  roll.innerHTML = `<h2>Hangman</h2><div class="name">${C.by}</div>`
    + C.rows(touch).map(([r, n]) => `<div class="role">${r}</div><div class="name">${n}</div>`).join('')
    + `<div class="note">${C.note1}</div>`
    + `<div class="note">${C.note2(G.wrong)}</div>`;
  el.hidden = false; H.hidden = true; bub.classList.remove('on');
  await holdOrSkip(37000);
  const mins = Math.max(1, Math.round((performance.now() - G.t0) / 60000));
  const sins = G.wrong + G.hits * 2;
  const verdict = C.verdict[G.hits >= 6 ? 'repeat' : sins >= 14 ? 'guilty' : sins <= 5 ? 'efficient' : 'normal'];
  let all = {}; try { all = JSON.parse(localStorage.getItem('horst') || '{}'); } catch (e) {}
  all.sins = (all.sins || 0) + sins; try { localStorage.setItem('horst', JSON.stringify(all)); } catch (e) {}
  const end = $('#end');
  end.innerHTML = `<h2>${C.alive}</h2>
    <dl><dt>${C.wrong}</dt><dd>${G.wrong}</dd><dt>${C.hits}</dt><dd>${G.hits}</dd>
    <dt>${C.wiped}</dt><dd>${C.crumbs(G.wiped)}</dd><dt>${C.time}</dt><dd>${C.mins(mins)}</dd>
    <dt>${C.visits}</dt><dd>${G.visits}</dd></dl>
    <p>${verdict}</p><button id="again">${C.again}</button>
    <p style="opacity:.6;font-size:1.25em">${C.remembers}</p>`;
  el.hidden = true; end.hidden = false;
  $('#again').onclick = () => location.reload();
}

// =====================================================================
//  Start
// =====================================================================
async function boot() {
  let st = {}; try { st = JSON.parse(localStorage.getItem('horst') || '{}'); } catch (e) {}
  G.visits = (st.visits || 0) + 1;
  requestAnimationFrame(frame);
  const bt = $('#bootText'), note = $('#bootNote'), start = $('#start');
  const text = T.boot.text;
  for (let i = 0; i <= text.length; i++) { bt.textContent = text.slice(0, i) + '█'; await wait(text[i] === '\n' ? 90 : 14); }
  if (G.visits > 1) note.textContent = T.boot.visit(G.visits) + (st.met ? ' ' + T.boot.met : '');
  start.hidden = false; start.focus();
  await new Promise(r => start.onclick = r);
  AU.init(); AU.blip();
  try { st.visits = G.visits; localStorage.setItem('horst', JSON.stringify(st)); } catch (e) {}
  $('#boot').classList.add('gone');
  G.t0 = performance.now();
  const skipTo = +location.hash.slice(1) || 1; // #2 … #6 springt zu einem Akt (zum Testen)
  if (skipTo <= 1) await act1(); else { Object.assign(H.vis, { head: 1, body: 1, armL: 1, armR: 1, legL: 1, legR: 1, face: 1 }); await cardIn({ ...T.boot.skip, bg: '#262a38' }); }
  if (skipTo <= 2) await act2();
  if (skipTo <= 3) await act3();
  if (skipTo <= 4) await act4(); else { card.classList.add('out'); await wait(850); card.className = ''; H.hidden = false; H.x = VW / 2; H.y = VH; H.s = VH * .006; }
  if (skipTo <= 5 && await finale() === 'over') return; // Game Over: kein Abspann
  await credits();
}
boot();
