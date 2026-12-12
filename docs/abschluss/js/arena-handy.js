// Krisen-Arena · Handy: Anmeldung (Vorname + Klasse), Code-Schloss, Lobby und Runden.
// Spielkern aus KBS-Cannonhill (nach „Cannonhill“ von Dirk Plate); vereinfacht: nur Raketen, kein Wind, kein Wetter, 60 s.

import { verbinde, neueId, speicher } from './verbindung.js';
import { NetzSpiel } from './spiel/netzspiel.js';
import { Zeichner, ladeBilder, steinTextur } from './spiel/zeichner.js';
import { KANONE, MAX_LEBENSENERGIE, BILDER_PRO_SEKUNDE, SPIELERFARBEN } from './spiel/regeln.js';
import { schuetzeVorZoomUndMarkieren } from './iphone.js';
import { BotLenker } from './bots.js';
import { Uebung } from './uebung.js';

schuetzeVorZoomUndMarkieren();

const $ = (id) => document.getElementById(id);
const FARBNAMEN = ['Rot', 'Grün', 'Blau', 'Gelb', 'Orange', 'Lila', 'Türkis', 'Pink'];
const KLASSEN = { 1: '3BFP2/1', 2: '3BFP2/2', test: '🧪 Test' };
const TEST = new URLSearchParams(location.search).get('klasse') === 'test'; // Testversion mit Computergegnern
const SPEICHER = TEST ? 'eth-arena-test' : 'eth-arena';

const gespeichert = (() => {
  try { return JSON.parse(speicher.lies(SPEICHER) || '{}') || {}; } catch { return {}; }
})();
const urlKlasse = new URLSearchParams(location.search).get('klasse');

const z = {
  id: typeof gespeichert.id === 'string' ? gespeichert.id : neueId().replace(/[^A-Za-z0-9-]/g, ''),
  vorname: gespeichert.vorname || '',
  initial: gespeichert.initial || '',
  klasse: TEST ? 'test' : /^[12]$/.test(urlKlasse || '') ? urlKlasse : (/^[12]$/.test(gespeichert.klasse || '') ? gespeichert.klasse : ''),
  code: Array.isArray(gespeichert.code) && gespeichert.code.length === 10 ? gespeichert.code : Array(10).fill(null),
  nr: null,
  name: '',
  buchstaben: ['G', 'D', 'V', 'K', '–'],
  verbindung: null,
  letzteAntwort: 0,
  info: null,            // letzte Nachricht 'zustand'
  netz: null,            // laufende Partie
  ergebnis: null,
  rausGemeldet: false,
  rausZeit: 0,
  letzteRunde: '',
  zeichner: null,
  botLenker: null,
  wachSperre: null,
  eingabeGeplant: false,
  gesperrtBis: 0,
  countdownZiel: null,
  cpuZiel: null,
};
const bilderLaden = ladeBilder().catch(() => null);

function merken() {
  speicher.schreib(SPEICHER, JSON.stringify({ id: z.id, vorname: z.vorname, initial: z.initial, klasse: z.klasse, code: z.code }));
}

// --- Anmeldung -----------------------------------------------------------------------

function start() {
  if (TEST) {
    document.body.classList.add('test');
    $('test-hinweis').hidden = false;
    $('klassenwahl').hidden = true;
    $('klassen-titel').hidden = true;
    $('test-neu').hidden = false;
  }
  $('feld-vorname').value = z.vorname;
  $('feld-initial').value = z.initial;
  zeigeKlasse();
  baueSchloss();
  if (z.vorname && z.klasse && gespeichert.id) return verbindeNeu(false);
  zeige('anmeldung');
}

function zeigeKlasse() {
  document.querySelectorAll('#klassenwahl button').forEach((k) => k.classList.toggle('gewaehlt', k.dataset.klasse === z.klasse));
  $('raum-anzeige').textContent = KLASSEN[z.klasse] || '';
}

document.querySelectorAll('#klassenwahl button').forEach((k) =>
  k.addEventListener('click', () => {
    z.klasse = k.dataset.klasse;
    zeigeKlasse();
  }),
);

