// SPDX-License-Identifier: GPL-3.0-only
// Prova colori del sito, stili di testo, font e parallasse.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { app, w } = await avvia(), scatti = process.env.SCATTI ?? dir, f = w.frameLocator("iframe#pagina");
const metti = (s, v) => w.locator(s).evaluate((c, v) => { c.value = v; c.dispatchEvent(new Event("input", { bubbles: true })); c.dispatchEvent(new Event("change", { bubbles: true })); }, v);
const stile = (id, p) => f.locator(`#${id}`).evaluate((e, p) => getComputedStyle(e)[p], p), chiudi = () => w.click("#stili [data-chiudi]");
const scegli = async (id) => { await f.locator(`#${id}`).click({ force: true }); await w.waitForTimeout(80); };

// Un colore del sito.
await w.click("#piu-riquadro"); await metti("#proprieta [name=colore]", "#cc2211"); await w.click("#proprieta .tavolozza[data-di=colore]"); await w.click("#tavolozza-piu"); assert.match(await w.getAttribute("#proprieta .tavolozza[data-di=colore]", "title"), /Rosso/);
await w.keyboard.press("Escape"); await w.click("#piu-pulsante"); await w.click("#proprieta .tavolozza[data-di=sfondo]"); await w.screenshot({ path: join(scatti, "tavolozza.png") }); await w.click("#tavolozza-colori button"); assert.equal(await stile("pulsante-1", "backgroundColor"), "rgb(204, 34, 17)");
await w.click("#apri-stili"); await metti("#stili-colori input[type=color]", "#1144cc"); assert.equal(await stile("pulsante-1", "backgroundColor"), "rgb(17, 68, 204)"); assert.equal(await stile("riquadro-1", "backgroundColor"), "rgb(17, 68, 204)"); await chiudi(); passo("un colore cambia dappertutto");
await w.click("#annulla"); assert.equal(await stile("riquadro-1", "backgroundColor"), "rgb(204, 34, 17)"); await w.click("#ripeti");
await metti("#proprieta [name=sfondo]", "#00aa00"); assert.equal(await w.getAttribute("#proprieta .tavolozza[data-di=sfondo]", "aria-pressed"), "false"); await w.click("#apri-stili"); await metti("#stili-colori input[type=color]", "#333333"); assert.equal(await stile("pulsante-1", "backgroundColor"), "rgb(0, 170, 0)"); await chiudi(); passo("chi è cambiato a mano si stacca");

// Uno stile di testo.
await w.keyboard.press("Escape"); await w.click("#piu-testo"); await w.keyboard.press("Escape"); await scegli("testo-1"); await metti("#proprieta [name=corpo]", "40"); await w.selectOption("#proprieta [name=stile]", "+"); assert.equal(await w.inputValue("#proprieta [name=stile]"), "s1"); assert.equal(await w.isVisible("[name=stileAggiorna]"), false);
await w.click("#piu-testo"); await w.keyboard.press("Escape"); await scegli("testo-2"); await w.selectOption("#proprieta [name=stile]", "s1"); assert.equal(await stile("testo-2", "fontSize"), "40px");
await metti("#proprieta [name=corpo]", "50"); assert.ok(await w.isVisible("[name=stileAggiorna]")); assert.equal(await stile("testo-1", "fontSize"), "40px"); await w.click("[name=stileTorna]"); assert.equal(await stile("testo-2", "fontSize"), "40px");
await metti("#proprieta [name=corpo]", "50"); await w.click("[name=stileAggiorna]"); assert.equal(await stile("testo-1", "fontSize"), "50px"); assert.equal(await w.isVisible("[name=stileAggiorna]"), false); passo("stile: applica, torna, aggiorna tutti");
await metti("#proprieta [name=interlinea]", "2"); await w.click("#apri-stili"); await w.click("#stili-testi summary"); await w.locator("#stili-testi input[type=number]").first().fill("30"); await w.keyboard.press("Tab"); assert.equal(await stile("testo-1", "fontSize"), "30px"); assert.equal(await stile("testo-2", "fontSize"), "30px"); assert.equal(await stile("testo-2", "lineHeight"), "60px"); passo("la modifica fatta a mano resta, il resto segue lo stile");
await w.selectOption("#stili-font select", "Georgia"); assert.match(await stile("testo-1", "fontFamily"), /Georgia/); await chiudi(); passo("font cambiato in tutto il sito");

