// Statische Texte und die Knöpfe oben rechts: Ton und Vollbild.
import { T } from '../i18n/index.js';
import { AU } from '../fx/audio.js';
import { dom } from '../core/dom.js';
import { gag } from './gags.js';

export function initControls() {
  document.documentElement.lang = T.lang;
  dom.meterLabel.textContent = T.ui.meter;
  dom.secretBtn.textContent = T.ui.submit;
  dom.secretIn.placeholder = T.ui.placeholder;
  dom.exit.textContent = T.ui.exit;
  dom.start.textContent = T.ui.start;
  dom.fs.textContent = T.ui.fsOff;
  dom.mute.textContent = T.ui.soundOn;
  dom.version.textContent = 'v' + __APP_VERSION__;

  dom.mute.onclick = () => { dom.mute.textContent = AU.toggle() ? T.ui.soundOff : T.ui.soundOn; dom.mute.blur(); };

  // Vollbild, wo der Browser es erlaubt (das iPhone erlaubt es nicht)
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const current = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (!request) { dom.fs.hidden = true; return; }
  dom.fs.onclick = () => {
    dom.fs.blur();
    if (current()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const p = request.call(root); if (p && p.catch) p.catch(() => {}); }
  };
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => {
    dom.fs.textContent = current() ? T.ui.fsOn : T.ui.fsOff;
    if (current()) gag('fsin', T.gag.fsin); else gag('fsout', T.gag.fsout);
  });
}
