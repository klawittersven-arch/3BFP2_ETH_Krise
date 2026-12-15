// Browser-Test der Testversion (Handy gegen Computergegner) mit Playwright; Server im Testprozess.
//   python3 -m http.server 8787 -d docs &   dann:   NODE_PATH=<playwright> node tests/arena-testmodus-e2e.mjs
import { register, createRequire } from 'node:module';
register('./cf-stub.mjs', import.meta.url);
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const A = await import('../worker/src/arena.js');
A.OPTIONEN.ende = 25; A.OPTIONEN.suddenDeath = 18;
const BASIS = process.env.BASIS || 'http://localhost:8787';
const BILDER = process.env.BILDER || '/tmp/arena-test-e2e';
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, fehler = 0;
const pruefe = (b, t) => (b ? ok++ : (fehler++, console.log('✗', t)));
const store = new Map();
const raum = new A.ArenaRaum({ storage: { get: async (k) => store.get(k), put: async (k, v) => void store.set(k, v), getAlarm: async () => 1, setAlarm: async () => {}, deleteAll: async () => store.clear() }, blockConcurrencyWhile: (f) => f() }, {});
await raum.geladen;
raum.test = true;
async function verbindeArena(page) {
  await page.routeWebSocket(/\/api\/arena/, (route) => {
    const hoerer = { message: [], close: [] };
    let offen = true;
    const server = {
      addEventListener: (t, fn) => hoerer[t] && hoerer[t].push(fn),
      send: (text) => { if (offen) route.send(text); },
      close: (code, grund) => { if (!offen) return; offen = false; route.close({ code, reason: grund }); hoerer.close.forEach((f) => f()); },
    };
    route.onMessage((m) => hoerer.message.forEach((f) => f({ data: String(m) })));
    route.onClose(() => { if (!offen) return; offen = false; hoerer.close.forEach((f) => f()); });
    raum.verbinde(server);
  });
}

/** „Los geht's“ auf der Überraschungsseite → Warteraum mit Zielscheibe (sofort in der Lobby) */
async function los(p) {
  await p.click('#info-knopf');
  await p.waitForSelector('#spielansicht:not([hidden])');
}

/** Zielscheibe wie ein Mensch treffen: Tipps im Steuerpult lesen und Kraft/Winkel nachstellen */
async function uebungLoesen(p) {
  let gesehen = 0;
  for (let i = 0; i < 150; i++) {
    await warte(500);
    if ((await p.isVisible('#spiel-hinweis')) && (await p.textContent('#hinweis-titel')).includes('Treffer')) return gesehen;
    const n = Number(await p.getAttribute('#uebung-hinweis', 'data-einschlaege'));
    if (!(n > gesehen)) continue;
    gesehen = n;
    const t = await p.textContent('#uebung-hinweis');
    if (process.env.LOG) console.log('  Übung:', t.replace('🎯 Übung: Treffen Sie die Zielscheibe! ', ''), await p.evaluate(() => [document.getElementById('winkel').value, document.getElementById('kraft').value].join('/')));
    await p.evaluate((t) => {
      const k = document.getElementById('kraft'), w = document.getElementById('winkel');
      let dk = 0;
      if (t.includes('Viel zu kurz')) dk = 6; else if (t.includes('Etwas zu kurz')) dk = 2; else if (t.includes('Viel zu weit')) dk = -6; else if (t.includes('Etwas zu weit')) dk = -2;
      const links = t.includes('ist links'), rechts = t.includes('ist rechts');
      let wv = Number(w.value);
      if ((links && wv > 38) || (rechts && wv < 38)) wv = 76 - wv;
      if (t.includes('Berg')) wv = wv < 38 ? Math.min(34, wv + 5) : Math.max(42, wv - 5);
      w.value = wv; k.value = Number(k.value) + dk;
      k.dispatchEvent(new Event('input')); w.dispatchEvent(new Event('input'));
    }, t);
  }
  throw new Error('Übung nicht geschafft');
}

