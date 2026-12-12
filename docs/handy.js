/* ETH · Handy-Quiz der Schülerinnen und Schüler (QR-Code auf dem Arbeitsblatt).
 * Kein Raumcode: Beim ersten Öffnen Vorname (ggf. + Anfangsbuchstabe) und Klasse wählen – das Handy merkt sich beides.
 * Der Fortschritt geht automatisch in die Liste der Klasse für dieses Quiz und diesen Tag (Beamer-Seite der Klasse).
 * ?klasse=1|2 (vom QR-Code am Beamer) wählt die Klasse vor; ?quiz=glaube für das zweite Quiz. */
import { transport } from './transport.js';
import { ethZeigen, ETH, QUIZ_ID } from './eth-quiz.js';

const C = window.CONFIG;
const T = transport();
const PARAM = new URLSearchParams(location.search);
const SPEICHER = 'ethkrise' + (T.test ? '-t' + T.kennung : '');
const KLASSEN = { 1: '3BFP2/1', 2: '3BFP2/2' };
const app = document.getElementById('app');
const leiste = document.getElementById('leiste');
const s = { klasse: '', raum: '', geraeteId: '', name: '', verb: null, verbunden: true, gestartet: false };

/* ---------- Hilfen ---------- */
export function el(tag, attr, kinder) {
  const e = document.createElement(tag);
  if (attr) for (const k of Object.keys(attr)) {
    const v = attr[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kinder || []) if (k) e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k);
  return e;
}
function mischen(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function zufallsId() { const z = 'abcdefghijkmnpqrstuvwxyz23456789'; const r = new Uint8Array(20); crypto.getRandomValues(r); let a = ''; for (let i = 0; i < 20; i++) a += z[r[i] % z.length]; return a; }
function woerter(t) { return String(t).split(/\s+/).filter(Boolean).length; }
export function lesezeit(text) { return Math.min(8000, 1000 + 150 * woerter(text)); }   // wie im ILS
export function heute() {
  try { return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); }
}
function speichern() {
  try { localStorage.setItem(SPEICHER, JSON.stringify({ geraeteId: s.geraeteId, name: s.name, klasse: s.klasse })); } catch (e) { /* privat */ }
}
function laden() {
  try {
    const d = JSON.parse(localStorage.getItem(SPEICHER) || 'null');
    return d && d.name && KLASSEN[d.klasse] ? d : null;
  } catch (e) { return null; }
}
export function melden(daten) {
  if (!s.raum) return Promise.resolve();
  return T.senden('/melden', Object.assign({ raum: s.raum, geraeteId: s.geraeteId }, daten)).then((x) => {
    // Nicht (mehr) in der Liste, z. B. nach „Liste leeren“: still neu anmelden und den Stand noch einmal schicken
    if (x && x.d && x.d.grund === 'unbekannt') return anmelden(true).then((ok) => { if (!ok) return null; verbinden(); return T.senden('/melden', Object.assign({ raum: s.raum, geraeteId: s.geraeteId }, daten)); });
    return x;
  }).catch(() => {});
}
function raumSetzen() { s.raum = s.klasse + '-' + QUIZ_ID; }

/* Anmelden am Server (Liste der Klasse für dieses Quiz und heute). still = ohne Rückfrage; true = geklappt */
function anmelden(still, bestaetigt) {
  const k = { raum: s.raum, geraeteId: s.geraeteId, name: s.name };
  if (bestaetigt) k.bestaetigt = true;
  return T.senden('/anmelden', k).then((x) => {
    if (x.status === 200 && x.d && x.d.ok) {
      if (typeof x.d.geraeteId === 'string' && /^[a-z0-9]{8,40}$/.test(x.d.geraeteId)) s.geraeteId = x.d.geraeteId;
      if (x.d.ich && x.d.ich.name) s.name = x.d.ich.name;
      speichern();
      return true;
    }
    if (!still && x.status === 409 && x.d && x.d.grund === 'name') return { name: x.d.vorhanden || s.name };
    if (x.status === 409 && x.d && x.d.grund === 'name' && still) { formular('Den Namen „' + (x.d.vorhanden || s.name) + '“ gibt es heute in Ihrer Klasse schon. Ergänzen Sie bitte den Anfangsbuchstaben Ihres Nachnamens.'); return false; }
    if (x.status === 410) { formular('Sie wurden von der Lehrkraft aus der Liste entfernt.'); return false; }
    return false;
  });
}

