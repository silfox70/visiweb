// SPDX-License-Identifier: GPL-3.0-only
// Prova la vita di un progetto: salva con nome, recenti, modifiche non salvate, chiusura.
import { conMenu } from "./avvia.mjs";
import { _electron } from "playwright-core";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync, renameSync, chmodSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = mkdtempSync(join(tmpdir(), "progetto-"));
const passo = (t) => console.log("ok", t);
const errori = [];
async function avvia() {
  const app = await _electron.launch({ args: [`--user-data-dir=${join(dir, "dati")}`, ...(process.getuid?.() === 0 ? ["--no-sandbox"] : []), "."] });
  const w = await app.firstWindow(); conMenu(w); w.setDefaultTimeout(4000); w.on("pageerror", (e) => errori.push(e.message));
  await w.waitForSelector("#proprieta h2");
  await app.evaluate(({ dialog }) => {
    globalThis.d = { salva: null, risposta: 0, visti: [] };
    dialog.showSaveDialog = async () => ({ canceled: !d.salva, filePath: d.salva ?? "" });
    dialog.showOpenDialog = async () => ({ canceled: true, filePaths: [] });
    dialog.showMessageBox = async (_f, o) => { d.visti.push(`${o.message} ${o.detail}`); return { response: d.risposta }; };
  });
  return { app, w, imposta: (x) => app.evaluate((_e, x) => Object.assign(globalThis.d, x), x), visti: () => app.evaluate(() => globalThis.d.visti) };
}
const nome = (w, n) => w.waitForFunction((n) => document.getElementById("nome").textContent === n, n);
const chiuso = (app) => new Promise((si, no) => { app.once("close", () => si(true)); setTimeout(() => no(new Error("non si è chiuso")), 5000); });
const chiudi = (app) => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
const [SALVA, ANNULLA, PERDI] = [0, 1, 2];

let { app, w, imposta, visti } = await avvia();
assert.equal(await w.isVisible("#recenti"), false);
await w.click("#piu-riquadro"); await w.click("#salva"); await nome(w, "Senza nome (da salvare)"); passo("rinunciare a salvare non cambia nulla");
await imposta({ salva: join(dir, "Museo") }); await w.click("#salva"); await nome(w, "Museo"); assert.ok(existsSync(join(dir, "Museo/index.html"))); passo("salva crea la cartella col nome scelto");
await w.click("#piu-testo"); await imposta({ salva: null }); await w.click("#salva"); await nome(w, "Museo"); assert.match(readFileSync(join(dir, "Museo/index.html"), "utf8"), /testo-1/); passo("salva di nuovo, senza chiedere");
await w.click("#piu-testo"); await imposta({ salva: join(dir, "Museo due") }); await w.click("#salvaCome"); await nome(w, "Museo due");
assert.doesNotMatch(readFileSync(join(dir, "Museo/index.html"), "utf8"), /testo-2/); passo("salva con nome lascia intatto l'originale");
await w.click("#piu-riquadro"); await imposta({ risposta: ANNULLA }); await w.click("#nuovo"); await w.click("#modello-vuoto"); await w.waitForTimeout(200); await nome(w, "Museo due (da salvare)"); passo("nuovo: annulla resta sul progetto");
await imposta({ risposta: SALVA }); await w.click("#nuovo"); await w.click("#modello-vuoto"); await nome(w, "Senza nome"); assert.match(readFileSync(join(dir, "Museo due/index.html"), "utf8"), /riquadro-2/); passo("nuovo: salva e poi pagina vuota");
assert.deepEqual(await w.locator("#recenti button").evaluateAll((l) => l.map((b) => b.firstChild.textContent)), ["Museo due", "Museo"]);
await w.screenshot({ path: join(process.env.SCATTI ?? dir, "recenti.png") });
await w.click("#piu-testo"); await imposta({ risposta: ANNULLA }); await chiudi(app); await w.waitForTimeout(300); await nome(w, "Senza nome (da salvare)"); passo("chiudi: annulla tiene aperto");
await imposta({ risposta: SALVA, salva: null }); await chiudi(app); await w.waitForTimeout(300); await nome(w, "Senza nome (da salvare)"); passo("chiudi: se si rinuncia a salvare non si perde nulla");
await imposta({ salva: join(dir, "Terzo") }); let fine = chiuso(app); await chiudi(app); await fine; assert.ok(existsSync(join(dir, "Terzo/progetto.json"))); passo("chiudi: salva e chiude");

renameSync(join(dir, "Museo"), join(dir, "Spostato"));
({ app, w, imposta, visti } = await avvia());
await w.waitForSelector("#recenti button"); assert.equal(await w.locator("#recenti button").count(), 3); passo("i recenti restano dopo il riavvio");
await w.click("#recenti button:has-text('Museo'):not(:has-text('due'))"); await w.waitForFunction(() => document.querySelectorAll("#recenti button").length === 2);
assert.match((await visti()).at(-1), /non c'è più/); passo("un recente sparito viene spiegato e tolto");
const voci = await app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.find((i) => i.label === "File").submenu.items.find((i) => i.label === "Apri recenti").submenu.items.map((i) => i.label));
assert.deepEqual(voci.slice(0, 2), ["Terzo", "Museo due"]);
await app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.find((i) => i.label === "File").submenu.items.find((i) => i.label === "Apri recenti").submenu.items[1].click());
await nome(w, "Museo due"); assert.equal(await w.locator(".presa").count(), 4); passo("apre dal menu Apri recenti");
await w.click("#piu-testo"); await imposta({ risposta: PERDI }); fine = chiuso(app); await chiudi(app); await fine; assert.doesNotMatch(readFileSync(join(dir, "Museo due/index.html"), "utf8"), /testo-3/); passo("chiudi: non salvare");
assert.deepEqual(errori, []); passo("nessun errore");
process.exit(0);
