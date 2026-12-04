// Die zwei Türen am Schluss – nur das Aussehen.
// „Tut mir echt leid“: Licht, Regenbogen, Blumenwiese, ein Häschen. „Hab dich nicht so!“: Finsternis, Höllenfeuer, Blitze, Blut.
// Ablauf (öffnen, durchgehen): scenes/finale/army.js · Stil: styles/main.css (Abschnitt „Türen“)
import { T } from '../i18n/index.js';
import { dom } from '../core/dom.js';
import { hsh } from '../core/util.js';

// ---------- Blumenwiese (Zeichenfläche 300 × 100, Boden bei y = 100) ----------

const f = n => +n.toFixed(1);
const rnd = (i, k = 0) => hsh(i * 12.9898 + k * 78.233 + 3.7); // fester Zufall: die Wiese sieht immer gleich aus
const circle = (x, y, r, attrs = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${attrs}/>`;
const edge = x => Math.min(1, .3 + Math.min(x, 300 - x) / 45);  // zu den Rändern hin wird die Wiese niedriger

// Farbpaare [Blüte, Kontur]
const RED = ['#ef3d59', '#9c1630'], PINK = ['#ff8fb8', '#b8457a'], YELLOW = ['#ffd84a', '#b9870e'], ORANGE = ['#ff9a3d', '#b55a10'],
  VIOLET = ['#b48cff', '#6a45b8'], BLUE = ['#7fa8ff', '#3b55a8'], WHITE = ['#ffffff', '#8d93a8'];

// Grashalme als spitz zulaufende Flächen in mehreren Grüntönen
function blades({ step, hMin, hMax, tones, seed }) {
  const d = tones.map(() => '');
  for (let x = 2, i = 0; x < 298; x += step * (.7 + rnd(i, seed) * .6), i++) {
    const h = (hMin + rnd(i, seed + 1) * (hMax - hMin)) * edge(x), lean = (rnd(i, seed + 2) - .5) * h * .5, b = 1 + rnd(i, seed + 3) * .8;
    d[i % tones.length] += `M${f(x - b)} 100Q${f(x - b + lean * .2)} ${f(100 - h * .6)} ${f(x + lean)} ${f(100 - h)}Q${f(x + b + lean * .45)} ${f(100 - h * .5)} ${f(x + b)} 100Z`;
  }
  return tones.map((c, k) => `<path d="${d[k]}" fill="${c}"/>`).join('');
}

const leaf = (x, y, len, ang) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})">`
  + `<path d="M0 0Q${f(len * .45)} ${f(-len * .38)} ${f(len)} 0Q${f(len * .45)} ${f(len * .3)} 0 0Z" class="leaf"/><path d="M0 0L${f(len * .8)} 0" class="rib"/></g>`;

// Blütenköpfe, jeweils um die Stängelspitze (x, y) mit Radius r
const HEADS = {
  daisy(x, y, r) { // Margerite: zwölf schmale Blütenblätter, Körbchen mit Tupfen
    let petals = '';
    for (let a = 0; a < 360; a += 30) petals += `<ellipse cx="${f(x)}" cy="${f(y - r * .62)}" rx="${f(r * .19)}" ry="${f(r * .42)}" transform="rotate(${a} ${f(x)} ${f(y)})"/>`;
    return `<g fill="#fff" stroke="${WHITE[1]}" stroke-width=".35">${petals}</g>`
      + circle(x, y, r * .3, `fill="#f6c945" stroke="#b9770e" stroke-width=".4"`)
      + [[-.1, -.08], [.1, .02], [-.03, .12]].map(([dx, dy]) => circle(x + dx * r, y + dy * r, r * .045, 'fill="#b9770e"')).join('');
  },
  poppy(x, y, r, [col, dark]) { // Mohn: vier große, sich überlappende Blätter, dunkle Mitte mit Staubgefäßen
    let s = `<g fill="${col}" stroke="${dark}" stroke-width=".4">`;
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .5; s += circle(x + Math.cos(a) * r * .42, y + Math.sin(a) * r * .42, r * .56); }
    s += '</g>';
    for (let k = 0; k < 4; k++) { // Knitterfalten
      const a = k * Math.PI / 2 + .5, c = Math.cos(a), n = Math.sin(a);
      s += `<path d="M${f(x + c * r * .3)} ${f(y + n * r * .3)}L${f(x + c * r * .8)} ${f(y + n * r * .8)}" stroke="${dark}" stroke-width=".3" opacity=".6"/>`;
    }
    s += circle(x, y, r * .25, 'fill="#262a38"');
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; s += circle(x + Math.cos(a) * r * .33, y + Math.sin(a) * r * .33, r * .06, 'fill="#ffd84a"'); }
    return s;
  },
  buttercup(x, y, r, [col, dark]) { // fünf runde Blätter mit Mittelader
    let s = `<g fill="${col}" stroke="${dark}" stroke-width=".4">`, veins = '';
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * .4 - Math.PI / 2, c = Math.cos(a), n = Math.sin(a);
      s += circle(x + c * r * .5, y + n * r * .5, r * .43);
      veins += `M${f(x + c * r * .3)} ${f(y + n * r * .3)}L${f(x + c * r * .75)} ${f(y + n * r * .75)}`;
    }
    return `${s}</g><path d="${veins}" stroke="${dark}" stroke-width=".3" opacity=".55"/>`
      + circle(x, y, r * .27, 'fill="#f6c945" stroke="#b9770e" stroke-width=".4"') + circle(x - r * .06, y - r * .06, r * .08, 'fill="#fff3b0"');
  },
  tulip(x, y, r, [col, dark]) { // Kelch aus drei Blättern, sitzt auf dem Stängel
    const cy = y - r * .5, p = (dx, dy) => `${f(x + dx * r)} ${f(cy + dy * r)}`;
    return `<path d="M${p(-.6, .5)}C${p(-.8, -.3)} ${p(-.55, -.8)} ${p(-.45, -.95)}L${p(-.2, -.45)}L${p(0, -1.05)}L${p(.2, -.45)}L${p(.45, -.95)}C${p(.55, -.8)} ${p(.8, -.3)} ${p(.6, .5)}Q${p(0, .9)} ${p(-.6, .5)}Z" fill="${col}" stroke="${dark}" stroke-width=".45"/>`
      + `<path d="M${p(-.2, -.45)}Q${p(-.3, .2)} ${p(0, .66)}M${p(.2, -.45)}Q${p(.3, .2)} ${p(0, .66)}" stroke="${dark}" stroke-width=".35" opacity=".7"/>`
      + `<path d="M${p(-.42, -.2)}Q${p(-.5, .1)} ${p(-.38, .35)}" stroke="#fff" stroke-width=".5" opacity=".55"/>`;
  },
  bell(x, y, r, [col, dark]) { // Glockenblume: drei hängende Glöckchen am übergeneigten Stängel
    let s = `<path d="M${f(x)} ${f(y)}q${f(r * .7)} ${f(-r * .5)} ${f(r * 1.3)} ${f(r * .25)}" class="stem"/>`;
    for (let k = 0; k < 3; k++) {
      const bx = x + r * (.15 + k * .52), by = y + r * (-.1 + k * .12) + (k === 1 ? -r * .12 : 0), sc = r * (.2 - k * .02);
      s += `<g transform="translate(${f(bx)} ${f(by)}) scale(${f(sc * 10) / 10})"><path d="M0 0C-2.2 .2-2.6 3-2.9 4.8L-1.4 4.1L0 5.1L1.4 4.1L2.9 4.8C2.6 3 2.2 .2 0 0Z" fill="${col}" stroke="${dark}" stroke-width=".35"/>`
        + `<path d="M0 .8V4" stroke="#fff" stroke-width=".4" opacity=".5"/><circle cx="0" cy="5.2" r=".45" fill="#ffd84a"/></g>`;
    }
    return s;
  },
  lupine(x, y, r, [col, dark]) { // Lupine: Blütenkerze, oben schmal, unten breit
    let s = `<g fill="${col}" stroke="${dark}" stroke-width=".3">`;
    for (let k = 0; k < 8; k++) {
      const n = k < 2 ? 1 : k < 5 ? 2 : 3, yy = y + k * r * .34, rr = r * (.15 + k * .012);
      for (let j = 0; j < n; j++) s += circle(x + (j - (n - 1) / 2) * rr * 1.7 + (k % 2 ? .3 : -.3), yy, rr);
    }
    return s + '</g>';
  },
  cluster(x, y, r, pair) { // Vergissmeinnicht: ein Büschel winziger Blüten
    return [[0, 0], [-.75, .25], [.7, .3], [-.3, -.7], [.45, -.6]].map(([dx, dy]) => HEADS.buttercup(x + dx * r, y + dy * r, r * .42, pair)).join('');
  },
};

