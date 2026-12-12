/* ETH (2. AJ) · Abschluss-Quiz „Krise und Glaube“ – Handy (QR-Code auf dem AB „Krise erkennen – Glauben einschätzen“).
 * Schnell-Quiz zum Antippen: Krisenzeichen oder Warnzeichen? · Ressource oder Belastung – und welche TEAM-Frage? ·
 * alte Prüffrage → neue Frage · Alkohol · Wiederholung (Schuchardt, normativ, Oser/Gmünder, Notfallseelsorge).
 * Reihenfolge zufällig (Ketten bleiben zusammen). 3 Herzen; ohne Herzen 15 s Lesepause, dann Neustart.
 * Antworten erst nach kurzer Lesezeit möglich. Fortschritt geht an den Beamer (teil: 'eth'). */

const KW = ['Krisenzeichen', 'Warnzeichen'];
const RB = ['Ressource 💪', 'Belastung ⚠️'];
// Merkwort TEAM – immer in dieser Reihenfolge: Trost · Entscheidung · Angst · Medizin
const TEAM = ['T – Trost', 'E – Entscheidung', 'A – Angst', 'M – Medizin'];

export const ETH = {
  titel: 'Krise und Glaube – Quiz',
  herzen: 3,
  pauseSek: 15,
  aufgaben: [
    // Krisenzeichen oder Warnzeichen?
    { id: 'kw1', frage: 'Krisenzeichen oder Warnzeichen?', text: '„Ich schlafe seit dem Unfall kaum noch.“', optionen: KW, loesung: 0, warum: 'Schlafstörungen sind ein Krisenzeichen (Körper).' },
    { id: 'kw2', frage: 'Krisenzeichen oder Warnzeichen?', text: '„Ich trinke jeden Abend viel. Sonst halte ich es nicht aus.“', optionen: KW, loesung: 1, warum: 'Viel Alkohol, um nichts mehr zu fühlen, ist ein Warnzeichen: sofort im Team melden.' },
    { id: 'kw3', frage: 'Krisenzeichen oder Warnzeichen?', text: '„Ich kann an nichts anderes mehr denken.“', optionen: KW, loesung: 0, warum: 'Das ist der Tunnelblick – ein Krisenzeichen (Denken).' },
    { id: 'kw4', frage: 'Krisenzeichen oder Warnzeichen?', text: '„Es wäre besser, wenn ich nicht mehr da wäre.“', optionen: KW, loesung: 1, warum: 'Der Mensch will nicht mehr leben – ein Warnzeichen: ernst nehmen, nicht allein lassen, sofort im Team melden.' },
    { id: 'kw5', frage: 'Krisenzeichen oder Warnzeichen?', text: '„Ich treffe niemanden mehr.“', optionen: KW, loesung: 0, warum: 'Rückzug ist ein Krisenzeichen (Verhalten).' },
    { id: 'kw6', frage: 'Krisenzeichen oder Warnzeichen?', text: '„Ich habe mich selbst verletzt.“', optionen: KW, loesung: 1, warum: 'Sich selbst verletzen ist ein Warnzeichen: sofort im Team melden.' },
    // Ressource oder Belastung – und welche Frage? (Ketten aus zwei Schritten)
    { kette: [
      { id: 'rb1', frage: 'Ist der Glaube hier eine Ressource oder eine Belastung?', text: '„Wenn ich bete, werde ich ruhig.“', optionen: RB, loesung: 0, warum: 'Das Gebet beruhigt – der Glaube hilft. Er ist eine Ressource.' },
      { id: 'rb1f', frage: 'Welche TEAM-Frage passt?', text: '„Wenn ich bete, werde ich ruhig.“', optionen: TEAM, loesung: 0, warum: 'T – Trost: Der Glaube gibt Trost und Kraft.' },
    ] },
    { kette: [
      { id: 'rb2', frage: 'Ist der Glaube hier eine Ressource oder eine Belastung?', text: '„Gott straft mich, weil ich etwas falsch gemacht habe.“', optionen: RB, loesung: 1, warum: 'Der Glaube macht Angst und Schuldgefühle. Er ist eine Belastung.' },
      { id: 'rb2f', frage: 'Welche TEAM-Frage passt?', text: '„Gott straft mich, weil ich etwas falsch gemacht habe.“', optionen: TEAM, loesung: 2, warum: 'A – Angst: Der Glaube macht Angst und Schuldgefühle.' },
    ] },
    { kette: [
      { id: 'rb3', frage: 'Ist der Glaube hier eine Ressource oder eine Belastung?', text: '„Ich lasse das Insulin weg. Wenn ich fest glaube, macht Gott mich gesund.“', optionen: RB, loesung: 1, warum: 'Ohne Insulin droht Lebensgefahr. Der Glaube ist hier eine Belastung.' },
      { id: 'rb3f', frage: 'Welche TEAM-Frage passt?', text: '„Ich lasse das Insulin weg. Wenn ich fest glaube, macht Gott mich gesund.“', optionen: TEAM, loesung: 3, warum: 'M – Medizin: Der Glaube passt nicht zur medizinischen Behandlung – er hält davon ab.' },
    ] },
    { kette: [
      { id: 'rb4', frage: 'Ist der Glaube hier eine Ressource oder eine Belastung?', text: '„Meine Gemeinde sagt, ich darf nicht ins Krankenhaus.“', optionen: RB, loesung: 1, warum: 'Andere machen Druck. Der Glaube ist hier eine Belastung.' },
      { id: 'rb4f', frage: 'Welche TEAM-Frage passt?', text: '„Meine Gemeinde sagt, ich darf nicht ins Krankenhaus.“', optionen: TEAM, loesung: 1, warum: 'E – Entscheidung: Der Mensch entscheidet nicht selbst – andere machen Druck.' },
    ] },
    { kette: [
      { id: 'rb5', frage: 'Ist der Glaube hier eine Ressource oder eine Belastung?', text: '„Ich faste im Ramadan. Das habe ich mit meiner Ärztin abgesprochen.“', optionen: RB, loesung: 0, warum: 'Glaube und Therapie passen zusammen. Der Glaube ist eine Ressource.' },
      { id: 'rb5f', frage: 'Welche TEAM-Frage passt?', text: '„Ich faste im Ramadan. Das habe ich mit meiner Ärztin abgesprochen.“', optionen: TEAM, loesung: 3, warum: 'M – Medizin: Der Glaube passt zur medizinischen Behandlung.' },
    ] },
    // Alte Prüffrage → neue Frage
    { id: 'pf1', frage: 'Aus acht Prüffragen wurden die vier TEAM-Fragen. Wohin gehört die alte Prüffrage?', text: 'alte Prüffrage: „Nebenwirkungen“', optionen: TEAM.concat(['fällt weg']), loesung: 2, warum: 'A – Angst: Belastende „Nebenwirkungen“ des Glaubens sind Angst oder Schuld.' },
    { id: 'pf2', frage: 'Aus acht Prüffragen wurden die vier TEAM-Fragen. Wohin gehört die alte Prüffrage?', text: 'alte Prüffrage: „Dosis“', optionen: TEAM.concat(['fällt weg']), loesung: 4, warum: '„Dosis“ fällt weg – sie passt nicht gut zum Glauben.' },
    // Alkohol
    { id: 'al1', frage: 'Warum ist Alkohol in einer Krise keine gute Hilfe?', text: 'Wählen Sie die beste Begründung.', optionen: ['Er betäubt die Gefühle nur kurz – die Krise wird nicht bearbeitet.', 'Er macht müde – deshalb schläft man zu viel.', 'Er ist zu teuer.'], loesung: 0, warum: 'Das Problem bleibt, man bleibt in der Krise stecken. Es droht Abhängigkeit.', mischen: true },
    // Wiederholung
    { id: 'wd1', frage: 'Welche Phase nach Erika Schuchardt?', text: '„Warum gerade ich? Wer ist schuld?“', optionen: ['Aggression', 'Verhandlung', 'Depression', 'Annahme'], loesung: 0, warum: 'Wut und Vorwürfe: Phase 3 Aggression im Durchgangsstadium.' },
    { id: 'wd2', frage: 'Normative oder nicht-normative Krise?', text: 'Ein schwerer Unfall', optionen: ['normative Krise', 'nicht-normative Krise'], loesung: 1, warum: 'Ein Unfall kommt plötzlich und unerwartet – eine nicht-normative Krise.' },
    { id: 'wd3', frage: 'Welche Stufe nach Oser und Gmünder?', text: '„Ich spende Geld, damit Gott mich gesund macht.“', optionen: ['Stufe 1 – deus ex machina', 'Stufe 2 – do ut des', 'Stufe 3 – Deismus oder Atheismus'], loesung: 1, warum: '„Ich gebe, damit du gibst“ – Stufe 2, do ut des.' },
    { id: 'wd4', frage: 'Wen können Pflegende nach einem schweren Notfall für Angehörige rufen – egal welche Religion?', text: 'Hilfe nach dem Notfall', optionen: ['die Notfallseelsorge (PSNV) über die Leitstelle', 'nur den Pfarrer der eigenen Gemeinde', 'niemanden – das ist Privatsache'], loesung: 0, warum: 'Die Notfallseelsorge hilft allen, unabhängig von der Religion. Man erreicht sie über die Leitstelle (112).', mischen: true },
  ],
};

