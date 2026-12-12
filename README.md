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

## Einmalig einrichten (Cloudflare)

1. Cloudflare → Workers & Pages → Create → **Import a repository** → dieses Repository wählen.
2. Projektname: **eth-krise** (dann stimmt die Adresse im QR-Code auf dem AB).
3. Deploy. Danach geht jede Änderung an `main` nach ca. einer Minute automatisch online.

Aufbau wie die Reanimations-Stunde im Projekt `kb3-notfall`, aber als eigenes Projekt.
