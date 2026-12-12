/* ETH (2. AJ, 3BFP2) · Quiz „Krise und Glaube“ – Cloudflare-Worker (Räume für Beamer und Handys).
 * Aufbau wie die Reanimations-Stunde im Projekt kb3-notfall. Die Web-App (Ordner docs/) liefert Cloudflare
 * über „assets“ selbst aus; dieser Worker beantwortet nur die Wege unter /api/.
 *
 * Ein Raum = ein Durable Object „EthRaum“ (vierstelliger Code, 6 Stunden gültig).
 *
 *   POST /api/raum                                → { raum, schluessel }
 *   GET  /api/ws?raum=&schluessel= | &geraeteId=  Live-Verbindung (Beamer bzw. Handy)
 *   GET  /api/stand?raum=&schluessel=             Beamer-Stand (Reserve)
 *   GET  /api/zustand?raum=&geraeteId=            Handy-Stand (Reserve)
 *   POST /api/anmelden { raum, geraeteId, name, bestaetigt? }   gleicher Name → 409 { grund: 'name', vorhanden }
 *   POST /api/lehrer   { raum, schluessel, typ: 'medaille'|'entfernen'|'abfrage', id?, keine? }
 *   POST /api/melden   { raum, geraeteId, teil: 'eth', stand, gesamt, herzen, status, fehler? }
 *
 * Datensparsamkeit: Zufalls-Geräte-ID, Vorname (ggf. + Anfangsbuchstabe), Quiz-Stand und Kennungen falscher Antworten.
 * Nach LEBENSDAUER_MINUTEN löscht ein Alarm den Raum. Alle Namen sieht nur der Laptop mit dem Schlüssel. */
import { DurableObject } from 'cloudflare:workers';
import * as R from '../../docs/spiel.js';

const RAUM_MUSTER = /^\d{4}$/;
const ID_MUSTER = /^[a-z0-9]{8,40}$/;
const SCHLUESSEL_MUSTER = /^[A-Za-z0-9]{20,64}$/;
const NAME_MUSTER = /^[A-Za-z0-9ÄÖÜäöüßÀ-ÖØ-öø-ÿĀ-ž _.-]+$/;
const MAX_KOERPER = 2000;
const ONLINE_ABFRAGE_MS = 12000;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

