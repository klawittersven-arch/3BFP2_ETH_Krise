/* ETH · Handy-Quizze – Stand einer Klassenliste (je Klasse, Quiz und Tag; wird vom Worker und von der Testseite benutzt).
 * Personen (Vorname, ggf. + Anfangsbuchstabe), Quiz-Stand je Person, entfernte Geräte. Keine Noten.
 * Die Liste wird nach 16 Stunden gelöscht oder am Beamer geleert (siehe worker/src/index.js). */

export const VERSION = 1;
export const MAX_PERSONEN = 60;

export function neuerStand() {
  return { v: VERSION, personen: {}, entfernt: {} };
}

export function mischen(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ===================== Personen ===================== */

/* Gleicher Name (ohne Groß-/Kleinschreibung) heute schon in der Klassenliste → Rückfrage „Sind Sie das?“.
 * Mit bestaetigt übernimmt das Gerät den vorhandenen Eintrag (z. B. anderes Handy oder anderer Browser). */
export function anmelden(st, id, name, bestaetigt, jetzt) {
  if (st.entfernt[id]) return { ok: false, grund: 'entfernt' };
  const klein = name.toLocaleLowerCase('de');
  const anderer = Object.keys(st.personen).find((pid) => pid !== id && String(st.personen[pid].name).toLocaleLowerCase('de') === klein);
  if (anderer && !bestaetigt) return { ok: false, grund: 'name', vorhanden: st.personen[anderer].name };
  const ziel = anderer || id;
  if (!st.personen[ziel]) {
    if (Object.keys(st.personen).length >= MAX_PERSONEN) return { ok: false, grund: 'voll' };
    st.personen[ziel] = { name, um: jetzt };
  }
  st.personen[ziel].um = jetzt;
  return { ok: true, geraeteId: ziel };
}

export function entfernen(st, id) {
  if (!st.personen[id]) return false;
  delete st.personen[id];
  st.entfernt[id] = true;
  return true;
}

/* ===================== Meldungen der Handys ===================== */

const STATUS = ['arbeitet', 'pause', 'fertig'];
function zahl(w, min, max) { const n = Number(w); return Number.isFinite(n) && n >= min && n <= max ? n : null; }

export function melden(st, id, m, jetzt) {
  const p = st.personen[id];
  if (!p || !m || typeof m !== 'object') return false;
  if (m.teil !== 'eth') return false;
  const stand = zahl(m.stand, 0, 40), gesamt = zahl(m.gesamt, 1, 40), herzen = zahl(m.herzen, 0, 5);
  if (stand === null || gesamt === null || herzen === null || !STATUS.includes(m.status)) return false;
  const alt = p.eth || {};
  if (alt.status === 'fertig' && m.status !== 'fertig') return true;   // Stand geht nie zurück
  p.eth = { stand, gesamt, herzen, status: m.status, um: jetzt, fertigUm: alt.fertigUm || (m.status === 'fertig' ? jetzt : null), fehler: alt.fehler || {} };
  if (Array.isArray(m.fehler)) for (const k of m.fehler.slice(0, 6)) { if (/^[a-z0-9_]{1,20}$/.test(String(k))) p.eth.fehler[k] = (p.eth.fehler[k] || 0) + 1; }
  return true;
}

/* ===================== Ansichten ===================== */

export function handyAnsicht(st, id, jetzt) {
  const p = st.personen[id];
  return { ok: true, typ: 'stand', jetzt, ich: p ? { name: p.name } : null };
}

export function beamerAnsicht(st, jetzt, online) {
  const personen = Object.keys(st.personen).map((id) => {
    const p = st.personen[id];
    return { id, name: p.name, eth: p.eth || null, keineMedaille: !!p.keineMedaille, online: online ? online.has(id) : false };
  });
  return { ok: true, typ: 'beamer', jetzt, personen };
}

/* ===================== Lehrkraft ===================== */

export function lehrer(st, m) {
  switch (m && m.typ) {
    case 'medaille': { const p = st.personen[String(m.id || '')]; if (!p) return false; p.keineMedaille = !!m.keine; return true; }
    case 'entfernen': return entfernen(st, String(m.id || ''));
    case 'leeren': st.personen = {}; st.entfernt = {}; return true;
    case 'abfrage': return true;
    default: return false;
  }
}
