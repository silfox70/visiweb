// SPDX-License-Identifier: GPL-3.0-only
// Prova le fasce: contengono gli elementi, spostano ciò che sta sotto, e nel sito arrivano ai bordi dello schermo.
import assert from "node:assert/strict";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { app, w, f, imposta, css, html } = await avvia(), scatti = process.env.SCATTI ?? dir;
const tasto = (k) => w.keyboard.press(k), metti = async (n, v) => { await w.fill(`[name=${n}]`, String(v)); await tasto("Tab"); }, vuoto = () => w.click("#tavolo", { position: { x: 5, y: 5 } });
/** Dove sono tutti, letto dalla pagina disegnata. */
const dove = () => f.locator("main").evaluate((m) => Object.fromEntries([...m.children].map((e) => [e.id, [e.offsetTop, e.offsetHeight]])));
const y = async (id) => (await dove())[id][0], fine = async () => Number(await w.getAttribute("#fine", "aria-valuenow"));
const presa = (id) => `[data-id=${id}]`;
async function tira(sel, dy, { dx = 0, x, y: py, alt } = {}) {
  const b = await w.locator(sel).boundingBox(), px = b.x + (x ?? b.width / 2), qy = b.y + (py ?? b.height / 2);
  await w.mouse.move(px, qy); if (alt) await w.keyboard.down("Alt"); await w.mouse.down(); await w.mouse.move(px + dx / 2, qy + dy / 2); await w.mouse.move(px + dx, qy + dy); await w.mouse.up(); if (alt) await w.keyboard.up("Alt");
}
const testo = async (t, yy) => { await vuoto(); await w.click("#piu-testo"); await w.fill("[name=testo]", t); await tasto("Tab"); await metti("x", 40); await metti("y", yy); };

