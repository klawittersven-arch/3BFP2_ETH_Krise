/* ETH · Handy-Quiz – Beamer (Laptop der Lehrkraft). beamer.html = Quiz „Krise erkennen“, beamer.html?quiz=glaube = Quiz „Glaube und TEAM“.
 * Zeigt QR-Code und Raumcode, wer wie weit ist, Medaillen nach Reihenfolge des Fertigwerdens und häufige Fehler.
 * Lehrkraft-Funktionen ohne PIN (der Beamer-Link geht nicht an die SuS); Kolleginnen nutzen ihn ohne Einrichtung. */
import { ETH_NAMEN, ETH, QUIZ_ID } from './eth-quiz.js';
import { transport } from './transport.js';

const C = window.CONFIG;
const T = transport();
const SPEICHER = 'ethkrise-beamer' + (T.test ? '-t' : '') + (QUIZ_ID === 'krise' ? '' : '-' + QUIZ_ID);
const buehne = document.getElementById('buehne');
const reiter = document.getElementById('reiter');
const menue = document.getElementById('menue');
const b = { raum: '', schluessel: '', stand: null, verb: null, verbunden: true, qrGross: false };

function el(tag, attr, kinder) {
  const e = document.createElement(tag);
  if (attr) for (const k of Object.keys(attr)) {
    const v = attr[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kinder || []) if (k) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k);
  return e;
}
function handyUrl() {
  const basis = T.test ? location.href.replace(/beamer(\.html)?(\?.*)?$/, '') : C.HANDY_URL;
  return basis + '?raum=' + b.raum + (QUIZ_ID === 'krise' ? '' : '&quiz=' + QUIZ_ID);
}
function lehrer(daten) {
  return T.senden('/lehrer', Object.assign({ raum: b.raum, schluessel: b.schluessel }, daten)).then((x) => {
    if (x.d && x.d.ok && x.d.typ === 'beamer') { b.stand = x.d; zeichnen(); }
    return x;
  });
}

/* ---------- Start und Raum ---------- */
function start() {
  let alt = null;
  try { alt = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); } catch (e) { /* egal */ }
  buehne.innerHTML = '';
  reiter.innerHTML = '';
  buehne.appendChild(el('div', { class: 'start' }, [
    el('h1', { text: ETH.titel + ' (Beamer)' }),
    el('p', { class: 'unter', text: 'ETH · Abschlussaufgabe: Quiz am Handy für alle · Fortschritt und Medaillen' }),
    el('button', { class: 'gross', text: 'Neuen Raum starten', onclick: neuerRaum }),
    alt && Date.now() - alt.um < 6 * 3600000 ? el('div', { class: 'woche7' }, [el('p', { text: 'Raum ' + alt.raum + ' von vorhin läuft noch.' }), el('button', { class: 'an', text: 'Weiter mit Raum ' + alt.raum, onclick: () => { b.raum = alt.raum; b.schluessel = alt.schluessel; verbinden(); } })]) : null,
    T.test ? el('p', { class: 'testhinweis', text: 'Testseite – alles läuft nur in diesem Browser.' }) : null,
  ]));
  if (T.test) neuerRaum();
}
function neuerRaum() {
  T.senden('/raum', {}).then((x) => {
    if (!x.d || !x.d.ok) { buehne.appendChild(el('p', { class: 'meldung', text: 'Der Raum konnte nicht angelegt werden. Ist das WLAN an?' })); return; }
    b.raum = x.d.raum; b.schluessel = x.d.schluessel;
    try { localStorage.setItem(SPEICHER, JSON.stringify({ raum: b.raum, schluessel: b.schluessel, um: Date.now() })); } catch (e) { /* egal */ }
    verbinden();
  }).catch(() => buehne.appendChild(el('p', { class: 'meldung', text: 'Keine Verbindung zum Server.' })));
}
function verbinden() {
  if (b.verb) b.verb.stopp();
  b.verb = T.verbinden({
    raum: b.raum, schluessel: b.schluessel,
    onStand: (st) => { b.stand = st; zeichnen(); },
    onStatus: (v) => { b.verbunden = v; reiterZeichnen(); },
    onFehler: () => { try { localStorage.removeItem(SPEICHER); } catch (e) { /* egal */ } b.stand = null; start(); },
  });
}

/* ---------- Leiste und Menü ---------- */
function reiterZeichnen() {
  reiter.innerHTML = '';
  reiter.appendChild(el('button', { class: 'an', text: '🕊️ ETH · ' + ETH.titel, onclick: () => { b.qrGross = false; zeichnen(); } }));
  reiter.appendChild(el('span', { class: 'raum', text: (b.verbunden ? '🟢' : '🔴') + ' Raum ' + b.raum }));
  reiter.appendChild(el('button', { text: '☰', onclick: menueZeigen }));
}
function menueZeigen() {
  menue.hidden = !menue.hidden;
  menue.innerHTML = '';
  menue.appendChild(el('button', { text: '⛶ Vollbild', onclick: () => { menue.hidden = true; if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } }));
  menue.appendChild(el('button', { text: '🔗 QR-Code groß', onclick: () => { menue.hidden = true; b.qrGross = true; zeichnen(); } }));
  menue.appendChild(el('button', { text: '🆕 Neuer Raum', onclick: () => { menue.hidden = true; try { localStorage.removeItem(SPEICHER); } catch (e) { /* egal */ } if (b.verb) b.verb.stopp(); b.stand = null; start(); } }));
  menue.appendChild(el('button', { text: '✕ Schließen', onclick: () => { menue.hidden = true; } }));
}
function qr(groesse) {
  const d = el('div', { class: 'qr' });
  if (typeof QRCode === 'undefined') { d.textContent = handyUrl(); return d; }
  new QRCode(d, { text: handyUrl(), width: groesse, height: groesse, correctLevel: QRCode.CorrectLevel.M });
  return d;
}

