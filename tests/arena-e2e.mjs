// Browser-Test der Krisen-Arena (Handys + Beamer) mit Playwright; der Server läuft hier im Testprozess.
//   python3 -m http.server 8787 -d docs &   dann:   NODE_PATH=<playwright> node tests/arena-e2e.mjs
import { register } from 'node:module';
import { createRequire } from 'node:module';
register('./cf-stub.mjs', import.meta.url);
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const A = await import('../worker/src/arena.js');

A.OPTIONEN.ende = 16;
A.OPTIONEN.suddenDeath = 10;
A.ZEITEN.cpuWartenMs = 600000; // CPU hier nicht testen (dafür arena.test.mjs)
A.ZEITEN.sammelnMs = 5000;      // Sammelzeit verkürzt (15 s → 5 s); die echte Zeit prüft arena.test.mjs
const BASIS = process.env.BASIS || 'http://localhost:8787';
const BILDER = process.env.BILDER || '/tmp/arena-e2e';
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let ok = 0, fehler = 0;
const pruefe = (b, t) => (b ? ok++ : (fehler++, console.log('✗', t)));

const store = new Map();
const ctx = { storage: { get: async (k) => store.get(k), put: async (k, v) => void store.set(k, v), getAlarm: async () => 1, setAlarm: async () => {}, deleteAll: async () => store.clear() }, blockConcurrencyWhile: (f) => f() };
const raum = new A.ArenaRaum(ctx, {});
await raum.geladen;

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
  // Headless: kein echtes Vollbild (sonst lässt sich die Fenstergröße nicht mehr ändern)
  await p.addInitScript(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('Test')); });
  p.on('pageerror', (e) => fehlerLog.push(String(e)));
  // favicon.ico gibt es nicht (Chrome fragt immer danach) – kein Fehler der App
  p.on('console', (m) => m.type() === 'error' && !m.location().url.endsWith('/favicon.ico') && fehlerLog.push(m.text()));
  await verbindeArena(p);
  await p.goto(BASIS + url);
  return p;
}
const handy = { ...devices['Pixel 7'] };

const beamer = await seite({ viewport: { width: 1280, height: 720 } }, '/abschluss/beamer.html?klasse=2');
await beamer.waitForSelector('.ab-qr svg');
pruefe((await beamer.textContent('.ab-url')).includes('/abschluss/?klasse=2'), 'Beamer zeigt Handy-Adresse');
await beamer.screenshot({ path: `${BILDER}/1_beamer_leer.png` });

const LSG = ['–', 'K', '–', 'V', 'K', '–', '–', 'D', 'G', 'D'];
async function tippeCode(p, code) {
  for (let i = 0; i < 10; i++) await p.locator('.schloss-zeile').nth(i).locator('button', { hasText: code[i] }).first().click();
  await p.click('#schloss-knopf');
}

