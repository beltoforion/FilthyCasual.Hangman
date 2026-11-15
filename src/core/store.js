// Horsts Gedächtnis über Besuche hinweg (localStorage). Fehler – etwa im privaten Modus – werden geschluckt.
const KEY = 'horst';

export function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
}

// Liest den Stand, lässt fn ihn ändern und speichert ihn wieder.
export function update(fn) {
  const st = load();
  fn(st);
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* egal */ }
  return st;
}