$('anmelde-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const vorname = $('feld-vorname').value.replace(/\s+/g, ' ').trim();
  const initial = $('feld-initial').value.trim();
  if (!/^\p{L}[\p{L}' -]{1,14}$/u.test(vorname)) {
    $('anmelde-fehler').textContent = 'Bitte Ihren Vornamen eingeben (nur Buchstaben).';
    return $('feld-vorname').focus();
  }
  if (initial && !/^\p{L}$/u.test(initial)) {
    $('anmelde-fehler').textContent = 'Beim Nachnamen nur den ersten Buchstaben eingeben.';
    return $('feld-initial').focus();
  }
  if (!z.klasse) {
    $('anmelde-fehler').textContent = 'Bitte Ihre Klasse antippen.';
    return;
  }
  $('anmelde-fehler').textContent = '';
  // Neuer Name → neue Kennung (sonst würde der alte Eintrag weiterbenutzt)
  if (vorname !== z.vorname || initial !== z.initial) z.id = neueId().replace(/[^A-Za-z0-9-]/g, '');
  z.vorname = vorname;
  z.initial = initial;
  merken();
  vollbildAn();
  verbindeNeu(false);
});

function verbindeNeu(bestaetigt) {
  z.verbindung?.beende();
  z.info = null;
  z.letzteAntwort = performance.now();
  z.verbindung = verbinde({
    pfad: `/api/arena?klasse=${z.klasse}`,
    beimOeffnen: () => sende({ typ: 'hallo', rolle: 'handy', id: z.id, vorname: z.vorname, initial: z.initial || undefined, bestaetigt }),
    beiNachricht: verarbeite,
    beiStatus: (status, code) => {
      $('verbindung').className = `punkt ${status}`;
      if (status === 'zu' && code === 4003) info('📱', 'Anderes Gerät', 'Sie spielen jetzt auf einem anderen Gerät weiter.');
    },
  });
  halteWach();
  if ($('rahmen').hidden === false && !$('anmeldung').hidden) info('⏳', 'Verbinde …', '');
}

function sende(n) {
  return z.verbindung?.sende(n);
}

function zeigeNamensfrage(name) {
  zeige('anmeldung');
  const fehler = $('anmelde-fehler');
  fehler.textContent = '';
  const text = document.createElement('span');
  text.textContent = `„${name}“ ist schon angemeldet. Sind Sie das? `;
  const ja = document.createElement('button');
  ja.type = 'button';
  ja.className = 'klein';
  ja.textContent = 'Ja, das bin ich';
  ja.onclick = () => {
    fehler.textContent = '';
    verbindeNeu(true);
  };
  const nein = document.createElement('button');
  nein.type = 'button';
  nein.className = 'klein leise';
  nein.textContent = 'Nein';
  nein.onclick = () => {
    fehler.textContent = 'Dann ergänzen Sie bitte den ersten Buchstaben Ihres Nachnamens.';
    $('feld-initial').focus();
  };
  fehler.append(text, ja, ' ', nein);
}

// --- Nachrichten vom Server ---------------------------------------------------------

function verarbeite(n) {
  z.letzteAntwort = performance.now();
  switch (n.typ) {
    case 't':
      if (z.netz && n.s === z.netz.id) z.netz.takt(n.n, n.e);
      return;
    case 'willkommen':
      z.nr = n.nr;
      z.name = n.name;
      if (Array.isArray(n.buchstaben) && n.buchstaben.join() !== z.buchstaben.join()) {
        z.buchstaben = n.buchstaben;
        baueSchloss();
      }
      document.querySelectorAll('.mein-name').forEach((el) => (el.textContent = n.name));
      if (!n.schloss) zeige('schloss');
      return;
    case 'zustand':
      z.info = n;
      z.countdownZiel = n.startInMs == null ? null : performance.now() + n.startInMs;
      z.cpuZiel = n.cpuInMs == null ? null : performance.now() + n.cpuInMs;
      return zeigePhase();
    case 'schloss':
      return schlossAntwort(n);
    case 'spiel':
      return starteSpiel(n);
    case 'ergebnis':
      if (z.netz && n.s === z.netz.id) z.ergebnis = n;
      return;
    case 'lenker':   // dieses Handy steuert jetzt die Computergegner (Testversion bzw. CPU)
      if (z.netz && n.s === z.netz.id && n.nr === z.nr && !z.botLenker) starteBots(z.netz.info);
      return;
    case 'namensfrage':
      z.verbindung?.beende();
      return zeigeNamensfrage(n.name);
    case 'uebernommen':
      if (typeof n.id === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(n.id)) {
        z.id = n.id;
        merken();
      }
      return;
    case 'abgelehnt':
      z.verbindung?.beende();
      $('anmelde-fehler').textContent = n.grund || 'Anmeldung nicht möglich.';
      return zeige('anmeldung');
    case 'entfernt':
      z.verbindung?.beende();
      z.id = neueId().replace(/[^A-Za-z0-9-]/g, '');
      z.code = Array(10).fill(null);
      merken();
      baueSchloss();
      beendeSpiel();
      $('anmelde-fehler').textContent = n.geleert ? 'Die Lehrkraft hat die Liste geleert. Sie können sich neu anmelden.' : 'Die Lehrkraft hat Sie aus der Liste genommen. Sie können sich neu anmelden.';
      return zeige('anmeldung');
  }
}

