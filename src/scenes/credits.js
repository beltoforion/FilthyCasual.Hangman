// ABSPANN – mit Urteil und Sündenregister.
import { T } from '../i18n/index.js';
import { dom, restart } from '../core/dom.js';
import { state } from '../core/state.js';
import { update } from '../core/store.js';
import { input } from '../core/input.js';
import { holdOrSkip } from '../core/skip.js';
import { H } from '../actors/horst.js';
import { horst } from '../ui/voice.js';

const C = T.credits;

function verdict() {
  const sins = state.wrong + state.hits * 2;
  return C.verdict[state.hits >= 6 ? 'repeat' : sins >= 14 ? 'guilty' : sins <= 5 ? 'efficient' : 'normal'];
}

export default {
  id: 'credits', act: 6,
  music: 'end', hud: false,

  async run() {
    document.title = C.title;
    dom.credits.querySelector('.roll').innerHTML = `<h2>Hangman</h2><div class="name">${C.by}</div>`
      + C.rows(input.touch).map(([r, n]) => `<div class="role">${r}</div><div class="name">${n}</div>`).join('')
      + `<div class="note">${C.note1}</div>`
      + `<div class="note">${C.note2(state.wrong)}</div>`;
    dom.credits.hidden = false; H.hidden = true; horst.hide();
    await holdOrSkip(37000);

    const mins = Math.max(1, Math.round((performance.now() - state.t0) / 60000));
    update(st => { st.sins = (st.sins || 0) + state.wrong + state.hits * 2; });
    dom.end.innerHTML = `<h2>${C.alive}</h2>
      <dl><dt>${C.wrong}</dt><dd>${state.wrong}</dd><dt>${C.hits}</dt><dd>${state.hits}</dd>
      <dt>${C.wiped}</dt><dd>${C.crumbs(state.wiped)}</dd><dt>${C.time}</dt><dd>${C.mins(mins)}</dd>
      <dt>${C.visits}</dt><dd>${state.visits}</dd></dl>
      <p>${verdict()}</p><button id="again">${C.again}</button>
      <p style="opacity:.6;font-size:1.25em">${C.remembers}</p>`;
    dom.credits.hidden = true; dom.end.hidden = false;
    dom.end.querySelector('#again').onclick = restart;
  },
};
