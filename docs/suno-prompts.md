# Suno-Prompts: Hintergrundmusik

Ein Prompt pro Abschnitt. In Suno jeweils **Custom Mode** wählen und **Instrumental** einschalten.
Die Felder heißen dort *Title*, *Style of Music*, *Exclude Styles* (unter „More Options“) und *Lyrics*.
In *Lyrics* stehen bei Instrumentals nur Struktur-Tags; sie steuern den Aufbau.

Die Style-Texte sind englisch, weil Suno damit am zuverlässigsten arbeitet.
Tempo und Tonart orientieren sich an den bisherigen Synth-Tracks in `src/fx/audio.js`,
damit die neue Musik zur alten Stimmung passt.

**Allgemein**
- Musik liegt unter Horsts Sprechblasen und dem Lesen, darum überall: keine Stimmen, keine
  aufdringlichen Soli, eher gleichbleibende Energie.
- Für Schleifen: im Editor einen Abschnitt ohne Intro/Outro herausschneiden (2–4 Takte vor einem
  Taktanfang). „seamless loop“ im Prompt hilft etwas, garantiert aber nichts.
- Credits und Akt I teilen sich in `audio.js` dieselbe Melodie. Am besten den Akt-I-Track per
  **Cover** mit dem Credits-Prompt neu erzeugen, dann klingt das Ende wie eine Erinnerung an den Anfang.

---

## 0 · Vorspann (`boot`) – HANGMAN.EXE v1.0 (c) 1987

Bisher still. Kurzer Startbildschirm eines alten Rechners, harmlos und etwas zu fröhlich.

- **Title:** HANGMAN.EXE
- **Style of Music:**
  `1987 home computer boot jingle, 8-bit chiptune, SID chip, short and cheerful, square wave arpeggios, C major, 112 bpm, slightly out-of-tune, innocent, lo-fi, instrumental, 20 seconds`
- **Exclude Styles:** `vocals, drums heavy, orchestral, epic`
- **Lyrics:**
  ```
  [Intro]
  [Short Jingle]
  [End]
  ```

## 1 · Erster Akt (`act1`, Track `a1`) – Runde 1, „harmloser Spaß für die ganze Familie“

Klassisches Hangman, bis Horst aufwacht. Die Musik tut so, als wäre alles nett und lehrreich.

- **Title:** Harmloser Spaß für die ganze Familie
- **Style of Music:**
  `cheerful educational game music, 90s edutainment, square wave lead, bouncy bass, pizzicato, glockenspiel, C major, 112 bpm, light and naive, children's quiz show, seamless loop, instrumental, slightly too happy`
- **Exclude Styles:** `vocals, dark, minor key, heavy drums, distortion`
- **Lyrics:**
  ```
  [Intro]
  [Main Theme]
  [Main Theme Variation]
  [Loop]
  ```

## 2 · Zweiter Akt (`act2`, Track `a2`) – „Der Dieb“

Horst klaut Buchstaben, rennt weg, verdreht die Tastatur, macht das Licht aus. Hektisch, frech, wütend.

- **Title:** Der Dieb
- **Style of Music:**
  `frantic cartoon heist music, chiptune meets surf rock, sawtooth synth lead, fast driving bass, C minor, 144 bpm, mischievous, chase scene, pizzicato stabs, snare rolls, sneaky and angry, playful chaos, seamless loop, instrumental`
- **Exclude Styles:** `vocals, ambient, slow, orchestral epic`
- **Lyrics:**
  ```
  [Intro]
  [Chase]
  [Sneaky Break]
  [Chase]
  [Loop]
  ```

## 3 · Dritter Akt (`act3`, Track `a3`) – „Rollentausch“

Der Spieler hängt jetzt selbst am Kreidegalgen. Tafel, Kreidestaub, Atemnot, Horst rät gemächlich.
Langsam, beklemmend, aber noch mit einem Rest Ironie.

- **Title:** Rollentausch
- **Style of Music:**
  `dark minimal ambient, empty classroom at night, slow triangle synth melody, descending notes, deep sub bass, C minor, 74 bpm, ticking clock, distant chalk scratches, suffocating, uneasy, sparse music box, tense but quiet, seamless loop, instrumental`
- **Exclude Styles:** `vocals, drums, upbeat, cheerful, major key`
- **Lyrics:**
  ```
  [Intro]
  [Slow Build]
  [Sparse Theme]
  [Tension]
  [Loop]
  ```

