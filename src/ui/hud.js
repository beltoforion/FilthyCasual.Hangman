// Spielfläche: Wort, Bildschirmtastatur, Wutmesser und Eingabe des geheimen Worts.
import { AU } from '../fx/audio.js';
import { T } from '../i18n/index.js';
import { dom, el } from '../core/dom.js';
import { input } from '../core/input.js';
import { system } from './voice.js';

// Die laufende Raterunde
export const round = { word: '', got: new Set(), tried: new Set() };

export const hud = {
  // Spielfläche einblenden; Wort und Tastatur leer, Messer/Eingabe nach Wunsch
  show({ meter = false, secret = false } = {}) {
    dom.ui.classList.add('on');
    dom.word.textContent = ''; dom.keys.textContent = '';
    dom.meter.hidden = !meter; dom.meterBar.style.width = '0%';
    dom.secret.hidden = !secret; dom.secretIn.value = '';
    system.hide();
  },
  hide() { dom.ui.classList.remove('on'); },

  // Neue Runde mit word; keys: false = ohne Bildschirmtastatur
  setWord(word, { keys = true } = {}) {
    Object.assign(round, { word, got: new Set(), tried: new Set() });
    dom.word.textContent = ''; dom.word.style.setProperty('--n', word.length);
    for (const ch of word) { const s = el('div', 'slot'); s.dataset.l = ch; dom.word.appendChild(s); }
    dom.keys.textContent = '';
    if (keys) for (const row of T.keyRows) {
      const r = dom.keys.appendChild(el('div', 'row'));
      for (const l of row) { const b = r.appendChild(el('button', 'key', l)); b.dataset.l = l; }
    }
  },

  // Rät l: 'good', 'bad' oder null (schon versucht)
  guess(l) {
    if (round.tried.has(l)) return null;
    round.tried.add(l);
    const k = hud.key(l);
    if (round.word.includes(l)) {
      round.got.add(l); k?.classList.add('good'); AU.good();
      dom.word.querySelectorAll(`.slot[data-l="${l}"]`).forEach((s, i) => setTimeout(() => { s.innerHTML = `<b>${l}</b>`; }, i * 90));
      return 'good';
    }
    k?.classList.add('bad'); AU.bad();
    return 'bad';
  },
  missing: () => new Set(round.word).size - round.got.size,
  key: l => dom.keys.querySelector(`.key[data-l="${l}"]`),
  allKeys: () => [...dom.keys.querySelectorAll('.key')],
  isUsed: k => k.classList.contains('good') || k.classList.contains('bad'),
  meter(frac) { dom.meterBar.style.width = frac * 100 + '%'; },

  // Wartet auf das geheime Wort. accept(roh) gibt das Wort zurück oder null (dann bleibt das Feld offen).
  askSecret(accept) {
    dom.secretIn.focus();
    return new Promise(res => {
      dom.secret.onsubmit = e => {
        e.preventDefault();
        const v = accept(dom.secretIn.value);
        if (!v) return;
        dom.secret.onsubmit = null; dom.secret.hidden = true; dom.secretIn.blur();
        res(v);
      };
    });
  },
};

export function initHud() {
  dom.keys.addEventListener('click', e => {
    const k = e.target.closest('.key');
    if (k) { k.blur(); input.onGuess?.(k.dataset.l); }
  });
  // Enter im Wortfeld darf die Seite nie neu laden – auch nicht, bevor Horst ausgeredet hat
  dom.secret.addEventListener('submit', e => e.preventDefault());
}
