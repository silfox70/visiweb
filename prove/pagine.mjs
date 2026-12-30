// SPDX-License-Identifier: GPL-3.0-only
// Prova più pagine, elementi comuni, link e pulsanti.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { app, w, f, imposta, css, html } = await avvia();
const tasto = (k) => w.keyboard.press(k);
const schede = () => w.locator("#schede button").allInnerTexts();
const sito = join(dir, "Sito"), leggi = (n) => readFileSync(join(sito, n), "utf8");
const salva = async () => { await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Sito"); };

await w.click("#piu-riquadro"); await w.click("text=In tutte le pagine"); assert.equal(await w.locator(".presa.comune").count(), 1);
await w.click("#piu-testo"); await w.click("#piu-pagina"); await w.keyboard.type("Chi siamo"); await tasto("Tab");
assert.deepEqual(await schede(), ["Home", "Chi siamo"]); assert.equal(await w.inputValue("[name=titolo]"), "Chi siamo"); assert.equal(await w.innerText("#vedi-html"), "chi-siamo.html");
assert.equal(await w.locator(".presa").count(), 1); passo("pagina nuova, con l'elemento comune");
await w.click("#piu-testo"); assert.match(await html(), /id="testo-2"/); passo("id diversi tra le pagine");
// link su tutto il testo, verso una pagina
await w.click("button[name=link]"); assert.equal(await w.inputValue("#link-dove"), "pagina:p1"); await w.click("text=Metti il link");
assert.match(await html(), /<p id="testo-2"><a href="index.html">Scrivi qui<\/a><\/p>/); assert.match(await css(), /a \{\s+color: inherit;/); passo("link a una pagina");
// link su parole, dalla scrittura
await w.dblclick(".presa[data-id=testo-2]"); await w.keyboard.type("Vieni a trovarci qui"); await tasto("Shift+Control+ArrowLeft");
await w.click("button[name=link]"); await w.selectOption("#link-dove", ""); await w.fill("#link-indirizzo", "sbagliato"); await w.click("text=Metti il link"); assert.match(await w.innerText("#link-errore"), /Scrivi un indirizzo/);
await w.fill("#link-indirizzo", "www.rai.it/a?b=1&c=2"); await tasto("Enter");
assert.match(await html(), /Vieni a trovarci <a href="https:\/\/www.rai.it\/a\?b=1&amp;c=2"><u>qui<\/u><\/a><\/p>/); passo("link su una parola, indirizzo completato da solo");
await w.dblclick(".presa[data-id=testo-2]"); await tasto("End"); await w.keyboard.type("!"); await tasto("Escape"); assert.match(await html(), /<u>qui!?<\/u><\/a>/); passo("riscrivere conserva il link");
// pulsante e immagine
await w.click("#piu-pulsante"); await w.fill("[name=testo]", "Scrivimi"); await w.click("[data-comando=collega]"); await w.selectOption("#link-dove", ""); await w.fill("#link-indirizzo", "io@esempio.it"); await tasto("Enter");
assert.match(await html(), /<a id="pulsante-1" href="mailto:io@esempio.it">Scrivimi<\/a>/); assert.match(await css(), /#pulsante-1:hover \{\s+background: #075a56;/); passo("pulsante");
const png = join(dir, "f.png"); writeFileSync(png, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
await w.setInputFiles("#scegli-immagine", png); await w.waitForSelector("[data-id=immagine-1]"); await w.fill("[name=larghezza]", "200"); await w.fill("[name=altezza]", "100"); await w.click("[data-comando=collega]"); await w.click("text=Metti il link");
assert.match(await html(), /<a id="immagine-1" href="index.html"><img src="immagini\/f.png" alt="f"><\/a>/); const im = await f.locator("#immagine-1 img").evaluate((i) => [i.offsetWidth, i.offsetHeight, i.naturalWidth]); assert.deepEqual(im, [200, 100, 1]); passo("immagine con link, misure giuste");
await w.screenshot({ path: join(process.env.SCATTI ?? dir, "pagine.png") });
await w.click(".presa.comune", { position: { x: 5, y: 5 } }); await w.click("[data-comando=collega]"); await w.selectOption("#link-dove", "pagina:p2"); await w.click("text=Metti il link"); assert.match(await html(), /<a id="riquadro-1" href="chi-siamo.html" aria-label="Chi siamo"><\/a>/);
// salva, naviga davvero, rinomina
await imposta({ salva: sito }); await salva(); assert.deepEqual(readdirSync(sito).sort(), ["chi-siamo.css", "chi-siamo.html", "immagini", "index.html", "progetto.json", "stile.css"]);
const arriva = await app.evaluate(async ({ BrowserWindow }, p) => { const x = new BrowserWindow({ show: false, width: 1300, height: 900 }); await x.loadFile(p); const via = new Promise((si) => x.webContents.once("did-finish-load", si)); await x.webContents.executeJavaScript("document.querySelector('#immagine-1').click()"); await via; const u = x.webContents.getURL(); const c = await x.webContents.executeJavaScript("getComputedStyle(document.querySelector('#riquadro-1')).width"); x.destroy(); return [u, c]; }, join(sito, "chi-siamo.html"));
assert.match(arriva[0], /index\.html$/); assert.equal(arriva[1], "300px"); passo("nel sito vero il link funziona, e l'elemento comune c'è");
await w.click("#tavolo", { position: { x: 5, y: 5 } }); await w.fill("[name=nome]", "Contatti"); await salva(); assert.ok(!existsSync(join(sito, "chi-siamo.html"))); assert.match(leggi("index.html"), /href="contatti.html" aria-label="Contatti"/); passo("rinominare aggiorna link e file");
// duplica, ordine, elimina, annulla
await w.click("text=Duplica pagina"); assert.equal((await schede()).length, 3); assert.equal(await w.locator(".presa").count(), 4); await w.click("text=Sposta prima"); await w.click("text=Sposta prima"); assert.equal(await w.innerText("#vedi-html"), "index.html"); passo("duplica e porta all'ingresso");
await w.click("#annulla"); await w.click("#annulla"); await w.click("#annulla"); assert.deepEqual(await schede(), ["Home", "Contatti"]);
await w.click("#schede button:has-text('Contatti')"); await w.click("text=Elimina pagina"); assert.deepEqual(await schede(), ["Home"]); assert.match(await html(), /<div id="riquadro-1"><\/div>/);
await w.click("#schede button"); await w.click("#annulla"); assert.deepEqual(await schede(), ["Home", "Contatti"]); assert.match(await html(), /href="contatti.html"/); passo("eliminare toglie i link, e si annulla tutto");
await w.click("#ripeti"); await salva(); assert.ok(!existsSync(join(sito, "contatti.html"))); await imposta({ apri: sito }); await w.click("#apri"); await w.waitForTimeout(400); assert.deepEqual(await schede(), ["Home"]); passo("riapre");
const j = JSON.parse(leggi("progetto.json")); for (const [link, r] of [["javascript:alert(1)", /link/], ["pagina:p9", /pagina che non c/], ['https://x"onclick=', /link/]]) { j.comuni[0].link = link; const m = join(dir, "malo" + link.length); mkdirSync(m); writeFileSync(join(m, "progetto.json"), JSON.stringify(j)); await imposta({ apri: m, visti: [] }); await w.click("#apri"); await w.waitForTimeout(300); assert.match((await app.evaluate(() => d.visti)).at(-1), r); } passo("rifiuta link pericolosi");
// menù a tendina, Home e menù delle pagine
await w.click("#nuovo"); await w.click("#modello-vuoto"); await w.waitForTimeout(400); await w.click("[popovertarget=menu-pagine]"); await w.waitForTimeout(150); await w.screenshot({ path: join(process.env.SCATTI ?? dir, "menu.png") });
await w.hover("[popovertarget=menu-modifica]"); assert.deepEqual(await w.locator(".menu:popover-open").evaluateAll((l) => l.map((x) => x.id)), ["menu-modifica"]); assert.ok(await w.isDisabled("[data-comando=duplica]")); await tasto("ArrowRight"); await tasto("ArrowDown"); await tasto("Enter"); await w.waitForTimeout(100); assert.equal(await w.locator(".menu:popover-open").count(), 0);
await w.click("#piu-riquadro"); await w.click("[popovertarget=menu-modifica]"); assert.ok(await w.isEnabled("[data-comando=duplica]")); await tasto("Escape"); await w.click("[data-comando=duplica]"); await w.click("[data-comando=elimina]"); passo("menù: mouse, tasti, voci spente quando non servono");
while (await w.locator(".presa").count()) { await w.click("#annulla"); }
await w.click("[data-comando=mettiHome]"); assert.match(await w.innerText("#avviso"), /in ogni pagina/); await w.click("[data-comando=mettiMenu]"); await w.click("[data-comando=nuovaPagina]"); await w.keyboard.type("Commodore & C"); await tasto("Tab"); await w.click("[data-comando=nuovaPagina]"); await w.keyboard.type("Privata"); await tasto("Tab"); await w.check("[name=fuoriMenu]");
assert.match(await html(), /<a id="pulsante-1" href="index.html">Home<\/a>\s+<nav id="menu-1" aria-label="Pagine">\s+<a href="index.html">Home<\/a>\s+<a href="commodore-c.html">Commodore &amp; C<\/a>\s+<\/nav>/); passo("Home e menù anche nelle pagine nuove");
await w.click("[data-comando=mettiHome]"); assert.match(await w.innerText("#avviso"), /C'è già/); assert.equal(await w.locator(".presa").count(), 2); await w.click("text=Vai a Home"); assert.match(await html(), /<a href="index.html" aria-current="page">Home/);
await w.click("#apri-controllo"); assert.match(await w.innerText("#elenco-avvisi"), /Nessun link porta a questa pagina[^\n]*\n+Privata/); await w.click("#controllo [data-chiudi]");
await w.click("#tavolo", { position: { x: 5, y: 5 } }); await w.click("#proprieta >> text=Sposta dopo"); await w.click("#piu-riquadro"); for (const [k, v] of [["x", 0], ["y", 0]]) await w.fill(`[name=${k}]`, String(v)); await tasto("Tab"); await w.screenshot({ path: join(process.env.SCATTI ?? dir, "home.png") });
const s2 = join(dir, "Due"); await imposta({ salva: s2 }); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Due").catch(async (e) => { console.log(await w.innerText("#nome"), await w.innerText("#avviso"), await app.evaluate(() => d.visti)); throw e; });
const giro = await app.evaluate(async ({ BrowserWindow }, p) => { const x = new BrowserWindow({ show: false, width: 1300, height: 900 }), dove = []; await x.loadFile(p); for (const s of ["#menu-1 a[href='home.html']", "#pulsante-1"]) { const via = new Promise((si) => x.webContents.once("did-finish-load", si)); await x.webContents.executeJavaScript(`{ const r = document.querySelector("${s}").getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (e.matches("${s}")) e.click(); }`); await via; dove.push(x.webContents.getURL().split("/").pop()); } x.destroy(); return dove; }, join(s2, "privata.html"));
assert.deepEqual(giro, ["home.html", "index.html"]); passo("nel sito vero: il menù naviga, e Home porta all'ingresso anche se cambia pagina");
assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
