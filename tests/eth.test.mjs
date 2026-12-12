/* ETH-Quiz „Krise und Glaube“: Inhalte, Spielstand und Worker prüfen (ohne wrangler).
 * node tests/eth.test.mjs */
import { register } from 'node:module';
register('./cf-stub.mjs', import.meta.url);
const S = await import('../docs/spiel.js');
const E = await import('../docs/eth-quiz.js');
const W = await import('../worker/src/index.js');

let ok = 0, nok = 0;
const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };

/* ---------- Inhalte (beide Quizze) ---------- */
pruefe(E.QUIZ_ID === 'krise' && E.ETH === E.QUIZZE.krise, 'ohne Parameter: Quiz „krise“');
pruefe(E.quizId('?quiz=glaube') === 'glaube' && E.quizId('?quiz=quatsch') === 'krise', 'Quiz-Wahl über ?quiz=');
const alleIds = [];
for (const [qid, q] of Object.entries(E.QUIZZE)) {
  const schritte = [];
  for (const a of q.aufgaben) for (const s of a.kette || [a]) schritte.push(s);
  alleIds.push(...schritte.map((s) => s.id));
  pruefe(schritte.length === E.schritteZaehlen(q), qid + ': Zahl der Schritte');
  pruefe(schritte.length >= 10 && schritte.length <= 40, qid + ': zwischen 10 und 40 Schritten (' + schritte.length + ')');
  pruefe(typeof q.titel === 'string' && typeof q.fertigText === 'string', qid + ': Titel und Abschlusstext');
  for (const s of schritte) {
    pruefe(/^[a-z0-9_]{1,20}$/.test(s.id), s.id + ': Kennung passt zur Meldung');
    pruefe(Array.isArray(s.optionen) && s.optionen.length >= 2 && s.optionen.length <= 5, s.id + ': 2–5 Antworten');
    pruefe(Number.isInteger(s.loesung) && s.loesung >= 0 && s.loesung < s.optionen.length, s.id + ': Lösung gültig');
    pruefe(typeof s.warum === 'string' && s.warum.length > 10, s.id + ': Erklärung vorhanden');
    pruefe(!!E.ETH_NAMEN[s.id], s.id + ': Name für „Häufige Fehler“');
  }
}
pruefe(new Set(alleIds).size === alleIds.length, 'Kennungen über beide Quizze eindeutig');
const krise = E.QUIZZE.krise.aufgaben, glaube = E.QUIZZE.glaube.aufgaben;
pruefe(krise.filter((s) => s.id && s.id.startsWith('kw')).some((s) => s.loesung === 0) && krise.filter((s) => s.id && s.id.startsWith('kw')).some((s) => s.loesung === 1), 'Krise: Krisen- und Warnzeichen gemischt');
pruefe(!krise.some((a) => a.kette) && !JSON.stringify(krise).includes('TEAM'), 'Krise: keine TEAM-Fragen');
pruefe(glaube.some((a) => a.kette), 'Glaube: Ketten (Ressource/Belastung → Frage) vorhanden');
const teamSchritt = glaube.flatMap((a) => a.kette || [a]).find((s) => s.optionen.some((o) => /^T – Trost/.test(o)));
pruefe(teamSchritt && teamSchritt.optionen.slice(0, 4).join('|') === 'T – Trost|E – Entscheidung|A – Angst|M – Medizin', 'TEAM-Knöpfe in der Reihenfolge T, E, A, M');

/* ---------- Anmeldung (Vorname reicht, gleicher Name → Rückfrage) ---------- */
const st = S.neuerStand();
pruefe(S.anmelden(st, 'eeeeeeee1', 'Mira', false, 0).ok, 'Vorname allein reicht');
S.anmelden(st, 'eeeeeeee2', 'Tom', false, 0);
const doppelt = S.anmelden(st, 'eeeeeeee3', 'mira', false, 1);
pruefe(!doppelt.ok && doppelt.grund === 'name' && doppelt.vorhanden === 'Mira', 'gleicher Vorname → Rückfrage');
pruefe(S.anmelden(st, 'eeeeeeee3', 'Mira K.', false, 1).ok, 'mit Anfangsbuchstabe geht es');
const ich = S.anmelden(st, 'eeeeeeee4', 'Mira', true, 2);
pruefe(ich.ok && ich.geraeteId === 'eeeeeeee1', '„Ja, das bin ich“ übernimmt den Eintrag');