/* Lesbare Namen für „Häufige Fehler“ am Beamer */
export const ETH_NAMEN = {};
for (const a of ETH.aufgaben) for (const s of a.kette || [a]) ETH_NAMEN[s.id] = s.text.replace(/^alte Prüffrage: /, '').slice(0, 60) + (s.id.endsWith('f') ? ' – welche Frage?' : '');

export function schritteZaehlen() { return ETH.aufgaben.reduce((n, a) => n + (a.kette ? a.kette.length : 1), 0); }

let h = null;      // Helfer vom Handy: app, el, melden, lesezeit, mischen, schluessel
let o = null;      // Stand
let timer = null;

function folge() {
  const reihe = [];
  for (const a of h.mischen(ETH.aufgaben)) for (const s of a.kette || [a]) reihe.push(s.id);
  return reihe;
}
function schritt(id) { for (const a of ETH.aufgaben) for (const s of a.kette || [a]) if (s.id === id) return s; return null; }
function neu() { return { reihe: folge(), i: 0, herzen: ETH.herzen, pauseBis: 0, fertig: false, fehlerNeu: [], fehlerZahl: 0 }; }
function sichern() { try { localStorage.setItem(h.schluessel, JSON.stringify(o)); } catch (e) { /* egal */ } }
function laden() { try { return JSON.parse(localStorage.getItem(h.schluessel) || 'null'); } catch (e) { return null; } }
function gesamt() { return schritteZaehlen(); }
function melden(status) {
  const f = o.fehlerNeu.splice(0);
  h.melden({ teil: 'eth', stand: Math.min(o.i, 20 * 3), gesamt: gesamt(), herzen: Math.max(0, o.herzen), status, fehler: f });
}
function herzenText() { return '❤️'.repeat(Math.max(0, o.herzen)) + '🤍'.repeat(Math.max(0, ETH.herzen - o.herzen)); }

