// SPDX-License-Identifier: GPL-3.0-only
// Prova la pubblicazione contro server veri, sullo stesso computer. Serve: pip install pyftpdlib asyncssh pyopenssl
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const base = join(dir, "server"), P = { sftp: 42022, ftps: 42021, ftp: 42020, ssh: 42023 };
(await import("node:fs")).mkdirSync(base);
const casa = join(dir, "casa"), chiavi = join(casa, ".ssh"); mkdirSync(chiavi, { recursive: true });
const crea = (nome, tipo, frase) => execFileSync("ssh-keygen", ["-q", "-t", tipo, "-N", frase, "-C", "", "-f", join(chiavi, nome)]);
crea("id_ed25519", "ed25519", ""); crea("id_rsa", "rsa", "una frase"); crea("estranea", "ed25519", ""); writeFileSync(join(chiavi, "known_hosts"), "x");
writeFileSync(join(base, "autorizzate"), readFileSync(join(chiavi, "id_ed25519.pub"), "utf8") + readFileSync(join(chiavi, "id_rsa.pub"), "utf8"));
const srv = spawn(process.platform === "win32" ? "python" : "python3", ["prove/server.py", base, P.sftp, P.ftps, P.ftp, P.ssh], { stdio: ["ignore", "pipe", "ignore"], detached: true }); process.on("exit", () => process.platform === "win32" ? srv.kill() : process.kill(-srv.pid));
await new Promise((si) => srv.stdout.once("data", si));
const { app, w, imposta, visti } = await avvia({ HOME: casa });
await app.evaluate(({ dialog }) => { d.risposte = []; dialog.showMessageBox = async (_f, o) => { d.visti.push(`${o.message} ${o.detail}`); return { response: d.risposte.length ? d.risposte.shift() : 0 }; }; });
const stato = async (r) => { await w.waitForFunction((s) => new RegExp(s).test(document.getElementById("pubblica-stato").textContent) && !document.getElementById("pubblica-vai").disabled, r.source, { timeout: 12000 }).catch(async (e) => { throw new Error(`Atteso ${r}, letto: ${await w.innerText("#pubblica-stato")} | ${(await visti()).at(-1)}`); }); return w.innerText("#pubblica-stato"); };
const accessi = () => (existsSync(join(base, "accessi")) ? statSync(join(base, "accessi")).size : 0);
await w.click("#piu-testo"); await w.click("#piu-pagina"); await w.keyboard.type("Due"); await w.click("#piu-testo");
await imposta({ salva: join(dir, "Sito") }); await w.click("#apri-pubblica");
for (const [k, v] of Object.entries({ server: "127.0.0.1", porta: String(P.sftp), utente: "io", password: "segreta" })) await w.fill(`#pubblica [name=${k}]`, v);
await w.click("#pubblica-prova"); await stato(/non è stato confermato/); assert.equal(accessi(), 0); assert.match((await visti()).at(-1), /prima volta.*SHA256:/s); passo("SFTP: server sconosciuto, la password non parte");
symlinkSync("public_html", join(base, "sftp/www"));
await imposta({ risposte: [1] }); await w.click("#pubblica-prova"); await stato(/Collegamento riuscito/); assert.equal(await w.locator("#pubblica-cartelle button:text-is('www')").count(), 1); await w.screenshot({ path: join(process.env.SCATTI ?? dir, "pubblica.png") });
await w.click("#pubblica-cartelle button:text-is('public_html')"); await stato(/ci sono 0 file/); assert.equal(await w.inputValue("#pubblica [name=cartella]"), "public_html"); passo("prova il collegamento e sceglie la cartella");
await w.fill("#pubblica [name=password]", "sbagliata"); await w.click("#pubblica-vai"); await stato(/non accetta questo nome utente/); passo("password sbagliata: lo dice");
await w.fill("#pubblica [name=password]", "segreta"); await w.fill("#pubblica [name=cartella]", "non-esiste"); await w.click("#pubblica-vai"); await stato(/cartella non c'è/); assert.deepEqual(readdirSync(join(base, "sftp")), ["public_html", "www"]); passo("cartella inesistente: non la crea");
await w.fill("#pubblica [name=cartella]", "/public_html/");
for (const tipo of ["sftp", "ssh", "ftps", "ftp"]) {
  const su = join(base, tipo, "public_html");
  writeFileSync(join(su, "index.html"), "sito di prima"); writeFileSync(join(su, "altro.html"), "non toccare");
  await w.selectOption("#pubblica [name=protocollo]", tipo); await w.fill("#pubblica [name=porta]", String(P[tipo])); await w.fill("#pubblica [name=cartella]", tipo === "ssh" ? "public_html" : "/public_html/"); await imposta({ visti: [], risposte: [] });
  if (tipo === "ssh") { await w.click("#pubblica-vai"); await stato(/non è stato confermato/); await imposta({ visti: [], risposte: [1, 0] }); }
  if (tipo === "ftps") { await w.click("#pubblica-vai"); await stato(/non è stato confermato/); assert.match((await visti()).at(-1), /certificato.*non è verificabile/s); await imposta({ visti: [], risposte: [1, 0] }); }
  await w.click("#pubblica-vai"); await stato(/Non ho mandato nulla/); assert.equal(readFileSync(join(su, "index.html"), "utf8"), "sito di prima"); assert.match((await visti()).at(-1), /non messi da questo progetto index\.html/);
  await imposta({ risposte: [1] }); await w.click("#pubblica-vai"); const s = await stato(/Inviato: 4 file/); const copie = /sono in (.+)\.$/.exec(s)[1]; assert.equal(readFileSync(join(copie, "index.html"), "utf8"), "sito di prima");
  assert.deepEqual(readdirSync(su).sort(), ["altro.html", "due.css", "due.html", "index.html", "stile.css"]); for (const x of ["index.html", "due.css"]) assert.deepEqual(readFileSync(join(su, x)), readFileSync(join(dir, "Sito", x)));
  await w.click("#pubblica-vai"); await stato(/già aggiornato/); passo(`${tipo}: chiede, copia il vecchio, pubblica, e poi non rimanda nulla`);
  (await import("node:fs")).rmSync(copie, { recursive: true });
}
// chiavi SSH, su un server che parla solo a comandi e saluta con un messaggio
const scrivi = async (o) => { for (const [k, v] of Object.entries(o)) await (["protocollo", "accesso"].includes(k) ? w.selectOption(`#pubblica [name=${k}]`, v) : w.fill(`#pubblica [name=${k}]`, String(v))); };
await imposta({ visti: [], risposte: [] }); const primaChiavi = accessi();
await scrivi({ protocollo: "sftp", porta: P.ssh }); await w.click("#pubblica-prova"); await stato(/non offre SFTP: in "Collegamento" scegli SSH/); passo("senza SFTP: suggerisce SSH");
await scrivi({ protocollo: "ssh", porta: P.ssh, accesso: "chiave", password: "", cartella: "public_html" }); assert.equal(await w.inputValue("#pubblica [name=chiave]"), join(chiavi, "id_ed25519")); assert.equal(await w.innerText("#pubblica-segreto"), "Frase della chiave, se ce l'ha");
await w.screenshot({ path: join(process.env.SCATTI ?? dir, "chiave.png") }); const a0 = accessi(); await w.click("#pubblica-prova"); await stato(/Collegamento riuscito.*index\.html/); assert.equal(accessi(), a0); passo("chiave trovata da sola: entra senza password");
await scrivi({ chiave: join(chiavi, "id_rsa") }); await w.click("#pubblica-prova"); await stato(/protetta da una frase/); await scrivi({ password: "altra" }); await w.click("#pubblica-prova"); await stato(/frase della chiave non è giusta/); await scrivi({ password: "una frase" }); await w.click("#pubblica-prova"); await stato(/riuscito/); passo("chiave con frase");
await scrivi({ password: "", chiave: "~/.ssh/id_ed25519.pub" }); await w.click("#pubblica-prova"); await stato(/parte pubblica/); await scrivi({ chiave: "~/.ssh/known_hosts" }); await w.click("#pubblica-prova"); await stato(/non è una chiave SSH/); await scrivi({ chiave: "~/.ssh/estranea" }); await w.click("#pubblica-prova"); await stato(/non accetta questa chiave/); passo("chiavi sbagliate: dice che cosa non va");
await imposta({ apri: join(chiavi, "id_ed25519") }); await w.click("#pubblica-scegli-chiave"); await w.waitForFunction((x) => document.querySelector("#pubblica [name=chiave]").value === x, join(chiavi, "id_ed25519"));
await scrivi({ protocollo: "sftp", porta: P.sftp, cartella: "/public_html" }); await w.click("#pubblica-vai"); await stato(/già aggiornato/); passo("la chiave vale anche per SFTP");
mkdirSync(join(base, "ssh/strana '$(x)")); writeFileSync(join(base, "ssh/strana '$(x)/spazio e à.txt"), "x"); await scrivi({ protocollo: "ssh", porta: P.ssh, cartella: "strana '$(x)" }); await w.click("#pubblica-prova"); await stato(/ci sono 1 file/); await w.click("#pubblica-vai"); await stato(/Inviato: 4/); assert.deepEqual(readFileSync(join(base, "ssh/strana '$(x)/index.html")), readFileSync(join(dir, "Sito/index.html"))); passo("nomi con spazi e simboli non diventano comandi");
await scrivi({ protocollo: "ftp", porta: P.ftp, password: "segreta", cartella: "/public_html" }); await w.click("#pubblica-vai"); await stato(/già aggiornato/);
const su = join(base, "ftp/public_html"); await w.click("#pubblica [data-chiudi]"); await w.click("#tavolo", { position: { x: 5, y: 5 } });
await w.fill("[name=nome]", "Tre"); await w.click("#apri-pubblica"); await w.fill("#pubblica [name=password]", "segreta"); assert.equal(await w.inputValue("#pubblica [name=protocollo]"), "ftp"); await imposta({ visti: [], risposte: [1] });
await w.click("#pubblica-vai"); await stato(/2 file mandati\. Tolti 2/); assert.deepEqual(readdirSync(su).sort(), ["altro.html", "index.html", "stile.css", "tre.css", "tre.html"]); assert.match((await visti()).at(-1), /due\.css/); passo("pagina rinominata: manda il nuovo, toglie il vecchio se lo chiedi, lascia stare il resto");
await w.check("#pubblica [name=ricorda]"); await w.click("#pubblica-vai"); await stato(/portachiavi|già aggiornato/);
assert.ok(!readFileSync(join(dir, "dati/pubblicazione.json"), "utf8").includes("segreta")); assert.ok(!readFileSync(join(dir, "Sito/progetto.json"), "utf8").includes("127.0.0.1")); passo("la password non finisce mai in chiaro, né i dati nel progetto");
await w.fill("#pubblica [name=porta]", "42999"); await w.click("#pubblica-vai"); await stato(/non risponde su questa porta/); passo("server spento: lo dice");
assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
