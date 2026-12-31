// SPDX-License-Identifier: GPL-3.0-only
// Prova la cartella che c'era già sul server, vista dall'area riservata: si sfoglia, si scarica, non se ne esce e non si cambia nulla. Serve php.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, statSync, symlinkSync, truncateSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { app, w, imposta } = await avvia();
const web = join(dir, "web"), sito = join(web, "RC"), arch = join(web, "ARCHIVIO"), scatti = process.env.SCATTI ?? dir, PASS = "Lunga e sicura 1981";
mkdirSync(join(arch, "Giochi/C64"), { recursive: true }); mkdirSync(join(arch, "vuota")); mkdirSync(join(web, "ARCHIVIO-altro"));
writeFileSync(join(web, "segreto.txt"), "fuori"); writeFileSync(join(web, "ARCHIVIO-altro/x.txt"), "fuori");
writeFileSync(join(arch, ".htaccess"), "nascosto"); writeFileSync(join(arch, "Giochi/C64/Più bello & \"raro\" #1.d64"), "gioco"); writeFileSync(join(arch, "script.php"), "<?php echo 'eseguito';");
writeFileSync(Buffer.concat([Buffer.from(join(arch, "Giochi/")), Buffer.from("citt\xe0.txt", "latin1")]), "latino");
symlinkSync(join(web, "segreto.txt"), join(arch, "scappa.txt")); symlinkSync(web, join(arch, "scappa")); symlinkSync(join(arch, "Giochi"), join(arch, "dentro"));
const GRANDE = 5_000_000_000; writeFileSync(join(arch, "disco.img"), "inizio"); truncateSync(join(arch, "disco.img"), GRANDE);
mkdirSync(join(arch, "tanti")); for (let i = 0; i < 700; i++) writeFileSync(join(arch, `tanti/f${i}.txt`), "");
const foto = () => execFileSync("find", [arch, "-printf", "%p %s %T@\n"], { encoding: "latin1" }), prima = foto();

// nell'editor
await w.click("#piu-riservata"); await w.fill("#riservata [name=utente]", "io"); await w.fill("#riservata [name=password]", PASS);
for (const no of ["/", "../x", "/a/../../b", "/.ssh", "https://www.esempio.it/"]) { await w.fill("#riservata [name=cartella]", no); await w.click("#riservata .forte"); assert.match(await w.innerText("#riservata-errore"), /cartella sul server/, no); }
await w.fill("#riservata [name=cartella]", "/www.esempio.it/ARCHIVIO"); await w.screenshot({ path: join(scatti, "cartella-finestra.png") }); await w.click("#riservata .forte"); await w.waitForSelector("#riservata", { state: "hidden" });
await w.click("#apri-riservata"); assert.equal(await w.inputValue("#riservata [name=cartella]"), "/ARCHIVIO"); await w.click("#riservata [data-chiudi]"); passo("la cartella si sceglie nella finestra, e i percorsi strani no");
await imposta({ salva: sito }); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "RC"); execFileSync("php", ["-l", join(sito, "servizio-riservata.php")]);
await imposta({ apri: sito }); await w.click("#apri"); await w.waitForTimeout(500); await w.click("#apri-riservata"); assert.equal(await w.inputValue("#riservata [name=cartella]"), "/ARCHIVIO"); await w.click("#riservata [data-chiudi]"); passo("resta nel progetto");