/* ---------- Meldungen ---------- */
pruefe(S.melden(st, 'eeeeeeee1', { teil: 'eth', stand: 5, gesamt: 23, herzen: 2, status: 'arbeitet', fehler: ['kw2', 'rb3f'] }, 10), 'Meldung arbeitet');
pruefe(st.personen.eeeeeeee1.eth.fehler.kw2 === 1 && st.personen.eeeeeeee1.eth.fehler.rb3f === 1, 'Fehler gezählt');
pruefe(S.melden(st, 'eeeeeeee1', { teil: 'eth', stand: 23, gesamt: 23, herzen: 2, status: 'fertig' }, 20), 'Meldung fertig');
pruefe(S.melden(st, 'eeeeeeee1', { teil: 'eth', stand: 0, gesamt: 23, herzen: 3, status: 'arbeitet' }, 30) && st.personen.eeeeeeee1.eth.status === 'fertig', 'Stand geht nie zurück');
pruefe(st.personen.eeeeeeee1.eth.fertigUm === 20, 'Zeitpunkt „fertig“ bleibt');
pruefe(!S.melden(st, 'eeeeeeee2', { teil: 'eth', stand: 99, gesamt: 23, herzen: 3, status: 'arbeitet' }, 31), 'ungültiger Stand abgelehnt');
pruefe(!S.melden(st, 'eeeeeeee2', { teil: 'eth', stand: 3, gesamt: 23, herzen: 3, status: 'quatsch' }, 31), 'ungültiger Status abgelehnt');
pruefe(!S.melden(st, 'eeeeeeee2', { teil: 'rea', stand: 3, gesamt: 23, herzen: 3, status: 'arbeitet' }, 31), 'fremder Teil abgelehnt');
pruefe(!S.melden(st, 'unbekannt1', { teil: 'eth', stand: 3, gesamt: 23, herzen: 3, status: 'arbeitet' }, 31), 'unbekanntes Gerät abgelehnt');
S.melden(st, 'eeeeeeee2', { teil: 'eth', stand: 3, gesamt: 23, herzen: 3, status: 'arbeitet', fehler: ['<script>', 'kw2'] }, 32);
pruefe(!st.personen.eeeeeeee2.eth.fehler['<script>'] && st.personen.eeeeeeee2.eth.fehler.kw2 === 1, 'nur gültige Fehler-Kennungen');
const ans = S.beamerAnsicht(st, 40, new Set(['eeeeeeee1']));
pruefe(ans.personen.find((p) => p.id === 'eeeeeeee1').eth.status === 'fertig', 'Beamer sieht ETH-Stand');
pruefe(ans.personen.find((p) => p.id === 'eeeeeeee3').eth === null, 'ohne Quiz: eth = null');
pruefe(ans.personen.find((p) => p.id === 'eeeeeeee1').online && !ans.personen.find((p) => p.id === 'eeeeeeee2').online, 'online-Anzeige');

/* ---------- Lehrkraft ---------- */
pruefe(S.lehrer(st, { typ: 'medaille', id: 'eeeeeeee1', keine: true }) && st.personen.eeeeeeee1.keineMedaille, '⛔ Keine Medaille');
pruefe(S.lehrer(st, { typ: 'medaille', id: 'eeeeeeee1', keine: false }) && !st.personen.eeeeeeee1.keineMedaille, 'Medaille wieder erlaubt');
pruefe(S.lehrer(st, { typ: 'entfernen', id: 'eeeeeeee2' }) && !st.personen.eeeeeeee2 && st.entfernt.eeeeeeee2, 'Entfernen');
pruefe(!S.anmelden(st, 'eeeeeeee2', 'Tom', false, 50).ok, 'entferntes Gerät kann nicht wieder rein');
pruefe(!S.lehrer(st, { typ: 'phase' }), 'unbekannte Aktion abgelehnt');

/* ---------- Lehrkraft: Liste leeren ---------- */
const st2 = S.neuerStand();
S.anmelden(st2, 'llllllll1', 'Ana', false, 0); S.entfernen(st2, 'llllllll1'); S.anmelden(st2, 'llllllll2', 'Ben', false, 0);
pruefe(S.lehrer(st2, { typ: 'leeren' }) && !Object.keys(st2.personen).length && !Object.keys(st2.entfernt).length, 'Liste leeren löscht Namen und Sperren');