// Eine ganze Blume: gebogener Stängel, zwei Blätter, Kopf
function flower(kind, x, h, r, pair, bend, leafLen) {
  const tx = x + bend, ty = 100 - h;
  return `<path d="M${f(x)} 100Q${f(x - bend * .4)} ${f(100 - h * .55)} ${f(tx)} ${f(ty)}" class="stem"/>`
    + leaf(x - bend * .1, 100 - h * .28, leafLen, -38) + leaf(x - bend * .15, 100 - h * .42, leafLen * .85, -146)
    + HEADS[kind](tx, ty, r, pair);
}

const TALL = [['tulip', RED], ['daisy'], ['poppy', RED], ['lupine', VIOLET], ['bell', BLUE], ['buttercup', PINK], ['tulip', YELLOW],
  ['daisy'], ['lupine', PINK], ['poppy', ORANGE], ['bell', VIOLET], ['tulip', PINK], ['buttercup', ORANGE], ['daisy']];
const SMALL = [['buttercup', YELLOW], ['cluster', BLUE], ['daisy'], ['buttercup', VIOLET], ['cluster', PINK], ['daisy'],
  ['buttercup', WHITE], ['cluster', BLUE], ['buttercup', PINK]];

const clover = (x, y, r) => `<path d="M${f(x)} 100V${f(y)}" class="stem"/>`
  + [-90, 30, 150].map(a => { const q = a * Math.PI / 180; return circle(x + Math.cos(q) * r * .6, y + Math.sin(q) * r * .6, r * .62, 'class="leaf"'); }).join('');