// Un modello nasce con i suoi colori: il rosso del museo cambia dappertutto.
await app.evaluate(() => { d.risposta = 2; }); await w.click("#nuovo"); await w.click('#elenco-modelli [value="1-museo"]'); await w.waitForTimeout(600);
await w.click("#apri-stili"); assert.ok(await w.locator("#stili-testi details").count() > 4); await metti('#stili-colori input[aria-label="Colore Rosso"]', "#1a5fb4"); await w.click("#stili-testi summary >> nth=1"); await w.waitForTimeout(300); await w.screenshot({ path: join(scatti, "stili.png") });
assert.equal(await f.locator(".pulsante, a").evaluateAll((l) => l.filter((e) => getComputedStyle(e).backgroundColor === "rgb(26, 95, 180)").length > 0), true); await w.click("#stili-raccogli"); await chiudi(); passo("modello: un colore cambia tutto il sito");

// Parallasse.
await w.click("#nuovo"); await w.click("#modello-vuoto"); await w.waitForTimeout(300); await w.click("#piu-fascia"); await w.click("#apri-sfondo"); await w.click("#sfondo [data-genere=immagine]");
{ const [c] = await Promise.all([w.waitForEvent("filechooser"), w.click("#sfondo-scegli")]); await c.setFiles("modelli/immagini/foto-valle.jpg"); await w.waitForSelector("#sfondo-foto:not([hidden])"); } await w.selectOption("#sfondo [name=moto]", "45"); await w.click("#sfondo .forte");
await w.keyboard.press("Escape"); await w.click("#piu-riquadro"); await w.click("#proprieta summary >> text=Movimento"); await w.selectOption("#proprieta [name=parallasse]", "40"); await metti("#proprieta [name=y]", "900"); await w.keyboard.press("Escape"); await metti("#proprieta [name=altezza]", "3000");
const sito = join(dir, "Moto"); await app.evaluate((_e, s) => { d.salva = s; }, sito); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Moto"); assert.equal(JSON.parse(readFileSync(join(sito, "progetto.json"), "utf8")).pagine[0].elementi[0].immagine.parallasse, 45);
const r = await app.evaluate(async ({ BrowserWindow }, p) => {
  const x = new BrowserWindow({ show: false, width: 1000, height: 800, useContentSize: true }); await x.loadFile(p); const fai = (c) => x.webContents.executeJavaScript(c), a = () => fai(`(() => { const f = document.querySelector(".fascia").getBoundingClientRect(), b = getComputedStyle(document.querySelector(".fascia"), "::before"); return { p: document.querySelector(".fascia").style.getPropertyValue("--p"), t: document.querySelector("#riquadro-1").getBoundingClientRect().top + scrollY, alta: parseFloat(b.height), sopra: parseFloat(b.top), f: f.height, dove: scrollY }; })()`);
  const uno = await a(); await fai("scrollTo(0, 350); new Promise((s) => setTimeout(s, 200))"); const due = await a(); await fai("scrollTo(0, 600); new Promise((s) => setTimeout(s, 200))"); const tre = await a(); x.destroy(); return [uno, due, tre]; }, join(sito, "index.html"));
assert.equal(parseFloat(r[0].p), 0); assert.equal(parseFloat(r[1].p), 157.5); assert.equal(r[2].t, 900); assert.ok(r[0].t < 700, JSON.stringify(r)); assert.ok(-r[0].sopra >= 157.5 && r[0].alta > r[0].f + 300, JSON.stringify(r[0])); passo("parallasse: al posto giusto in mezzo allo schermo, e lo sfondo non resta scoperto");
assert.deepEqual(errori, []); process.exit(0);