/* ---------- Personen: Medaillen nach Reihenfolge des Fertigwerdens ---------- */
const PLATZ = ['🏆', '🥇', '🥈', '🥉', '👍'];
export function platzEmojis(personen) {
  const fertig = personen.filter((p) => p.eth && p.eth.status === 'fertig' && !p.keineMedaille).sort((a, c) => a.eth.fertigUm - c.eth.fertigUm);
  const m = {};
  fertig.forEach((p, i) => { m[p.id] = PLATZ[i] || ''; });
  personen.forEach((p) => { if (p.keineMedaille) m[p.id] = '⛔'; });
  return m;
}
function personMenue(p) {
  menue.hidden = false;
  menue.innerHTML = '';
  menue.appendChild(el('p', { style: 'margin:4px 0 8px;font-weight:700', text: p.name }));
  menue.appendChild(el('button', { text: p.keineMedaille ? '✅ Medaille wieder erlauben' : '⛔ Keine Medaille', onclick: () => { menue.hidden = true; lehrer({ typ: 'medaille', id: p.id, keine: !p.keineMedaille }); } }));
  menue.appendChild(el('button', { text: '🗑️ Entfernen', onclick: () => { menue.hidden = true; lehrer({ typ: 'entfernen', id: p.id }); } }));
  menue.appendChild(el('button', { text: '✕ Schließen', onclick: () => { menue.hidden = true; } }));
}

/* ---------- Zeichnen ---------- */
function zeichnen() {
  if (!b.stand) return;
  reiterZeichnen();
  buehne.innerHTML = '';
  if (b.qrGross) {
    buehne.appendChild(el('div', { class: 'mitte' }, [qr(420), el('div', { class: 'code', text: 'Raumcode ' + b.raum }), el('p', { class: 'url', text: handyUrl() }), el('button', { text: 'Zurück', onclick: () => { b.qrGross = false; zeichnen(); } })]));
    return;
  }
  const st = b.stand;
  const platz = platzEmojis(st.personen);
  const fertig = st.personen.filter((x) => x.eth && x.eth.status === 'fertig').length;
  buehne.appendChild(el('div', { class: 'kopf' }, [
    el('div', {}, [
      el('h1', { text: '🕊️ ' + ETH.titel }),
      el('p', { class: 'unter', text: 'QR-Code auf dem Arbeitsblatt scannen, Raumcode und Vornamen eingeben. Ohne Unterlagen!' }),
      el('h2', { style: 'margin-top:10px', text: fertig + ' von ' + st.personen.length + ' fertig' }),
    ]),
    el('div', { class: 'qr-klein' }, [qr(190), el('div', { class: 'code', text: b.raum })]),
  ]));
  const liste = el('div', { class: 'liste' });
  const sortiert = st.personen.slice().sort((a, c) => {
    const fa = a.eth && a.eth.status === 'fertig' ? a.eth.fertigUm : Infinity, fc = c.eth && c.eth.status === 'fertig' ? c.eth.fertigUm : Infinity;
    if (fa !== fc) return fa - fc;
    return ((c.eth && c.eth.stand) || 0) - ((a.eth && a.eth.stand) || 0);
  });
  for (const p of sortiert) {
    const o = p.eth;
    const text = !o ? 'angemeldet' : o.status === 'fertig' ? 'fertig' : o.status === 'pause' ? '⏸️ Lesepause' : o.stand + '/' + o.gesamt + ' ' + '❤️'.repeat(o.herzen);
    liste.appendChild(el('div', { class: 'person' + (o && o.status === 'fertig' ? ' fertig' : o && o.status === 'pause' ? ' pause' : '') + (p.online ? '' : ' aus'), onclick: () => personMenue(p) }, [el('span', { text: platz[p.id] || '' }), el('span', { class: 'n', text: p.name }), el('span', { class: 'st', text })]));
  }
  if (!st.personen.length) liste.appendChild(el('p', { class: 'unter', text: 'Noch niemand angemeldet.' }));
  buehne.appendChild(liste);
  const zaehl = {};
  for (const p of st.personen) if (p.eth && p.eth.fehler) for (const k of Object.keys(p.eth.fehler)) zaehl[k] = (zaehl[k] || 0) + p.eth.fehler[k];
  const top = Object.keys(zaehl).sort((a, c) => zaehl[c] - zaehl[a]).slice(0, 5);
  if (top.length) buehne.appendChild(el('div', { class: 'fehlerliste' }, [el('h2', { text: 'Häufige Fehler' })].concat(top.map((k) => el('div', { class: 'zeile' }, [el('span', { text: ETH_NAMEN[k] || k }), el('b', { text: zaehl[k] + '×' })])))));
}

document.title = ETH.titel + ' (Beamer)';
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menue.hidden = true; if ((e.key === 'q' || e.key === 'Q') && b.stand) { b.qrGross = !b.qrGross; zeichnen(); } });
start();