/** Welche Ansicht passt gerade? */
function zeigePhase() {
  const i = z.info;
  if (!i) return;
  $('meine-siege').textContent = i.siege;
  if (!i.schloss) {
    beendeSpiel();
    return zeige('schloss');
  }
  enthuelle();
  if (!i.tutorial) {
    // Erst die Übung (Zielscheibe treffen), dann die Lobby
    if (z.netz?.lokal) return zeige('spiel');
    return zeigeUeberraschung();
  }
  if (i.phase === 'beendet') {
    beendeSpiel();
    const siege = i.siege === 1 ? '1 Sieg' : i.siege ? `${i.siege} Siege` : 'keinen Sieg';
    if (i.platz === 1) return info('🏆', 'Sie haben gewonnen!', `Platz 1 mit ${siege}. Glückwunsch! Schauen Sie auf den Beamer.`);
    if (i.platz) return info(['', '🏆', '🥇', '🥈', '🥉', '👍'][i.platz] || '🎉', `Platz ${i.platz}`, `Sie haben ${siege}. Schauen Sie auf den Beamer.`);
    return info('🏁', 'Das Spiel ist beendet', i.siege ? `Sie haben ${siege}. Schauen Sie auf den Beamer.` : 'Schauen Sie auf den Beamer – wer hat gewonnen?');
  }
  if (i.zustand === 'spiel') {
    if (z.netz && z.netz.id === i.partie) return zeige('spiel');
    $('lobby-text').textContent = 'Gleich geht\'s los …';
    $('lobby-countdown').hidden = true;
    return zeige('lobby');
  }
  // Lobby
  if (z.netz) beendeSpiel();
  zeigeLobby();
  zeige('lobby');
}

function zeigeLobby() {
  const i = z.info;
  if (!i) return;
  const andere = Math.max(0, i.lobby - 1);
  const zeilen = [];
  if (z.letzteRunde) zeilen.push(z.letzteRunde);
  if (z.countdownZiel !== null) zeilen.push(TEST || i.lobby >= 4 ? 'Gleich startet eine Runde!' : `Gleich startet eine Runde! Mit Ihnen warten ${i.lobby} Personen – vielleicht kommen noch mehr dazu.`);
  else if (TEST) zeilen.push('Gleich geht es gegen die Computergegner weiter.');
  else if (andere === 0 && z.cpuZiel !== null) {
    const s = Math.max(1, Math.ceil((z.cpuZiel - performance.now()) / 1000));
    zeilen.push(`Sie warten auf eine zweite Person … Sonst spielen Sie in ${s} s gegen den Computer (CPU).`);
  } else if (andere === 0) zeilen.push('Sie warten auf eine zweite Person …');
  else zeilen.push(`Mit Ihnen warten ${i.lobby} Personen.`);
  $('lobby-text').textContent = zeilen.join(' ');
  const cd = $('lobby-countdown');
  if (z.countdownZiel !== null) {
    cd.hidden = false;
    cd.textContent = String(Math.max(1, Math.ceil((z.countdownZiel - performance.now()) / 1000)));
  } else cd.hidden = true;
}
setInterval(() => {
  if (!$('lobby').hidden) zeigeLobby();
  if (!$('schloss').hidden) zeigeSchlossSperre();
}, 200);

function info(bild, titel, text, knopf = null) {
  $('info-knopf').hidden = !knopf;
  if (knopf) {
    $('info-knopf').textContent = knopf.text;
    $('info-knopf').onclick = knopf.aktion;
  }
  $('info-bild').textContent = bild;
  $('info-titel').textContent = titel;
  $('info-text').textContent = text;
  zeige('info');
}

