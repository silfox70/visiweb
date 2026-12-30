// SPDX-License-Identifier: GPL-3.0-only
// Prova font e formattazione. Usa la rete per scaricare tre font veri dal catalogo.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { decompress } = createRequire(import.meta.url)("wawoff2");
const { app, w, f, imposta, css, html } = await avvia();
const tasto = (k) => w.keyboard.press(k);

// parole formattate
await w.click("#piu-testo"); await w.dblclick(".presa"); await w.keyboard.type("Il mio Commodore 64 funziona");
await tasto("Home"); for (let i = 0; i < 7; i++) await tasto("ArrowRight"); for (let i = 0; i < 12; i++) await tasto("Shift+ArrowRight");
await w.click("button[name=grassetto]");
assert.equal(await f.locator("p").evaluate((p) => p.ownerDocument.getSelection().toString()), "Commodore 64"); passo("il grassetto tiene la selezione e il cursore");
await tasto("Control+i"); assert.equal(await w.getAttribute("button[name=corsivo]", "aria-pressed"), "true");
assert.match(await w.innerText("#proprieta"), /Colore parole/);
await w.locator("#proprieta [name=colore]").dispatchEvent("pointerdown"); await w.focus("#proprieta [name=colore]"); await w.locator("#proprieta [name=colore]").fill("#aa3300"); await w.focus("[name=corpo]");
const atteso = '<p id="testo-1">Il mio <strong><em><span style="color: #aa3300">Commodore 64</span></em></strong> funziona</p>';
assert.ok((await html()).includes(atteso), await html()); assert.match(await css(), /strong \{\s+font-weight: 700;/); passo("grassetto, corsivo e colore su due parole");
await w.fill("[name=testo]", "Il mio Commodore 128 funziona"); await w.fill("[name=testo]", "Il mio Commodore 128 funziona ancora"); assert.ok((await html()).includes('">Commodore 128</span></em></strong> funziona ancora</p>'), await html()); passo("cambiare il testo dal pannello conserva il formato");
await w.dblclick(".presa"); await tasto("End"); await tasto("Enter"); await w.keyboard.type("e < basta"); await tasto("Escape");
assert.ok((await html()).includes("funziona ancora<br>e &lt; basta</p>"), await html()); passo("riscrivere sulla pagina conserva il formato");
await w.click("#annulla"); assert.ok(!(await html()).includes("basta")); passo("si annulla");
await w.fill("[name=interlinea]", "1.55"); await w.fill("[name=spaziatura]", "-0.5"); for (const [come, css] of [["center", "center"], ["right", "right"], ["left", "start"], ["justify", "justify"]]) { await w.click(`[name=allinea-${come}]`); await w.waitForTimeout(60); assert.equal(await w.getAttribute(`[name=allinea-${come}]`, "aria-pressed"), "true"); assert.equal(await w.locator(".allinea [aria-pressed=true]").count(), 1); assert.match(await w.frameLocator("iframe").locator("#testo-1").evaluate((e) => getComputedStyle(e).textAlign), new RegExp(css)); }
await w.screenshot({ path: `${process.env.SCATTI ?? "/tmp"}/allinea.png` }); await w.click("button[name=maiuscolo]"); await w.click("button[name=sottolineato]");
const c1 = await css(); for (const r of ["24px/1.55 Helvetica", "letter-spacing: -0.5px;", "text-transform: uppercase;", "text-decoration: underline;", "text-align: justify;"]) assert.ok(c1.includes(r), r + c1); passo("interlinea, spaziatura, maiuscolo, sottolineato, giustificato");
await w.click("button[name=maiuscolo]"); await w.click("button[name=sottolineato]");

// catalogo
await w.click("text=Altri caratteri…"); await w.waitForFunction(() => [...document.querySelectorAll("#elenco-font b")].filter((b) => b.style.fontFamily).length >= 6, null, { timeout: 8000 });
await w.waitForTimeout(500); await w.screenshot({ path: join(process.env.SCATTI ?? dir, "caratteri.png") }); passo("catalogo con anteprime");
const prendi = async (n) => { await w.fill("#cerca-font", n); const b = w.locator("#elenco-font li", { has: w.locator(`b:text-is("${n}")`) }).locator("button"); await b.click(); };
await prendi("Space Grotesk"); await w.waitForFunction(() => document.querySelector("[name=carattere]").value === "Space Grotesk", null, { timeout: 8000 });
assert.equal(await w.locator("#caratteri").evaluate((d) => d.open), false);
const usa = () => f.locator("html").evaluate(async (h) => { await h.ownerDocument.fonts.ready; return [...h.ownerDocument.fonts].map((x) => `${x.family.replaceAll('"', "")} ${x.weight} ${x.style} ${x.status}`); });
assert.deepEqual(await usa(), ["Space Grotesk 300 700 normal loaded"]); passo("font variabile scaricato, applicato, un solo file nel CSS");
assert.deepEqual(await w.locator("[name=peso] option").allInnerTexts(), ["Chiaro", "Normale", "Medio", "Seminero", "Grassetto"]); passo("offre solo i pesi che esistono");
await w.fill("[name=testo]", "Il mio Commodore 128 e Łódź"); await w.focus("[name=x]"); assert.equal((await usa()).length, 2); passo("lettere straniere: aggiunge il file che serve");
await w.click("#tavolo", { position: { x: 5, y: 5 } }); await w.click("#apri-caratteri"); await prendi("Lato"); await w.waitForSelector("#nel-progetto b:text-is('Lato')", { timeout: 8000 });
assert.equal(await w.locator("#nel-progetto li", { hasText: "Space Grotesk" }).locator("text=Togli").isDisabled(), true); passo("un font usato non si può togliere");
// importazione
const { scaricato } = await w.evaluate(async () => { const r = await window.ponte.scaricaFont("EB Garamond"); return { scaricato: Object.entries(r.ok.dati).map(([n, d]) => [n, d.split(",")[1]]) }; });
const corsivo = scaricato.find(([n]) => n.includes("corsivo") && !n.includes("ext"));
const w2 = join(dir, "uno.woff2"), ttf = join(dir, "due.ttf"), rotto = join(dir, "rotto.ttf");
writeFileSync(w2, Buffer.from(corsivo[1], "base64")); writeFileSync(ttf, await decompress(readFileSync(w2))); writeFileSync(rotto, "non sono un font");
const letto = async (p) => w.evaluate(async (b) => { const r = await window.ponte.importaFont(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer); return r.errore ?? { n: r.ok.famiglia.nome, g: r.ok.famiglia.generico, ...r.ok.famiglia.facce[0] }; }, readFileSync(p).toString("base64"));
const a = await letto(w2), b = await letto(ttf); assert.deepEqual({ ...a, file: 0 }, { ...b, file: 0 }); assert.deepEqual([a.n, a.g, a.pesoMin, a.pesoMax, a.corsivo], ["EB Garamond", "serif", 400, 800, true]); passo("legge nome, pesi e corsivo da WOFF2 e TTF");
assert.match(await letto(rotto), /Non è un font leggibile/);
writeFileSync(rotto, readFileSync(ttf).subarray(0, 300)); assert.match(await letto(rotto), /danneggiato|manca/); passo("rifiuta un file che non è un font, o tagliato");
await w.setInputFiles("#scegli-font", [ttf]); await w.waitForSelector("#nel-progetto b:text-is('EB Garamond')"); assert.match(await w.innerText("#avviso"), /EB Garamond" aggiunto/);
await w.click("#caratteri [data-chiudi]");
await w.click("#piu-testo"); await w.selectOption("[name=carattere]", "Lato"); await w.click("button[name=grassetto]"); await w.click("button[name=corsivo]");
assert.ok((await usa()).includes("Lato 700 italic loaded"), String(await usa())); passo("font con un file per peso: carica quello giusto");
// salva, riapri, confronta col sito vero
await imposta({ salva: join(dir, "Sito") }); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Sito");
const prima = await css(), usatiPrima = (await usa()).sort(), foglio = readFileSync(join(dir, "Sito/stile.css"), "utf8");
assert.ok(!foglio.includes("Garamond") && !foglio.includes("http")); for (const [, u] of foglio.matchAll(/url\("([^"]+)"\)/g)) assert.ok(existsSync(join(dir, "Sito", u)), u);
const misura = `document.fonts.ready.then(() => [[...document.fonts].map((x) => x.status), [...document.querySelectorAll("main > *")].map((e) => [e.id, e.offsetWidth, e.offsetHeight])])`;
const sito = await app.evaluate(async ({ BrowserWindow }, [p, m]) => { const x = new BrowserWindow({ show: false, width: 1300, height: 900 }); await x.loadFile(p); await x.webContents.executeJavaScript("document.body.offsetHeight"); const r = await x.webContents.executeJavaScript(m); x.destroy(); return r; }, [join(dir, "Sito/index.html"), misura]);
assert.ok(sito[0].length && sito[0].every((s) => s === "loaded"), String(sito[0])); assert.deepEqual(sito[1], await f.locator("main > *").evaluateAll((l) => l.map((e) => [e.id, e.offsetWidth, e.offsetHeight]))); passo("il sito salvato usa i font dalla sua cartella, stesse misure");
await imposta({ apri: join(dir, "Sito") }); await w.click("#nuovo"); await w.click("#modello-vuoto"); await w.waitForTimeout(200); await w.click("#apri"); await w.waitForFunction(() => document.querySelectorAll(".presa").length === 2);
assert.equal(await css(), prima); assert.deepEqual((await usa()).sort(), usatiPrima); passo("riapre uguale, font compresi");
// progetto della versione 1
const { mkdirSync } = await import("node:fs"); const v = join(dir, "Vecchio"); mkdirSync(v);
writeFileSync(join(v, "progetto.json"), JSON.stringify({ versione: 1, titolo: "V", larghezza: 960, altezza: 1200, sfondo: "#ffffff", elementi: [{ tipo: "testo", id: "testo-1", x: 1, y: 2, larghezza: 300, testo: "Uno\ndue", ruolo: "h1", carattere: "Georgia", corpo: 30, grassetto: true, allineamento: "center", colore: "#112233" }] }));
await imposta({ apri: v }); await w.click("#apri"); await w.waitForFunction(() => document.querySelectorAll(".presa").length === 1); assert.match(await css(), /font: bold 30px\/1\.3 Georgia, serif;/); assert.match(await html(), /Uno<br>due/); passo("apre i progetti della prima versione");
assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
