// SPDX-License-Identifier: GPL-3.0-only
// Prova la finestra "Sfondo": tinta, sfumatura, trama e immagine, per la pagina, per tutte e per una fascia.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { app, w } = await avvia(), scatti = process.env.SCATTI ?? dir, f = w.frameLocator("iframe#pagina");
const corpo = (prima) => f.locator("body").evaluate((b, prima) => { const s = getComputedStyle(b, prima); return { img: s.backgroundImage, size: s.backgroundSize, col: s.backgroundColor, rip: s.backgroundRepeat, top: s.top, alt: s.height, att: s.backgroundAttachment }; }, prima);
const css = async () => { await w.click("#vedi-css"); await w.click("#copia"); await w.waitForTimeout(40); return w.evaluate(() => navigator.clipboard.readText().then((t) => t.replaceAll("\r\n", "\n"))); };
let volte = 0;
const apri = async () => { if (volte++ % 2) await w.click("#apri-sfondo"); else await w.click("#proprieta >> text=Gradiente, trama o immagine"); await w.waitForSelector("#sfondo[open]"); };
const metti = (n, v) => w.locator(`#sfondo-modulo [name=${n}]`).evaluate((c, v) => { c.value = v; c.dispatchEvent(new Event("input", { bubbles: true })); }, v);
const genere = (g) => w.click(`#sfondo [data-genere=${g}]`), fatto = async () => { await w.click("#sfondo .forte"); await w.waitForSelector("#sfondo", { state: "hidden" }); await w.waitForTimeout(80); };
const titolo = () => w.innerText("#nome");

