# ETH · Handy-Quizze „Krise erkennen“ und „Glaube und TEAM“ (3BFP2, 2. Ausbildungsjahr)

Handy-Quizze als Abschlussaufgabe auf zwei Arbeitsblättern (ETH/REK, Karoline-Breitinger-Schule).
Die SuS scannen den QR-Code auf dem AB, geben beim ersten Mal ihren Vornamen ein und wählen ihre Klasse – **kein Raumcode**. Dann lösen sie kurze Antipp-Aufgaben ohne Unterlagen.

| Quiz | AB | Inhalt |
|---|---|---|
| **Krise erkennen** (14 Fragen) | „Krise erkennen“ | Krisenzeichen oder Warnzeichen? · Alkohol · Was tun Pflegende bei Warnzeichen? · Wiederholung Schuchardt, normativ/nicht-normativ, religiöse und nicht-religiöse Hilfen, Notfallseelsorge |
| **Glaube und TEAM** (16 Schritte) | „Glauben einschätzen – TEAM“ | Ressource oder Belastung – und welche **TEAM**-Frage? (T – Trost · E – Entscheidung · A – Angst · M – Medizin) · alte Prüffrage → TEAM · Wiederholung Oser/Gmünder, religiöse Biografie |

Reihenfolge zufällig, 3 Herzen; ohne Herzen 15 Sekunden Lesepause, dann beginnt das Quiz von vorn.

## Adressen

| Wofür | Quiz „Krise erkennen“ | Quiz „Glaube und TEAM“ |
|---|---|---|
| Handy (QR-Code auf dem AB) | https://eth-krise.klawittersven.workers.dev/ | https://eth-krise.klawittersven.workers.dev/?quiz=glaube |
| Beamer 3BFP2/1 | https://eth-krise.klawittersven.workers.dev/beamer.html?klasse=1 | https://eth-krise.klawittersven.workers.dev/beamer.html?klasse=1&quiz=glaube |
| Beamer 3BFP2/2 | https://eth-krise.klawittersven.workers.dev/beamer.html?klasse=2 | https://eth-krise.klawittersven.workers.dev/beamer.html?klasse=2&quiz=glaube |
| Testseite (Beamer + 4 Handys, ohne Server) | https://eth-krise.klawittersven.workers.dev/test.html | https://eth-krise.klawittersven.workers.dev/test.html?quiz=glaube |

## Beamer

- Kein Raum, kein Start: Die Beamer-Seite der Klasse öffnen – die Liste gilt für **heute** und entsteht von selbst, sobald sich das erste Handy anmeldet. Ohne `?klasse=` fragt die Seite nach der Klasse.
- Der QR-Code am Beamer wählt die Klasse auf dem Handy schon vor.
- Liste: wer angemeldet ist, Stand (z. B. 12/14 ❤️❤️), Lesepause, fertig.
- Medaillen nach Reihenfolge des Fertigwerdens: 🏆 Platz 1, 🥇🥈🥉 Platz 2–4, 👍 Platz 5, danach keine.
- Auf einen Namen tippen: **⛔ Keine Medaille** oder **Entfernen**.
- Menü ☰: **Liste leeren** (z. B. nach einem Probedurchlauf), **Andere Klasse**, QR-Code groß, Vollbild.
- „Häufige Fehler“: die fünf Aufgaben mit den meisten Fehlern – für die Besprechung.
- Kein PIN: Der Beamer-Link geht nicht an die SuS. Kolleginnen und Kollegen öffnen einfach die Beamer-Adresse ihrer Klasse.

## Anmeldung am Handy

Vorname und Klasse (3BFP2/1 oder 3BFP2/2); das Handy merkt sich beides („ändern“ oben rechts). Gibt es den Vornamen heute in der Klasse schon, fragt das Handy „Sind Sie das?“ – bei „Nein“ wird zusätzlich der Anfangsbuchstabe des Nachnamens eingegeben. Der Quiz-Stand gilt je Tag: Am nächsten Tag beginnt das Quiz neu.

## Datenschutz

Gespeichert werden nur eine Zufalls-Geräte-ID, der Vorname (ggf. mit Anfangsbuchstabe), die Klasse, der Quiz-Stand und die Kennungen falsch beantworteter Aufgaben – keine Noten. Jede Klassenliste wird nach 16 Stunden automatisch gelöscht (oder vorher über „Liste leeren“). Die Beamer-Seite hat kein Kennwort: Wer die Adresse kennt, sieht die Vornamen des Tages. Cloudflare speichert keine Protokolle (`observability` aus).