## 4 · Vierter Akt (`act4`, Track `a4`) – „Das letzte Wort“

Die Buchstaben fliegen frei herum und haben Angst vor dem Spieler. Das Wort ist ENTSCHULDIGUNG.
Zuerst Jagd, dann dämmert es. Schwebend, ein bisschen traurig, mit wachsender Bedeutung.

- **Title:** Das letzte Wort
- **Style of Music:**
  `dreamy melancholic synth arpeggios, sine wave pads, A minor to F major, 100 bpm, floating, bittersweet, soft pulse, gentle reverb, emotional realization, slowly swelling, cinematic indie electronica, seamless loop, instrumental`
- **Exclude Styles:** `vocals, aggressive, heavy drums, comedy`
- **Lyrics:**
  ```
  [Intro]
  [Arpeggio Theme]
  [Build]
  [Arpeggio Theme]
  [Loop]
  ```

## 5a · Finale: Der Preis (`finale/prize`)

Bisher still. Horst malt dem Mauszeiger einen Galgen. Feierliche Preisverleihung, die keine ist.

- **Title:** Dein Preis
- **Style of Music:**
  `mock-ceremonial award fanfare gone wrong, small brass ensemble, slightly out of tune, slow snare roll, sarcastic, dark comedy, waltz feel, C minor, 90 bpm, sinister music box ending, instrumental`
- **Exclude Styles:** `vocals, electronic dance, upbeat pop`
- **Lyrics:**
  ```
  [Fanfare]
  [Sarcastic Waltz]
  [Uneasy Outro]
  ```

## 5b · Finale: Die Armee der Unfertigen (`finale/army`)

Bisher still (nur Herzschlag und Donner). Hunderte halbfertige Strichmännchen, zwei Türen,
ein Chor, der flüstert: „Ich würde das nicht tun.“ Bedrohlich und groß, aber das Herzklopfen
im Spiel muss hörbar bleiben – also wenig Schlagzeug.

- **Title:** Die Armee der Unfertigen
- **Style of Music:**
  `ominous dark ambient, low drones, wordless choir hums, sub bass swells, distant timpani, scratching pencil textures, horror suspense, huge crowd presence, D minor, 60 bpm, slow menacing build, no melody hook, seamless loop, instrumental`
- **Exclude Styles:** `lyrics, upbeat, major key, fast drums, pop`
- **Lyrics:**
  ```
  [Intro]
  [Drone]
  [Choir Swell]
  [Drone]
  [Loop]
  ```

## 5c · Finale: Happy End (`finale/happyEnd`)

Horst und die Armee werden geheilt, ergänzt, fertiggemalt. Erleichterung, warm, ein bisschen kitschig.

- **Title:** Strichmenschenrechte
- **Style of Music:**
  `warm uplifting resolution, soft piano and strings, glockenspiel sparkles, gentle choir oohs, C major, 92 bpm, heartfelt but slightly cheesy, hand-drawn animation finale, hopeful swell, instrumental`
- **Exclude Styles:** `vocals with lyrics, dark, distortion, heavy drums`
- **Lyrics:**
  ```
  [Intro]
  [Warm Theme]
  [Swell]
  [Resolution]
  [End]
  ```

## 6 · Abspann (`credits`, Track `end`) – „Horst war hier“

Die gleiche Melodie wie Akt I, nur langsamer und erwachsener. Ein Film von Horst.
Am besten als **Cover** des Akt-I-Tracks erzeugen.

- **Title:** Horst war hier
- **Style of Music:**
  `nostalgic end credits theme, slow reprise of a cheerful chiptune melody, soft triangle synth lead with piano, warm tape saturation, C major, 84 bpm, bittersweet, lo-fi, gently swinging, closing credits of an indie film, instrumental`
- **Exclude Styles:** `vocals, aggressive, dark, fast`
- **Lyrics:**
  ```
  [Intro]
  [Theme Reprise]
  [Bridge]
  [Theme Reprise]
  [Outro]
  ```

## 7 · Game Over (`gameover`)

Bisher still, und das funktioniert gut. Falls doch Musik: ein kurzer Stich, danach Stille.

- **Title:** Horst hat dich gewarnt
- **Style of Music:**
  `short game over sting, descending 8-bit chiptune melody, detuned square wave, sad trombone undertone, C minor, 70 bpm, ironic, abrupt ending, 8 seconds, instrumental`
- **Exclude Styles:** `vocals, long, ambient, epic`
- **Lyrics:**
  ```
  [Sting]
  [End]
  ```
