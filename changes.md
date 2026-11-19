# Hangman mit Horst — Änderungsprotokoll

Konvention wie in FilthyCasual.Fluchtpunkt: Die Version steht in `package.json`
(MAJOR.MINOR.PATCH, PATCH pro spielwirksamem Commit, MINOR pro abgeschlossenem
Auftrag) und erscheint im Spiel oben rechts unter den Knöpfen. Einen Eintrag hier
gibt es nur bei spielwirksamen Änderungen (Gameplay, Grafik, Texte, Steuerung,
sichtbare UI) — nicht bei Dokumentation, Werkzeugen oder reinen Refactorings.
Jeder Eintrag beginnt mit einer Überschrift dritter Ebene (`### <Version> — <Titel>`).

## Einträge

### 1.4.0 — Echte Musik

- **Neue Hintergrundmusik** für jeden Abschnitt (mit Suno erzeugt): Vorspann-Jingle, Akt I–IV, Preis, Armee der Unfertigen, Happy End, Abspann und Game Over. Vorher lief nur ein kleiner Synth-Loop in vier Akten und im Abspann.
- Die Tracks schleifen nahtlos ab einem Punkt nach dem Intro, Szenenwechsel blenden weich über. Der Vorspann-Jingle spielt aus, bevor Akt I einsetzt.
- Der Ton-Knopf schaltet auch die Musik stumm.

### 1.3.0 — Türen, Lesezeit und Horst malt selbst

- **Zwei Türen statt Knöpfe am Schluss:** Der Text steht als Schild über der Tür. Erster Klick öffnet sie, der zweite geht hindurch; woanders hinklicken schließt sie wieder. Bedrohlich wird es nur, solange die Tür „War doch nur ein Spiel“ offen steht — das funktioniert jetzt auch auf dem Smartphone.
- **Türen geschmückt:** Vor der roten Tür liegt eine Blumenwiese mit Tulpen, Margeriten, Mohn, Lupinen, Glockenblumen, Klee und Fliegenpilzen. Darin hüpft ein Häschen hin und her, darüber flattert ein Schmetterling. Um die dunkle Tür zucken Blitze, und in ihr Türblatt ist mit Blut „Tue es nicht!“ gekratzt.
- **Gelenke schließen sauber:** Die Linien an Knien, Ellbogen, Hüfte und Schultern treffen sich jetzt genau.
- **Texte bleiben lesbar:** Jeder Text steht mindestens 0,7 s plus 45 ms pro Zeichen. Ein Klick tippt ihn sofort fertig, schließt ihn aber erst danach; ein neuer Spruch wartet, bis der alte gelesen werden konnte.
- **Horst malt den Galgen im Finale selbst:** Er läuft und klettert der Linie hinterher, der Stift sitzt mit der Spitze auf dem Strich und liegt am Schaft in seiner Hand.
- **Texte:** „Sein Wort war „Armprothese“.“, „Übrigens: Ich wohne jetzt hier.“, „Durch die willst du nicht gehen.“
- **Versionsnummer** oben rechts im Spiel.
- Unter der Haube: Szenen-Framework (`src/scenes/`), Testsprünge `#finale/army`.

### 1.2.0 — Neues Finale: Armee der Unfertigen

Armee der Unfertigen, zwei Ausgänge, Happy End und Game Over.

### 1.1.0 — Rollentausch

Atemnot, Spielerhände, Schwamm-Entzug; Resize-Fixes.

### 1.0.0 — Hangman mit Horst

Erste Fassung.
