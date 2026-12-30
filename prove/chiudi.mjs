// SPDX-License-Identifier: GPL-3.0-only
// Prova che cosa resta sul server quando una pagina diventa riservata, e quando il servizio si spegne. Serve: pip install pyftpdlib asyncssh pyopenssl
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const base = join(dir, "server"), P = { sftp: 43022, ftps: 43021, ftp: 43020, ssh: 43023 }; mkdirSync(base); execFileSync("ssh-keygen", ["-q", "-t", "ed25519", "-N", "", "-f", join(dir, "k")]); writeFileSync(join(base, "autorizzate"), readFileSync(join(dir, "k.pub")));
const srv = spawn(process.platform === "win32" ? "python" : "python3", ["prove/server.py", base, P.sftp, P.ftps, P.ftp, P.ssh], { stdio: ["ignore", "pipe", "ignore"], detached: true }); process.on("exit", () => process.platform === "win32" ? srv.kill() : process.kill(-srv.pid)); await new Promise((si) => srv.stdout.once("data", si));
const { app, w, imposta, visti } = await avvia({ HOME: dir });
await app.evaluate(({ dialog }) => { d.risposte = []; dialog.showMessageBox = async (_f, o) => { d.visti.push(`${o.message} ${o.detail}`); return { response: d.risposte.length ? d.risposte.shift() : 0 }; }; });
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"), tasto = (k) => w.keyboard.press(k);
const stato = async (r) => { await w.waitForFunction((s) => new RegExp(s).test(document.getElementById("pubblica-stato").textContent) && !document.getElementById("pubblica-vai").disabled, r.source, { timeout: 12000 }).catch(async () => { throw new Error(`Atteso ${r}, letto: ${await w.innerText("#pubblica-stato")} | ${(await visti()).at(-1)}`); }); return w.innerText("#pubblica-stato"); };
const manda = async (r, risposte = []) => { await imposta({ visti: [], risposte }); await w.click("#apri-pubblica"); await w.fill("#pubblica [name=password]", "segreta"); await w.click("#pubblica-vai"); const s = await stato(r); await w.click("#pubblica [data-chiudi]"); return s; };
const pagina = async (n) => { await w.click("#schede button >> nth=0"); await w.click(`#schede button >> nth=${n}`); };
await imposta({ salva: join(dir, "Sito") }); await w.click("#piu-testo");
await w.click("#piu-pagina"); await w.keyboard.type("Privata"); await tasto("Tab"); const [c] = await Promise.all([w.waitForEvent("filechooser"), w.click("#piu-immagine")]); await c.setFiles({ name: "segreta.png", mimeType: "image/png", buffer: png }); await w.waitForTimeout(300);
await w.click("#apri-pubblica"); for (const [k, v] of Object.entries({ server: "127.0.0.1", utente: "io", cartella: "public_html" })) await w.fill(`#pubblica [name=${k}]`, v);
for (const tipo of ["sftp", "ftp"]) {
  const su = join(base, tipo, "public_html"), c = (x = "") => readdirSync(join(su, x)).sort();
  if (!(await w.isVisible("#pubblica"))) await w.click("#apri-pubblica");
  await w.selectOption("#pubblica [name=protocollo]", tipo); await w.fill("#pubblica [name=porta]", String(P[tipo])); await w.fill("#pubblica [name=password]", "segreta"); await imposta({ visti: [], risposte: [1] }); await w.click("#pubblica-vai"); await stato(/Inviato/); await w.click("#pubblica [data-chiudi]");
  assert.deepEqual(c(), ["immagini", "index.html", "privata.css", "privata.html", "stile.css"]);
  // diventa riservata
  await pagina(1); await w.click("[name=riservata]"); if (await w.isVisible("#riservata")) { await w.fill("#riservata [name=utente]", "io"); await w.fill("#riservata [name=password]", "lunghissima1"); await w.click("#riservata .forte"); await w.waitForSelector("#riservata", { state: "hidden" }); } await w.waitForTimeout(150); assert.ok(await w.isChecked("#proprieta [name=riservata]"));
  await manda(/Tolti 3/); assert.deepEqual(await visti(), []); const chiusa = c().find((x) => x.startsWith("riservata-")); assert.deepEqual(c(), ["immagini", "index.html", "privata.php", chiusa, "servizio-riservata.php", "stile.css"].sort()); assert.deepEqual(c("immagini"), []); assert.deepEqual(c(chiusa), [".htaccess", "immagini.segreta.png", "index.html", "privata.css", "privata.html"]);
  passo(`${tipo}: la copia pubblica di una pagina diventata riservata sparisce senza chiedere`);
  // file di altri con quel nome, e file della persona
  writeFileSync(join(su, "privata.html"), "di Sitely"); mkdirSync(join(su, chiusa, "dati/file"), { recursive: true }); writeFileSync(join(su, chiusa, "dati/file/x.dati"), "mio"); assert.match(await manda(/Attenzione/), /ancora privata\.html, che non ho messo io/); assert.ok(existsSync(join(su, "privata.html"))); passo(`${tipo}: avvisa se ne resta una messa da altri`);
  // si spegne: il programma se ne va, i file caricati e la loro guardia restano
  await pagina(1); await w.click("[name=riservata]"); await w.click("#apri-riservata"); await w.uncheck("#riservata [name=attiva]"); await w.click("#riservata .forte"); await w.waitForSelector("#riservata", { state: "hidden" });
  await manda(/Tolti/, [1, 0]); assert.ok(!existsSync(join(su, "servizio-riservata.php"))); assert.ok(existsSync(join(su, chiusa, ".htaccess")) && existsSync(join(su, chiusa, "dati/file/x.dati"))); assert.ok(!(await visti()).some((x) => /htaccess|\/dati/.test(x))); passo(`${tipo}: da spento toglie il programma, e lascia chiusi i file caricati`);
}
assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