// Handy 1: Lena (Klasse über QR vorbelegt)
const h1 = await seite(handy, '/abschluss/?klasse=2');
await h1.fill('#feld-vorname', 'lena');
await h1.click('#anmelde-form button[type=submit]');
await h1.waitForSelector('#schloss:not([hidden])');
await h1.screenshot({ path: `${BILDER}/2_handy_schloss_leer.png` });
pruefe((await h1.textContent('#logo')) === 'Abschlussquiz' && (await h1.title()) === 'Abschlussquiz', 'vor dem Schloss sieht es aus wie ein Quiz');
pruefe(!(await beamer.textContent('body')).includes('Arena'), 'Beamer verrät vorher nichts');
const falsch = [...LSG]; falsch[7] = 'G';
await tippeCode(h1, falsch);
await h1.waitForFunction(() => document.querySelector('#schloss-meldung').textContent.includes('von 10'));
pruefe((await h1.textContent('#schloss-meldung')).includes('9 von 10'), 'Handy zeigt 9 von 10');
pruefe(await h1.isDisabled('#schloss-knopf'), 'Knopf gesperrt');
await h1.screenshot({ path: `${BILDER}/3_handy_schloss_falsch.png` });
for (const s of raum.spieler.values()) s.gesperrtBis = 0;
await h1.evaluate(() => {}); // nichts
await warte(200);
await h1.locator('.schloss-zeile').nth(7).locator('button', { hasText: 'D' }).click();
await h1.waitForFunction(() => !document.querySelector('#schloss-knopf').disabled || true);
// Sperre im Handy ebenfalls aufheben (wartet sonst 10 s)
await warte(10100);
await h1.click('#schloss-knopf');
await h1.waitForSelector('#info-knopf:not([hidden])');
pruefe((await h1.textContent('#info-titel')).includes('Überraschung') && (await h1.textContent('#logo')) === 'Krisen-Arena', 'Überraschung nach dem Schloss');
await h1.screenshot({ path: `${BILDER}/4a_handy_ueberraschung.png` });
pruefe((await h1.textContent('#info-text')).includes('quer') && (await h1.textContent('#info-knopf')).includes('Los'), 'Überraschung: Handy quer halten, Knopf „Los geht\'s“');
// „Los geht's“ → sofort in der Lobby; Warteraum mit Zielscheibe (Handy hochkant → Ansicht gedreht)
await los(h1);
await warte(500);
const lena = [...raum.spieler.values()].find((s) => s.name === 'Lena');
pruefe(lena.tutorial && raum.lobby().includes(lena), 'nach „Los“ sofort in der Lobby (ohne Treffer)');
pruefe(await h1.isVisible('#warte-leiste') && (await h1.textContent('#warte-text')).includes('zweite Person'), 'Lena wartet allein an der Zielscheibe');
pruefe(await h1.evaluate(() => !!document.getElementById('uebung-hinweis').closest('.steuerpult')), 'Tipp steht im Steuerpult, nicht über dem Spielfeld');
const dreh = await h1.evaluate(() => {
  const r = document.getElementById('spielansicht').getBoundingClientRect();
  const c = document.getElementById('spiel');
  return { gedreht: document.body.classList.contains('gedreht'), b: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight, quer: c.clientWidth > c.clientHeight };
});
pruefe(dreh.gedreht && dreh.quer && Math.abs(dreh.b - dreh.vw) <= 2 && Math.abs(dreh.h - dreh.vh) <= 2, 'Hochformat: Spielansicht gedreht und bildschirmfüllend: ' + JSON.stringify(dreh));
await h1.screenshot({ path: `${BILDER}/4_handy_warteraum_hochformat.png` });
const versuche1 = await uebungLoesen(h1);
console.log('Lena: Zielscheibe nach', versuche1, 'Fehlschüssen getroffen');
await h1.screenshot({ path: `${BILDER}/4b_handy_zielscheibe_treffer.png` });
await h1.waitForFunction(() => document.getElementById('warte-letzte').textContent.includes('1 Treffer') && document.getElementById('spiel-hinweis').hidden, null, { timeout: 8000 });
pruefe(true, 'nach dem Treffer: neue Zielscheibe, „1 Treffer“ in der Leiste');
pruefe((await beamer.textContent('.ab-liste')).includes('wartet') && (await beamer.textContent('.ab-start')).includes('(1)'), 'Beamer: „wartet 🎯“ und „Alle in die Arena (1)“');

// Handy 2: Tom wählt die Klasse selbst
const h2 = await seite(handy, '/abschluss/');
await h2.fill('#feld-vorname', 'Tom');
await h2.click('#anmelde-form button[type=submit]');
pruefe((await h2.textContent('#anmelde-fehler')).includes('Klasse'), 'ohne Klasse → Hinweis');
await h2.click('#klassenwahl button[data-klasse="2"]');
await h2.click('#anmelde-form button[type=submit]');
await h2.waitForSelector('#schloss:not([hidden])');
await tippeCode(h2, ['–', 'G', '–', 'V', 'D', 'V', '–', 'D', 'V', 'G']);
await h2.waitForSelector('#info-knopf:not([hidden])');
await los(h2);
await h1.waitForFunction(() => document.getElementById('warte-text').textContent.includes('Start in'));
pruefe(await h1.evaluate(() => document.getElementById('warte-leiste').classList.contains('gleich')), 'Warte-Leiste zeigt den Countdown (grün)');
await h1.screenshot({ path: `${BILDER}/5_handy_warteraum_countdown.png` });
await beamer.waitForFunction(() => document.querySelector('#ab-countdown').textContent.includes('Neue Runde'));
await beamer.screenshot({ path: `${BILDER}/6_beamer_countdown.png` });