export function ethZeigen(helfer) {
  h = helfer;
  o = laden();
  if (!o || !Array.isArray(o.reihe) || o.reihe.length !== gesamt() || o.reihe.some((id) => !schritt(id))) o = neu();
  if (!o.fehlerNeu) o.fehlerNeu = [];
  try { document.title = ETH.titel; } catch (e) { /* egal */ }
  zeigen();
  melden(o.fertig ? 'fertig' : o.pauseBis > Date.now() ? 'pause' : 'arbeitet');
}

function zeigen() {
  clearInterval(timer);
  const { app, el } = h;
  app.innerHTML = '';
  app.appendChild(el('h1', { text: ETH.titel, style: 'font-size:22px;margin:8px 0 0' }));
  if (o.pauseBis > Date.now()) return pause();
  if (o.fertig) {
    app.appendChild(el('section', { class: 'karte mitte' }, [
      el('div', { class: 'gross-emoji', text: '🎉' }), el('h2', { text: 'Geschafft!' }),
      el('p', { text: 'Sie erkennen Krisenzeichen und Warnzeichen und können mit den TEAM-Fragen einschätzen, ob der Glaube hilft oder belastet.' }),
      el('p', { class: 'klein', text: 'Schauen Sie jetzt zum Beamer.' }),
    ]));
    return;
  }
  frage();
}

