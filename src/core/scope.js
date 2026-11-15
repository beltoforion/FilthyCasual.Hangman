// Lebensdauer einer Szene. Was hier angemeldet wird (Listener, Intervalle, Timeouts, Aufräumarbeiten),
// räumt die Regie am Szenenende automatisch ab. Jede Methode gibt eine Abmeldefunktion zurück,
// mit der man vorzeitig aufräumen kann.
export class Scope {
  #off = [];

  on(target, type, fn, opt) {
    target.addEventListener(type, fn, opt);
    return this.#add(() => target.removeEventListener(type, fn, opt));
  }
  every(ms, fn) { const id = setInterval(fn, ms); return this.#add(() => clearInterval(id)); }
  after(ms, fn) { const id = setTimeout(fn, ms); return this.#add(() => clearTimeout(id)); }
  defer(fn) { return this.#add(fn); }

  dispose() { for (const off of this.#off.splice(0).reverse()) off(); }

  #add(fn) {
    let done = false;
    const off = () => { if (!done) { done = true; fn(); } };
    this.#off.push(off);
    return off;
  }
}