const mushroom = (x, s) => `<g transform="translate(${x} 100) scale(${s})"><path d="M-2.2 0C-2.6-4-2-7-1.6-9H1.6C2-7 2.6-4 2.2 0Z" fill="#fff8e8" stroke="#8a7a5c" stroke-width=".4"/>`
  + `<path d="M-7.5-8.6C-7-14.5-3.5-17 0-17S7-14.5 7.5-8.6Q0-7-7.5-8.6Z" fill="#e8334f" stroke="#9c1630" stroke-width=".45"/>`
  + '<circle cx="-3.4" cy="-11.4" r="1.1" fill="#fff"/><circle cx="1" cy="-14" r="1.2" fill="#fff"/><circle cx="4" cy="-10.6" r=".9" fill="#fff"/><circle cx="-.6" cy="-10" r=".7" fill="#fff"/></g>';

function meadowBack() {
  let s = blades({ step: 3.1, hMin: 20, hMax: 40, tones: ['#2f8f45', '#3fa653', '#58bb5f'], seed: 1 });
  TALL.forEach(([kind, pair], i) => {
    const x = 20 + i * 20 + (rnd(i, 5) - .5) * 9;
    s += flower(kind, x, (36 + rnd(i, 6) * 28) * edge(x), 6.4 + rnd(i, 7) * 2.2, pair, (rnd(i, 8) - .5) * 11, 9 + rnd(i, 9) * 4);
  });
  return s;
}

function meadowFront() {
  let s = mushroom(34, .9) + mushroom(43, .55);
  SMALL.forEach(([kind, pair], i) => {
    const x = 26 + i * 30 + (rnd(i, 11) - .5) * 12;
    s += flower(kind, x, (11 + rnd(i, 12) * 10) * edge(x), 3.6 + rnd(i, 13) * 1.4, pair, (rnd(i, 14) - .5) * 5, 5);
  });
  for (let i = 0; i < 9; i++) s += clover(12 + i * 33 + rnd(i, 15) * 10, 93 - rnd(i, 16) * 5, 2.6);
  return s + blades({ step: 3.4, hMin: 7, hMax: 15, tones: ['#4fae5a', '#6cc86a', '#3d9a4c'], seed: 20 });
}

