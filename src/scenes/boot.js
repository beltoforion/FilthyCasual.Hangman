// Vorspann: ein harmloses Terminal. Wartet auf „Spiel starten“.
import { T } from '../i18n/index.js';
import { AU } from '../fx/audio.js';
import { wait } from '../core/util.js';
import { dom } from '../core/dom.js';
import { state } from '../core/state.js';
import { load, update } from '../core/store.js';

export default {
  id: 'boot', act: 0,

  async run() {
    const st = load();
    state.visits = (st.visits || 0) + 1;
    const text = T.boot.text;
    for (let i = 0; i <= text.length; i++) { dom.bootText.textContent = text.slice(0, i) + '█'; await wait(text[i] === '\n' ? 90 : 14); }
    if (state.visits > 1) dom.bootNote.textContent = T.boot.visit(state.visits) + (st.met ? ' ' + T.boot.met : '');
    dom.start.hidden = false; dom.start.focus();
    await new Promise(r => { dom.start.onclick = r; });
    AU.init(); AU.blip(); AU.music('boot');
    update(s => { s.visits = state.visits; });
    dom.boot.classList.add('gone');
    state.t0 = performance.now();
  },
};
