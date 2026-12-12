/* ETH · Handy-Quiz der Schülerinnen und Schüler (QR-Code auf dem Arbeitsblatt).
 * Anmeldung mit Raumcode (steht am Beamer) und Vorname; danach direkt das Quiz (eth-quiz.js, ?quiz=glaube für das zweite). */
import { transport } from './transport.js';
import { ethZeigen, ETH, QUIZ_ID } from './eth-quiz.js';

const C = window.CONFIG;
const T = transport();
const PARAM = new URLSearchParams(location.search);
const SPEICHER = 'ethkrise' + (T.test ? '-t' + T.kennung : '');
const app = document.getElementById('app');
const leiste = document.getElementById('leiste');
const s = { raum: '', geraeteId: '', name: '', stand: null, verb: null, verbunden: true, gestartet: false };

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
function speichern() {
  try { localStorage.setItem(SPEICHER, JSON.stringify({ raum: s.raum, geraeteId: s.geraeteId, name: s.name, um: Date.now() })); } catch (e) { /* privat */ }
}
function laden() {
  try {
    const d = JSON.parse(localStorage.getItem(SPEICHER) || 'null');
    if (!d || Date.now() - d.um > C.RAUMCODE_GUELTIG_STUNDEN * 3600000) return null;
    return d;
  } catch (e) { return null; }
}
export function melden(daten) { if (!s.raum) return Promise.resolve(); return T.senden('/melden', Object.assign({ raum: s.raum, geraeteId: s.geraeteId }, daten)).catch(() => {}); }

/* ---------- Anmeldung ---------- */
function anmeldung(fehler) {
  leiste.hidden = true;
  s.gestartet = false;
  const urlRaum = PARAM.get('raum') || '';
  const raumFeld = el('input', { id: 'raum', inputmode: 'numeric', maxlength: '4', placeholder: '4 Ziffern', value: urlRaum, autocomplete: 'off' });
  const vor = el('input', { id: 'vor', maxlength: '16', placeholder: 'z. B. Lea', autocomplete: 'given-name' });
  const nach = el('input', { id: 'nach', maxlength: '1', placeholder: 'z. B. M', autocomplete: 'off', style: 'width:4.5em;text-transform:uppercase' });
  const info = el('p', { class: 'fehler', text: fehler || '' });
  const knopf = el('button', { class: 'gross', text: 'Mitmachen', onclick: () => {
    const raum = raumFeld.value.trim(), v = vor.value.trim().replace(/\s+/g, ' '), n = nach.value.trim().toUpperCase();
    if (!/^\d{4}$/.test(raum)) { info.textContent = 'Bitte den vierstelligen Raumcode vom Beamer eingeben.'; return; }
    if (!/^[A-Za-zÄÖÜäöüßÀ-ÖØ-öø-ÿĀ-ž -]{2,16}$/.test(v)) { info.textContent = 'Bitte Ihren Vornamen eingeben (nur Buchstaben).'; return; }
    if (n && !/^[A-Za-zÄÖÜ]$/.test(n)) { info.textContent = 'Beim Nachnamen bitte nur den Anfangsbuchstaben eingeben.'; return; }
    const name = v + (n ? ' ' + n + '.' : '');
    const klein = name.toLowerCase().replace(/[^a-zäöüß]/g, '');
    if (C.SPERRWOERTER.some((w) => klein.indexOf(w) >= 0)) { info.textContent = 'Bitte Ihren echten Vornamen eingeben.'; return; }
    knopf.disabled = true; info.textContent = 'Einen Moment …';
    s.raum = raum; s.name = name; s.geraeteId = s.geraeteId || zufallsId();
    anmelden(false);
    function anmelden(bestaetigt) {
      const k = { raum: s.raum, geraeteId: s.geraeteId, name };
      if (bestaetigt) k.bestaetigt = true;
      T.senden('/anmelden', k).then((x) => {
        if (x.status === 409 && x.d && x.d.grund === 'name') {
          knopf.disabled = false; info.textContent = '';
          const frage = el('div', { class: 'namensfrage' }, [
            el('p', { text: 'Den Namen „' + (x.d.vorhanden || name) + '“ gibt es hier schon. Sind Sie das – zum Beispiel auf einem anderen Handy oder in einem anderen Browser?' }),
            el('button', { class: 'gross', text: 'Ja, das bin ich', onclick: () => { frage.remove(); knopf.disabled = true; info.textContent = 'Einen Moment …'; anmelden(true); } }),
            el('button', { class: 'zweit', text: 'Nein, ich bin jemand anderes', onclick: () => { frage.remove(); nach.focus(); info.textContent = 'Dann ergänzen Sie bitte den Anfangsbuchstaben Ihres Nachnamens.'; } }),
          ]);
          const alt = app.querySelector('.namensfrage'); if (alt) alt.remove();
          knopf.parentNode.insertBefore(frage, knopf);
          return;
        }
        if (x.status === 200 && x.d && x.d.ok) {
          if (typeof x.d.geraeteId === 'string' && /^[a-z0-9]{8,40}$/.test(x.d.geraeteId)) s.geraeteId = x.d.geraeteId;
          if (x.d.ich && x.d.ich.name) s.name = x.d.ich.name;
          speichern(); verbinden(); s.stand = x.d; zeigen();
        } else {
          knopf.disabled = false;
          info.textContent = x.status === 404 ? 'Diesen Raum gibt es nicht (mehr). Bitte den Code am Beamer prüfen.' : x.status === 410 ? 'Sie wurden von der Lehrkraft entfernt.' : 'Das hat nicht geklappt. Bitte noch einmal versuchen.';
        }
      }).catch(() => { knopf.disabled = false; info.textContent = 'Keine Verbindung. Bitte WLAN prüfen und noch einmal tippen.'; });
    }
  } });
  app.innerHTML = '';
  app.appendChild(el('section', { class: 'karte' }, [
    el('h1', { text: ETH.titel }),
    el('p', { text: 'ETH · Quiz ohne Unterlagen' }),
    urlRaum ? null : el('label', { for: 'raum', text: 'Raumcode (steht am Beamer)' }), urlRaum ? null : raumFeld,
    el('label', { for: 'vor', text: 'Ihr Vorname' }), vor,
    el('label', { for: 'nach', text: 'Anfangsbuchstabe Ihres Nachnamens' }), nach,
    knopf, info,
  ]));
  // Testseite: automatisch anmelden
  if (T.test && PARAM.get('name')) { raumFeld.value = PARAM.get('raum') || '0000'; vor.value = PARAM.get('name'); knopf.click(); }
}

