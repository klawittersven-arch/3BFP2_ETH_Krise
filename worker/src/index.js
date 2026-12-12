/* ETH (2. AJ, 3BFP2) · Handy-Quizze „Krise erkennen“ und „Glaube und TEAM“ – Cloudflare-Worker.
 * Die Web-App (Ordner docs/) liefert Cloudflare über „assets“ selbst aus; dieser Worker beantwortet nur /api/.
 *
 * Kein Raumcode: Es gibt automatisch eine Liste je Klasse, Quiz und Tag (Durable Object „EthRaum“,
 * Name eth-<klasse>-<quiz>-<Datum in Berlin>). Die Liste entsteht beim ersten Zugriff und wird nach 16 Stunden gelöscht
 * (oder vorher über „Liste leeren“ am Beamer).
 *   raum = "<klasse>-<quiz>", z. B. "2-krise" (Klasse 3BFP2/2, Quiz „Krise erkennen“) oder "1-glaube"
 *
 *   GET  /api/ws?raum=&lehrer=1 | &geraeteId=     Live-Verbindung (Beamer bzw. Handy)
 *   GET  /api/stand?raum=&lehrer=1                 Beamer-Stand (Reserve)
 *   GET  /api/zustand?raum=&geraeteId=             Handy-Stand (Reserve)
 *   POST /api/anmelden { raum, geraeteId, name, bestaetigt? }   gleicher Name → 409 { grund: 'name', vorhanden }
 *   POST /api/lehrer   { raum, typ: 'medaille'|'entfernen'|'leeren'|'abfrage', id?, keine? }
 *   POST /api/melden   { raum, geraeteId, teil: 'eth', stand, gesamt, herzen, status, fehler? }
 *   GET  /api/arena?klasse=1|2                     Cannonhill-Arena (WebSocket, Durable Object „ArenaRaum“ in arena.js)
 *
 * Lehrkraft-Funktionen ohne Kennwort (Svens Vorgabe: die SuS bekommen den Beamer-Link nicht).
 * Datensparsamkeit: Zufalls-Geräte-ID, Vorname (ggf. + Anfangsbuchstabe), Quiz-Stand, Kennungen falscher Antworten. */
import { DurableObject } from 'cloudflare:workers';
import * as R from '../../docs/spiel.js';
import { ArenaRaum } from './arena.js';

export { ArenaRaum };

