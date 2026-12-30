// SPDX-License-Identifier: GPL-3.0-only
// Prova il codice scritto a mano: CSS e HTML che tornano nel disegno.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { app, w, f, imposta, css, html } = await avvia();
const tasto = (k) => w.keyboard.press(k), guai = () => w.innerText("#guai");
const comando = (c) => app.evaluate(({ BrowserWindow }, c) => BrowserWindow.getAllWindows()[0].webContents.send("comando", c), c);
const presa = (id) => w.locator(`.presa[data-id=${id}]`).evaluate((p) => [p.offsetLeft, p.offsetTop, p.offsetWidth, p.offsetHeight]);
const stile = (id, k) => f.locator(`#${id}`).evaluate((e, k) => getComputedStyle(e)[k], k);
/** Riscrive tutto il codice, come con un incolla; poi si può restare dentro o uscire. */
const scrivi = async (testo, esci = true) => {
  await w.click("#scritto .cm-content"); await comando("tutto"); await w.waitForTimeout(40);
  await w.evaluate((t) => { const d = new DataTransfer(); d.setData("text/plain", t); document.querySelector("#scritto .cm-content").dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true })); }, testo);
  await w.waitForTimeout(400); if (esci) { await tasto("Control+Enter"); await w.waitForTimeout(80); }
};
const cambia = async (quale, da, a, esci) => { const t = await (quale === "css" ? css : html)(); assert.ok(t.includes(da), `manca ${da} in\n${t}`); await scrivi(t.replace(da, a), esci); };