// Häschen von der Seite, Blick nach rechts. Ohren, Vorder- und Hinterpfoten sind eigene Gruppen, damit sie beim Hüpfen mitgehen.
const BUNNY = `<svg viewBox="0 0 64 54" aria-hidden="true">
  <g class="ear far"><path d="M44.5 18C42 10 42.6 1.4 46 1.2C49.4 1.4 49 10.5 47.8 18Z" class="shade"/></g>
  <path class="tail" d="M10.5 28.5c-1.8-2.6-5.6-1.6-5.6 1.2c-2.4.6-2.6 4.2 0 5c.2 2.6 4 3.4 5.6 1.4c2.2.6 3.6-1.2 3.2-3z"/>
  <g class="hind far"><path d="M17 46.4C17 44.6 20 44.2 25 44.4C30.6 44.6 35 45.6 35 47.4C35 49 31 49.6 25.4 49.4C20 49.2 17 48.4 17 46.4Z" class="shade"/></g>
  <g class="fore far"><path d="M40.6 35.4C42.6 35.2 43.8 36.4 43.9 38.6L44.5 46.4C44.6 48.6 42 49 40.9 48.2C39.8 47.4 40.2 45.6 40 43.6Z" class="shade"/></g>
  <path d="M9.6 34C9 24.6 17.6 19.4 27.6 20C36 20.5 41.4 25 42.4 31C43.6 39 38.4 45.2 28 45.8C17.6 46.2 10.4 42.2 9.6 34Z"/>
  <path d="M14 26.5q1.2-1.8 3-2.2M18.5 23.6q1.4-1.2 3.2-1.4M12 31q.6-1.6 1.8-2.4" class="fur"/>
  <path d="M12.4 39C12 31.6 16.8 27.6 22 28C27.4 28.4 30.6 33 29.6 38.2C29 41.6 26.4 44.4 23 45.4" class="line"/>
  <g class="hind"><path d="M12 45.6C12 43.6 15 43.2 20 43.4C26 43.6 31 44.6 31 46.6C31 48.4 27 49 21 48.8C15 48.6 12 47.6 12 45.6Z"/><path d="M27.4 45.2q.5 1.3 0 2.8M29.2 45.6q.4 1 0 2" class="line"/></g>
  <path d="M39 30.5q2.6 3 1.6 7.5" class="line"/>
  <path d="M37.6 32.2l1.6 1M38 34.6l1.8.6" class="fur"/>
  <g class="fore"><path d="M35.2 34.6C37.4 34 39 35.2 39.2 37.6L39.9 46.4C40 48.8 37.2 49.2 36 48.4C34.8 47.6 35.2 45.6 35 43.6C34.7 40.4 33.6 36.2 35.2 34.6Z"/><path d="M36.9 46.8v1.7M38.3 46.6v1.6" class="line"/></g>
  <g class="ear"><path d="M39.4 17.6C36.4 9.4 37 .7 40.6.8C44.2.9 45.2 9 44.6 16.6Z"/><path d="M40.4 14.4C39 8.8 39.4 3.7 40.8 3.6C42.4 3.6 43 8.8 42.6 14Z" class="pink"/></g>
  <path d="M36.6 23.2C36 16.6 41 12.6 46.6 13C52 13.4 56 16.8 56.6 21.4C57.8 22.4 58.2 24.6 57.2 26.2C56 29.6 52 31.6 47 31.6C41 31.6 37.2 28.6 36.6 23.2Z"/>
  <path d="M39.4 16.4q1-1.4 2.6-2M44 14q1.4-.5 2.8-.4" class="fur"/>
  <ellipse cx="48.6" cy="26.6" rx="2.7" ry="1.7" class="pink" opacity=".75"/>
  <ellipse cx="49.6" cy="20.6" rx="1.9" ry="2.2" class="eye"/><circle cx="50.3" cy="19.8" r=".75" class="glint"/><circle cx="49" cy="21.5" r=".35" class="glint"/>
  <path d="M48 17.6q1.6-1 3.4-.2" class="fur"/>
  <path d="M55.5 22.5q1.5-.5 1.8.8q-.7 1.4-1.9.6z" class="nose"/>
  <path d="M56.2 24.2q-.2 1.9-2.3 1.7M56.2 24.2q.8 1.3 1.7 1" class="line"/>
  <path d="M53.6 25l6.2-1.8M53.8 26l6.6.3M53.5 27l5.6 2.2" class="whisk"/>
</svg>`;

const BUTTERFLY = (() => {
  const wing = `<g class="wing"><path d="M10 8C7.4 1.4 1.4.2 1 4.6C.8 8 6 8.8 10 8ZM10 8C6 8.6 3.2 10.6 4.2 13.4C5.6 15.8 9 12 10 8Z"/><circle cx="4" cy="4.6" r="1.2" class="spot"/><circle cx="5.8" cy="11.4" r=".8" class="spot"/></g>`;
  return `<svg viewBox="0 0 20 16" aria-hidden="true">${wing}<g transform="translate(20 0) scale(-1 1)">${wing}</g>`
    + '<ellipse cx="10" cy="8.4" rx=".8" ry="3.4" class="body"/><path d="M10 5.2q-1.4-2.6-3-2.8M10 5.2q1.4-2.6 3-2.8" class="feeler"/></svg>';
})();

const meadow = () => `<span class="meadow" aria-hidden="true">`
  + `<svg viewBox="0 0 300 100">${meadowBack()}</svg>`
  + `<span class="bunny">${BUNNY}</span>`
  + `<svg viewBox="0 0 300 100">${meadowFront()}</svg>`
  + `<span class="butterfly">${BUTTERFLY}</span></span>`;