// Handy 3: zweite „Lena“ → Namensfrage
const h3 = await seite(handy, '/abschluss/?klasse=2');
await h3.fill('#feld-vorname', 'Lena');
await h3.click('#anmelde-form button[type=submit]');
await h3.waitForFunction(() => document.querySelector('#anmelde-fehler').textContent.includes('schon angemeldet'));
pruefe(true, 'Namensfrage');
await h3.screenshot({ path: `${BILDER}/7_handy_namensfrage.png` });
await h3.getByText('Nein', { exact: true }).click();
await h3.fill('#feld-initial', 'k');
await h3.click('#anmelde-form button[type=submit]');
await h3.waitForSelector('#schloss:not([hidden])');

// Spiel startet bei Lena und Tom (direkt aus der Zielscheibe)
await h1.waitForFunction(() => document.getElementById('partie-name').textContent.startsWith('Map'), null, { timeout: 12000 });
await h2.waitForFunction(() => document.getElementById('partie-name').textContent.startsWith('Map'), null, { timeout: 12000 });
pruefe(!(await h1.isVisible('#warte-leiste')) && !(await h1.isVisible('#uebung-hinweis')), 'Runde startet automatisch (ohne Warte-Leiste und Tipp)');
await h1.setViewportSize({ width: 915, height: 412 });
await warte(4000);
pruefe((await h1.textContent('#meine-farbe')).startsWith('Sie sind'), 'Farbe angezeigt');
await h1.click('[data-schritt="kraft"][data-wert="1"]');
await h1.screenshot({ path: `${BILDER}/8_handy_spiel_quer.png` });
await h2.screenshot({ path: `${BILDER}/9_handy_spiel_hoch.png` });
await beamer.screenshot({ path: `${BILDER}/10_beamer_spiel.png` });

// Lena K. öffnet das Schloss während der Runde → wartet an der Zielscheibe
await tippeCode(h3, LSG);
await h3.waitForSelector('#info-knopf:not([hidden])');
await los(h3);
await warte(600);
pruefe(/zweite Person|Start in/.test(await h3.textContent('#warte-text')) && (await h3.textContent('#partie-name')) === 'Zielscheibe', 'Nachzüglerin wartet an der Zielscheibe (steigt nicht in die laufende Runde ein)');

// Ende der Runde → zurück an die Zielscheibe, mit „Letzte Runde …“
await h1.waitForFunction(() => document.getElementById('partie-name').textContent === 'Zielscheibe', null, { timeout: 40000 });
const text1 = await h1.textContent('#warte-letzte');
pruefe(/Letzte Runde|Ihr Panzer|gewonnen/.test(text1), 'nach der Runde zurück an die Zielscheibe: ' + text1);
await h1.setViewportSize({ width: 412, height: 915 });
await h1.screenshot({ path: `${BILDER}/11_handy_warteraum_nach_runde.png` });
const summe = [...raum.spieler.values()].reduce((a, s) => a + s.siege, 0);
pruefe(summe >= 1, 'Sieg gezählt');
await beamer.screenshot({ path: `${BILDER}/12_beamer_bestenliste.png` });

// ⛔ per Menü und Spiel beenden
await beamer.locator('.ab-liste li').first().click();
await beamer.screenshot({ path: `${BILDER}/13_beamer_personenmenue.png` });
await beamer.mouse.click(5, 5);
await beamer.getByText('🏁 Spiel beenden').click();
await beamer.waitForSelector('.ab-ehrung');
await warte(500);
await beamer.screenshot({ path: `${BILDER}/14_beamer_siegerehrung.png` });
await h1.waitForSelector('#info:not([hidden])');
await h1.screenshot({ path: `${BILDER}/15_handy_siegerehrung.png` });
pruefe(raum.phase === 'beendet', 'Phase beendet');

console.log('Siege:', [...raum.spieler.values()].map((s) => s.name + ' ' + s.siege).join(', '));
console.log('Browser-Fehler:', fehlerLog.length ? fehlerLog.slice(0, 5) : 'keine');
pruefe(!fehlerLog.length, 'keine Fehler im Browser');
await browser.close();
clearInterval(raum.schleife);
console.log(`${ok} Prüfungen bestanden, ${fehler} fehlgeschlagen`);
process.exit(fehler ? 1 : 0);
