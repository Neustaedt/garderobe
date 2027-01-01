# Garderobe

Digitaler Kleiderschrank und Outfit-Generator für Nic und Maria. Läuft ohne Internet, ohne KI und ohne Cloud. Kein Build-Schritt, keine fremden Bibliotheken.

## Auf dem iPad einrichten (einmalig online)

Apple erlaubt Offline-Apps aus dem Browser nur von einer https-Adresse. Die App muss deshalb **einmal** von dort geladen werden, zum Beispiel über GitHub Pages:

1. Auf GitHub ein neues Repository anlegen und den **Inhalt** dieses Ordners hochladen (`index.html` muss ganz oben liegen).
2. Settings, Pages, Branch `main`, Ordner `/ (root)`, speichern. Nach etwa einer Minute gibt es eine Adresse.
3. Die Adresse auf dem iPad in **Safari** öffnen, Teilen, **Zum Home-Bildschirm**.
4. Die App über das neue Symbol starten. Unter dem Reglersymbol oben rechts muss bei „Ohne Internet“ **Bereit** stehen. Steht dort „Noch nicht eingerichtet“, die App einmal schließen und neu öffnen.
5. Erst jetzt Kleidung hinzufügen, und zwar **immer in der App vom Home-Bildschirm**: Safari und die Home-Bildschirm-App haben getrennte Speicher.

Auf GitHub liegt nur der Programmcode. Fotos und Angaben verlassen das iPad nicht. Auch der Code ist so abgesichert, dass er keine Verbindung zu anderen Servern aufbauen darf.

## Auf dem Raspberry Pi

Ordner auf den Pi kopieren und `./start-pi.sh` ausführen. Die App öffnet sich im Vollbild, Internet ist zu keinem Zeitpunkt nötig. iPad und Pi gleichen sich nicht automatisch ab. Übertragen geht über „Sicherung erstellen“ und „Sicherung einlesen“.

## Gute Fotos

- Flach hinlegen oder aufhängen, einfarbiger Untergrund, der sich abhebt. Weißes Hemd nicht auf weißes Laken.
- Tageslicht. Warmes Lampenlicht verschiebt Farben ins Gelbliche.
- Ist der Umriss falsch: „Umfahren“ und einmal um das Teil fahren. Kleine Fehler mit „Dazu“ und „Weg“ übermalen.

## Datensicherung

Die Daten liegen ausschließlich auf dem Gerät. Wird die App vom Home-Bildschirm gelöscht, sind sie weg. Regelmäßig eine Sicherung anlegen. Sie ist eine normale ZIP-Datei mit Fotos und einer lesbaren `daten.json`.

## Aufbau

| Ort | Aufgabe |
|---|---|
| `js/config.js` | Profile, Kleidungsarten, Anlässe, Saisons. Erweiterungen meist nur hier |
| `js/db.js` | Lokale Datenbank (IndexedDB) mit Versionsschritten. Angaben und Bilder getrennt, damit Listen schnell bleiben |
| `js/color/pairs.js` | Datenbank bewährter Farbpaare: `klassiker`, `gut`, `meiden` |
| `js/color/harmony.js` | Bewertung: Farbpaare, Farbkreis, warm und kalt, Kontrast, Muster |
| `js/vision/` | Freistellung (GrabCut) und Farbanalyse (K-Means), im Hintergrund-Thread |
| `js/outfits/generator.js` | Generator als reine Logik ohne Oberfläche |
| `js/views/` | Eine Datei je Ansicht |
| `sw.js` | Offline-Speicher. **Nach jeder Codeänderung `VERSION` erhöhen**, neue Dateien in `FILES` eintragen |

### So bewertet der Generator

1. Jedes Farbpaar bekommt 0 bis 100 Punkte, zu 65 bis 75 % aus der Paar-Datenbank und im Übrigen aus der Farblehre. Ohne Eintrag zählt nur die Farblehre.
2. Ein Outfit ist der gewichtete Schnitt seiner Paare (Oberteil und Hose zählen am meisten), das schwächste Paar zieht zusätzlich. Abzüge gibt es für mehrere Muster, mehr als zwei kräftige Farbtöne und unpassende Stile wie Jogginghose zu Hemd.
3. Getragene Kombinationen treten 30 Tage lang zurück, einzelne Teile eine Woche. Kürzlich Gezeigtes wird ebenfalls seltener.
4. Ein Zufallsanteil und die Regel „unterschiedliche Teile“ sorgen für Abwechslung. Unter 60 Punkten wird nur vorgeschlagen, wenn es nichts Besseres gibt, und dann als „Gewagt“ bezeichnet.

### Anschluss für spätere Funktionen

- **Eigene Outfits, Favoriten:** `describe(items)` bewertet jedes beliebige Outfit. Dafür eine neue Tabelle als zweiten Schritt in `MIGRATIONS` anlegen.
- **Kalender, Statistik:** `wears` speichert Datum und Teile bereits.
- **Wetter:** Temperatur auf `season` und `layer` abbilden und an `generate()` übergeben.
- **Vielseitigkeit:** `itemPair()` über den ganzen Schrank auszählen.