const browser = await chromium.launch();
const fehlerLog = [];
async function seite(opts, url) {
  const c = await browser.newContext(opts);
  const p = await c.newPage();
  await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('Test')); });
  p.on('pageerror', (e) => fehlerLog.push(String(e)));
  // favicon.ico gibt es nicht (Chrome fragt immer danach) – kein Fehler der App
  p.on('console', (m) => m.type() === 'error' && !m.location().url.endsWith('/favicon.ico') && fehlerLog.push(m.text()));
  await verbindeArena(p);
  await p.goto(BASIS + url);
  return p;
}
const h = await seite({ ...devices['Pixel 7'] }, '/abschluss/?klasse=test');
pruefe(await h.isVisible('#test-hinweis') && !(await h.isVisible('#klassenwahl')), 'Testhinweis statt Klassenwahl');
await h.screenshot({ path: `${BILDER}/1_anmeldung.png` });
await h.fill('#feld-vorname', 'Sven');
await h.click('#anmelde-form button[type=submit]');
await h.waitForSelector('#schloss:not([hidden])');
const LSG = ['–', 'K', '–', 'V', 'K', '–', '–', 'D', 'G', 'D'];
for (let i = 0; i < 10; i++) await h.locator('.schloss-zeile').nth(i).locator('button', { hasText: LSG[i] }).first().click();
await h.click('#schloss-knopf');
await h.waitForSelector('#info-knopf:not([hidden])');
await los(h);
await h.waitForFunction(() => document.getElementById('warte-text').textContent.includes('Start in'));
pruefe(await h.isVisible('#test-neu-spiel'), 'Warteraum: Countdown und „Test von vorn“ im Steuerpult');
await h.screenshot({ path: `${BILDER}/2_warteraum.png` });
await h.waitForFunction(() => document.getElementById('partie-name').textContent.startsWith('Map'), null, { timeout: 15000 });
await h.setViewportSize({ width: 915, height: 412 });
await warte(9000);
await h.screenshot({ path: `${BILDER}/3_spiel.png` });
const p = [...raum.partien.values()][0];
pruefe(p && p.mitglieder.length === 4 && p.bots.length === 3, 'Map mit 3 Bots');
pruefe(p && p.verlauf.some(([, e]) => e.some((x) => p.bots.includes(x[0]))), 'Bots schicken Eingaben');
await h.waitForFunction(() => document.getElementById('partie-name').textContent === 'Zielscheibe', null, { timeout: 45000 });
await h.setViewportSize({ width: 412, height: 915 });
await h.screenshot({ path: `${BILDER}/4_warteraum_danach.png` });
pruefe((await h.textContent('#warte-letzte')).length > 0, 'Warte-Leiste nach der Runde: ' + (await h.textContent('#warte-letzte')));
const b = await seite({ viewport: { width: 1280, height: 720 } }, '/abschluss/beamer.html?klasse=test');
await b.waitForSelector('.ab-liste li');
await b.screenshot({ path: `${BILDER}/5_beamer.png` });
pruefe((await b.textContent('.ab-liste')).includes('Bot '), 'Beamer zeigt die Bots');
await h.waitForFunction(() => document.getElementById('partie-name').textContent.startsWith('Map'), null, { timeout: 15000 });
pruefe(true, 'nächste Runde startet (direkt aus der Zielscheibe)');
console.log('Siege:', [...raum.spieler.values()].map((s) => s.name + ' ' + s.siege).join(', '));
console.log('Browser-Fehler:', fehlerLog.length ? fehlerLog.slice(0, 5) : 'keine');
pruefe(!fehlerLog.length, 'keine Fehler im Browser');
await browser.close();
clearInterval(raum.schleife);
console.log(`${ok} Prüfungen bestanden, ${fehler} fehlgeschlagen`);
process.exit(fehler ? 1 : 0);
