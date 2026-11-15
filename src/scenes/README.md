# Szenen

Das Spiel ist eine Folge von Szenen. Die Regie (`src/core/director.js`) spielt sie der Reihe nach ab,
wie sie in `index.js` unter `SCENES` stehen. Szenen unter `BRANCHES` erreicht man nur, wenn eine
andere Szene ihre `id` zurückgibt (z. B. `return 'gameover'` im Finale).

## Ablauf einer Szene

1. Die **Titelkarte** der Szene (`card`) geht auf, falls sie eine hat.
2. Die Regie setzt den **Rahmen**: Akt-Nummer, Horsts Farbe, leere Bühne, Hintergrund, Musik, Spielfläche.
3. `setup(ctx)` baut die Szene hinter der Karte auf.
4. Die Karte geht weg, `run(ctx)` läuft.
5. Am Ende räumt die Regie alles ab, was über `ctx.scope` angemeldet wurde.

## Neue Szene einbauen

1. Datei anlegen, z. B. `src/scenes/act5.js` (große Szenen bekommen einen eigenen Ordner wie `act3/`).
2. In `index.js` importieren und an der gewünschten Stelle in `SCENES` einfügen.
3. Texte in **beiden** Sprachdateien ergänzen (`src/i18n/de.js`, `src/i18n/en.js`, gleiche Schlüssel).

```js
// src/scenes/act5.js
import { T } from '../i18n/index.js';
import { VW, VH, SC } from '../core/view.js';
import { state } from '../core/state.js';
import { H } from '../actors/horst.js';
import { hud } from '../ui/hud.js';
import { say, quip } from '../ui/voice.js';

export default {
  id: 'act5', act: 5,
  card: { ...T.act5.card, bg: '#123456' }, // Titelkarte vor der Szene (k, h, p aus den Texten)
  backdrop: [0, 1200],      // Hintergrund-Shader (Nummer siehe gfx/bg.js), Überblendzeit
  music: 'a1',              // Track aus fx/audio.js; null = Stille; weglassen = weiterspielen
  hud: {},                  // Spielfläche an; { meter: true } mit Wutmesser; false = aus
  keyboard: true,           // echte Tastatur rät mit (oder ein Spruch, den Horst dazu bringt)
  idle: true,               // Horst nörgelt nach 20 s Untätigkeit

  setup(ctx) {              // hinter der Titelkarte
    H.showAll();
    Object.assign(H, { x: VW / 2, y: VH * .56, s: SC * .0021, hidden: false });
    hud.setWord(T.act5.word);
  },

  async run(ctx) {
    await say(T.act5.intro);       // blockierend, Klick spult vor
    state.cut = false;             // ab hier Gags und Leerlauf-Sprüche erlaubt
    // Eingaben: input.onGuess / input.onHit / input.onPick  (core/input.js)
    // Zeichnen: layers.back / layers.front, addProp, burst  (gfx/stage.js)
    // Aufräumen: ctx.scope.on(...), ctx.scope.every(...), ctx.scope.after(...)
    // Weiter mit einer anderen Szene: return 'id'
  },
};
```

## Werkzeugkasten

| Modul | Wofür |
|---|---|
| `core/util.js` | `wait`, `tween`, `ease`, `rand`, `pick`, `deferred` … |
| `core/state.js` | Spielstand über Szenen hinweg, `cutscene(fn)` |
| `core/input.js` | `mouse`, `input.touch`, Eingabe-Haken |
| `core/view.js` | Weltgröße `VW`/`VH`/`SC`, Umrechnung Welt ↔ Fenster |
| `gfx/stage.js` | Kamera `cam`, Bleistift `pen`, Ebenen, Partikel, `drawPart`, `topple` |
| `gfx/sketch.js` | `Sketch`: Zeichnung aus Teilen, malen, wischen, schwenken |
| `actors/horst.js` | Horst: `walkTo`, `pose`, `mouth`, `brow`, `look`, `hold` … |
| `ui/voice.js` | `say`, `quip`, `sys`, `sysSay`, `sayAll` |
| `ui/hud.js` | Wort und Tastatur: `setWord`, `guess`, `missing`, `askSecret` |
| `fx/audio.js` | Musik und Geräusche (`AU`) |
| `fx/choke.js` | Körperreaktionen im Rollentausch (`FX`) |
| `scenes/common.js` | Galgen, Porträt, Bausteine für mehrere Szenen |

Zum Testen springt `#3` (Index in `SCENES`) oder `#act3` (id) nach dem Vorspann direkt in eine Szene.
Mit `#finale/army` geht es in einen Abschnitt: Die Szene bekommt ihn als `ctx.part` und entscheidet selbst, was sie überspringt.