await apri(); assert.match(await w.innerText("#titolo-sfondo"), /Home/); assert.equal(await w.isVisible("#sfondo-tutte"), false); assert.equal(await w.isVisible("#sfondo [name=colore2]"), false);
await genere("sfumatura"); assert.ok(await w.isVisible("#sfondo [name=colore2]")); await w.screenshot({ path: join(scatti, "sfondo-gradiente.png") }); await metti("colore", "#102030"); await metti("colore2", "#405060"); await metti("direzione", "90"); assert.match((await corpo()).img, /linear-gradient\(90deg, rgb\(16, 32, 48\), rgb\(64, 80, 96\)\)/);
await w.click("#sfondo [data-chiudi]"); await w.waitForTimeout(80); assert.equal((await corpo()).img, "none"); assert.equal(await titolo(), "Senza nome"); assert.equal(await w.isDisabled("#annulla"), true); passo("si vede dal vivo, e Annulla lascia tutto com'era");
await apri(); await genere("sfumatura"); await metti("colore", "#102030"); await metti("colore2", "#405060"); await fatto(); assert.match(await css(), /background: linear-gradient\(180deg, #102030, #405060\);/);
await w.click("#annulla"); assert.equal((await corpo()).img, "none"); await w.click("#ripeti"); assert.match((await corpo()).img, /linear/); passo("sfumatura, un passo solo da annullare");
await apri(); await genere("trama"); await metti("trama", "griglia"); await metti("colore", "#ffffff"); await w.screenshot({ path: join(scatti, "sfondo-trama.png") }); await fatto(); assert.equal((await corpo()).size, "24px 24px, 24px 24px"); passo("trama");

// Un'immagine: "scegli" riceve un file vero.
const foto = "modelli/pronti/3-portfolio/immagini/foto-mare.jpg";
const scegli = async (file) => { const [c] = await Promise.all([w.waitForEvent("filechooser"), w.click("#sfondo-scegli")]); await c.setFiles(file); await w.waitForSelector("#sfondo-foto:not([hidden])"); await w.waitForTimeout(200); };
await w.click("#piu-testo"); await w.keyboard.press("Escape"); await w.click("#piu-pagina"); await w.locator("#schede button").first().click();
await apri(); await genere("immagine"); await scegli(foto); assert.equal(await w.inputValue("#sfondo [name=modo]"), "copri"); assert.ok(await w.isDisabled("#sfondo [name=moto]")); await metti("velo", "40"); await w.waitForTimeout(200); await w.screenshot({ path: join(scatti, "sfondo-immagine.png") });
assert.match((await corpo("::before")).img, /linear-gradient.*url\("data:image/); assert.ok(await w.isVisible("#sfondo-tutte")); await fatto();
assert.match(await css(), /background: linear-gradient\(#ffffff66, #ffffff66\), url\("immagini\/foto-mare\.jpg"\) center \/ cover no-repeat fixed #ffffff;/);
await w.locator("#tavolo").evaluate((t) => t.scrollTo(0, 300)); await w.waitForTimeout(100); { const p = await corpo("::before"); assert.ok(parseFloat(p.top) > 200, p.top); assert.ok(parseFloat(p.alt) < 1000, p.alt); } passo("immagine a tutto schermo, ferma anche nell'editor");
await w.locator("#schede button").nth(1).click(); assert.equal((await corpo("::before")).img, "none"); await w.locator("#schede button").first().click();
await apri(); await w.click("#sfondo-tutte"); await w.locator("#schede button").nth(1).click(); assert.match((await corpo("::before")).img, /data:image/); passo("uguale in tutte le pagine");

// Una fascia.
await w.click("#piu-fascia"); await apri(); assert.match(await w.innerText("#titolo-sfondo"), /fascia/); assert.equal(await w.isVisible("#sfondo-tutte"), false); await genere("immagine"); await scegli("modelli/immagini/libro-icona.png");
assert.equal(await w.inputValue("#sfondo [name=modo]"), "ripeti"); await metti("modo", "copri"); await fatto(); assert.match(await css(), /#fascia-1 \{[^}]*url\("immagini\/libro-icona\.png"\) center \/ cover no-repeat #e4ecec;/); assert.match(await f.locator("#fascia-1").evaluate((e) => getComputedStyle(e).backgroundImage), /data:image\/png/); passo("sfondo di una fascia");

// Salvato, riaperto e guardato come lo vede chi visita.
const sito = join(dir, "Con sfondo"); await app.evaluate((_e, s) => { d.salva = s; }, sito); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Con sfondo");
assert.ok(existsSync(join(sito, "immagini/foto-mare.jpg")) && existsSync(join(sito, "immagini/libro-icona.png"))); const p = JSON.parse(readFileSync(join(sito, "progetto.json"), "utf8")); assert.deepEqual(p.pagine[0].fondo, { immagine: { file: "foto-mare.jpg", modo: "copri", velo: 40 } });
const vero = await app.evaluate(async ({ BrowserWindow }, p) => { const x = new BrowserWindow({ show: false, width: 1300, height: 800 }); await x.loadFile(p); const r = await x.webContents.executeJavaScript(`(() => { const s = getComputedStyle(document.body); return [s.backgroundImage, s.backgroundAttachment]; })()`); await new Promise((s) => setTimeout(s, 300)); const i = await x.webContents.capturePage(); x.destroy(); return [...r, i.toPNG().toString("base64")]; }, join(sito, "index.html"));
assert.match(vero[0], /immagini\/foto-mare\.jpg/); assert.match(vero[1], /fixed/); (await import("node:fs")).writeFileSync(join(scatti, "sfondo-vero.png"), Buffer.from(vero[2], "base64"));
await app.evaluate((_e, s) => { d.apri = s; }, sito); await w.click("#apri"); await w.waitForTimeout(500); assert.match((await corpo("::before")).img, /data:image/); passo("salvato, riaperto, e uguale sul sito");

// Il codice a mano: una tinta scritta toglie l'immagine.
await w.locator("#schede button").first().click(); await w.click("#vedi-css"); const testo = await css(); await w.click(".cm-content"); await w.keyboard.press("Control+a"); await w.evaluate((t) => navigator.clipboard.writeText(t), testo.replace(/background: linear-gradient\(#ffffff66[^;]*;/, "background: #ffeecc;")); await w.keyboard.press("Control+v"); await w.waitForTimeout(900);
assert.equal((await corpo()).col, "rgb(255, 238, 204)"); assert.equal((await corpo("::before")).img, "none"); passo("scritto a mano nel CSS");
assert.deepEqual(errori, []); process.exit(0);
