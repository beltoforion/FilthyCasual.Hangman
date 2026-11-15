// Der Spielablauf. Neue Szene = neue Datei in diesem Ordner + ein Eintrag hier (Anleitung: README.md).
import boot from './boot.js';
import act1 from './act1.js';
import act2 from './act2.js';
import act3 from './act3/index.js';
import act4 from './act4.js';
import finale from './finale/index.js';
import credits from './credits.js';
import gameover from './gameover.js';

// Hauptablauf in Reihenfolge. Der Index ist zugleich die Sprungnummer in der URL (#2 = act2).
export const SCENES = [boot, act1, act2, act3, act4, finale, credits];

// Abzweigungen: nur erreichbar, wenn eine Szene ihre id zurückgibt (oder per #id)
export const BRANCHES = [gameover];
