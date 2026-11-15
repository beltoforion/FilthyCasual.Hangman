// Spielstand eines Durchlaufs: alles, was über Szenen hinweg gilt.
export const state = {
  scene: null,  // laufende Szene (Objekt aus src/scenes/)
  act: 0,       // deren Aktnummer (body[data-act], Aktname unten links)
  cut: true,    // Zwischensequenz: keine Gags, keine Leerlauf-Sprüche
  army: false,  // Horsts Armee ist aufgetaucht (ändert den Tab-Titel)
  visits: 0,    // wievielter Besuch (aus localStorage)
  t0: 0,        // Startzeit des Spiels
  // Sündenregister für den Abspann
  wrong: 0,     // falsch geratene Buchstaben
  hits: 0,      // Schläge auf Horst
  wiped: 0,     // weggewischte Kreidepunkte
};

// Führt fn als Zwischensequenz aus (state.cut = true) und gibt die Bühne danach wieder frei.
export async function cutscene(fn) {
  state.cut = true;
  try { return await fn(); } finally { state.cut = false; }
}