function zeige(ansicht) {
  const imSpiel = ansicht === 'spiel';
  document.body.classList.toggle('im-spiel', imSpiel);
  $('rahmen').hidden = imSpiel;
  $('spielansicht').hidden = !imSpiel;
  for (const id of ['anmeldung', 'schloss', 'lobby', 'info']) $(id).hidden = id !== ansicht;
  if (imSpiel) z.zeichner?.passeGroesseAn();
  zeigeVollbildKnoepfe();
  dreheQuer(imSpiel);
}

// --- Code-Schloss ----------------------------------------------------------------------

function baueSchloss() {
  const feld = $('schloss-felder');
  feld.replaceChildren();
  for (let i = 0; i < 10; i++) {
    const zeile = document.createElement('div');
    zeile.className = 'schloss-zeile';
    const nr = document.createElement('span');
    nr.className = 'schloss-nr';
    nr.textContent = `Nachricht ${i + 1}`;
    const knoepfe = document.createElement('div');
    knoepfe.className = 'schloss-knoepfe';
    for (const b of z.buchstaben) {
      const k = document.createElement('button');
      k.type = 'button';
      k.textContent = b;
      k.className = z.code[i] === b ? 'gewaehlt' : '';
      k.setAttribute('aria-label', `Nachricht ${i + 1}: ${b === '–' ? 'kein Krisenzeichen' : b}`);
      k.addEventListener('click', () => {
        z.code[i] = b;
        merken();
        knoepfe.querySelectorAll('button').forEach((x) => x.classList.toggle('gewaehlt', x === k));
        $('schloss-meldung').textContent = '';
        $('schloss-meldung').className = 'schloss-meldung';
      });
      knoepfe.append(k);
    }
    zeile.append(nr, knoepfe);
    feld.append(zeile);
  }
}

$('schloss-knopf').addEventListener('click', () => {
  if (performance.now() < z.gesperrtBis) return;
  const fehlt = z.code.findIndex((c) => !c);
  if (fehlt >= 0) {
    $('schloss-meldung').className = 'schloss-meldung falsch';
    $('schloss-meldung').textContent = `Bitte bei jeder Nachricht einen Buchstaben antippen (es fehlt noch Nachricht ${fehlt + 1}).`;
    return;
  }
  if (!sende({ typ: 'schloss', code: z.code })) {
    $('schloss-meldung').className = 'schloss-meldung falsch';
    $('schloss-meldung').textContent = 'Keine Verbindung – bitte gleich noch einmal versuchen.';
  }
});

function schlossAntwort(n) {
  const m = $('schloss-meldung');
  if (n.ok) {
    m.className = 'schloss-meldung richtig';
    m.textContent = '✅ Das Schloss ist offen!';
    return;
  }
  if (typeof n.warten === 'number') z.gesperrtBis = performance.now() + n.warten;
  m.className = 'schloss-meldung falsch';
  m.textContent = typeof n.richtig === 'number' ? `❌ ${n.richtig} von 10 richtig.` : '❌ Noch nicht richtig.';
  zeigeSchlossSperre();
}

function zeigeSchlossSperre() {
  const rest = Math.ceil((z.gesperrtBis - performance.now()) / 1000);
  const knopf = $('schloss-knopf');
  knopf.disabled = rest > 0;
  knopf.textContent = rest > 0 ? `Noch einmal in ${rest} s …` : '🔓 Öffnen';
}

// --- Die eigene Runde ---------------------------------------------------------------