await metti("altezza", 600); await w.click("#piu-fascia"); await w.click("#piu-fascia"); await w.click("#piu-fascia");
assert.deepEqual(await dove(), { "fascia-1": [0, 400], "fascia-2": [400, 400], "fascia-3": [800, 400] }); assert.equal(await fine(), 1200);
await metti("nome", "Terza"); assert.equal(await w.locator("[name=x], [name=larghezza], [name=rotazione]").count(), 0); await w.click("#vedi-livelli"); assert.match(await w.innerText("#righe"), /Fascia: Terza/); passo("le fasce si mettono una sotto l'altra e allungano la pagina");
await testo("Uno", 100); await testo("Due", 500); await testo("Tre", 900);
// un rettangolo tirato sulla fascia sceglie i testi, un clic sceglie la fascia
await w.evaluate(() => document.getElementById("tavolo").scrollTo(0, 0)); await vuoto(); await tira(presa("fascia-1"), 60, { x: 20, y: 80, dx: 300 }); assert.equal(await w.locator(".presa.scelta").getAttribute("data-id"), "testo-1");
await w.click(presa("fascia-1"), { position: { x: 700, y: 300 } }); assert.equal(await w.locator(".presa.scelta").getAttribute("data-id"), "fascia-1"); assert.ok(await w.locator(".maniglia.larga").isVisible()); assert.ok(!(await w.locator(".gira").isVisible())); await w.screenshot({ path: join(scatti, "fasce.png") }); passo("clic e rettangolo di selezione");
// altezza: dal pannello e con la maniglia
await metti("altezza", 500); assert.deepEqual(await dove(), { "fascia-1": [0, 500], "fascia-2": [500, 400], "fascia-3": [900, 400], "testo-1": [100, 31], "testo-2": [600, 31], "testo-3": [1000, 31] }); assert.equal(await fine(), 1300);
await metti("altezza", 50); assert.equal((await dove())["fascia-1"][1], 131); assert.match(await w.innerText("#avviso"), /non può essere più bassa/); assert.equal(await w.inputValue("[name=altezza]"), "131"); await w.click("#annulla"); await w.click("#annulla"); assert.equal(await y("testo-3"), 900);
await w.click(presa("fascia-1"), { position: { x: 700, y: 300 } }); await tira(".maniglia", 70, { alt: false }); assert.deepEqual([await y("fascia-2"), await y("testo-2"), await fine()], [470, 570, 1270]); await w.click("#annulla"); assert.equal(await y("testo-2"), 500);
await tira(".maniglia", -60, { alt: true }); assert.deepEqual([(await dove())["fascia-1"][1], await y("fascia-2"), await fine()], [340, 400, 1200]); await w.click("#annulla");
await w.click("text=Adatta al contenuto"); assert.deepEqual([(await dove())["fascia-1"][1], await y("testo-2")], [231, 331]); await w.click("#annulla"); passo("cambiare altezza sposta ciò che sta sotto, e non taglia il contenuto");
// spostarla: con il mouse, con i pulsanti, con le frecce
await tira(presa("fascia-1"), 230, { x: 700, y: 300 }); assert.deepEqual([await y("fascia-2"), await y("testo-2"), await y("fascia-1"), await y("testo-1"), await y("fascia-3")], [0, 100, 400, 500, 800]); await w.click("#annulla"); assert.deepEqual([await y("fascia-1"), await y("testo-1")], [0, 100]);
await tira(presa("fascia-1"), 60, { x: 700, y: 300 }); assert.deepEqual([await y("fascia-1"), await y("testo-1"), await y("fascia-2")], [0, 100, 400]);
await w.click("[name=fasciaGiu]"); await w.click("[name=fasciaGiu]"); assert.deepEqual([await y("fascia-2"), await y("fascia-3"), await y("fascia-1"), await y("testo-1")], [0, 400, 800, 900]); assert.ok(await w.isDisabled("[name=fasciaGiu]")); await w.evaluate(() => document.activeElement.blur()); await tasto("ArrowUp"); assert.equal(await y("fascia-1"), 400); await tasto("ArrowUp"); assert.equal(await y("testo-1"), 100); passo("spostarla porta con sé il contenuto e scambia il posto con la vicina");
// duplicare, tagliare, eliminare
await w.click("[data-comando=duplica]"); assert.deepEqual([await y("fascia-4"), await y("testo-4"), await y("fascia-2"), await y("testo-3"), await fine()], [400, 500, 800, 1300, 1600]); assert.equal(await w.locator(".presa.scelta").getAttribute("data-id"), "fascia-4");
await tasto("Delete"); assert.deepEqual(Object.keys(await dove()).length, 6); assert.deepEqual([await y("fascia-2"), await y("testo-3"), await fine()], [400, 900, 1200]); assert.match(await w.innerText("#avviso"), /con l'elemento che conteneva/); await w.click("#annulla"); assert.equal(await y("testo-4"), 500); await w.click("#annulla"); passo("duplicare ed eliminare");
await w.evaluate(() => document.getElementById("tavolo").scrollTo(0, 0)); await vuoto(); await w.click(presa("fascia-1"), { position: { x: 700, y: 300 } }); await w.click("#proprieta >> text=In tutte le pagine"); await w.click("#piu-pagina"); assert.deepEqual(Object.keys(await dove()), ["fascia-1", "testo-1"]); await w.click("#schede button >> nth=0"); await w.click("#annulla"); await w.click("#annulla"); passo("in tutte le pagine ci va con il contenuto");
// codice
{ const c = await css(), h = await html(); assert.match(h, /<div id="fascia-1" class="fascia"><\/div>/); assert.match(c, /#fascia-1 \{\n  top: 0px;\n  height: 400px;\n  background: #e4ecec;\n\}/); assert.match(c, /@media \(min-width: 960px\) \{\n  html \{ overflow-x: hidden; \}\n  body \{ overflow-x: clip; \}/); assert.match(c, /isolation: isolate/); }
const incolla = async (t) => { await w.click("#scritto .cm-content"); await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send("comando", "tutto")); await w.waitForTimeout(40); await w.evaluate((t) => { const d = new DataTransfer(); d.setData("text/plain", t); document.querySelector("#scritto .cm-content").dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true })); }, t); await w.waitForTimeout(400); await tasto("Control+Enter"); await w.waitForTimeout(100); assert.equal(await w.innerText("#guai"), ""); };
await incolla((await css()).replace("background: #e4ecec", "background: red")); assert.match(await css(), /height: 400px;\n  background: #ff0000;/); await incolla((await html()).replace(">Due<", ">DUE<")); assert.match(await html(), /class="fascia"><\/div>\n/); passo("si cambia anche dal codice");
// il sito vero, in una finestra larga e in una stretta
const s = join(dir, "Sito"); await imposta({ salva: s }); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Sito");
const r = await app.evaluate(async ({ BrowserWindow }, file) => {
  const esito = []; for (const l of [1500, 700]) { const x = new BrowserWindow({ width: l, height: 700, show: true, useContentSize: true }); await x.loadFile(file);
    esito.push(await x.webContents.executeJavaScript(`(() => { const b = document.querySelector("#fascia-1").getBoundingClientRect(); scrollTo(500, 0); const q = scrollX; scrollTo(0, 0); return { sx: b.left, dx: b.right, larga: innerWidth, scorre: q, sopra: document.elementFromPoint(b.left + 60 + Math.max(0, (innerWidth - 960) / 2), 110)?.id }; })()`)); x.destroy(); } return esito; }, join(s, "index.html"));
assert.ok(r[0].sx <= 0 && r[0].dx >= r[0].larga - 15 && r[0].scorre === 0 && r[0].sopra === "testo-1", JSON.stringify(r)); assert.ok(r[1].sx === 0 && r[1].dx >= 960 && r[1].scorre > 100, JSON.stringify(r)); passo("nel sito vero arriva ai bordi, e su uno schermo stretto si scorre");
await imposta({ apri: s }); await w.click("#apri"); await w.waitForTimeout(400); assert.equal(await y("testo-3"), 900);
assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
