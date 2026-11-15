// Einstieg: Stil, Bühne, Eingabe, Bedienelemente – dann übernimmt die Regie.
import './styles/main.css';
import { T } from './i18n/index.js';
import { INK } from './gfx/palette.js';
import { initStage } from './gfx/stage.js';
import { initInput } from './core/input.js';
import { initHud } from './ui/hud.js';
import { initGags } from './ui/gags.js';
import { initControls } from './ui/controls.js';
import { initDoors } from './ui/doors.js';
import { play } from './core/director.js';
import { SCENES, BRANCHES } from './scenes/index.js';

console.log('%cHorst: %c' + T.console, 'color:#e8334f;font-weight:bold', '');
console.log('Hangman v' + __APP_VERSION__);

initControls();
initDoors();
initStage();
initInput();
initHud();
initGags();

// Zum Testen: #3 oder #act3 springt nach dem Vorspann direkt in eine Szene, #finale/army in einen Abschnitt
const [to, part] = decodeURIComponent(location.hash.slice(1)).split('/');
const jump = to ? { to: /^\d+$/.test(to) ? +to : to, part, card: { ...T.boot.skip, bg: INK } } : null;

play(SCENES, { branches: BRANCHES, jump }).catch(e => console.error('Die Regie ist gestolpert:', e));