async function starteSpiel(daten) {
  const bilder = await bilderLaden;
  if (!bilder) return info('⚠️', 'Bilder konnten nicht laden', 'Bitte Seite neu laden.');
  const textur = steinTextur(bilder);
  if (!z.zeichner) z.zeichner = new Zeichner($('spiel'), bilder, { namenPx: 8 });
  z.zeichner.eigeneNr = z.nr;

  if (z.netz && z.netz.id === daten.s) {
    z.netz.baueAuf(daten); // Wiedereinstieg: alles nachrechnen
  } else {
    z.ergebnis = null;
    z.rausGemeldet = false;
    z.rausZeit = 0;
    z.netz = new NetzSpiel(daten, {
      steinTextur: textur,
      beiEnde: (e) => sende({ typ: 'ende', s: daten.s, ...e }),
      nachBild: (spiel) => {
        z.botLenker?.nachBild(spiel);
        z.zeichner.nachBild(spiel);
      },
      lueckeEntdeckt: () => sende({ typ: 'nachholen', s: daten.s }),
    });
  }
  if (Array.isArray(daten.bots) && daten.bots.length && daten.lenker === z.nr && !z.botLenker) starteBots(daten);
  if (daten.ergebnis) z.ergebnis = { s: daten.s, sieger: daten.ergebnis.sieger, name: daten.spieler.find((p) => p.nr === daten.ergebnis.sieger)?.name };
  z.startZeit = performance.now() + (daten.startInMs || 0);

  const spiel = z.netz.spiel;
  const ich = spiel.panzer.findIndex((p) => p.nr === z.nr);
  const p = spiel.panzer[ich];
  $('partie-name').textContent = daten.name;
  $('meine-farbe').textContent = ich >= 0 ? `Sie sind ${FARBNAMEN[ich]}` : '';
  $('meine-farbe').style.setProperty('--farbe', ich >= 0 ? `rgb(${SPIELERFARBEN[ich].join(',')})` : 'transparent');
  if (p) {
    $('winkel').value = p.kanone;
    $('kraft').value = p.kraft;
  }
  if (z.info?.partie === daten.s) zeigePhase();
}

/** Computergegner (Testversion bzw. „CPU“) von diesem Handy aus steuern */
function starteBots(daten) {
  const menschen = daten.spieler.map((p) => p.nr).filter((nr) => !daten.bots.includes(nr));
  z.botLenker = new BotLenker(daten.bots, menschen, (e) => sende({ typ: 'e', s: daten.s, w: e.w, k: e.k, bot: e.nr }), daten.stufe);
}

// --- Überraschung und Übung (vor der ersten Lobby) --------------------------------------

/** Nach dem Code-Schloss: Aus dem „Quiz“ wird das Spiel. */
function enthuelle() {
  if (!document.body.classList.contains('verdeckt')) return;
  document.body.classList.remove('verdeckt');
  $('logo').textContent = 'Krisen-Arena';
  document.title = 'Krisen-Arena';
}

function zeigeUeberraschung() {
  info('🎉', 'Überraschung!', 'Es gibt heute kein Abschlussquiz! Stattdessen treten Sie gleich in einem Artillerie-Spiel gegen Ihre Mitschülerinnen und Mitschüler an. Wer die meisten Siege holt, gewinnt das Spiel!\n\nZuerst eine kurze Übung: Treffen Sie die Zielscheibe.', {
    text: 'Zur Übung 🎯',
    aktion: () => {
      vollbildAn();
      starteUebung();
    },
  });
}

async function starteUebung() {
  if (z.netz?.lokal) return zeige('spiel');
  const bilder = await bilderLaden;
  if (!bilder) return info('⚠️', 'Bilder konnten nicht laden', 'Bitte Seite neu laden.');
  if (!z.zeichner) z.zeichner = new Zeichner($('spiel'), bilder, { namenPx: 8 });
  z.zeichner.eigeneNr = z.nr;
  const uebung = new Uebung({ nr: z.nr, name: z.name, steinTextur: steinTextur(bilder) });
  uebung.nachBild = (spiel) => z.zeichner.nachBild(spiel);
  uebung.beiTreffer = () => setTimeout(() => sende({ typ: 'tutorial' }), 2500);
  z.netz = uebung;
  z.ergebnis = null;
  z.rausGemeldet = true; // in der Übung gibt es kein „raus“
  const p = uebung.ich;
  $('partie-name').textContent = 'Übung';
  $('meine-farbe').textContent = `Sie sind ${FARBNAMEN[0]}`;
  $('meine-farbe').style.setProperty('--farbe', `rgb(${SPIELERFARBEN[0].join(',')})`);
  $('winkel').value = p.kanone;
  $('kraft').value = p.kraft;
  zeige('spiel');
}

