// SPDX-License-Identifier: GPL-3.0-only
// Prova la finestra "Nuovo" e apre, controlla, salva e riapre ogni modello.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { avvia, passo } from "./avvia.mjs";
const { app, w } = await avvia(), dir = mkdtempSync(join(tmpdir(), "modelli-")), errori = [], scatti = process.env.SCATTI ?? dir;
w.on("pageerror", (e) => errori.push(e.message));
await app.evaluate(({ dialog }) => {
  globalThis.d = { salva: "", viste: [] };
  dialog.showSaveDialog = async () => ({ canceled: false, filePath: d.salva });
  dialog.showMessageBox = async (_f, o) => { d.viste.push(o.message); return { response: 1 }; };
});
const nome = (n) => w.waitForFunction((n) => document.getElementById("nome").textContent === n, n);
await w.click("#da-modello"); await w.waitForSelector("#modelli[open]");
assert.equal(await w.locator("#elenco-modelli button").count(), 8); assert.equal(await w.evaluate(() => document.activeElement.id), "modello-vuoto");
await w.waitForFunction(() => [...document.querySelectorAll("#elenco-modelli img")].every((i) => i.naturalWidth === 640)); await w.screenshot({ path: join(scatti, "nuovo-chiaro.png") });
await w.click("#modelli [data-chiudi]"); await nome("Senza nome"); await w.click("#da-modello"); await w.keyboard.press("Escape"); await nome("Senza nome"); passo("la finestra Nuovo si apre dalla pagina vuota e si può rinunciare");
await w.click("#nuovo"); assert.equal(await w.locator("#elenco-modelli button").count(), 8); await w.click("#modello-vuoto"); await w.waitForSelector("#modelli", { state: "hidden" }); assert.ok(await w.isVisible("#vuoto")); passo("pagina vuota");

for (const id of readdirSync("dist/modelli").sort()) {
  await w.click("#nuovo"); await w.click(`#elenco-modelli [value="${id}"]`); await w.waitForSelector("#modelli", { state: "hidden" });
  const s = JSON.parse(readFileSync(`dist/modelli/${id}/progetto.json`, "utf8"));
  await nome("Senza nome"); await w.waitForTimeout(500);
  await w.screenshot({ path: join(scatti, `modello-${id}.png`) });
  await w.evaluate(() => document.getElementById("apri-controllo").click()); await w.waitForSelector("#controllo[open]");
  // Resta da scrivere solo ciò che sa la persona: l'indirizzo del sito e a chi mandare i messaggi.
  const moduli = s.pagine.flatMap((p) => p.elementi).filter((e) => e.tipo === "modulo").length, detto = await w.innerText("#controllo");
  assert.match(detto, new RegExp(`${moduli} cose da sistemare, 1 consigli`), `${id}: ${detto}`); if (moduli) assert.match(detto, /non sa dove mandare/);
  await w.click("#controllo [data-chiudi]");
  const dove = join(dir, id); await app.evaluate((_e, x) => { d.salva = x; }, dove); await w.click("#salva"); await nome(id);
  const r = JSON.parse(readFileSync(join(dove, "progetto.json"), "utf8")); assert.deepEqual(r, s, "salvato uguale"); assert.ok(existsSync(join(dove, "index.html")));
  for (const f of readdirSync(`dist/modelli/${id}/immagini`)) assert.ok(existsSync(join(dove, "immagini", f)), f);
  passo(`${id}: aperto, salvato, uguale`);
}
assert.ok(existsSync(join(dir, "6-libro/media/estratto.pdf")));
await w.click("#piu-testo"); await w.click("#nuovo"); await w.click('#elenco-modelli [value="1-museo"]'); await w.waitForTimeout(300); assert.match((await app.evaluate(() => d.viste))[0], /salvare/); await nome("7-blog (da salvare)"); passo("con modifiche chiede prima di aprire un modello");
assert.deepEqual(errori, []); process.exit(0);