// sul sito vero, con poca memoria e poco tempo come da un hosting
const php = spawn("php", ["-d", "memory_limit=24M", "-d", "opcache.enable=0", "-d", "max_execution_time=2", "-S", "127.0.0.1:42093", "-t", web], { stdio: "ignore", env: { ...process.env, PHP_CLI_SERVER_WORKERS: "4" }, detached: true });
process.on("exit", () => process.platform === "win32" ? php.kill() : process.kill(-php.pid)); await new Promise((si) => setTimeout(si, 800));
const S = "http://127.0.0.1:42093/RC/servizio-riservata.php", b64 = (x) => Buffer.from(x, "latin1").toString("base64url");
for (const q of [`?fai=cartella&dove=`, `?prendi=${b64("disco.img")}`, `?prendi=${b64("script.php")}`]) assert.equal((await fetch(S + q)).status, 401); passo("senza password non si vede e non si scarica nulla");
const e = await fetch(S + "?fai=entra", { method: "POST", body: new URLSearchParams({ utente: "io", password: PASS }) }), biscotto = e.headers.getSetCookie().at(-1).split(";")[0]; assert.equal((await e.json()).sfoglia, "ARCHIVIO");
const vai = (q, h = {}) => fetch(S + q, { headers: { cookie: biscotto, ...h } }), apri = async (p) => (await vai(`?fai=cartella&dove=${b64(p)}`)).json();
const cima = await apri(""); assert.deepEqual(cima.voci.map((v) => v.nome), ["dentro", "Giochi", "tanti", "vuota", "disco.img", "script.php"]); assert.equal(cima.voci[4].grandezza, GRANDE); passo("sfoglia: prima le cartelle, niente file nascosti né collegamenti che portano fuori");
const giochi = await apri("Giochi"); assert.deepEqual(giochi.voci.map((v) => v.nome), ["C64", "città.txt"]); assert.deepEqual(giochi.percorso.map((p) => p.nome), ["ARCHIVIO", "Giochi"]); assert.equal(await (await vai(`?prendi=${giochi.voci[1].id}`)).text(), "latino"); passo("anche i nomi scritti alla vecchia maniera");
for (const p of ["..", "../segreto.txt", "../ARCHIVIO-altro/x.txt", "Giochi/../../segreto.txt", "/../segreto.txt", "..\\segreto.txt", "scappa.txt", "scappa", "scappa/segreto.txt", "scappa/RC", ".htaccess", "Giochi/.", "Giochi\0/../..", join(web, "segreto.txt"), "\xff\xfe"]) for (const q of ["?prendi=", "?fai=cartella&dove="]) assert.equal((await vai(q + b64(p))).status, 404, q + p);
for (const q of ["?prendi=", "?prendi=../segreto.txt", "?prendi=%2e%2e", "?prendi[]=x"]) assert.notEqual((await vai(q)).status, 200, q); passo("dalla cartella non si esce in nessun modo");
const testa = await vai(`?prendi=${b64("script.php")}`); assert.match(await testa.text(), /^<\?php/); assert.match(testa.headers.get("content-disposition"), /^attachment/); passo("un file PHP si scarica, non si esegue");
for (const fai of ["elimina", "inizio", "pezzo"]) await fetch(S + `?fai=${fai}&id=${b64("disco.img")}&da=0`, { method: "POST", headers: { cookie: biscotto, "x-gettone": (await (await vai("?fai=stato")).json()).gettone }, body: new URLSearchParams({ id: b64("disco.img"), nome: "../ARCHIVIO/x", grandezza: "0" }) }); assert.equal(foto(), prima); assert.equal(statSync(join(arch, "disco.img")).size, GRANDE); passo("non si cancella e non si cambia nulla");

const g = await vai(`?prendi=${b64("disco.img")}`); assert.equal(g.headers.get("content-length"), String(GRANDE)); let letti = 0; for await (const p of g.body) letti += p.length; assert.equal(letti, GRANDE); passo("scarica un file da 5 GB con 24 MB di memoria e 2 secondi di tempo");
const segno = g.headers.get("etag"), pezzo = (h) => vai(`?prendi=${b64("disco.img")}`, h), dopo = await pezzo({ range: `bytes=${GRANDE - 10}-`, "if-range": segno }); assert.equal(dopo.status, 206); assert.equal(dopo.headers.get("content-range"), `bytes ${GRANDE - 10}-${GRANDE - 1}/${GRANDE}`); assert.equal((await dopo.arrayBuffer()).byteLength, 10);
const altro = await pezzo({ range: "bytes=5-", "if-range": "\"vecchio\"" }); assert.equal(altro.status, 200); await altro.body.cancel(); passo("un download interrotto riprende, ma solo se il file è ancora lo stesso");