function pause() {
  const { app, el } = h;
  const zahl = el('div', { class: 'gross-zahl' });
  app.appendChild(el('section', { class: 'karte' }, [el('div', { class: 'pause' }, [el('div', { text: '⏸️ Lesepause' }), zahl, el('p', { text: 'Keine Herzen mehr. Lesen Sie gleich jede Aussage genau – das Quiz beginnt von vorn.' })])]));
  const tick = () => {
    const rest = o.pauseBis - Date.now();
    if (rest <= 0) {
      clearInterval(timer);
      const alt = o.fehlerZahl;
      o = neu(); o.fehlerZahl = alt;
      sichern(); melden('arbeitet'); zeigen();
      return;
    }
    zahl.textContent = Math.ceil(rest / 1000);
  };
  tick(); timer = setInterval(tick, 250);
}

function frage() {
  const { app, el } = h;
  const s = schritt(o.reihe[o.i]);
  const sek = el('section', { class: 'karte' });
  app.appendChild(sek);
  sek.appendChild(el('div', { class: 'fortschritt' }, [el('span', { text: 'Frage ' + (o.i + 1) + ' von ' + o.reihe.length }), el('span', { class: 'herzen', text: herzenText() })]));
  sek.appendChild(el('p', { style: 'margin:6px 0 4px;color:#5B6B77;font-weight:600', text: s.frage }));
  sek.appendChild(el('p', { style: 'margin:4px 0 10px;font-size:21px;font-weight:700;line-height:1.35', text: s.text }));
  const reihenfolge = s.mischen ? h.mischen(s.optionen.map((_, k) => k)) : s.optionen.map((_, k) => k);
  const knoepfe = el('div', { class: 'knoepfe' });
  const info = el('div', { class: 'rueck', hidden: true });
  const weiter = el('button', { class: 'gross', text: 'Weiter', style: 'display:none' });
  const lesen = el('p', { class: 'klein', style: 'text-align:center;margin:6px 0 0', text: '⏳ Erst lesen …' });
  const knoepfeListe = reihenfolge.map((k) => el('button', { disabled: true, text: s.optionen[k], onclick: () => antwort(k) }));
  for (const b of knoepfeListe) knoepfe.appendChild(b);
  sek.appendChild(knoepfe); sek.appendChild(lesen); sek.appendChild(info); sek.appendChild(weiter);
  // Antworten erst nach kurzer Lesezeit (gegen Raten)
  const warte = Math.min(3500, Math.round(h.lesezeit(s.frage + ' ' + s.text) * 0.45));
  setTimeout(() => { for (const b of knoepfeListe) b.disabled = false; lesen.remove(); }, warte);
  let beantwortet = false;
  function antwort(k) {
    if (beantwortet) return;
    beantwortet = true;
    knoepfeListe.forEach((b, j) => {
      b.disabled = true;
      const kk = reihenfolge[j];
      if (kk === s.loesung) b.classList.add('k-richtig');
      else if (kk === k) b.classList.add('k-falsch');
    });
    info.hidden = false;
    if (k === s.loesung) {
      info.className = 'rueck gut';
      info.innerHTML = '';
      info.appendChild(el('b', { text: '✔ Richtig!' }));
      info.appendChild(document.createTextNode(s.warum));
      try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) { /* egal */ }
    } else {
      o.herzen--; o.fehlerZahl++;
      o.fehlerNeu.push(s.id);
      info.className = 'rueck schlecht';
      info.innerHTML = '';
      info.appendChild(el('b', { text: '✘ Leider falsch. −1 Herz' }));
      info.appendChild(document.createTextNode(s.warum));
      sek.querySelector('.herzen').textContent = herzenText();
      try { if (navigator.vibrate) navigator.vibrate(200); } catch (e) { /* egal */ }
    }
    weiter.style.display = '';
    weiter.onclick = () => {
      if (o.herzen <= 0) {
        o.pauseBis = Date.now() + ETH.pauseSek * 1000;
        sichern(); melden('pause'); zeigen(); window.scrollTo(0, 0);
        return;
      }
      o.i++;
      if (o.i >= o.reihe.length) { o.fertig = true; sichern(); melden('fertig'); zeigen(); return; }
      sichern(); melden('arbeitet'); zeigen(); window.scrollTo(0, 0);
    };
    sichern();
    melden('arbeitet');
  }
}
