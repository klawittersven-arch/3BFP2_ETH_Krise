/* Verbindung für Handy und Beamer.
 *   server  – Cloudflare-Worker (echte Stunde), über verbindung.js (WebSocket, sonst Abfragen)
 *   lokal   – Testseite test.html: Die Seite läuft in einem Rahmen, die Testseite spielt den Worker.
 * Beide bieten: senden(weg, daten) → Promise { status, d }   und   verbinden(o) → { jetzt(), neu(), stopp() } */

export function transport() {
  const p = new URLSearchParams(location.search);
  if (p.get('test') && window.parent !== window) return lokal(p.get('test'));
  return server();
}

function server() {
  const C = window.CONFIG;
  return {
    test: false,
    senden: (weg, k) => window.EthVerbindung.senden(C.WORKER_URL, '/api' + weg, k),
    verbinden: (o) => window.EthVerbindung.starten(Object.assign({}, o, { basis: C.WORKER_URL })),
  };
}

function lokal(kennung) {
  let nr = 0;
  const warten = new Map();
  let empfaenger = null;
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !e.data || e.data.kanal !== 'eth') return;
    const m = e.data;
    if (m.typ === 'antwort' && warten.has(m.nr)) { warten.get(m.nr)(m); warten.delete(m.nr); }
    if (m.typ === 'stand' && empfaenger) empfaenger(m.d);
  });
  function post(m) { window.parent.postMessage(Object.assign({ kanal: 'eth', kennung }, m), '*'); }
  return {
    test: true, kennung,
    senden: (weg, k) => new Promise((ok) => { nr++; warten.set(nr, (m) => ok({ status: m.status, d: m.d })); post({ typ: 'senden', nr, weg, k }); }),
    verbinden: (o) => {
      empfaenger = (d) => { if (d && d.ok === false) { if (o.onFehler) o.onFehler(d.grund); return; } if (o.onStatus) o.onStatus(true); o.onStand(d); };
      post({ typ: 'verbinden', raum: o.raum, geraeteId: o.geraeteId || null, lehrer: !!o.schluessel });
      return { jetzt: () => Date.now(), neu: () => post({ typ: 'verbinden', raum: o.raum, geraeteId: o.geraeteId || null, lehrer: !!o.schluessel }), stopp: () => { empfaenger = null; } };
    },
  };
}
