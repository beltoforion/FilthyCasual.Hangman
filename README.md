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
Zum Testen springt `#2` … `#6` direkt in einen Akt, z. B. `?lang=en#4`.

## VS Code

Unter „Ausführen und Debuggen“ (F5):
- **Dev: Deutsch / Dev: English** – startet den Vite-Dev-Server und öffnet Chrome mit Debugger
- **Dist: Build + Preview** – baut `dist/` und testet den fertigen Build

`Strg+Umschalt+B` führt den Build aus.

## Struktur

```
index.html        Einstiegspunkt (HTML)
src/
  main.js         JS-Entry, bindet CSS + Spiel ein
  i18n/           Texte: de.js, en.js, index.js (Sprachwahl)
  js/
    game.js       Regie, Spiellogik, Akte
    horst.js      Figur, Skizzen-Renderer, Tweens, Helfer
    bg.js         Hintergründe (Fragment-Shader)
    audio.js      Synthetischer Sound
    fx.js         Rollentausch: weiche Knie, Atemnot, Hände, Blut
  styles/main.css
public/           Statische Dateien, werden unverändert nach dist/ kopiert
docs/             Projektnotizen (prompt.txt)
.vscode/          Start- und Task-Konfiguration
dist/             Build-Ausgabe (nicht im Repo)
```
