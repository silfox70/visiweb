// SPDX-License-Identifier: GPL-3.0-only
// Prova finestre a comparsa e moduli: il sito vero, servito da PHP, con una posta finta. Serve php.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { app, w, f, imposta, css, html } = await avvia();
const tasto = (k) => w.keyboard.press(k), sito = join(dir, "Sito"), scatti = process.env.SCATTI ?? dir;
await w.click("[data-comando=nuovaFinestra]"); await w.keyboard.type("Orari"); await tasto("Tab"); assert.equal(await w.inputValue("[name=larghezza]"), "520"); assert.ok(await w.isChecked("[name=finestra]"));
await w.click("#piu-testo"); await w.fill("[name=x]", "40"); await tasto("Tab"); await w.click("#schede button >> nth=0"); await w.click("#piu-pulsante"); await w.click("[data-comando=collega]"); await w.selectOption("#link-dove", "pagina:p2"); await w.click("text=Metti il link");
assert.match(await html(), /<a id="pulsante-1" href="orari.html" data-finestra="520x360">/); await w.click("[data-comando=mettiMenu]"); assert.doesNotMatch(/<nav[^]*<\/nav>/.exec(await html())[0], /orari/); await w.click("#schede button >> nth=1"); assert.doesNotMatch(await html(), /<nav/); await w.click("#schede button >> nth=0"); passo("finestra disegnata come una pagina, fuori dal menù");
await w.click("#piu-modulo"); await w.fill("[name=destinatario]", "sbagliata"); await tasto("Tab");
await w.fill("[name=destinatario]", "io@esempio.it"); await w.fill("[name=grazie]", "Grazie dell'aiuto!"); await tasto("Tab");
await w.click("text=Campi (3)…"); await w.click("#aggiungi-campo"); await w.fill("#elenco-campi li:nth-child(4) > input", "Che computer hai?"); await w.selectOption("#elenco-campi li:nth-child(4) select", "scelta"); await w.fill("#elenco-campi .voci", "C64, L'Amiga"); await tasto("Tab"); await w.click("#aggiungi-campo"); await w.selectOption("#elenco-campi li:nth-child(5) select", "spunta"); await w.check("#elenco-campi li:nth-child(5) input[type=checkbox]");
await w.screenshot({ path: join(scatti, "campi.png") }); await w.click("#campi [data-chiudi]"); await w.screenshot({ path: join(scatti, "modulo.png") });
const codice = await html(); assert.match(codice, /<select name="campo3"><option value="">Scegli…<\/option><option>C64<\/option><option>L'Amiga<\/option>/); assert.doesNotMatch(codice, /io@esempio/); assert.match(codice, /campo4" value="sì" required/); passo("modulo: campi, scelte, e l'email non si vede nella pagina");
await w.click("#apri-controllo"); assert.match(await w.innerText("#elenco-avvisi"), /spedisce con PHP/); await w.click("#controllo [data-chiudi]");
await imposta({ salva: sito }); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Sito"); assert.ok(existsSync(join(sito, "modulo.php"))); execFileSync("php", ["-l", join(sito, "modulo.php")]);
// posta finta: scrive in un file ciò che dovrebbe spedire
const posta = join(dir, "posta.txt"), finta = join(dir, "sendmail.sh"); writeFileSync(finta, `#!/bin/sh\n[ -e ${dir}/vieta ] && [ $# -gt 0 ] && exit 1\necho "argomenti: $*" > ${posta}\ncat >> ${posta}\n`); chmodSync(finta, 0o755);
const php = spawn("php", ["-d", `sendmail_path=${finta}`, "-S", "127.0.0.1:42080", "-t", sito], { stdio: "ignore" }); process.on("exit", () => php.kill()); await new Promise((si) => setTimeout(si, 700));
const vero = (passi) => app.evaluate(async ({ BrowserWindow }, passi) => {
  const x = new BrowserWindow({ show: true, width: 1100, height: 800, webPreferences: { backgroundThrottling: false } }), esiti = [], guai = [];
  x.webContents.on("console-message", (e) => { if (e.level === "error") guai.push(e.message); });
  await x.loadURL("http://127.0.0.1:42080/");
  for (const s of passi) { await new Promise((si) => setTimeout(si, 200)); while (x.webContents.isLoading()) await new Promise((si) => setTimeout(si, 50)); esiti.push(await x.webContents.executeJavaScript(`(async () => { const q = (s) => document.querySelector(s), dopo = (ms) => new Promise((si) => setTimeout(si, ms)); ${s} })()`, true)); }
  const img = (await x.webContents.capturePage()).toPNG().toString("base64"); x.destroy(); return { esiti, guai, img };
}, passi);
const r = await vero([
  "q('#pulsante-1').click(); await dopo(500); const d = q('dialog'), b = d.getBoundingClientRect(); const r = [d.open, b.width, b.height, d.querySelector('iframe').contentDocument.title, location.pathname]; d.querySelector('button').click(); await dopo(50); return [...r, document.querySelectorAll('dialog').length]",
  "const m = q('#modulo-1'), c = m.elements; c.campo0.value = 'Ada'; c.campo1.value = 'ada@esempio.it'; c.campo2.value = 'Prima riga\\nBcc: x@y.it'; c.campo3.value = \"L'Amiga\"; c.campo4.checked = true; m.requestSubmit(); await dopo(700); return [m.querySelector('[role=status]').textContent, c.campo0.value]",
  "q('#pulsante-1').click(); await dopo(400)",
]);
writeFileSync(join(scatti, "finestra.png"), Buffer.from(r.img, "base64"));
assert.deepEqual(r.esiti[0], [true, 520, 360, "Orari", "/", 0]); passo("la finestra si apre sopra alla pagina e si chiude");
assert.deepEqual(r.esiti[1], ["Grazie dell'aiuto!", ""]); const m = readFileSync(posta, "utf8"); assert.match(m, /^To: io@esempio\.it/m); assert.match(m, /^argomenti: $/m); assert.match(m, /^From: sito@127\.0\.0\.1$|^From: sito@/m); assert.match(m, /^Reply-To: ada@esempio\.it/m); assert.match(m, /Che computer hai\?: L'Amiga/); assert.doesNotMatch(m.split(/\r?\n\r?\n/)[0], /Bcc/); assert.deepEqual(r.guai, []); passo("il modulo spedisce l'email");
const manda = async (o) => { rmSync(posta, { force: true }); const x = await fetch("http://127.0.0.1:42080/modulo.php", { method: "POST", body: new URLSearchParams(o), headers: { Accept: "application/json" } }); return [x.status, await x.json(), existsSync(posta)]; };
const buoni = { modulo: "modulo-1", campo0: "A", campo1: "a@b.it", campo2: "x", campo4: "sì" };
assert.deepEqual((await manda({ ...buoni, campo1: "a@b.it\r\nBcc: tutti@x.it" })).filter((_, i) => i !== 1), [422, false]); assert.deepEqual(await manda({ ...buoni, _gotcha: "x" }), [200, { ok: true }, false]); assert.equal((await manda({ ...buoni, campo0: "" }))[0], 422); assert.equal((await manda({ ...buoni, modulo: "x" }))[0], 400); assert.equal((await manda({ ...buoni, "campo0": "ok" }))[2], true);
assert.equal((await fetch("http://127.0.0.1:42080/modulo.php")).status, 405); passo("rifiuta email truccate, programmi, campi mancanti");
// la casella da cui partono
await w.click("#modulo-1").catch(() => {}); await w.click(".presa[data-id=modulo-1]"); const scrivi = async (t) => { await w.fill("[name=mittente]", t); await tasto("Tab"); await w.click("#salva"); await w.waitForTimeout(500); return readFileSync(join(sito, "modulo.php"), "utf8"); };
for (const no of ["x", "a b@c.it", "a@c.it -X/tmp/x", "-Xlog@c.it", "a@c.it, b@d.it", "a'@c.it", "a@c"]) assert.match(await scrivi(no), /'da' => ''/, no);
assert.match(await scrivi("info@esempio.it"), /'da' => 'info@esempio\.it'/); assert.doesNotMatch(await html(), /info@|io@esempio/); assert.doesNotMatch(readFileSync(join(sito, "sito.js"), "utf8") + readFileSync(join(sito, "index.html"), "utf8"), /info@|io@esempio/); passo("la casella che spedisce si sceglie, quelle storte no, e nella pagina non si vede");
await new Promise((si) => setTimeout(si, 2500)); rmSync(posta, { force: true }); const spedisci = async () => { const x = await fetch("http://127.0.0.1:42080/modulo.php", { method: "POST", body: new URLSearchParams(buoni), headers: { Accept: "application/json" } }); return [x.status, await x.text(), readFileSync(posta, "utf8")]; };
{ const [c, t, m] = await spedisci(); assert.equal(c, 200); assert.doesNotMatch(t, /@/); assert.match(m, /^argomenti: -finfo@esempio\.it$/m); assert.match(m, /^From: info@esempio\.it\r?$/m); assert.match(m, /^Reply-To: a@b\.it/m); }
writeFileSync(join(dir, "vieta"), ""); rmSync(posta); { const [c, , m] = await spedisci(); assert.equal(c, 200); assert.match(m, /^argomenti: $/m); assert.match(m, /^From: info@esempio\.it/m); } rmSync(join(dir, "vieta")); passo("il messaggio parte da quella casella, anche dove la busta non si può scegliere");
// da sola
await w.click("#schede button >> nth=1"); await w.fill("[name=finestraDopo]", "0.2"); await tasto("Tab"); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Sito"); assert.match(readFileSync(join(sito, "index.html"), "utf8"), /<body data-apri="orari.html" data-misure="520x360" data-dopo="0.2">/);
const r2 = await vero(["await dopo(700); return document.querySelectorAll('dialog[open]').length", "setTimeout(() => location.reload(), 20)", "await dopo(900); return document.querySelectorAll('dialog[open]').length"]); assert.deepEqual([r2.esiti[0], r2.esiti[2]], [1, 0]); passo("si apre da sola, una volta per visita");
await imposta({ apri: sito }); await w.click("#apri"); await w.waitForTimeout(400); assert.equal(await html(), readFileSync(join(sito, "index.html"), "utf8")); passo("riapre uguale");
assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