/* ---------- Worker (Durable Object mit Speicher-Nachbau) ---------- */
function neuesObjekt() {
  const m = new Map();
  const storage = { get: async (k) => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, delete: async (k) => m.delete(k), deleteAll: async () => m.clear(), setAlarm: async () => {} };
  return { o: new W.EthRaum({ storage, getWebSockets: () => [], setWebSocketAutoResponse: () => {}, acceptWebSocket: () => {} }, {}), m };
}
const { o, m: speicher } = neuesObjekt();
const RAUM = '2-krise', DAUER = 960 * 60000;
pruefe((await o.stand(RAUM, DAUER)).typ === 'beamer', 'Liste entsteht von selbst (kein Raumcode)');
pruefe(speicher.get('meta').laeuftAb - speicher.get('meta').angelegt === DAUER, 'Liste läuft nach 16 Stunden ab');
pruefe((await o.anmelden(RAUM, DAUER, 'geraet0001', 'Lea', false)).geraeteId === 'geraet0001', 'Anmelden im Worker');
const d2 = await o.anmelden(RAUM, DAUER, 'geraet0002', 'lea', false);
pruefe(!d2.ok && d2.grund === 'name', 'gleicher Name im Worker → Rückfrage');
pruefe((await o.melden(RAUM, DAUER, 'geraet0001', { teil: 'eth', stand: 14, gesamt: 14, herzen: 1, status: 'fertig' })).ok, 'Melden im Worker');
pruefe((await o.melden(RAUM, DAUER, 'geraet0009', { teil: 'eth', stand: 1, gesamt: 14, herzen: 3, status: 'arbeitet' })).grund === 'unbekannt', 'unbekanntes Handy → neu anmelden');
const bs = await o.stand(RAUM, DAUER);
pruefe(bs.personen.length === 1 && bs.personen[0].eth.status === 'fertig', 'Beamer-Stand im Worker');
pruefe((await o.lehrer(RAUM, DAUER, { typ: 'medaille', id: 'geraet0001', keine: true })).personen[0].keineMedaille, 'Medaille sperren im Worker (ohne Kennwort)');
pruefe(!(await o.lehrer(RAUM, DAUER, { typ: 'phase', phase: 'x' })).ok, 'fremde Lehrer-Aktion abgelehnt');
pruefe((await o.zustand(RAUM, DAUER, 'geraet0001')).ich.name === 'Lea', 'Handy-Stand im Worker');
pruefe((await o.lehrer(RAUM, DAUER, { typ: 'leeren' })).personen.length === 0, 'Liste leeren im Worker');
pruefe((await o.zustand(RAUM, DAUER, 'geraet0001')).grund === 'unbekannt', 'nach dem Leeren: Handy meldet sich neu an');
await o.alarm();
pruefe(!speicher.size, 'nach Ablauf gelöscht');

/* ---------- Worker: Wege ---------- */
const namen = [];
const env = { RAUM: { idFromName: (n) => { namen.push(n); return n; }, get: () => o } };
const rs = await W.default.fetch(new Request('https://x/api/stand?raum=1-glaube&lehrer=1'), env);
pruefe(rs.status === 200, 'Beamer-Stand ohne Kennwort');
pruefe(/^eth-1-glaube-\d{4}-\d{2}-\d{2}$/.test(namen[namen.length - 1]), 'Liste je Klasse, Quiz und Tag (' + namen[namen.length - 1] + ')');
pruefe((await W.default.fetch(new Request('https://x/api/stand?raum=1234'), env)).status === 400, 'alter Raumcode abgelehnt');
pruefe((await W.default.fetch(new Request('https://x/api/stand?raum=3-krise'), env)).status === 400, 'unbekannte Klasse abgelehnt');
pruefe((await W.default.fetch(new Request('https://x/api/raum', { method: 'POST' }), env)).status === 404, 'kein „Raum starten“ mehr');
const r404 = await W.default.fetch(new Request('https://x/api/quatsch'), env);
pruefe(r404.status === 404, 'unbekannter Weg → 404');
const r400 = await W.default.fetch(new Request('https://x/api/anmelden', { method: 'POST', body: JSON.stringify({ raum: '2-krise', geraeteId: 'x', name: 'A' }) }), env);
pruefe(r400.status === 400, 'ungültige Anmeldung → 400');
const rOk = await W.default.fetch(new Request('https://x/api/anmelden', { method: 'POST', body: JSON.stringify({ raum: '2-krise', geraeteId: 'geraet0005', name: 'Mo' }) }), env);
pruefe(rOk.status === 200, 'Anmeldung mit Klasse und Vorname');
const rOpt = await W.default.fetch(new Request('https://x/api/stand', { method: 'OPTIONS' }), env);
pruefe(rOpt.status === 204 && rOpt.headers.get('Access-Control-Allow-Origin') === '*', 'CORS-Vorabfrage');
pruefe(W.namePruefen('  Lea   M. ') === 'Lea M.' && W.namePruefen('<b>') === null && W.namePruefen('A') === null, 'Namen prüfen');
pruefe(W.datumBerlin(Date.UTC(2026, 11, 14, 23, 30)) === '2026-12-15', 'Datum nach Berliner Zeit');

console.log((nok ? '❌ ' : '✅ ') + ok + ' Prüfungen bestanden, ' + nok + ' fehlgeschlagen');
if (nok) process.exit(1);