// nella pagina
const r = await app.evaluate(async ({ BrowserWindow }, [PASS, giu]) => {
  const x = new BrowserWindow({ show: true, width: 1100, height: 700 }), foto = [], guai = []; x.webContents.on("console-message", (e) => { if (e.level === "error") guai.push(e.message); });
  const sceso = new Promise((si) => x.webContents.session.once("will-download", (_e, i) => { i.setSavePath(giu); i.once("done", (_x, s) => si([i.getFilename(), s])); }));
  await x.loadURL("http://127.0.0.1:42093/RC/");
  const fai = (s) => x.webContents.executeJavaScript(`(async () => { const q = (s) => document.querySelector(s), tutti = (s) => [...document.querySelectorAll(s)], attesa = async (f) => { for (let i = 0; i < 80 && !f(); i++) await new Promise((si) => setTimeout(si, 100)); if (!f()) throw new Error("non arriva: " + f); }, premi = (t) => tutti(".riservata button").find((b) => b.textContent === t).click(), esito = () => q(".riservata [role=status]").textContent; ${s} })()`);
  const scatta = async () => foto.push((await x.webContents.capturePage()).toPNG().toString("base64")), o = {};
  await fai(`await attesa(() => !q(".riservata fieldset").disabled); q("[name=utente]").value = "io"; q("[name=password]").value = ${JSON.stringify(PASS)}; q(".riservata form").requestSubmit(); await attesa(() => q(".riservata .viste"));`); await scatta();
  o.cima = await fai(`premi("ARCHIVIO"); await attesa(() => /file$/.test(esito())); return [esito(), tutti(".riservata li").length, !!q(".riservata .comandi"), tutti(".riservata li button").filter((b) => b.textContent === "Elimina").length]`); await scatta();
  o.tanti = await fai(`premi("tanti /"); await attesa(() => /700 file/.test(esito())); const a = tutti(".riservata li").length; premi("Mostra altri (400)"); premi("Mostra altri (100)"); return [a, tutti(".riservata li").length, q(".strada").textContent]`);
  o.gioco = await fai(`premi("ARCHIVIO"); await attesa(() => /4 cartelle/.test(esito())); premi("Giochi /"); await attesa(() => /^1 cartella/.test(esito())); premi("C64 /"); await attesa(() => /^0 cartelle, 1 file/.test(esito())); q(".riservata li a").click(); return q(".strada").textContent`);
  o.sceso = await sceso; await scatta();
  o.torna = await fai(`premi("File caricati"); await attesa(() => q(".riservata .comandi")); return q(".riservata ul").textContent`);
  x.destroy(); return { o, foto, guai };
}, [PASS, join(dir, "giu")]);
r.foto.forEach((s, i) => writeFileSync(join(scatti, `cartella-${i}.png`), Buffer.from(s, "base64")));
assert.deepEqual(r.o.cima, ["4 cartelle, 2 file", 6, false, 0]); assert.deepEqual(r.o.tanti, [300, 700, "ARCHIVIO/tanti"]); assert.equal(r.o.gioco, "ARCHIVIO/Giochi/C64"); assert.equal(r.o.sceso[1], "completed"); assert.equal(readFileSync(join(dir, "giu"), "utf8"), "gioco"); assert.match(r.o.torna, /^-ARCHIVIO-x0 byte/); assert.deepEqual(r.guai, []); passo("nella pagina si passa da una vista all'altra, si sfoglia e si scarica");

// senza cartella tutto resta come prima, e una sbagliata lo dice
await w.click("#apri-riservata"); await w.fill("#riservata [name=cartella]", "/NON_ESISTE"); await w.click("#riservata .forte"); await w.waitForSelector("#riservata", { state: "hidden" }); await w.click("#salva"); await w.waitForTimeout(500);
const x = await vai("?fai=cartella&dove="); assert.equal(x.status, 500); assert.match((await x.json()).errore, /\/NON_ESISTE sul server: controlla che il nome/); passo("se la cartella non c'è lo dice, e chi era entrato resta dentro");
await w.click("#apri-riservata"); await w.fill("#riservata [name=cartella]", ""); await w.click("#riservata .forte"); await w.waitForSelector("#riservata", { state: "hidden" }); await w.click("#salva"); await w.waitForTimeout(500);
assert.equal((await vai("?fai=cartella&dove=")).status, 404); assert.equal((await (await vai("?fai=stato")).json()).sfoglia, ""); passo("tolta la cartella, non si sfoglia più");
assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
