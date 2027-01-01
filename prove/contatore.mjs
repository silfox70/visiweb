// SPDX-License-Identifier: GPL-3.0-only
// Prova il contatore di visite: il disegno, il codice, e il conto vero su un server PHP. Serve php.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, codice, dir, errori, passo } from "./avvia.mjs";
const { app, w, f, imposta, css, html } = await avvia();
const sito = join(dir, "Sito"), scatti = process.env.SCATTI ?? dir, tab = () => w.keyboard.press("Tab"), dati = join(sito, "servizio-contatore-dati.php");
await w.click("#piu-contatore"); await w.fill("[name=etichetta]", "Visitatori"); await tab(); await w.fill("[name=partenza]", "1234"); await tab();
assert.equal(await f.locator("#contatore-1").textContent().then((t) => t.replace(/\s+/g, " ")), "Visitatori 001234"); assert.ok(await f.locator("#contatore-1").evaluate((n) => getComputedStyle(n).visibility === "visible")); await w.screenshot({ path: join(scatti, "contatore.png") }); passo("si disegna, con il numero di partenza");
for (const [k, v] of [["partenza", "-5"], ["partenza", "1.5"], ["minimo", "30"]]) { await w.fill(`[name=${k}]`, v); await tab(); await w.waitForTimeout(60); } assert.match(await html(), /data-cifre="6"/); assert.match(await html(), /aria-label="1234"/); passo("i numeri che non vanno bene non entrano");
assert.ok(await w.isVisible("[name=sfondo]")); await w.selectOption("[name=aspetto]", "testo"); assert.equal(await w.isVisible("[name=sfondo]"), false); assert.match(await html(), /class="contatore testo"/); await w.selectOption("[name=aspetto]", "cifre"); passo("a cifre o come numero semplice");
// codice a mano
await w.click("#vedi-html"); const t = await codice(w); await w.evaluate((x) => navigator.clipboard.writeText(x), t.replace("Visitatori", "Visite").replace(/<b role.*<\/b>/, '<b role="img" aria-label="1234" data-cifre="6"><i>5</i><i>0</i><i>0</i></b>')); await w.click(".cm-content"); await w.keyboard.press("Control+a"); await w.keyboard.press("Control+v"); await w.waitForTimeout(900);
await w.keyboard.press("Escape"); await w.click(".presa[data-id=contatore-1]"); assert.equal(await w.inputValue("[name=partenza]"), "500"); assert.equal(await w.inputValue("[name=etichetta]"), "Visite"); passo("la scritta e la partenza si cambiano anche dal codice");
await w.click("#apri-controllo"); assert.match(await w.innerText("#elenco-avvisi"), /Il contatore conta con PHP/); await w.click("#controllo [data-chiudi]");
await imposta({ salva: sito }); const salva = async () => { await w.click("#salva"); await w.waitForTimeout(600); }; await salva(); execFileSync("php", ["-l", join(sito, "servizio-contatore.php")]); assert.ok(!existsSync(dati));
// Una persona vera: il browser guidato dalle prove si dichiara, e non conterebbe.
const umano = join(dir, "umano.js"); writeFileSync(umano, 'Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });');
const vero = (da) => app.evaluate(async ({ BrowserWindow }, [da, umano]) => { const x = new BrowserWindow({ show: true, width: 1100, height: 800, webPreferences: { preload: umano, contextIsolation: false, sandbox: false } }), guai = []; x.webContents.on("console-message", (e) => guai.push(e.message)); await x.loadURL(da); await new Promise((si) => setTimeout(si, 900)); const r = await x.webContents.executeJavaScript(`(() => { const c = document.querySelector(".contatore"); return [c.textContent.replace(/\\s+/g, " "), getComputedStyle(c).visibility, c.querySelector("b").getAttribute("aria-label"), document.cookie]; })()`); const img = (await x.webContents.capturePage()).toPNG().toString("base64"); x.destroy(); return { r, img, guai: guai.filter((g) => !/Electron Security/.test(g)) }; }, [da, umano]);
assert.deepEqual((await vero(`file://${join(sito, "index.html")}`)).r, ["Visite 000500", "visible", "500", ""]); passo("sul proprio computer mostra la partenza e non conta");

