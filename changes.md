# Hangman mit Horst — Änderungsprotokoll

Konvention wie in FilthyCasual.Fluchtpunkt: Die Version steht in `package.json`
(MAJOR.MINOR.PATCH, PATCH pro spielwirksamem Commit, MINOR pro abgeschlossenem
Auftrag) und erscheint im Spiel oben rechts unter den Knöpfen. Einen Eintrag hier
gibt es nur bei spielwirksamen Änderungen (Gameplay, Grafik, Texte, Steuerung,
sichtbare UI) — nicht bei Dokumentation, Werkzeugen oder reinen Refactorings.
Jeder Eintrag beginnt mit einer Überschrift dritter Ebene (`### <Version> — <Titel>`).

## Einträge

### 1.4.0 — Echte Musik

- **Hintergrundmusik für jeden Abschnitt**, mit Suno erzeugt. Vorher lief nur ein kleiner Synth-Loop in den vier Akten und im Abspann; Vorspann, Finale und Game Over waren still.
  - **Vorspann:** ein 9-Sekunden-Jingle beim Klick auf „Spiel starten“, im Stil eines Heimcomputers von 1987. Er spielt aus, bevor Akt I einsetzt.
  - **Akt I:** fröhliche Quizshow-Musik, „harmloser Spaß für die ganze Familie“. Sie verstummt, sobald Horst aufwacht.
  - **Akt II – Der Dieb:** hektische Verfolgungsjagd.
  - **Akt III – Rollentausch:** leeres Klassenzimmer bei Nacht, dunkel und beklemmend.
  - **Akt IV – Das letzte Wort:** schwebende, bittersüße Arpeggios.
  - **Finale – Dein Preis:** eine schiefe Preisverleihung.
  - **Finale – Armee der Unfertigen:** dunkle Drones, setzt bei „Und ich wohne nicht allein“ ein. Horsts Herzklopfen bleibt hörbar.
  - **Happy End:** warm und ein bisschen kitschig.
  - **Abspann:** die Melodie aus Akt I, langsamer und nostalgisch.
  - **Game Over:** läuft einmal durch und verklingt.
- **Nahtlose Schleifen:** Jeder Track spielt einmal ab dem Anfang und wiederholt danach einen Abschnitt hinter dem Intro, mit kurzer Überblendung an der Naht. Beim Szenenwechsel blendet die Musik weich über.
- **Lautstärke:** Die Musik liegt leiser unter Geräuschen und Horsts Sprech-Piepen. Der Ton-Knopf schaltet sie mit stumm.
- Unter der Haube: MP3s in `src/assets/music/`, Suno-Prompts in `docs/suno-prompts.md`. Alle Tracks werden nach dem Startklick im Hintergrund vorgeladen.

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

- **Dein Preis:** Horst malt dem Mauszeiger (oder dem Finger) einen Galgen und erklärt ihn zum Komplizen. Nach dem Abschneiden hebt der Spieler den Zeiger selbst wieder auf.
- **Armee der Unfertigen:** Horst tritt den Galgen um, dann füllt sich das Blatt mit allen je gemalten Galgenmännchen in jedem Stadium der Unfertigkeit. Ihre Augen folgen dem Zeiger; wer eins haut, sieht es neu gemalt, und es bringt ein zweites mit.
- **Zwei Ausgänge:** „War doch nur ein Spiel“ macht die Szene bedrohlich, je näher der Zeiger kommt: rotes Blatt, Zoom auf Horsts rot funkelnde Augen, ein Chor. Wer klickt, landet wieder am Galgen – Game Over. „Tut mir echt leid“ führt ins Happy End.
- **Happy End:** Jubel, Horst repariert den Einarmigen, allen wachsen die fehlenden Teile golden nach, und die Menge lässt Horst hochleben.
- **Texte:** Moral-Zeile im Finale gestrichen, Witz über das Aussehen des Spielers in Akt III ersetzt, Abspann und Startbildschirm an das neue Ende angepasst.
- Die Bleistiftspitze zeigt beim Zeichnen immer zur Zeichnung.

### 1.1.0 — Rollentausch

- **Weiche Knie**, sobald der Galgen in Akt III wächst.
- **Atemnot**, sobald der Kopf in der Schlinge steckt: Tunnelblick, Blutflecken, Keuchen.
- **Spielerhände** schlagen ins Bild, sobald die Figur Arme hat; die Figur am Galgen fuchtelt mit.
- **Schwamm:** Den Galgen wegzuwischen lindert die Symptome. Wer es zu oft tut, dem nimmt Horst den Schwamm weg.
- **Am Ende kappt Horst das Seil:** Die Figur fällt, kniet und erholt sich.
- **Fehlerbehebungen:** Die Szene passt sich beim Ändern der Fenstergröße an, statt zu verrutschen. Enter im Wortfeld lädt die Seite nicht mehr neu. Die Figur wird auch bei schnell erratenem Wort fertig gemalt. Ein Fehler in einem einzelnen Bild hält die Animation nicht mehr an.

### 1.0.0 — Hangman mit Horst

- **Akt I:** klassisches Hangman, bis die Figur aufwacht, sich Horst nennt und dem Spieler den Stift wegnimmt.
- **Akt II – Der Dieb:** Horst klaut Buchstaben und muss erwischt werden; dazu Streiche mit Tastatur, Bildschirm und Licht.
- **Akt III – Rollentausch:** Der Spieler denkt sich ein Wort aus, Horst rät und malt dabei den Spieler an einen Kreidegalgen.
- **Akt IV – Das letzte Wort:** Die Buchstaben fliegen frei herum und müssen gefangen werden.
- **Abspann** mit Urteil und Sündenregister. Horst merkt sich, wie oft man schon da war.
- Deutsch und Englisch (`?lang=en`), Vollbild, Bedienung per Touch.