function beendeSpiel() {
  z.botLenker = null;
  $('uebung-hinweis').hidden = true;
  if (z.netz?.lokal) {
    z.letzteRunde = z.netz.getroffen ? '🎯 Übung geschafft!' : '';
  } else if (z.netz) {
    const spiel = z.netz.spiel;
    const e = z.ergebnis;
    if (e && e.sieger === z.nr) z.letzteRunde = '🏆 Letzte Runde gewonnen – +1 Sieg!';
    else if (e?.name) z.letzteRunde = `Letzte Runde: ${e.name} hat gewonnen.`;
    else if (spiel.panzer.find((q) => q.nr === z.nr && !q.aktiv)) z.letzteRunde = '💥 Letzte Runde: Ihr Panzer wurde zerstört.';
    else z.letzteRunde = '';
  }
  z.netz = null;
  z.ergebnis = null;
}

// Eingaben höchstens zehnmal pro Sekunde senden
function planeEingabe() {
  if (z.eingabeGeplant) return;
  z.eingabeGeplant = true;
  setTimeout(() => {
    z.eingabeGeplant = false;
    const netz = z.netz;
    if (!netz) return;
    const e = { w: Number($('winkel').value), k: Number($('kraft').value) };
    if (netz.lokal) netz.eingabe(e);
    else sende({ typ: 'e', s: netz.id, ...e });
  }, 100);
}

$('winkel').addEventListener('input', planeEingabe);
$('kraft').addEventListener('input', planeEingabe);
document.querySelectorAll('[data-schritt]').forEach((knopf) => {
  knopf.addEventListener('click', () => {
    const feld = $(knopf.dataset.schritt);
    feld.value = Number(feld.value) + Number(knopf.dataset.wert);
    planeEingabe();
  });
});

// --- Anzeige ------------------------------------------------------------------------------

function schleife(jetzt) {
  requestAnimationFrame(schleife);
  const netz = z.netz;
  if (!netz || $('spielansicht').hidden) return;
  netz.laufe(jetzt);
  z.zeichner.zeichne(netz.spiel);
  if (netz.lokal) netz.zeichneZiel(z.zeichner.ctx, z.zeichner.massstab, jetzt);
  aktualisiereAnzeige(netz.spiel, jetzt);
}
requestAnimationFrame(schleife);

function aktualisiereAnzeige(spiel, jetzt) {
  const p = spiel.panzer.find((q) => q.nr === z.nr);
  const [kx, ky] = KANONE[Number($('winkel').value)];
  $('winkel-wert').textContent = `${Math.round(Math.atan2(-ky, kx) * (180 / Math.PI))}°`;
  $('kraft-wert').textContent = $('kraft').value;
  $('energie-wert').textContent = p ? `${Math.round((Math.max(0, p.energie) / MAX_LEBENSENERGIE) * 100)} %` : '–';

  if (z.netz?.lokal) return uebungsAnzeige(z.netz);
  $('uebung-hinweis').hidden = true;
  const vorStart = spiel.bild === 0;
  if (vorStart) {
    const sekunden = Math.max(0, Math.ceil((z.startZeit - performance.now()) / 1000));
    $('salve-zahl').textContent = sekunden ? String(sekunden) : '…';
  } else if (spiel.bilderBisSalve != null && spiel.phase === 'laeuft') {
    $('salve-zahl').textContent = (spiel.bilderBisSalve / BILDER_PRO_SEKUNDE).toFixed(1).replace('.', ',');
  } else {
    $('salve-zahl').textContent = '–';
  }

  $('hinweis-vollbild').hidden = !(vorStart && vollbildNoetig());
  const e = z.ergebnis;
  if (vorStart) {
    hinweis('🎯', 'Gleich geht\'s los!', 'Winkel und Kraft einstellen – alle 3 Sekunden wird automatisch gefeuert.');
  } else if (e) {
    if (e.sieger === z.nr) hinweis('🏆', 'Sie haben gewonnen!', '+1 Sieg – gleich geht es zurück in die Lobby.');
    else hinweis('🏆', `${e.name || 'Jemand'} gewinnt!`, 'Gleich geht es zurück in die Lobby.');
  } else if (spiel.phase === 'ende') {
    hinweis('🏁', 'Runde vorbei', 'Gleich geht es zurück in die Lobby.');
  } else if (p && !p.aktiv) {
    hinweis('💥', 'Sie sind raus', 'Zurück in die Lobby – gleich kommt die nächste Runde.');
    // Kurz zeigen, dann zurück in die Lobby (die anderen spielen weiter)
    if (!z.rausZeit) z.rausZeit = jetzt;
    if (!z.rausGemeldet && jetzt - z.rausZeit > 2000) {
      z.rausGemeldet = true;
      const nachricht = { typ: 'raus', s: z.netz.id };
      if (TEST) {
        // Testversion: Die Runde endet ohne Sie – der Bot mit der meisten Energie bekommt den Sieg
        const bester = spiel.panzer.filter((q) => q.aktiv).sort((a, b) => b.energie - a.energie)[0];
        if (bester) nachricht.testSieger = bester.nr;
      }
      sende(nachricht);
    }
  } else {
    $('spiel-hinweis').hidden = true;
  }
}