## Krisen-Arena (Handy-Spiel zum AB „Krise erkennen“)

Adresse bewusst neutral: **/abschluss/** (alte Adressen /arena/… leiten weiter).

Spiel nach **Cannonhill** (Spielkern kopiert aus KBS-Cannonhill), stark vereinfacht. Ersetzt das Quiz „Krise erkennen“ als Abschluss des AB.
**Überraschung:** AB, PPT, Handy (bis zum Code-Schloss) und Beamer (bis jemand das Schloss geöffnet hat) sehen aus wie ein normales Abschlussquiz.

- **Handy:** https://eth-krise.klawittersven.workers.dev/abschluss/ (QR-Code auf dem AB; Klasse wird am Handy gewählt)
- **Beamer 3BFP2/1:** https://eth-krise.klawittersven.workers.dev/abschluss/beamer?klasse=1
- **Beamer 3BFP2/2:** https://eth-krise.klawittersven.workers.dev/abschluss/beamer?klasse=2

Ablauf:
1. Vorname (bei gleichem Vornamen + Anfangsbuchstabe des Nachnamens) und Klasse – kein Raumcode, eine Arena je Klasse und Tag.
2. **Code-Schloss:** für die 10 Chat-Nachrichten aus Aufgabe 1 je einen Buchstaben antippen (G · D · V · K · –).
   Rückmeldung nur „x von 10 richtig“, nach einem Fehlversuch 10 Sekunden warten. Vertretbare Antworten zählen auch
   (Liste `SCHLOSS` in `worker/src/arena.js`).
3. **Überraschung:** Nach dem Schloss kommt „Überraschung! Es gibt heute kein Abschlussquiz! Stattdessen … Artillerie-Spiel … Halten Sie Ihr Handy quer“ → **„Los geht's 🎯“**.
4. **Warteraum mit Zielscheibe (seit 15.12.2026, wie in der KB-I-Arena 3BFP3_KB1_Sterben):** Nach „Los geht's“ ist man **sofort in der Lobby**
   und schießt auf Zielscheiben (stehen wie ein Gegner auf der Karte, schießen nicht zurück), bis eine Runde startet – dann geht es direkt ins Spiel,
   und nach jeder Runde wieder an die Zielscheibe. Oben im Steuerpult steht, was passiert („⏳ Warten auf eine zweite Person …“, grün „▶ Start in 12 s · 3 Personen“),
   unten der Tipp zum letzten Schuss („Etwas zu kurz – ein bisschen mehr Kraft“). Nach einem Treffer kommt eine neue Zielscheibe; zerstört man den eigenen Panzer, ebenfalls.
   (Vorher musste man erst treffen, um in die Lobby zu kommen: In der KB-I-Arena der 3BFP3/1 blieben so am 15.12.2026 8 von 11 in der Übung hängen.
   Der Tipp stand außerdem über dem Spielfeld und verdeckte im Hochformat Panzer und Flugbahn.)
5. **Lobby:** Sobald 2 warten, wird noch 15 Sekunden auf eine 3. und 4. Person gewartet (sind 4 da, nur noch 5 Sekunden) – bis zu 4 Panzer je Map, mehrere Maps gleichzeitig.
   Wer gerade spielt, steigt nicht in laufende Runden ein. Wer **30 Sekunden allein** wartet, spielt gegen den einfachen Computergegner **„CPU“**
   (vom eigenen Handy gesteuert, nicht in der Bestenliste) – **kommt währenddessen jemand dazu, wird die CPU-Runde abgebrochen** und die beiden spielen gegeneinander.
6. **Runde:** 60 Sekunden, nur Raketen, kein Wind, kein Wetter, alle 3 Sekunden wird automatisch gefeuert; ab 50 Sekunden Geschossregen.
   Wer zerstört wird, kommt zurück an die Zielscheibe; der Letzte (bzw. wer nach 60 s die meiste Energie hat) bekommt **+1 Sieg** und kommt danach auch zurück.
7. **Hochformat:** Die Spielansicht wird um 90° gedreht angezeigt (steht dann quer – Handy nach links kippen), auch auf dem iPhone und mit Drehsperre.
   Dreht der Browser mit, gilt das normale Querformat. Android (Chrome) dreht im Vollbild selbst ins Querformat; das iPhone erlaubt Webseiten weder Vollbild noch festes Querformat.
8. **Beamer:** Bestenliste nach Siegen (🏆 Platz 1, 🥇🥈🥉 Platz 2–4, 👍 Platz 5; bei Gleichstand gleicher Platz).
   Status je Name: 🔒 Schloss · 🎉 liest Überraschung · ⏳ wartet 🎯 (an der Zielscheibe) · 🎮 Map 2 · 🤖 gegen CPU · offline.
   **„▶ Alle in die Arena (n)“**: alle, die warten, gegen die CPU spielen oder noch die Überraschung lesen, kommen sofort gemeinsam auf Maps
   (je höchstens 4; allein → gegen die CPU) – z. B. ein paar Minuten vor Stundenende. Laufende Runden laufen weiter, die Automatik bleibt.
   Namen antippen: ⛔ keine Medaille oder entfernen. „🏁 Spiel beenden“ → Siegerehrung (danach „Weiterspielen“ möglich). Menü: Vollbild, QR groß, Liste leeren, andere Klasse.

Gespeichert werden nur Vorname, Siege und ob das Schloss offen ist – nach 16 Stunden wird alles gelöscht.

**Testversion mit Computergegnern** (für die Lehrkraft, eigene Arena, zählt nicht in den Klassenlisten):
Handy https://eth-krise.klawittersven.workers.dev/abschluss/?klasse=test · Beamer https://eth-krise.klawittersven.workers.dev/abschluss/beamer?klasse=test.
Ablauf wie bei den SuS (Anmeldung, Code-Schloss, Lobby, Runden); eine Person reicht, die Map wird mit Bots („Bot Ada“ …) auf 4 aufgefüllt.
Die Bots steuert das Handy der Person (`docs/abschluss/js/bots.js`): grob zielen, nach jedem Einschlag nachbessern.
Ist die Person zerstört, endet die Runde gleich (Sieg für den Bot mit der meisten Energie). „🔄 Test von vorn“ (im Steuerpult an der Zielscheibe): neue Anmeldung, Schloss wieder zu.

## Aufbau

| Datei | Inhalt |
|---|---|
| `docs/eth-quiz.js` | beide Quizze (Aufgaben, Erklärungen), Ablauf am Handy |
| `docs/index.html`, `docs/handy.js` | Handy-Seite (Anmeldung, Quiz) |
| `docs/beamer.html`, `docs/beamer.js` | Beamer-Seite |
| `docs/spiel.js` | Stand einer Klassenliste (Worker und Testseite) |
| `docs/config.js` | Adressen und Namensfilter |
| `worker/src/index.js` | Cloudflare-Worker mit Durable Object `EthRaum` (eine Liste je Klasse, Quiz und Tag) |
| `tests/eth.test.mjs` | Prüfungen: `node tests/eth.test.mjs` |
| `docs/abschluss/` | Krisen-Arena: Handy (`index.html`, `js/arena-handy.js`), Beamer (`beamer.html`, `js/arena-beamer.js`), Spielkern `js/spiel/` und Grafiken `img/` aus KBS-Cannonhill |
| `worker/src/arena.js` | Durable Object `ArenaRaum`: Schloss, Lobby, Maps, Takt (20/s), Siege |
| `tests/arena.test.mjs` | Simulation mit Bot-Handys und echtem Spielkern: `node tests/arena.test.mjs` |
| `tests/arena-e2e.mjs` | Browser-Test mit Playwright (Handys + Beamer) |
| `docs/arena/` | Weiterleitung alter Adressen (/arena/ → /abschluss/) |
| `docs/abschluss/js/bots.js` | Computergegner (Testversion „normal“, CPU „leicht“) |
| `docs/abschluss/js/uebung.js` | Übung mit Zielscheibe (nur auf dem Handy) |
| `tests/arena-testmodus.test.mjs`, `tests/arena-testmodus-e2e.mjs` | Tests der Testversion |

## Einmalig einrichten (Cloudflare)

1. Cloudflare → Workers & Pages → Create → **Import a repository** → dieses Repository wählen.
2. Projektname: **eth-krise** (dann stimmt die Adresse im QR-Code auf dem AB).
3. Deploy. Danach geht jede Änderung an `main` nach ca. einer Minute automatisch online.

Aufbau wie die Reanimations-Stunde im Projekt `kb3-notfall`, aber als eigenes Projekt.

## Danksagung (Krisen-Arena)

- **Dirk Plate** – Cannonhill (Programmierung), **Heiko Plate** – Sound und Musik. Spiellogik und Grafiken
  (`docs/abschluss/img/`) stammen aus dem Original und werden mit Erlaubnis verwendet (übernommen aus KBS-Cannonhill).
- **univrsal** – SDL2-Portierung [cannonhill-sdl](https://github.com/univrsal/cannonhill-sdl).
- **Kazuhiko Arase** – [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT, siehe `docs/abschluss/js/vendor/`).