/* ---------- Anmeldung: Vorname + Klasse ---------- */
function formular(fehler) {
  leiste.hidden = true;
  s.gestartet = false;
  if (s.verb) { s.verb.stopp(); s.verb = null; }
  const alt = laden() || {};
  const teile = String(alt.name || '').match(/^(.*?)(?: ([A-ZÄÖÜ])\.)?$/) || [];
  const vor = el('input', { id: 'vor', maxlength: '16', placeholder: 'z. B. Lea', autocomplete: 'given-name', value: teile[1] || '' });
  const nach = el('input', { id: 'nach', maxlength: '1', placeholder: 'z. B. M', autocomplete: 'off', value: teile[2] || '', style: 'width:4.5em;text-transform:uppercase' });
  let klasse = KLASSEN[PARAM.get('klasse')] ? PARAM.get('klasse') : (KLASSEN[alt.klasse] ? alt.klasse : '');
  const knoepfeKlasse = el('div', { class: 'klassenwahl' });
  function klassenKnoepfe() {
    knoepfeKlasse.innerHTML = '';
    for (const k of Object.keys(KLASSEN)) knoepfeKlasse.appendChild(el('button', { type: 'button', class: 'klasse' + (klasse === k ? ' an' : ''), 'aria-pressed': klasse === k ? 'true' : 'false', text: KLASSEN[k], onclick: () => { klasse = k; klassenKnoepfe(); } }));
  }
  klassenKnoepfe();
  const info = el('p', { class: 'fehler', text: fehler || '' });
  const knopf = el('button', { class: 'gross', text: 'Mitmachen', onclick: () => {
    const v = vor.value.trim().replace(/\s+/g, ' '), n = nach.value.trim().toUpperCase();
    if (!/^[A-Za-zÄÖÜäöüßÀ-ÖØ-öø-ÿĀ-ž -]{2,16}$/.test(v)) { info.textContent = 'Bitte Ihren Vornamen eingeben (nur Buchstaben).'; return; }
    if (n && !/^[A-Za-zÄÖÜ]$/.test(n)) { info.textContent = 'Beim Nachnamen bitte nur den Anfangsbuchstaben eingeben.'; return; }
    if (!KLASSEN[klasse]) { info.textContent = 'Bitte wählen Sie Ihre Klasse.'; return; }
    const name = v + (n ? ' ' + n + '.' : '');
    const klein = name.toLowerCase().replace(/[^a-zäöüß]/g, '');
    if (C.SPERRWOERTER.some((w) => klein.indexOf(w) >= 0)) { info.textContent = 'Bitte Ihren echten Vornamen eingeben.'; return; }
    knopf.disabled = true; info.textContent = 'Einen Moment …';
    s.name = name; s.klasse = klasse; s.geraeteId = s.geraeteId || alt.geraeteId || zufallsId(); raumSetzen();
    versuchen(false);
    function versuchen(bestaetigt) {
      anmelden(false, bestaetigt).then((e) => {
        if (e === true) { starten(); return; }
        knopf.disabled = false; info.textContent = '';
        if (e && e.name) {
          const frage = el('div', { class: 'namensfrage' }, [
            el('p', { text: 'Den Namen „' + e.name + '“ gibt es heute in Ihrer Klasse schon. Sind Sie das – zum Beispiel auf einem anderen Handy oder in einem anderen Browser?' }),
            el('button', { class: 'gross', text: 'Ja, das bin ich', onclick: () => { frage.remove(); knopf.disabled = true; info.textContent = 'Einen Moment …'; versuchen(true); } }),
            el('button', { class: 'zweit', text: 'Nein, ich bin jemand anderes', onclick: () => { frage.remove(); nach.focus(); info.textContent = 'Dann ergänzen Sie bitte den Anfangsbuchstaben Ihres Nachnamens.'; } }),
          ]);
          const altF = app.querySelector('.namensfrage'); if (altF) altF.remove();
          knopf.parentNode.insertBefore(frage, knopf);
          return;
        }
        if (!info.textContent) info.textContent = 'Das hat nicht geklappt. Bitte noch einmal tippen.';
      }).catch(() => { knopf.disabled = false; info.textContent = 'Keine Verbindung. Bitte WLAN prüfen und noch einmal tippen.'; });
    }
  } });
  app.innerHTML = '';
  app.appendChild(el('section', { class: 'karte' }, [
    el('h1', { text: ETH.titel }),
    el('p', { text: 'ETH · Quiz ohne Unterlagen' }),
    el('label', { for: 'vor', text: 'Ihr Vorname' }), vor,
    el('label', { for: 'nach', text: 'Anfangsbuchstabe Ihres Nachnamens' }), nach,
    el('label', { text: 'Ihre Klasse' }), knoepfeKlasse,
    knopf, info,
  ]));
  // Testseite: automatisch anmelden
  if (T.test && PARAM.get('name') && !fehler) { vor.value = PARAM.get('name'); if (!klasse) klasse = '2'; knopf.click(); }
}