// Regenbogen in der Türöffnung (Zeichenfläche 100 × 185 = Öffnung). Nur ein Ausschnitt eines großen Bogens: Er steigt
// links aus der Wiese und läuft rechts aus dem Bild. Ein kompletter Bogen passt nur klein und dick hinein – ein Hufeisen.
function rainbow() {
  const cx = 128, cy = 165, R = 110, band = 4.5, colors = [RED[0], ORANGE[0], YELLOW[0], '#58bb5f', BLUE[0], VIOLET[0]];
  return `<svg class="rainbow" viewBox="0 0 100 185" preserveAspectRatio="xMidYMax slice" aria-hidden="true">`
    + colors.map((c, i) => circle(cx, cy, R - band * (i + .5), `stroke="${c}" stroke-width="${band + .3}"`)).join('') + '</svg>';
}

// ---------- Blitze und Blut ----------

function bolts() {
  const lines = [
    '22,14 15,27 20,30 12,44 17,46 8,60', '14,64 20,74 13,79 19,86 14,98', '78,16 85,27 80,31 88,45 83,48 92,60',
    '86,64 80,75 87,79 81,88 86,98', '30,18 25,8 31,6 27,0', '70,18 76,9 70,6 75,0',
  ];
  return `<svg class="bolts" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${
    lines.map((p, i) => `<polyline points="${p}" class="b${i + 1}"/>`).join('')}</svg>`;
}

// Höllenfeuer in der dunklen Türöffnung (Zeichenfläche 100 × 185). Drei Lagen Flammenzungen, hinten hoch und dunkelrot,
// vorn niedrig und gelb; jede Zunge flackert im eigenen Takt (styles/main.css, „flame“). Darüber steigen Funken auf.
function fire() {
  const tongue = (x, w, h, lean) => `M${f(x - w)} 187C${f(x - w * 1.1)} ${f(185 - h * .45)} ${f(x - w * .15)} ${f(185 - h * .6)} ${f(x + lean)} ${f(185 - h)}`
    + `C${f(x + w * .2)} ${f(185 - h * .62)} ${f(x + w * 1.15)} ${f(185 - h * .4)} ${f(x + w)} 187Z`;
  const layer = (k, n, hMin, hMax, w, color) => {
    let out = '';
    for (let i = 0; i < n; i++) {
      const x = (i + .5) * 100 / n + (rnd(i, 30 + k) - .5) * 8, h = hMin + rnd(i, 40 + k) * (hMax - hMin);
      out += `<path d="${tongue(x, w * (.8 + rnd(i, 50 + k) * .5), h, (rnd(i, 60 + k) - .5) * 14)}" `
        + `style="animation-duration:${f(.7 + rnd(i, 70 + k) * .7)}s;animation-delay:${f(-rnd(i, 80 + k) * 1.4)}s"/>`;
    }
    return `<g fill="${color}">${out}</g>`;
  };
  let sparks = '';
  for (let i = 0; i < 7; i++) sparks += `<circle cx="${f(10 + rnd(i, 90) * 80)}" cy="170" r="${f(.9 + rnd(i, 91) * .9)}" `
    + `style="animation-duration:${f(1.8 + rnd(i, 92) * 1.6)}s;animation-delay:${f(-rnd(i, 93) * 3.4)}s"/>`;
  return `<svg class="fire" viewBox="0 0 100 185" preserveAspectRatio="xMidYMax slice" aria-hidden="true">`
    + layer(0, 5, 95, 150, 15, '#a80d20') + layer(1, 5, 65, 110, 13, '#ef3d1f') + layer(2, 6, 40, 78, 10, '#ff9a1f') + layer(3, 6, 20, 46, 8, '#ffe066')
    + `<g class="sparks">${sparks}</g></svg>`;
}

// Mit Blut in die Tür gekratzt, darunter laufen ein paar Tropfen herab
const blood = text => `<b class="blood">${text}<s></s><s></s><s></s></b>`;

// behind: liegt in der Öffnung hinter dem Türblatt · around: liegt vor der Tür und darf über den Rahmen hinausragen
const door = (sign, leafExtra, around, behind = '') =>
  `<span class="sign">${sign}</span><span class="frame">${behind}<span class="leaf"><i></i>${leafExtra}</span>${around}</span>`;

export function initDoors() {
  dom.sorry.innerHTML = door(T.ui.sorry, '', meadow(), rainbow());
  dom.dunno.innerHTML = door(T.ui.dunno, blood(T.ui.dontDoIt), bolts(), fire());
}