// il sito vero
const php = spawn("php", ["-d", "opcache.enable=0", "-S", "127.0.0.1:42095", "-t", sito], { stdio: "ignore", env: { ...process.env, PHP_CLI_SERVER_WORKERS: "8" }, detached: true }); process.on("exit", () => process.platform === "win32" ? php.kill() : process.kill(-php.pid)); await new Promise((si) => setTimeout(si, 800));
const S = "http://127.0.0.1:42095/servizio-contatore.php", CHROME = "Mozilla/5.0 (Macintosh) Chrome/140 Safari/537.36";
const visita = async (ip, ua = CHROME, conta = "1", altro = {}) => { const r = await fetch(S, { method: "POST", headers: { "user-agent": ua, "x-forwarded-for": ip, ...altro }, body: new URLSearchParams({ conta }) }); return r.ok ? (await r.json()).numeri["contatore-1"] : r.status; };
const v = await vero("http://127.0.0.1:42095/"); assert.deepEqual(v.r, ["Visite 000501", "visible", "501", ""]); assert.deepEqual(v.guai, []); writeFileSync(join(scatti, "contatore-vero.png"), Buffer.from(v.img, "base64"));
assert.deepEqual((await vero("http://127.0.0.1:42095/")).r[0], "Visite 000501"); passo("conta la visita, non ogni ricarica, e senza cookie");
assert.equal(await visita("1.2.3.4"), 502); assert.equal(await visita("1.2.3.4"), 502); assert.equal(await visita("5.6.7.8"), 503); assert.equal(await visita("2001:db8:1:2::1"), 504); assert.equal(await visita("2001:db8:1:2::99"), 504);
for (const ua of ["Googlebot/2.1", "Mozilla/5.0 (compatible; bingbot/2.0)", "facebookexternalhit/1.1", "curl/8", "", "Mozilla/5.0 HeadlessChrome/1"]) assert.equal(await visita("9.9.9.9", ua), 504, ua); assert.equal(await visita("9.9.9.8", CHROME, ""), 504); assert.equal(await visita("9.9.9.7", "Mozilla/5.0 (Linux; Android 9; CUBOT P40) Chrome/140"), 505); passo("i robot vedono il numero ma non contano");
assert.equal((await fetch(S)).status, 405); assert.equal(await visita("7.7.7.7", CHROME, "1", { origin: "https://altro.it" }), 403);
await Promise.all(Array.from({ length: 300 }, (_, i) => visita(`20.0.${i >> 8}.${i & 255}`))); assert.equal(await visita("1.2.3.4"), 805); passo("300 visite insieme: non se ne perde nessuna");
const aperto = await fetch("http://127.0.0.1:42095/servizio-contatore-dati.php"); assert.equal(await aperto.text(), ""); const scritto = readFileSync(dati, "latin1"); assert.doesNotMatch(scritto, /1\.2\.3\.4|20\.0|Chrome/); execFileSync("php", ["-l", dati]); passo("da fuori il conto non si legge, e dentro non ci sono indirizzi");
// domani
writeFileSync(dati, scritto.replace(/ \d{4}-\d\d-\d\d /, " 2020-01-01 ")); const sale = scritto.split("\n")[1].split(" ")[2]; assert.equal(await visita("1.2.3.4"), 806); const nuovo = readFileSync(dati, "latin1").split("\n"); assert.notEqual(nuovo[1].split(" ")[2], sale); assert.equal(nuovo[2].length, 16); passo("il giorno dopo riconta, e le tracce di ieri spariscono");
// si ripubblica
await w.fill("[name=partenza]", "1000"); await tab(); await salva(); assert.ok(existsSync(dati)); assert.equal(await visita("1.2.3.4"), 1306); passo("salvando di nuovo il sito il conto resta, e la partenza si può cambiare");
writeFileSync(dati, "rovinato"); assert.equal(await visita("1.2.3.4"), 500); assert.equal(readFileSync(dati, "utf8"), "rovinato"); assert.equal((await vero("http://127.0.0.1:42095/")).r[1], "hidden"); rmSync(dati); assert.equal(await visita("1.2.3.4"), 1001); passo("se il file è rovinato non riparte da zero da solo, e il contatore resta nascosto");
await imposta({ apri: sito }); const ora = await html(); await w.click("#apri"); await w.waitForTimeout(500); assert.equal(await html(), ora); await w.click(".presa[data-id=contatore-1]"); await w.keyboard.press("Delete"); await salva(); assert.ok(!readdirSync(sito).includes("servizio-contatore.php")); assert.ok(existsSync(dati)); passo("riapre uguale; tolto il contatore sparisce il programma, non il conto");
assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