function antwort(daten, status = 200) {
  return new Response(JSON.stringify(daten), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
}
function fehlerStatus(erg) {
  if (erg.ok) return 200;
  return { unbekannt: 404, schluessel: 403, entfernt: 410, voll: 409, ungueltig: 400, name: 409 }[erg.grund] || 409;
}
function lebensdauerMs(env) {
  const min = Number(env.LEBENSDAUER_MINUTEN);
  return (Number.isFinite(min) && min > 0 ? min : 360) * 60000;
}
export function namePruefen(n) {
  const name = String(n ?? '').trim().replace(/\s+/g, ' ');
  return name.length >= 2 && name.length <= 24 && NAME_MUSTER.test(name) ? name : null;
}
function gleich(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let u = 0;
  for (let i = 0; i < a.length; i++) u |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return u === 0;
}
function senden(ws, daten) { try { ws.send(typeof daten === 'string' ? daten : JSON.stringify(daten)); } catch (e) { /* zu */ } }
function anhang(ws) { try { return ws.deserializeAttachment() || {}; } catch (e) { return {}; } }
function zufall(laenge, zeichen) {
  const z = new Uint8Array(laenge);
  crypto.getRandomValues(z);
  let aus = '';
  for (let i = 0; i < laenge; i++) aus += zeichen[z[i] % zeichen.length];
  return aus;
}
async function jsonLesen(request) {
  const text = await request.text();
  if (text.length > MAX_KOERPER) return null;
  try { return JSON.parse(text); } catch (e) { return null; }
}
const stub = (env, raum) => env.RAUM.get(env.RAUM.idFromName('eth-' + raum));

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const weg = url.pathname.replace(/\/+$/, '') || '/';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (!weg.startsWith('/api/')) {
      if (env.ASSETS) return env.ASSETS.fetch(request);
      return new Response('nicht gefunden', { status: 404 });
    }
    try {
      if (weg === '/api/ws') {
        const raum = url.searchParams.get('raum') || '';
        if (!RAUM_MUSTER.test(raum)) return new Response('ungültig', { status: 400 });
        return stub(env, raum).fetch(request);
      }
      if (weg === '/api/raum' && request.method === 'POST') {
        const schluessel = zufall(32, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
        for (let v = 0; v < 12; v++) {
          const raum = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
          const erg = await stub(env, raum).anlegen(raum, schluessel, lebensdauerMs(env));
          if (erg.ok) return antwort({ ok: true, raum, schluessel, laeuftAb: erg.laeuftAb });
        }
        return antwort({ ok: false, grund: 'kein-code-frei' }, 503);
      }
      if (weg === '/api/stand' && request.method === 'GET') {
        const raum = url.searchParams.get('raum') || '', schluessel = url.searchParams.get('schluessel') || '';
        if (!RAUM_MUSTER.test(raum) || !SCHLUESSEL_MUSTER.test(schluessel)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const erg = await stub(env, raum).stand(schluessel);
        return antwort(erg, fehlerStatus(erg));
      }
      if (weg === '/api/zustand' && request.method === 'GET') {
        const raum = url.searchParams.get('raum') || '', geraeteId = url.searchParams.get('geraeteId') || '';
        if (!RAUM_MUSTER.test(raum) || !ID_MUSTER.test(geraeteId)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const erg = await stub(env, raum).zustand(geraeteId);
        return antwort(erg, fehlerStatus(erg));
      }
      if (request.method === 'POST' && ['/api/anmelden', '/api/lehrer', '/api/melden'].includes(weg)) {
        const d = await jsonLesen(request);
        if (!d || typeof d !== 'object') return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const raum = String(d.raum ?? '');
        if (!RAUM_MUSTER.test(raum)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const s = stub(env, raum);
        let erg;
        if (weg === '/api/lehrer') {
          if (!SCHLUESSEL_MUSTER.test(String(d.schluessel ?? ''))) return antwort({ ok: false, grund: 'ungueltig' }, 400);
          erg = await s.lehrer(String(d.schluessel), d);
        } else {
          const geraeteId = String(d.geraeteId ?? '');
          if (!ID_MUSTER.test(geraeteId)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
          if (weg === '/api/anmelden') {
            const name = namePruefen(d.name);
            if (!name) return antwort({ ok: false, grund: 'ungueltig' }, 400);
            erg = await s.anmelden(geraeteId, name, d.bestaetigt === true);
          } else {
            erg = await s.melden(geraeteId, d);
          }
        }
        return antwort(erg, fehlerStatus(erg));
      }
      return antwort({ ok: false, grund: 'nicht-gefunden' }, 404);
    } catch (e) {
      return antwort({ ok: false, grund: 'serverfehler' }, 500);
    }
  },
};

export class EthRaum extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.abfragen = new Map();
    this.timerL = null;
    this.timerT = null;
    this.tnZiel = null;
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } catch (e) { /* alt */ }
  }

  async meta() {
    const m = await this.ctx.storage.get('meta');
    if (!m || Date.now() >= m.laeuftAb) return null;
    return m;
  }
  async laden() {
    const meta = await this.meta();
    if (!meta) return null;
    const st = (await this.ctx.storage.get('stand')) || R.neuerStand();
    return { meta, st };
  }
  async sichern(st) { await this.ctx.storage.put('stand', st); }

  async anlegen(raum, schluessel, dauerMs) {
    if (await this.meta()) return { ok: false, grund: 'belegt' };
    await this.ctx.storage.deleteAll();
    const jetzt = Date.now();
    const meta = { raum, schluessel, angelegt: jetzt, laeuftAb: jetzt + dauerMs };
    await this.ctx.storage.put('meta', meta);
    await this.ctx.storage.put('stand', R.neuerStand());
    await this.ctx.storage.setAlarm(meta.laeuftAb);
    return { ok: true, laeuftAb: meta.laeuftAb };
  }

  online() {
    const s = new Set();
    for (const ws of this.ctx.getWebSockets('tn')) { const a = anhang(ws); if (a.id) s.add(a.id); }
    const jetzt = Date.now();
    for (const [id, t] of this.abfragen) { if (jetzt - t < ONLINE_ABFRAGE_MS) s.add(id); else this.abfragen.delete(id); }
    return s;
  }

  /* Beamer gebündelt (400 ms), Handys schnell (30 ms) – nur die betroffenen */
  planen(tn) {
    if (tn) {
      if (tn === 'alle' || this.tnZiel === 'alle') this.tnZiel = 'alle';
      else { this.tnZiel = this.tnZiel || new Set(); for (const id of tn) this.tnZiel.add(id); }
      if (!this.timerT) this.timerT = setTimeout(() => { this.timerT = null; const z = this.tnZiel; this.tnZiel = null; this.anHandys(z).catch(() => {}); }, 30);
    }
    if (!this.timerL) this.timerL = setTimeout(() => { this.timerL = null; this.anBeamer().catch(() => {}); }, tn ? 120 : 400);
  }
  async anBeamer() {
    const d = await this.laden();
    if (!d) return;
    const l = this.ctx.getWebSockets('lehrer');
    if (!l.length) return;
    const t = JSON.stringify(R.beamerAnsicht(d.st, Date.now(), this.online()));
    l.forEach((ws) => senden(ws, t));
  }
  async anHandys(ziel) {
    if (!ziel) return;
    const d = await this.laden();
    if (!d) return;
    const jetzt = Date.now();
    for (const ws of this.ctx.getWebSockets('tn')) {
      const a = anhang(ws);
      if (a.id && (ziel === 'alle' || ziel.has(a.id))) senden(ws, R.handyAnsicht(d.st, a.id, jetzt));
    }
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket erwartet', { status: 426 });
    const url = new URL(request.url);
    const d = await this.laden();
    if (!d) return new Response('unbekannt', { status: 404 });
    const schluessel = url.searchParams.get('schluessel');
    const id = url.searchParams.get('geraeteId') || '';
    if (schluessel ? !gleich(d.meta.schluessel, schluessel) : !ID_MUSTER.test(id)) return new Response('ungültig', { status: 403 });
    if (!schluessel && d.st.entfernt[id]) return new Response('entfernt', { status: 410 });
    const [client, server] = Object.values(new WebSocketPair());
    if (schluessel) {
      this.ctx.acceptWebSocket(server, ['lehrer']);
      server.serializeAttachment({ rolle: 'lehrer' });
      senden(server, R.beamerAnsicht(d.st, Date.now(), this.online()));
    } else {
      this.ctx.acceptWebSocket(server, ['tn', 'tn:' + id]);
      server.serializeAttachment({ rolle: 'tn', id });
      senden(server, R.handyAnsicht(d.st, id, Date.now()));
      this.planen(null);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, nachricht) {
    let m = null;
    try { m = JSON.parse(typeof nachricht === 'string' ? nachricht : new TextDecoder().decode(nachricht)); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    const a = anhang(ws);
    const d = await this.laden();
    if (!d) { try { ws.close(4004, 'unbekannt'); } catch (e) { /* zu */ } return; }
    if (a.rolle === 'tn' && m.typ === 'hallo') senden(ws, R.handyAnsicht(d.st, a.id, Date.now()));
    if (a.rolle === 'lehrer' && m.typ === 'puls') senden(ws, R.beamerAnsicht(d.st, Date.now(), this.online()));
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 ? 1000 : code, 'tschüss'); } catch (e) { /* zu */ } this.planen(null); }
  async webSocketError() { this.planen(null); }

  async stand(schluessel) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (!gleich(d.meta.schluessel, schluessel)) return { ok: false, grund: 'schluessel' };
    return R.beamerAnsicht(d.st, Date.now(), this.online());
  }

  async zustand(id) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (d.st.entfernt[id]) return { ok: false, grund: 'entfernt' };
    const neu = !this.online().has(id);
    this.abfragen.set(id, Date.now());
    if (neu) this.planen(null);
    return R.handyAnsicht(d.st, id, Date.now());
  }

  async anmelden(id, name, bestaetigt) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    const erg = R.anmelden(d.st, id, name, bestaetigt, Date.now());
    if (!erg.ok) return erg;
    await this.sichern(d.st);
    this.planen(null);
    return { ...R.handyAnsicht(d.st, erg.geraeteId, Date.now()), geraeteId: erg.geraeteId };
  }

  async melden(id, m) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (d.st.entfernt[id]) return { ok: false, grund: 'entfernt' };
    if (!R.melden(d.st, id, m, Date.now())) return { ok: false, grund: 'ungueltig' };
    await this.sichern(d.st);
    this.planen(null);
    return { ok: true };
  }

  async lehrer(schluessel, m) {
    const d = await this.laden();
    if (!d) return { ok: false, grund: 'unbekannt' };
    if (!gleich(d.meta.schluessel, schluessel)) return { ok: false, grund: 'schluessel' };
    const typ = String(m.typ || '');
    if (!['medaille', 'entfernen', 'abfrage'].includes(typ)) return { ok: false, grund: 'ungueltig' };
    const k = { typ, id: String(m.id || ''), keine: m.keine === true };
    if (!R.lehrer(d.st, k)) return { ok: false, grund: 'ungueltig' };
    if (typ !== 'abfrage') await this.sichern(d.st);
    if (typ === 'entfernen') for (const ws of this.ctx.getWebSockets('tn:' + k.id)) { try { ws.close(4010, 'entfernt'); } catch (e) { /* zu */ } }
    if (typ === 'entfernen') this.planen('alle');
    return R.beamerAnsicht(d.st, Date.now(), this.online());
  }

  async alarm() {
    for (const ws of this.ctx.getWebSockets()) { try { ws.close(4004, 'abgelaufen'); } catch (e) { /* zu */ } }
    await this.ctx.storage.deleteAll();
  }
}
