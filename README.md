# ETH · Quiz „Krise und Glaube“ (3BFP2, 2. Ausbildungsjahr)

Handy-Quiz als Abschlussaufgabe zum Arbeitsblatt **„Krise erkennen – Glauben einschätzen“** (ETH/REK, Karoline-Breitinger-Schule).
Die SuS scannen den QR-Code auf dem AB, geben den Raumcode vom Beamer und ihren Vornamen ein und lösen 23 kurze Antipp-Aufgaben ohne Unterlagen:

- Krisenzeichen oder Warnzeichen?
- Ressource oder Belastung – und welche **TEAM**-Frage passt? (T – Trost · E – Entscheidung · A – Angst · M – Medizin, immer in dieser Reihenfolge)
- alte Prüffrage → TEAM-Frage, Alkohol, kurze Wiederholung (Schuchardt, normativ/nicht-normativ, Oser/Gmünder, Notfallseelsorge)

Reihenfolge zufällig, 3 Herzen; ohne Herzen 15 Sekunden Lesepause, dann beginnt das Quiz von vorn.

## Adressen

| Wofür | Adresse |
|---|---|
| Handy (QR-Code auf dem AB) | https://eth-krise.klawittersven.workers.dev/ |
| Beamer (nur Lehrkraft) | https://eth-krise.klawittersven.workers.dev/beamer.html |
| Testseite (Beamer + 4 Handys, ohne Server) | https://eth-krise.klawittersven.workers.dev/test.html |

## Beamer

- „Neuen Raum starten“ → QR-Code und vierstelliger Raumcode erscheinen.
- Liste: wer angemeldet ist, Stand (z. B. 12/23 ❤️❤️), Lesepause, fertig.
- Medaillen nach Reihenfolge des Fertigwerdens: 🏆 Platz 1, 🥇🥈🥉 Platz 2–4, 👍 Platz 5, danach keine.
- Auf einen Namen tippen: **⛔ Keine Medaille** (z. B. wenn jemand zu früh gescannt hat) oder **Entfernen**.
- „Häufige Fehler“: die fünf Aufgaben mit den meisten Fehlern – für die Besprechung.
- Kein PIN: Der Beamer-Link geht nicht an die SuS. Kolleginnen und Kollegen öffnen einfach die Beamer-Adresse.

## Anmeldung am Handy

Vorname genügt. Gibt es den Vornamen im Raum schon, fragt das Handy „Sind Sie das?“ – bei „Nein“ wird zusätzlich der Anfangsbuchstabe des Nachnamens eingegeben.

## Datenschutz

Gespeichert werden nur eine Zufalls-Geräte-ID, der Vorname (ggf. mit Anfangsbuchstabe), der Quiz-Stand und die Kennungen falsch beantworteter Aufgaben – keine Noten. Ein Raum wird nach 6 Stunden automatisch gelöscht. Cloudflare speichert keine Protokolle (`observability` aus).

## Aufbau

| Datei | Inhalt |
|---|---|
| `docs/eth-quiz.js` | Aufgaben, Erklärungen, Ablauf am Handy |
| `docs/index.html`, `docs/handy.js` | Handy-Seite (Anmeldung, Quiz) |
| `docs/beamer.html`, `docs/beamer.js` | Beamer-Seite |
| `docs/spiel.js` | Spielstand eines Raums (Worker und Testseite) |
| `docs/config.js` | Adressen und Namensfilter |
| `worker/src/index.js` | Cloudflare-Worker mit Durable Object `EthRaum` |
| `tests/eth.test.mjs` | Prüfungen: `node tests/eth.test.mjs` |

## Einmalig einrichten (Cloudflare)

1. Cloudflare → Workers & Pages → Create → **Import a repository** → dieses Repository wählen.
2. Projektname: **eth-krise** (dann stimmt die Adresse im QR-Code auf dem AB).
3. Deploy. Danach geht jede Änderung an `main` nach ca. einer Minute automatisch online.

Aufbau wie die Reanimations-Stunde im Projekt `kb3-notfall`, aber als eigenes Projekt.
