// SPDX-License-Identifier: GPL-3.0-only
// Prova il programma vero: disegna, scrive, salva, riapre e confronta il risultato.
import { codice, conMenu } from "./avvia.mjs";
import { _electron } from "playwright-core";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = mkdtempSync(join(tmpdir(), "prova-")), sito = join(dir, "sito"); mkdirSync(sito);
const scatti = process.env.SCATTI ?? dir;
const app = await _electron.launch({ args: [`--user-data-dir=${join(dir, "dati")}`, ...(process.getuid?.() === 0 ? ["--no-sandbox"] : []), "."] });
const w = await app.firstWindow(); conMenu(w);
const errori = []; w.on("pageerror", (e) => errori.push(e.message)); w.on("console", (m) => m.type() === "error" && errori.push(m.text()));
w.setDefaultTimeout(4000);
await w.waitForSelector("#proprieta h2");
const css = async () => { await w.click("#vedi-css"); return codice(w); };
const html = async () => { await w.click("#vedi-html"); return codice(w); };
const passo = (t) => console.log("ok", t);
const comando = (c) => app.evaluate(({ BrowserWindow }, c) => BrowserWindow.getAllWindows()[0].webContents.send("comando", c), c);
const f = w.frameLocator("#pagina");
const trascina = async (sel, dx, dy) => { const b = await w.locator(sel).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await w.mouse.move(x, y); await w.mouse.down(); await w.mouse.move(x + dx / 2, y + dy / 2); await w.mouse.move(x + dx, y + dy); await w.mouse.up(); };

// riquadro
await w.click("#piu-riquadro");
const a = await w.locator('[data-id=riquadro-1].presa').boundingBox();
await trascina('.presa[data-id=riquadro-1]', -203, 57);
const b = await w.locator('.presa[data-id=riquadro-1]').boundingBox();
assert.equal(b.x - a.x, -203); assert.equal(b.y - a.y, 57); assert.match(await css(), /#riquadro-1 \{\s+left: 127px;/); passo("trascina, il codice segue");
const veroB = await f.locator("#riquadro-1").boundingBox(); assert.deepEqual([veroB.x, veroB.y, veroB.width], [b.x, b.y, b.width]); passo("la presa coincide con la pagina vera");
await trascina(".maniglia", 40, 30); assert.match(await css(), /width: 340px;\s+height: 230px;/); passo("ridimensiona");
await w.keyboard.press("ArrowRight"); await w.keyboard.press("Shift+ArrowDown"); assert.match(await css(), /left: 128px/); passo("frecce");
await w.click("#annulla"); await w.click("#annulla"); await w.click("#annulla"); assert.match(await css(), /width: 300px;\s+height: 200px;/);
await w.click("#ripeti"); assert.match(await css(), /width: 340px/); passo("annulla e ripeti");
// testo
await w.click("#piu-testo"); await w.dblclick('.presa[data-id=testo-1]');
await w.keyboard.type("Ciao <b> & \"tutti\""); await w.keyboard.press("Enter"); await w.keyboard.type("seconda riga");
await w.click("#tavolo", { position: { x: 5, y: 5 } });
assert.match(await html(), /<p id="testo-1">Ciao &lt;b&gt; &amp; &quot;tutti&quot;<br>seconda riga<\/p>/); passo("scrive sulla pagina");
await w.click('.presa[data-id=testo-1]'); await w.selectOption("[name=ruolo]", "h1"); await w.fill("[name=corpo]", "44"); await w.click("button[name=grassetto]");
assert.match(await css(), /font: bold 44px\/1.3/); assert.match(await html(), /<h1 id="testo-1">/);
await w.fill("[name=corpo]", ""); assert.match(await css(), /44px/); await w.click("[name=x]"); assert.equal(await w.inputValue("[name=corpo]"), "44"); passo("proprietà");
await w.fill("[name=testo]", "Commodore 64"); await w.keyboard.press("Backspace"); assert.match(await html(), /Commodore 6</); await w.fill("[name=testo]", "Commodore 64"); passo("Backspace nei campi non elimina l'elemento");
await w.click("[name=x]"); await w.click('.presa[data-id=testo-1]'); await trascina('.presa[data-id=testo-1]', 0, -150);
// immagine
const png = join(dir, "Però! Foto.png");
writeFileSync(png, Buffer.from(await w.evaluate(() => { const c = document.createElement("canvas"); c.width = 800; c.height = 500; const g = c.getContext("2d"); g.fillStyle = "#b9552f"; g.fillRect(0, 0, 800, 500); g.fillStyle = "#f0dca8"; g.fillRect(200, 120, 400, 260); return c.toDataURL().split(",")[1]; }), "base64"));
await w.setInputFiles("#scegli-immagine", png); await w.waitForSelector(".presa[data-id=immagine-1]").catch(async (e) => { console.log(errori, await w.innerText("#nome"), await w.locator("#sopra").innerHTML()); throw e; });
assert.match(await html(), /<img id="immagine-1" src="immagini\/pero-foto.png" alt="Però! Foto">/);
assert.equal(await f.locator("#immagine-1").evaluate((i) => i.naturalWidth), 800);
await trascina(".maniglia", -80, 0); assert.match(await css(), /width: 400px;\s+height: 250px;/); passo("immagine, in proporzione");
await trascina('.presa[data-id=immagine-1]', 190, 60);
await css(); await w.screenshot({ path: join(scatti, "editor.png") });
// salva
await app.evaluate(({ dialog }, sito) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [sito] });  dialog.showSaveDialog = async () => ({ canceled: false, filePath: sito }); globalThis.avvisi = []; dialog.showMessageBox = async (_f, o) => { globalThis.avvisi.push(o.message + " " + o.detail); return { response: o.buttons?.length === 3 ? 2 : 0 }; }; globalThis.risposta = 0; }, sito);
const mostrato = { h: await html(), c: await css() };
await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "sito");
const senza = (s) => s.replace(/\s+/g, " ").trim();
assert.equal(senza(readFileSync(join(sito, "index.html"), "utf8")), senza(mostrato.h)); assert.equal(senza(readFileSync(join(sito, "stile.css"), "utf8")), senza(mostrato.c));
assert.deepEqual(readFileSync(join(sito, "immagini/pero-foto.png")), readFileSync(png)); passo("salva: i file sono il codice mostrato");
// il sito salvato, in una finestra browser vuota, ha le stesse misure
const misure = await app.evaluate(async ({ BrowserWindow }, p) => { const x = new BrowserWindow({ show: false, width: 1300, height: 900 }); await x.loadFile(p);
  const r = await x.webContents.executeJavaScript(`[...document.querySelectorAll("main > *")].map(e => [e.id, e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight, e.naturalWidth ?? 0])`); x.destroy(); return r; }, join(sito, "index.html"));