function verbinden() {
  if (s.verb) s.verb.stopp();
  s.verb = T.verbinden({
    raum: s.raum, geraeteId: s.geraeteId,
    onStand: (st) => {
      s.stand = st;
      if (!st.ich) T.senden('/anmelden', { raum: s.raum, geraeteId: s.geraeteId, name: s.name });
      leisteZeigen();
    },
    onStatus: (v) => { s.verbunden = v; leisteZeigen(); },
    onFehler: (g) => {
      try { localStorage.removeItem(SPEICHER); localStorage.removeItem(SPEICHER + '-' + QUIZ_ID); } catch (e) { /* egal */ }
      anmeldung(g === 'entfernt' ? 'Sie wurden von der Lehrkraft entfernt.' : 'Die Stunde ist beendet oder der Raum ist abgelaufen. Scannen Sie den QR-Code neu und geben Sie den Raumcode vom Beamer ein.');
    },
  });
}

function leisteZeigen() {
  leiste.hidden = false;
  leiste.innerHTML = '';
  leiste.appendChild(el('span', { class: 'wer', text: s.name }));
  leiste.appendChild(el('span', { class: 'punkt ' + (s.verbunden ? 'an' : 'aus'), title: s.verbunden ? 'verbunden' : 'Verbindung unterbrochen' }));
}

function zeigen() {
  leisteZeigen();
  if (s.gestartet) return;   // Quiz läuft weiter, auch wenn neue Stände vom Server kommen
  s.gestartet = true;
  ethZeigen({ app, el, melden, lesezeit, mischen, schluessel: SPEICHER + '-' + QUIZ_ID });
}

/* ---------- Start ---------- */
const alt = laden();
if (alt && (!PARAM.get('raum') || PARAM.get('raum') === alt.raum)) {
  s.raum = alt.raum; s.geraeteId = alt.geraeteId; s.name = alt.name;
  verbinden(); zeigen();
} else {
  anmeldung();
}
