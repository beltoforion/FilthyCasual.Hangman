# FilthyCasual.Hangman

Browserspiel mit Horst. Gebaut mit [Vite](https://vite.dev).

## Befehle

```bash
npm install        # Abhängigkeiten
npm run dev        # Dev-Server mit Hot Reload
npm run build      # Produktions-Build nach dist/
npm run preview    # dist/ lokal testen
```

## Sprache

Standard ist Deutsch. Englisch über `?lang=en`, z. B. `http://localhost:5173/?lang=en`.
Alle Texte liegen in `src/i18n/de.js` und `src/i18n/en.js` (gleiche Schlüssel).
Zum Testen springt `#2` … `#6` (oder `#act3`, `#finale` …) nach dem Vorspann direkt in eine Szene, z. B. `?lang=en#4`.

## VS Code

Unter „Ausführen und Debuggen“ (F5):
- **Dev: Deutsch / Dev: English** – startet den Vite-Dev-Server und öffnet Chrome mit Debugger
- **Dist: Build + Preview** – baut `dist/` und testet den fertigen Build

`Strg+Umschalt+B` führt den Build aus.

## Struktur

Das Spiel ist eine Folge von **Szenen**, die eine Regie nacheinander abspielt.
Jede Szene ist eine Datei in `src/scenes/` und beschreibt sich selbst (Titelkarte, Hintergrund, Musik,
Spielfläche) und ihren Ablauf. Wie man eine neue Szene einbaut: [`src/scenes/README.md`](src/scenes/README.md).

```
index.html          Einstiegspunkt (HTML)
src/
  main.js           JS-Entry: initialisiert alles und startet die Regie
  core/             Grundgerüst
    director.js     Regie: spielt die Szenen ab, Sprünge, Titelkarten
    scope.js        Aufräumen von Listenern und Timern pro Szene
    state.js        Spielstand über Szenen hinweg
    input.js        Zeiger, Tastatur, Eingabe-Haken
    view.js         Welt- und Fensterkoordinaten
    util.js         Mathe, Zufall, wait, tween
    store.js        localStorage (Horsts Gedächtnis)
    dom.js, skip.js DOM-Elemente, Überspringen
  gfx/              Zeichnen
    stage.js        Bühne: Bildschleife, Kamera, Ebenen, Partikel
    sketch.js       Wackelstriche und Skizzen aus Teilen
    shapes.js       Galgen und Porträt als Strichdaten
    face.js         Strichmännchen-Gesicht (Horst und Armee)
    items.js        Bleistift, Schwamm, Mauszeiger
    bg.js           Hintergründe (Fragment-Shader)
    palette.js      Farben
  actors/horst.js   Horst: Zustand, Laufen, Posen, Zeichnung
  fx/
    audio.js        Synthetischer Sound
    choke.js        Rollentausch: weiche Knie, Atemnot, Hände, Blut
  assets/music/     Hintergrundmusik (MP3, Suno; Prompts in docs/suno-prompts.md)
  ui/               Oberfläche
    voice.js        Sprechblase und SYSTEM-Zeile
    hud.js          Wort, Tastatur, Wutmesser, Wort-Eingabe
    card.js         Titelkarten
    gags.js         Sprüche zu Fenster, Tab, Rechtsklick, Leerlauf
    controls.js     Ton/Vollbild, statische Texte
  scenes/           Die Szenen, Reihenfolge in index.js
    boot.js, act1.js, act2.js, act3/, act4.js, finale/, credits.js, gameover.js
  i18n/             Texte: de.js, en.js, index.js (Sprachwahl)
  styles/main.css
public/             Statische Dateien, werden unverändert nach dist/ kopiert
docs/               Projektnotizen (prompt.txt)
.vscode/            Start- und Task-Konfiguration
dist/               Build-Ausgabe (nicht im Repo)
```