const inEditor = await f.locator("main > *").evaluateAll((l) => l.map((e) => [e.id, e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight, e.naturalWidth ?? 0]));
assert.deepEqual(misure, inEditor); passo("il sito salvato è identico al disegno");
// nuovo + sovrascrittura rifiutata + riapri
await comando("nuovo"); await w.click("#modello-vuoto"); await w.waitForFunction(() => document.querySelectorAll(".presa").length === 0);
await w.click("#piu-riquadro"); await w.click("#salva"); await w.waitForTimeout(300);
assert.match((await app.evaluate(() => globalThis.avvisi)).join("|"), /ci sono già dei file/); assert.match(readFileSync(join(sito, "index.html"), "utf8"), /Commodore 64/); passo("non sovrascrive senza conferma");
await comando("apri"); await w.waitForFunction(() => document.querySelectorAll(".presa").length === 3);
assert.equal(senza(await css()), senza(mostrato.c)); assert.equal(await f.locator("#immagine-1").evaluate(async (i) => { await i.decode(); return i.naturalWidth; }), 800); passo("riapre uguale");
await w.click('.presa[data-id=immagine-1]'); await w.keyboard.press("Delete"); assert.equal(await w.locator(".presa").count(), 2); passo("elimina");
// progetto malevolo
const j = JSON.parse(readFileSync(join(sito, "progetto.json"), "utf8")); j.pagine[0].elementi[0].colore = "red;} body{display:none"; const m = join(dir, "malo"); mkdirSync(m); writeFileSync(join(m, "progetto.json"), JSON.stringify(j));
await app.evaluate(({ dialog }, m) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [m] }); }, m);
await comando("apri"); await w.waitForTimeout(400); assert.match((await app.evaluate(() => globalThis.avvisi)).at(-1), /Progetto non valido: colore/); passo("rifiuta un progetto manomesso");
assert.deepEqual(errori, []); passo("nessun errore in console");
await app.close();