await w.click("#piu-riquadro"); await w.click("#piu-testo"); await w.fill("[name=testo]", "Ciao mondo"); await tasto("Tab"); await w.click("#piu-pulsante"); await w.click("#tavolo", { position: { x: 5, y: 5 } });
// dal vivo, un carattere alla volta
await css(); await w.click("#scritto .cm-line:has-text('background: #d9e4e3')"); await tasto("End"); for (let i = 0; i < 8; i++) await tasto("Backspace"); await w.keyboard.type("tomato;"); await w.waitForTimeout(400);
assert.equal(await stile("riquadro-1", "backgroundColor"), "rgb(255, 99, 71)"); assert.match(await w.evaluate(() => document.activeElement.className), /cm-content/); await tasto("Control+Enter"); await w.waitForTimeout(80);
assert.match(await css(), /background: #ff6347;/); assert.equal(await guai(), ""); await w.click("#annulla"); assert.match(await css(), /background: #d9e4e3;/); await w.click("#ripeti"); passo("CSS dal vivo: la pagina cambia mentre si scrive, e si annulla in un colpo");
await cambia("css", "#riquadro-1 {\n  left: 330px;", "#riquadro-1 {\n  left: 20px;\n  border: 3px solid red;\n  rotate: 5deg;\n  box-shadow: inset 0 0 9px blue;\n  cursor: help;"); await w.click("[data-id=riquadro-1]");
assert.deepEqual([await w.inputValue("[name=x]"), await w.inputValue("[name=bordo]"), await w.inputValue("[name=rotazione]")], ["20", "3", "5"]); assert.match(await css(), /box-shadow: inset 0 0 9px blue;\n  cursor: help;/); assert.equal(await stile("riquadro-1", "cursor"), "help"); passo("ciò che l'editor conosce va nel pannello, il resto si conserva");
await cambia("css", "  border: 3px solid #ff0000;\n", ""); assert.doesNotMatch(await css(), /border: 3px/); await cambia("css", "  cursor: help;\n", ""); assert.doesNotMatch(await css(), /cursor/); passo("cancellare una riga la spegne");
await cambia("css", "#testo-1 {", "/* il mio */\n#testo-1:hover { color: red }\n@media (max-width: 500px) { #testo-1 { font-size: 12px; } }\n#testo-1 {\n  width: 50%;"); let t = await css(); assert.match(t, /\/\* A mano, solo in questa pagina \*\/\n\/\* il mio \*\/\n#testo-1:hover \{ color: red \}\n\n@media/); assert.equal((await presa("testo-1"))[2], 480);
await cambia("css", "margin: 0 auto;", "margin: 20px auto;"); t = await css(); assert.match(t, /main \{\n  margin: 20px auto;\n\}/); assert.equal((await css()).match(/margin: 20px/g).length, 1); { const v = await f.locator("#pulsante-1").boundingBox(), q = await w.locator(".presa[data-id=pulsante-1]").boundingBox(); assert.ok(Math.abs(v.y - q.y) < 1 && Math.abs(v.x - q.x) < 1, `${v.y} ${q.y}`); } passo("regole libere, @media e regole generali");
{ const b = await w.locator("[data-id=testo-1]").boundingBox(); await w.mouse.move(b.x + 30, b.y + 10); await w.mouse.down(); await w.keyboard.down("Alt"); await w.mouse.move(b.x + 70, b.y + 10, { steps: 4 }); await w.mouse.up(); await w.keyboard.up("Alt"); assert.equal((await presa("testo-1"))[2], 480); assert.doesNotMatch(await css(), /width: 50%/); } passo("il mouse sposta anche ciò che ha misure a mano");
await cambia("css", "height: 48px;", "height: 48px;\n  colr: red;"); assert.match(await guai(), /colr: red/); assert.match(await w.innerText("#scritto"), /colr|main/);
{ const prima = await stile("pulsante-1", "height"); await scrivi((await w.evaluate(() => 1), "body { margin: 0;"), false); assert.match(await guai(), /manca la \}/); assert.equal(await stile("pulsante-1", "height"), prima); assert.equal(await w.locator(".presa").count(), 3); } await comando("annulla"); await w.waitForTimeout(400); await tasto("Control+Enter"); passo("errori: li spiega e la pagina non si rompe");
await w.click("[data-id=riquadro-1]"); await tasto("ArrowRight"); assert.equal(await guai(), ""); assert.doesNotMatch(await css(), /colr/);
// HTML
await cambia("html", ">Ciao mondo</p>", " class=\"grande\" title=\"Un titolo\">Ciao <b>caro</b> <a href=\"https://www.rai.it\">mondo</a><br>a capo</p>"); assert.match(await html(), /<p id="testo-1" class="grande" title="Un titolo">Ciao <strong>caro<\/strong> <a href="https:\/\/www.rai.it">mondo<\/a><br>a capo<\/p>/); assert.equal(await guai(), "");
await cambia("html", "<p id=\"testo-1\"", "<h1 id=\"testo-1\"", false); assert.match(await guai(), /prima va chiuso <h1>/); await comando("annulla"); await w.waitForTimeout(400); await tasto("Control+Enter"); passo("HTML: formato, link, attributi, tag sbagliati");
t = await html(); const riga = /    <div id="riquadro-1"><\/div>\n/.exec(t)[0]; await scrivi(t.replace(riga, "").replace("  </main>", riga + "  </main>")); assert.equal(await w.locator(".presa").count(), 3); assert.match(await css(), /#riquadro-1 \{\n  left: 21px/); assert.match(await html(), /pulsante-1[\s\S]*riquadro-1/); passo("spostare una riga cambia il livello, e l'aspetto resta");
await cambia("html", "  </main>", "    <h2>Nuovo titolo</h2>\n    <table class=\"t\"><tr><td>1</td></tr></table>\n  </main>"); assert.match(await html(), /<h2 id="testo-2">Nuovo titolo<\/h2>\s+<div id="codice-1">\s+<table class="t">/); assert.equal(await w.locator(".presa").count(), 5); passo("elementi nuovi scritti a mano");
await cambia("html", "</head>", "  <!-- statistiche -->\n  <meta name=\"author\" content=\"Io\">\n</head>"); await cambia("html", "<title>La mia pagina</title>", "<title>Museo</title>\n  <meta name=\"description\" content=\"Computer\">"); await w.click("#tavolo", { position: { x: 5, y: 5 } }); assert.deepEqual([await w.inputValue("[name=titolo]"), await w.inputValue("[name=descrizione]")], ["Museo", "Computer"]); assert.match(await html(), /<!-- statistiche -->\n<meta name="author" content="Io">/); passo("titolo, descrizione e testata");
t = await html(); await scrivi(t.replace(/    <h2 id="testo-2".*\n/, "")); assert.equal(await w.locator(".presa").count(), 4); await w.click("#annulla"); assert.equal(await w.locator(".presa").count(), 5); await cambia("html", "href=\"https://www.rai.it\"", "href=\"boh.html\""); assert.match(await guai(), /boh\.html/); await w.click("[data-id=riquadro-1]"); await tasto("ArrowRight");
// immagini nel CSS libero, in tutte le pagine, salvataggio
const png = join(dir, "f.png"); writeFileSync(png, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64")); await w.setInputFiles("#scegli-immagine", png); await w.waitForSelector("[data-id=immagine-1]"); await tasto("Delete");
await scrivi((await css()) + "\n/* A mano, in tutte le pagine */\nbody { background-image: url(immagini/f.png); }\n"); assert.match(await f.locator("body").evaluate((b) => getComputedStyle(b).backgroundImage), /^url\("data:image\/png/); await w.click("#piu-pagina"); assert.match(await css(), /A mano, in tutte le pagine \*\/\nbody \{ background-image/); assert.doesNotMatch(await css(), /il mio/);
const s = join(dir, "Sito"); await imposta({ salva: s }); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Sito"); assert.ok(readFileSync(join(s, "immagini/f.png"))); const prima = readFileSync(join(s, "stile.css"), "utf8"); await imposta({ apri: s }); await w.click("#apri"); await w.waitForTimeout(400); assert.equal(await css(), prima); assert.equal(await html(), readFileSync(join(s, "index.html"), "utf8")); passo("CSS per tutto il sito, immagini, salva e riapre uguale");
await w.click("#allarga"); await w.click("[data-id=riquadro-1]"); await w.screenshot({ path: join(process.env.SCATTI ?? dir, "codice.png") });
// riscrivere lo stesso codice non cambia nulla
await html(); for (const q of ["html", "css"]) { const x = await (q === "html" ? html : css)(); await scrivi(x + " "); assert.equal(await (q === "html" ? html : css)(), x); assert.equal(await w.innerText("#nome"), "Sito"); } passo("codice uguale, progetto uguale");
assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