const RAUM_MUSTER = /^[12]-(krise|glaube)$/;
const ID_MUSTER = /^[a-z0-9]{8,40}$/;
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
  return (Number.isFinite(min) && min > 0 ? min : 960) * 60000;
}
export function datumBerlin(ms) {
  try { return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date(ms)); } catch (e) { return new Date(ms).toISOString().slice(0, 10); }
}
export function namePruefen(n) {
  const name = String(n ?? '').trim().replace(/\s+/g, ' ');
  return name.length >= 2 && name.length <= 24 && NAME_MUSTER.test(name) ? name : null;
}
function senden(ws, daten) { try { ws.send(typeof daten === 'string' ? daten : JSON.stringify(daten)); } catch (e) { /* zu */ } }
function anhang(ws) { try { return ws.deserializeAttachment() || {}; } catch (e) { return {}; } }
async function jsonLesen(request) {
  const text = await request.text();
  if (text.length > MAX_KOERPER) return null;
  try { return JSON.parse(text); } catch (e) { return null; }
}
const stub = (env, raum) => env.RAUM.get(env.RAUM.idFromName('eth-' + raum + '-' + datumBerlin(Date.now())));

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
      if (weg === '/api/arena') {
        // Cannonhill-Arena: eine Arena je Klasse und Tag (kein Raumcode)
        const klasse = url.searchParams.get('klasse') || '';
        if (!/^([12]|test)$/.test(klasse)) return new Response('ungültig', { status: 400 });  // test = Testversion mit Computergegnern
        if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('Hier geht es nur per WebSocket weiter.', { status: 426 });
        return env.ARENA.get(env.ARENA.idFromName('arena-' + klasse + '-' + datumBerlin(Date.now()))).fetch(request);
      }
      if (weg === '/api/ws') {
        const raum = url.searchParams.get('raum') || '';
        if (!RAUM_MUSTER.test(raum)) return new Response('ungültig', { status: 400 });
        return stub(env, raum).fetch(request);
      }
      if (weg === '/api/stand' && request.method === 'GET') {
        const raum = url.searchParams.get('raum') || '';
        if (!RAUM_MUSTER.test(raum)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const erg = await stub(env, raum).stand(raum, lebensdauerMs(env));
        return antwort(erg, fehlerStatus(erg));
      }
      if (weg === '/api/zustand' && request.method === 'GET') {
        const raum = url.searchParams.get('raum') || '', geraeteId = url.searchParams.get('geraeteId') || '';
        if (!RAUM_MUSTER.test(raum) || !ID_MUSTER.test(geraeteId)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const erg = await stub(env, raum).zustand(raum, lebensdauerMs(env), geraeteId);
        return antwort(erg, fehlerStatus(erg));
      }
      if (request.method === 'POST' && ['/api/anmelden', '/api/lehrer', '/api/melden'].includes(weg)) {
        const d = await jsonLesen(request);
        if (!d || typeof d !== 'object') return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const raum = String(d.raum ?? '');
        if (!RAUM_MUSTER.test(raum)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
        const s = stub(env, raum);
        let erg;
        const dauer = lebensdauerMs(env);
        if (weg === '/api/lehrer') {
          erg = await s.lehrer(raum, dauer, d);
        } else {
          const geraeteId = String(d.geraeteId ?? '');
          if (!ID_MUSTER.test(geraeteId)) return antwort({ ok: false, grund: 'ungueltig' }, 400);
          if (weg === '/api/anmelden') {
            const name = namePruefen(d.name);
            if (!name) return antwort({ ok: false, grund: 'ungueltig' }, 400);
            erg = await s.anmelden(raum, dauer, geraeteId, name, d.bestaetigt === true);
          } else {
            erg = await s.melden(raum, dauer, geraeteId, d);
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

  /* Die Liste entsteht beim ersten Zugriff (kein Raumcode, kein Start am Beamer). */
  async laden(raum, dauerMs) {
    let meta = await this.ctx.storage.get('meta');
    const jetzt = Date.now();
    if (meta && jetzt >= meta.laeuftAb) { await this.ctx.storage.deleteAll(); meta = null; }
    if (!meta) {
      if (!raum) return null;
      meta = { raum, angelegt: jetzt, laeuftAb: jetzt + (dauerMs || 960 * 60000) };
      await this.ctx.storage.put('meta', meta);
      await this.ctx.storage.put('stand', R.neuerStand());
      await this.ctx.storage.setAlarm(meta.laeuftAb);
    }
    const st = (await this.ctx.storage.get('stand')) || R.neuerStand();
    return { meta, st };
  }
  async sichern(st) { await this.ctx.storage.put('stand', st); }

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
    const raum = url.searchParams.get('raum') || '';
    const d = await this.laden(raum, lebensdauerMs(this.env));
    if (!d) return new Response('unbekannt', { status: 404 });
    const lehrer = url.searchParams.get('lehrer') === '1';
    const id = url.searchParams.get('geraeteId') || '';
    if (!lehrer && !ID_MUSTER.test(id)) return new Response('ungültig', { status: 403 });
    if (!lehrer && d.st.entfernt[id]) return new Response('entfernt', { status: 410 });
    const [client, server] = Object.values(new WebSocketPair());
    if (lehrer) {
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

  async stand(raum, dauer) {
    const d = await this.laden(raum, dauer);
    return R.beamerAnsicht(d.st, Date.now(), this.online());
  }

  async zustand(raum, dauer, id) {
    const d = await this.laden(raum, dauer);
    if (d.st.entfernt[id]) return { ok: false, grund: 'entfernt' };
    if (!d.st.personen[id]) return { ok: false, grund: 'unbekannt' };   // z. B. nach „Liste leeren“ → Handy meldet sich neu an
    const neu = !this.online().has(id);
    this.abfragen.set(id, Date.now());
    if (neu) this.planen(null);
    return R.handyAnsicht(d.st, id, Date.now());
  }

  async anmelden(raum, dauer, id, name, bestaetigt) {
    const d = await this.laden(raum, dauer);
    const erg = R.anmelden(d.st, id, name, bestaetigt, Date.now());
    if (!erg.ok) return erg;
    await this.sichern(d.st);
    this.planen(null);
    return { ...R.handyAnsicht(d.st, erg.geraeteId, Date.now()), geraeteId: erg.geraeteId };
  }

  async melden(raum, dauer, id, m) {
    const d = await this.laden(raum, dauer);
    if (d.st.entfernt[id]) return { ok: false, grund: 'entfernt' };
    if (!d.st.personen[id]) return { ok: false, grund: 'unbekannt' };
    if (!R.melden(d.st, id, m, Date.now())) return { ok: false, grund: 'ungueltig' };
    await this.sichern(d.st);
    this.planen(null);
    return { ok: true };
  }

  async lehrer(raum, dauer, m) {
    const d = await this.laden(raum, dauer);
    const typ = String(m.typ || '');
    if (!['medaille', 'entfernen', 'leeren', 'abfrage'].includes(typ)) return { ok: false, grund: 'ungueltig' };
    const k = { typ, id: String(m.id || ''), keine: m.keine === true };
    if (!R.lehrer(d.st, k)) return { ok: false, grund: 'ungueltig' };
    if (typ !== 'abfrage') await this.sichern(d.st);
    if (typ === 'entfernen') for (const ws of this.ctx.getWebSockets('tn:' + k.id)) { try { ws.close(4010, 'entfernt'); } catch (e) { /* zu */ } }
    if (typ === 'leeren') for (const ws of this.ctx.getWebSockets('tn')) { try { ws.close(4004, 'geleert'); } catch (e) { /* zu */ } }
    if (typ === 'entfernen') this.planen('alle');
    return R.beamerAnsicht(d.st, Date.now(), this.online());
  }

  async alarm() {
    for (const ws of this.ctx.getWebSockets()) { try { ws.close(4004, 'abgelaufen'); } catch (e) { /* zu */ } }
    await this.ctx.storage.deleteAll();
  }
}
