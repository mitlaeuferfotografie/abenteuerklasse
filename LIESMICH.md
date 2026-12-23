# Abenteuerklasse – Prototyp

Web-App für die digitale Tafel. Keine Installation, keine Internetverbindung nötig, keine Schülerdaten.

## Starten

- **An der Tafel / im Browser:** `index.html` öffnen. Am besten über eine Webadresse (z. B. GitHub Pages), dann läuft alles sicher.
- **Zum Testen am eigenen Rechner:** im Ordner `python -m http.server 8765` starten und `http://localhost:8765` öffnen.

## Bedienung

1. Beim ersten Start einen 4-stelligen Lehrer-Code festlegen.
2. **Entsperren:** lange in die linke obere Ecke drücken, Code eingeben (die Ziffern stehen jedes Mal woanders).
   Code vergessen: die Adresse einmal mit `?code=neu` am Ende öffnen und einen neuen Code festlegen. Die Spielstände bleiben erhalten.
3. Gruppe anlegen, Gruppe auswählen → Boss-Enthüllung (beim ersten Mal) → würfeln **oder** ein gemeinsames Ziel wählen → Stunde läuft.
   Ziel: 3 Punkte in dem Wert, den die Gruppe sich vornimmt. Geschafft gibt es +2 Bonus und einen Stern im Abenteuerbuch, nicht geschafft kostet nichts (Zahlen in `spiel/daten.js`: `zielPunkte`, `zielBonus`).
4. Punkte über die vier Knöpfe am rechten Rand. Nach jedem Punkt 10 Sekunden lang „Zurück“.
   Was ein Wert bedeutet: unten auf die Kachel tippen (mit der Maus reicht Draufzeigen).
5. **Stunde beenden:** blauen Knopf gedrückt halten → Rückschau (überspringbar) → Abenteuercode → Fertig.
   Mit dem ✕ verschwindet die Rückschau, damit das ganze Bild zu sehen ist. „Rückschau zeigen“ unten holt sie zurück.
6. Lange in die Ecke drücken während der Stunde: Ton an/aus, Stunde pausieren.
7. **Ausrüstung umziehen:** im Lehrermenü „Ausrüstung“ → Gruppe wählen → Platz antippen → gefundenes Teil antippen. Geht nur, wenn keine Stunde offen ist. Truhen bringen trotzdem immer ein Teil, das besser ist als alles bisher Gefundene.
8. **Abenteuerbuch:** Sammelalbum mit besiegten Bossen, Ausrüstung, Begleitern und Sternen, im Lehrermenü und am Stundenende über den Knopf „Buch“. Was fehlt, ist nur als Schatten zu sehen. Ist überall die höchste Stufe gefunden, bringen Truhen die übersprungenen Teile.
   Am Stundenende steht oben rechts, worauf sich die Gruppe freuen kann: Punkte bis zur nächsten Truhe oder der Schatten des nächsten Bosses.
9. **Fähigkeiten:** Jede Klasse hat eine. Sie lädt sich über drei Stunden mit Punkten auf (Blitze neben dem Gruppennamen). Dann fragt die App am Stundenende: einsetzen oder aufsparen? Namen und Ladezeit stehen in `spiel/daten.js`, die Wirkung in `spiel/logik.js`.
10. **Roben:** Magier/in und Heiler/in tragen beim Platz „Beine“ Roben statt Beinschienen (Lederrobe bis Sternenrobe). Stufen und Boni sind dieselben wie bei den anderen Klassen.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html`, `stil.css` | Tafelansicht |
| `spiel/daten.js` | Werte, Ausrüstung, Würfel-Ereignisse, Bosse, Richtwerte (hier anpassen) |
| `spiel/logik.js` | Rechenregeln, Speicherung, Abenteuercode |
| `spiel/app.js` | Ablauf und Bedienung |
| `spiel/klang.js` | Klänge abspielen (standardmäßig aus) |
| `ton/` | kurze echte Aufnahmen, alle gemeinfrei |
| `grafik/held.js` | die fünf Klassen mit Gelenken, 6 Plätze × 6 Stufen, jede Stufe mit eigenem Umriss |
| `grafik/boss.js`, `grafik/szene.js` | Boss, Hintergrund, Symbole (austauschbar) |
| `grafik/galerie.html` | alle Grafiken und Glanzstufen zum Anschauen |
