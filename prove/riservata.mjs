// SPDX-License-Identifier: GPL-3.0-only
// Prova i file da scaricare e l'area riservata: si attiva, si disegna, si salva, e poi il sito vero servito da PHP. Serve php.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { app, w, imposta, css, html } = await avvia();
const tasto = (k) => w.keyboard.press(k), sito = join(dir, "Sito"), scatti = process.env.SCATTI ?? dir;
const scegli = async (premi, file) => { const [c] = await Promise.all([w.waitForEvent("filechooser"), premi()]); await c.setFiles(file); await w.waitForTimeout(250); };
const pdf = Buffer.from("%PDF-1.4\nprova\n%%EOF"), png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const F = (name, buffer, mimeType = "application/octet-stream") => ({ name, buffer, mimeType });

// file da scaricare
await scegli(() => w.click("#piu-file"), F("Manuale ZX81.pdf", pdf));
assert.match(await html(), /<a id="pulsante-1" href="media\/manuale-zx81\.pdf" download>Scarica il PDF<\/a>/); assert.equal(await w.inputValue("[name=alClic]"), "scarica"); passo("un PDF con il suo pulsante");
await w.check("[name=nuovaScheda]"); assert.match(await html(), /href="media\/manuale-zx81\.pdf" target="_blank" rel="noopener">/); await w.uncheck("[name=nuovaScheda]"); passo("si apre nel browser invece di scaricarsi");
await w.click("#piu-riquadro"); await w.selectOption("[name=alClic]", "scarica"); await w.selectOption("[name=clicFile]", "manuale-zx81.pdf"); assert.match(await html(), /<a id="riquadro-1" href="media\/manuale-zx81\.pdf" download aria-label="manuale-zx81\.pdf">/);
await scegli(() => w.click("text=Scegli un file dal computer…"), F("foto.zip", Buffer.from("PK"))); assert.match(await html(), /riquadro-1" href="media\/foto\.zip"/); passo("si sceglie tra quelli del progetto, o dal computer");
await w.click("#piu-testo"); await w.click("[data-comando=collega]"); await w.selectOption("#link-dove", "file:manuale-zx81.pdf"); await w.click("#link .forte"); assert.match(await html(), /<p id="testo-1"><a href="media\/manuale-zx81\.pdf" download>/);
await w.click("[data-comando=collega]"); assert.equal(await w.inputValue("#link-dove"), "file:manuale-zx81.pdf"); await w.click("#link [data-chiudi]"); passo("anche dalla finestra dei link");
await scegli(() => w.click("#piu-immagine"), F("pubblica.png", png, "image/png"));

// il servizio è spento finché non si attiva
await w.click("#schede button >> nth=0"); await w.click("#foglio", { position: { x: 5, y: 700 } }).catch(() => {}); await tasto("Escape");
await imposta({ salva: sito }); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Sito");
assert.deepEqual(readdirSync(sito).filter((x) => /php|riservata/.test(x)), []); assert.deepEqual(readdirSync(join(sito, "media")).sort(), ["foto.zip", "manuale-zx81.pdf"]); passo("da spento non lascia nessun file PHP");
await w.click("#piu-pagina"); await w.keyboard.type("Privata"); await tasto("Tab");
await w.click("[name=riservata]"); assert.ok(await w.isVisible("#riservata")); assert.equal(await w.isChecked("#proprieta [name=riservata]"), false);
await w.fill("#riservata [name=utente]", "silv'estro"); await w.fill("#riservata [name=password]", "corta"); await w.click("#riservata .forte"); await w.waitForFunction(() => /10 caratteri/.test(document.getElementById("riservata-errore").textContent)); 
const PASS = "Lunga e però sicura 1981"; await w.check("#riservata [name=mostra]"); await w.fill("#riservata [name=password]", PASS); await w.screenshot({ path: join(scatti, "attiva-riservata.png") }); await w.click("#riservata .forte"); await w.waitForSelector("#riservata", { state: "hidden" }); await w.waitForTimeout(100);
assert.ok(await w.isChecked("#proprieta [name=riservata]")); assert.equal(await w.innerText("#vedi-html"), "privata.php"); passo("si attiva una volta sola, con una password lunga");
assert.match(await html(), /<meta name="robots" content="noindex">/);
await scegli(() => w.click("#piu-immagine"), F("segreta.png", Buffer.concat([png, Buffer.from("x")]), "image/png")); await scegli(() => w.click("#piu-file"), F("Contratto.pdf", Buffer.concat([pdf, Buffer.from("segreto")])));
await w.click("#schede button >> nth=0"); await w.click("#piu-riservata"); assert.equal(await w.inputValue("[name=titolo]"), "Accesso Area Riservata"); await w.focus("[name=titolo]"); await tasto("Tab"); await w.fill("[name=x]", "440"); await tasto("Tab"); await w.fill("[name=y]", "60"); await tasto("Tab");
await w.screenshot({ path: join(scatti, "riquadro-riservata.png") }); assert.match(await html(), /<section id="riservata-1" class="riservata" data-servizio="servizio-riservata\.php">/); passo("il riquadro si mette nella pagina");
// codice a mano: il titolo cambia, il resto resta
await w.click("#vedi-html"); await w.click(".cm-content"); const prima = await html(); assert.ok(prima.includes("Accesso Area Riservata"));
// non si spegne finché serve
await w.click("#apri-riservata"); await w.uncheck("#riservata [name=attiva]"); await w.click("#riservata .forte"); assert.match(await w.innerText("#riservata-errore"), /la usa la pagina "Privata", un riquadro/); await w.click("#riservata [data-chiudi]"); passo("non si spegne finché qualcosa la usa");
await w.click("#apri-controllo"); assert.doesNotMatch(await w.innerText("#elenco-avvisi"), /area riservata è spenta/i); await w.click("#controllo [data-chiudi]");
await w.click("#salva"); await w.waitForTimeout(500);
const chiusa = readdirSync(sito).find((x) => /^riservata-[0-9a-f]{32}$/.test(x)); assert.ok(chiusa);
assert.deepEqual(readdirSync(join(sito, chiusa)).sort(), [".htaccess", "immagini.segreta.png", "index.html", "media.contratto.pdf", "privata.css", "privata.html"]);
assert.ok(existsSync(join(sito, "privata.php")) && !existsSync(join(sito, "privata.html")) && !existsSync(join(sito, "privata.css")));
assert.deepEqual(readdirSync(join(sito, "immagini")), ["pubblica.png"]); assert.ok(!readdirSync(join(sito, "media")).includes("contratto.pdf"));
const tutto = readdirSync(sito, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => readFileSync(join(x.parentPath, x.name), "latin1")).join(""); assert.ok(!tutto.includes("sicura 1981"));
for (const x of ["servizio-riservata.php", "privata.php"]) execFileSync("php", ["-l", join(sito, x)]); passo("salva le pagine riservate fuori da quelle pubbliche, e la password da nessuna parte");
const ora = await html(); await imposta({ apri: sito }); await w.click("#apri"); await w.waitForTimeout(500); assert.equal(await html(), ora); await w.click("#schede button >> nth=1"); assert.ok(await w.isChecked("#proprieta [name=riservata]"));
assert.ok(await w.evaluate(() => [...document.getElementById("pagina").contentDocument.images].every((i) => i.naturalWidth === 1))); passo("riapre uguale, immagini riservate comprese");

// Il sito vero
const php = spawn("php", ["-d", "post_max_size=200K", "-S", "127.0.0.1:42090", "-t", sito], { stdio: "ignore", env: { ...process.env, PHP_CLI_SERVER_WORKERS: "4" }, detached: true }); process.on("exit", () => process.platform === "win32" ? php.kill() : process.kill(-php.pid)); await new Promise((si) => setTimeout(si, 800));
const giu = join(dir, "giu.bin");
const vero = (passi, da = "") => app.evaluate(async ({ BrowserWindow }, [passi, da, giu]) => {
  const x = new BrowserWindow({ show: true, width: 1100, height: 800, webPreferences: { backgroundThrottling: false } }), esiti = [], guai = [], scatti = [];
  x.webContents.session.removeAllListeners("will-download"); x.webContents.session.on("will-download", (_e, i) => { i.setSavePath(giu + (/php$/.test(i.getFilename()) ? '1' : '')); globalThis.sceso = new Promise((si) => i.once("done", (_x, s) => si([i.getFilename(), s]))); });
  x.webContents.on("console-message", (e) => { if (e.level === "error") guai.push(e.message); });
  await x.loadURL(`http://127.0.0.1:42090/${da}`).catch(() => {});
  for (const s of passi) {
    await new Promise((si) => setTimeout(si, 300)); while (x.webContents.isLoading()) await new Promise((si) => setTimeout(si, 50));
    if (s === "SCATTO") { scatti.push((await x.webContents.capturePage()).toPNG().toString("base64")); continue; }
    if (s === "SCESO") { esiti.push(await Promise.race([globalThis.sceso, new Promise((si) => setTimeout(() => si("niente"), 5000))])); continue; }
    esiti.push(await x.webContents.executeJavaScript(`(async () => { const q = (s) => document.querySelector(s), dopo = (ms) => new Promise((si) => setTimeout(si, ms)); window.confirm = () => true; const attesa = async (f) => { for (let i = 0; i < 150 && !f(); i++) await dopo(100); return Boolean(f()); }; ${s} })()`));
  }
  x.destroy(); return { esiti, guai, scatti };
}, [passi, da, giu]);
const entra = `await attesa(() => !q('.riservata fieldset').disabled); q('[name=utente]').value = "silv'estro"; q('[name=password]').value = ${JSON.stringify(PASS)}; q('.riservata form').requestSubmit(); await attesa(() => q('.riservata .comandi'));`;
const grande = 700_001;
const r = await vero([
  "await attesa(() => !q('.riservata fieldset').disabled); q('[name=utente]').value = 'io'; q('[name=password]').value = 'sbagliata!!'; q('.riservata form').requestSubmit(); await attesa(() => q('.riservata [role=status]').textContent); return q('.riservata [role=status]').textContent",
  `${entra} return [q('.riservata ul').textContent, q('.riservata small').textContent]`,
  `const f = new File([new Uint8Array(${grande}).map((_, i) => i * 7)], 'Perché <no>.php'), t = new DataTransfer(); t.items.add(f); t.items.add(new File([], 'vuoto.txt')); const i = q('.riservata input[type=file]'); i.files = t.files; i.dispatchEvent(new Event('change')); await attesa(() => /sul server\\.$/.test(q('.riservata [role=status]').textContent)); return [q('.riservata [role=status]').textContent, [...document.querySelectorAll('.riservata li a')].map((a) => a.textContent).sort()]`,
  "SCATTO",
  "[...document.querySelectorAll('.riservata li a')].find((a) => /Perch/.test(a.textContent)).click()", "SCESO",
  "[...document.querySelectorAll('.riservata li')].find((l) => /vuoto/.test(l.textContent)).querySelector('button').click(); await attesa(() => /eliminato/.test(q('.riservata [role=status]').textContent)); return document.querySelectorAll('.riservata li').length",
  "setTimeout(() => { location.href = 'privata.php'; }, 20)",
  "await attesa(() => document.images[0]?.complete); return [document.title, document.images[0].naturalWidth, getComputedStyle(q('main')).position, q('a[download]').getAttribute('href')]",
  "q('a[download]').click()", "SCESO",
  "setTimeout(() => { location.href = './'; }, 20)",
  "await attesa(() => q('.riservata .comandi')); q('.riservata .testa button').click(); await attesa(() => /uscito/.test(q('.riservata [role=status]').textContent)); return q('.riservata form') !== null",
  "setTimeout(() => { location.href = 'privata.php'; }, 20)", "return [document.title, document.images.length]", "SCATTO",
]);
r.scatti.forEach((s, i) => writeFileSync(join(scatti, `riservata-vera-${i}.png`), Buffer.from(s, "base64")));
const e = r.esiti; assert.equal(e[0], "Nome utente o password sbagliati."); assert.match(e[1][0], /Ancora nessun file/); assert.match(e[1][1], /^0 byte di 1,00 GB$/); passo("si entra solo con la password giusta");
assert.deepEqual(e[2], ["2 file sono sul server.", ["Perché -no-.php", "vuoto.txt"]]); assert.deepEqual(e[4], ["Perché -no-.php", "completed"]);
{ const b = readFileSync(giu + '1'); assert.equal(b.length, grande); assert.ok(b.every((x, i) => x === (i * 7) % 256)); } passo("carica a pezzi un file più grande del limite del server, e lo riscarica");
assert.equal(e[5], 1); passo("elimina");
assert.equal(e[7][1], 1); assert.equal(e[7][2], "relative"); assert.match(e[7][3], /^servizio-riservata\.php\?f=media\.contratto\.pdf$/); assert.deepEqual(e[9], ["contratto.pdf", "completed"]); assert.match(readFileSync(giu, "latin1"), /segreto$/); passo("la pagina riservata si vede con le sue immagini e i suoi file");
assert.equal(e[11], true); assert.deepEqual(e[13], ["Area riservata", 0]); passo("dopo essere usciti chiede di nuovo la password");
assert.ok(r.guai.every((g) => /40[13]|413|Failed to load/.test(g)), r.guai.join("\n"));
// l'anteprima sul computer non ha PHP
await imposta({}); assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
