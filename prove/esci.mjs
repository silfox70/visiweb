// SPDX-License-Identifier: GPL-3.0-only
// Prova la voce Esci del menù File.
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { avvia, passo } from "./avvia.mjs";
const { app, w } = await avvia();
let chiusa = false; app.on("close", () => { chiusa = true; });
await app.evaluate(({ dialog }) => { globalThis.viste = []; globalThis.risposta = 1; dialog.showMessageBox = async (_f, o) => { globalThis.viste.push(o.message); return { response: globalThis.risposta }; }; });
const esci = async () => { await w.locator("#barra button", { hasText: "File" }).click(); await w.screenshot({ path: `${process.env.SCATTI}/esci.png` }); await w.locator("#menu-file button").last().click(); };
await app.evaluate(({ shell }) => { globalThis.aperte = []; shell.openPath = async (f) => { globalThis.aperte.push(f); return ""; }; });
await w.evaluate(() => document.getElementById("apri-informazioni").click()); await w.waitForSelector("#informazioni[open]"); assert.match(await w.innerText("#info-versione"), /^\d+\.\d+\.\d+$/); assert.equal(await w.innerText("#info-autore"), "Ideato da Silvestro Scuderi, realizzato in collaborazione con Claude."); await app.evaluate(({ shell }) => { shell.openExternal = async (u) => { globalThis.fuori = u; }; }); await w.click("#info-sito"); assert.equal(await app.evaluate(() => globalThis.fuori), "https://www.rc-retrocomputer.it/"); assert.ok(await w.locator("#info-componenti li").count() > 30);
for (const b of await w.locator("[data-licenze]").all()) await b.click(); const aperte = await app.evaluate(() => globalThis.aperte); assert.equal(aperte.length, 5); for (const f of aperte) assert.ok(statSync(f).size > 1000, f); assert.match(readFileSync(aperte[4], "utf8"), /ssh2[^]*Copyright/); await w.screenshot({ path: `${process.env.SCATTI}/informazioni.png` }); await w.click("#informazioni [data-chiudi]"); passo("informazioni, con le licenze dei componenti");
await w.evaluate(() => document.getElementById("piu-testo").click());
await esci(); await w.waitForTimeout(400); assert.equal(chiusa, false); assert.match((await app.evaluate(() => globalThis.viste))[0], /Vuoi salvare le modifiche/); passo("con modifiche chiede, e Annulla resta");
await app.evaluate(() => { globalThis.risposta = 2; }); await esci().catch(() => {}); for (let i = 0; i < 40 && !chiusa; i++) await new Promise((si) => setTimeout(si, 100)); assert.ok(chiusa); passo("Non salvare: esce"); process.exit(0);