function verbinden() {
  if (s.verb) s.verb.stopp();
  s.verb = T.verbinden({
    raum: s.raum, geraeteId: s.geraeteId,
    onStand: () => { leisteZeigen(); },
    onStatus: (v) => { s.verbunden = v; leisteZeigen(); },
    onFehler: (g) => {
      if (g === 'entfernt') { formular('Sie wurden von der Lehrkraft aus der Liste entfernt.'); return; }
      // Liste geleert: Das Handy taucht erst wieder auf, wenn es weiterarbeitet (melden → neu anmelden).
      s.verb = null; s.verbunden = false; leisteZeigen();
    },
  });
}

function leisteZeigen() {
  leiste.hidden = false;
  leiste.innerHTML = '';
  leiste.appendChild(el('span', { class: 'wer', text: s.name + ' · ' + KLASSEN[s.klasse] }));
  leiste.appendChild(el('button', { class: 'leiste-knopf', text: 'ändern', title: 'Name oder Klasse ändern', onclick: () => formular() }));
  leiste.appendChild(el('span', { class: 'punkt ' + (s.verbunden ? 'an' : 'aus'), title: s.verbunden ? 'verbunden' : 'Verbindung unterbrochen' }));
}

function starten() {
  verbinden();
  leisteZeigen();
  if (s.gestartet) return;   // Quiz läuft weiter, auch wenn neue Stände vom Server kommen
  s.gestartet = true;
  // Quiz-Stand je Quiz und Tag: Am nächsten Tag beginnt das Quiz neu.
  ethZeigen({ app, el, melden, lesezeit, mischen, schluessel: SPEICHER + '-' + QUIZ_ID + '-' + heute() });
}

/* ---------- Start ---------- */
const gemerkt = laden();
const urlKlasse = KLASSEN[PARAM.get('klasse')] ? PARAM.get('klasse') : '';
if (gemerkt && (!urlKlasse || urlKlasse === gemerkt.klasse) && !(T.test && PARAM.get('name'))) {
  s.geraeteId = gemerkt.geraeteId || zufallsId(); s.name = gemerkt.name; s.klasse = gemerkt.klasse; raumSetzen();
  app.innerHTML = '<p class="hinweis">Lädt …</p>';
  anmelden(false).then((e) => {
    if (e === true) starten();
    else if (e && e.name) formular('Den Namen „' + e.name + '“ gibt es heute in Ihrer Klasse schon. Ist das ein anderes Handy von Ihnen? Dann tippen Sie auf „Mitmachen“ und bestätigen. Sonst ergänzen Sie den Anfangsbuchstaben Ihres Nachnamens.');
    else formular();
  }).catch(() => formular('Keine Verbindung. Bitte WLAN prüfen und noch einmal tippen.'));
} else {
  if (gemerkt && urlKlasse && urlKlasse !== gemerkt.klasse) { s.geraeteId = gemerkt.geraeteId; }
  formular();
}