function uebungsAnzeige(u) {
  const s = u.spiel;
  $('salve-zahl').textContent = s.bilderBisSalve != null ? (s.bilderBisSalve / BILDER_PRO_SEKUNDE).toFixed(1).replace('.', ',') : '–';
  $('uebung-hinweis').hidden = u.getroffen;
  $('uebung-hinweis').textContent = '🎯 Übung: Treffen Sie die Zielscheibe! ' + u.text;
  $('uebung-hinweis').dataset.einschlaege = String(u.einschlaege);
  $('hinweis-vollbild').hidden = true;
  if (u.getroffen) hinweis('🎯', 'Treffer!', 'Super! Gleich geht es in die Lobby – dann spielen Sie gegen die anderen.');
  else $('spiel-hinweis').hidden = true;
}

function hinweis(bild, titel, text) {
  $('hinweis-bild').textContent = bild;
  $('hinweis-titel').textContent = titel;
  $('hinweis-text').textContent = text;
  $('spiel-hinweis').hidden = false;
}

// --- Vollbild -------------------------------------------------------------------------------

const vollbildApi = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const alsApp = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
const iPhone = /iPhone|iPod/.test(navigator.userAgent);

function imVollbild() {
  return alsApp || !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function vollbildNoetig() {
  return !imVollbild() && vollbildApi;
}
/** Muss direkt aus einem Fingertipp heraus aufgerufen werden. */
function vollbildAn(ereignis) {
  if (imVollbild()) return;
  if (!vollbildApi) {
    if (iPhone && ereignis) $('iphone-hilfe').showModal();
    return;
  }
  const wurzel = document.documentElement;
  try {
    const anfrage = wurzel.requestFullscreen ? wurzel.requestFullscreen({ navigationUI: 'hide' }) : wurzel.webkitRequestFullscreen?.();
    Promise.resolve(anfrage)
      .then(() => dreheQuer(!$('spielansicht').hidden))
      .catch(() => {});
  } catch {
    // nicht erlaubt
  }
}
function zeigeVollbildKnoepfe() {
  const noetig = vollbildNoetig();
  document.querySelectorAll('[data-vollbild]').forEach((knopf) => {
    if (knopf.id !== 'hinweis-vollbild') knopf.hidden = !noetig;
  });
}
function dreheQuer(an) {
  try {
    if (an && document.fullscreenElement) screen.orientation?.lock?.('landscape')?.catch?.(() => {});
    else if (!an) screen.orientation?.unlock?.();
  } catch {
    // nicht unterstützt
  }
}
document.querySelectorAll('[data-vollbild]').forEach((knopf) => knopf.addEventListener('click', vollbildAn));
document.addEventListener('fullscreenchange', zeigeVollbildKnoepfe);
document.addEventListener('webkitfullscreenchange', zeigeVollbildKnoepfe);

// --- Verbindung wach halten -----------------------------------------------------------

setInterval(() => {
  const v = z.verbindung;
  if (!v?.offen) return;
  sende({ typ: 'ping', t: performance.now() });
  if (performance.now() - z.letzteAntwort > 6000) v.erneuern();
}, 1000);

async function halteWach() {
  if (!('wakeLock' in navigator)) return;
  if (z.wachSperre && !z.wachSperre.released) return;
  try {
    z.wachSperre = await navigator.wakeLock.request('screen');
  } catch {
    // dann eben ohne
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  z.verbindung?.jetztNeu();
  if (z.verbindung) halteWach();
});
document.addEventListener('pointerdown', () => z.verbindung && halteWach());
window.addEventListener('resize', () => z.zeichner?.passeGroesseAn());

// Testversion: noch einmal ganz von vorn (neue Anmeldung, Code-Schloss wieder zu)
$('test-neu').addEventListener('click', () => {
  speicher.loesche(SPEICHER);
  location.reload();
});

start();
