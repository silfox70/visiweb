// SPDX-License-Identifier: GPL-3.0-only
// Prova selezione multipla, gruppi, allineamento, livelli, appunti, rotazione, zoom, dati del sito e controllo.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { app, w, f, imposta, css, html } = await avvia();
const scatti = process.env.SCATTI ?? dir, tasto = (k) => w.keyboard.press(k);
const comando = (c) => app.evaluate(({ Menu }, c) => { const cerca = (m) => { for (const v of m.items) { if (v.label === c) return v; const x = v.submenu && cerca(v.submenu); if (x) return x; } }; const v = cerca(Menu.getApplicationMenu()); if (!v) throw new Error("manca " + c); v.click(); }, c);
const presa = (id) => w.locator(`.presa[data-id=${id}]`), scelte = () => w.locator(".presa.scelta").evaluateAll((l) => l.map((x) => x.dataset.id).sort());
const pos = async (id) => { const t = await css(), m = new RegExp(`#${id} \\{\\s+left: (-?\\d+)px;\\s+top: (-?\\d+)px;\\s+width: (\\d+)px;\\s+height: (\\d+)px`).exec(t); return m.slice(1).map(Number); };
const trascina = async (da, a, tasti) => { if (tasti) await w.keyboard.down(tasti); await w.mouse.move(...da); await w.mouse.down(); await w.mouse.move(a[0], a[1], { steps: 6 }); await w.mouse.up(); if (tasti) await w.keyboard.up(tasti); };
const vuoto = () => w.click("#tavolo", { position: { x: 5, y: 5 } });
const nuovo = async (x, y, l, h) => { await w.click("#piu-riquadro"); for (const [n, v] of Object.entries({ x, y, larghezza: l, altezza: h })) await w.fill(`[name=${n}]`, String(v)); await tasto("Tab"); };
await nuovo(100, 100, 100, 60); await nuovo(260, 170, 80, 40); await nuovo(500, 130, 120, 80);
const r = await presa("riquadro-1").boundingBox(), ox = r.x - 100, oy = r.y - 100;

await vuoto(); await trascina([ox + 60, oy + 60], [ox + 380, oy + 260]); assert.deepEqual(await scelte(), ["riquadro-1", "riquadro-2"]); passo("rettangolo di selezione");
await presa("riquadro-3").click({ modifiers: ["Shift"] }); assert.equal((await scelte()).length, 3); await w.click("#proprieta button >> text=In alto"); assert.deepEqual([(await pos("riquadro-1"))[1], (await pos("riquadro-2"))[1], (await pos("riquadro-3"))[1]], [100, 100, 100]);
await w.click("#proprieta button >> text=In orizzontale"); assert.equal((await pos("riquadro-2"))[0], 310); passo("allinea e distribuisce");
await trascina([ox + 150, oy + 130], [ox + 190, oy + 330], "Alt"); assert.deepEqual([await pos("riquadro-1"), await pos("riquadro-2"), await pos("riquadro-3")].map((p) => p.slice(0, 2)), [[140, 300], [350, 300], [540, 300]]); await tasto("ArrowRight"); assert.equal((await pos("riquadro-3"))[0], 541); passo("si spostano insieme");
await w.click("#annulla"); await w.click("#annulla"); assert.equal((await pos("riquadro-1"))[1], 100);
await vuoto(); await presa("riquadro-1").click(); await presa("riquadro-2").click({ modifiers: ["Shift"] }); await comando("Raggruppa"); await vuoto(); await presa("riquadro-1").click(); assert.deepEqual(await scelte(), ["riquadro-1", "riquadro-2"]); assert.match(await w.innerText("#proprieta h2"), /2 elementi, un gruppo/);
await w.screenshot({ path: join(scatti, "gruppo.png") });
await w.click("#proprieta button >> text=Duplica"); assert.deepEqual(await scelte(), ["riquadro-4", "riquadro-5"]); await vuoto(); await presa("riquadro-5").click({ position: { x: 70, y: 30 } }); assert.deepEqual(await scelte(), ["riquadro-4", "riquadro-5"]); await tasto("Delete"); assert.equal(await w.locator(".presa").count(), 3);
await presa("riquadro-1").click(); await comando("Separa il gruppo"); await vuoto(); await presa("riquadro-1").click(); assert.deepEqual(await scelte(), ["riquadro-1"]); passo("gruppi: scegliere, duplicare, eliminare, separare");
// livelli e blocco
await w.click("#vedi-livelli"); assert.deepEqual(await w.locator(".livello button:first-child").allInnerTexts(), ["Riquadro 3", "Riquadro 2", "Riquadro 1"]);
await w.locator(".livello").nth(2).dragTo(w.locator(".livello").nth(0)); assert.deepEqual(await w.locator(".livello button:first-child").allInnerTexts(), ["Riquadro 1", "Riquadro 3", "Riquadro 2"]);
await w.locator(".livello").nth(0).getByText("Blocca").click(); await vuoto(); await presa("riquadro-1").click({ force: true }); assert.deepEqual(await scelte(), []); await w.click("#righe >> text=Riquadro 1"); await tasto("Delete"); assert.equal(await w.locator(".presa").count(), 3); await w.locator("#proprieta >> text=Sblocca").click(); passo("livelli: ordine e blocco");
await w.screenshot({ path: join(scatti, "livelli.png") });
// copia e incolla, anche tra pagine; aspetto
await vuoto(); await presa("riquadro-3").click(); await w.evaluate(() => { const c = document.querySelector("#proprieta [name=colore]"); c.value = "#ff0000"; c.dispatchEvent(new Event("input", { bubbles: true })); c.dispatchEvent(new Event("change", { bubbles: true })); document.activeElement.blur(); }); await tasto("Control+c"); await w.click("#piu-pagina"); await w.evaluate(() => document.activeElement.blur()); await tasto("Control+v"); assert.equal(await w.locator(".presa").count(), 1); assert.match(await css(), /#riquadro-4 \{\s+left: 520px;[\s\S]*#ff0000/);
await comando("Copia l'aspetto"); await w.click("#schede button >> nth=0"); await presa("riquadro-2").click(); await comando("Incolla l'aspetto"); assert.match(await css(), /#riquadro-2 \{[^}]*#ff0000/); passo("copia e incolla tra pagine, e aspetto");
// rotazione
await presa("riquadro-2").click(); const g = await w.locator(".gira").boundingBox(), p = await presa("riquadro-2").boundingBox(); await trascina([g.x + 6, g.y + 6], [p.x + 200, p.y + p.height / 2]); assert.match(await css(), /#riquadro-2 \{[^}]*rotate: 90deg;/);
const prima = await presa("riquadro-2").boundingBox(), m = await w.locator(".maniglia").boundingBox(); await trascina([m.x + 6, m.y + 6], [m.x + 6, m.y + 56]); const dopo = await presa("riquadro-2").boundingBox(); assert.equal((await pos("riquadro-2"))[2], 130); assert.ok(Math.abs(dopo.y - prima.y) <= 1 && Math.abs(dopo.x + dopo.width - prima.x - prima.width) <= 1, JSON.stringify([prima, dopo])); passo("ruota, e cambia misura da ruotato");
// zoom
await presa("riquadro-3").click(); const x0 = (await pos("riquadro-3"))[0]; await comando("Ingrandisci"); await w.click("#zoom-piu"); const z = parseInt(await w.innerText("#zoom")) / 100; assert.ok(z > 1.4, String(z)); await presa("riquadro-3").scrollIntoViewIfNeeded(); const b = await presa("riquadro-3").boundingBox(); assert.ok(Math.abs(b.width - 120 * z) < 6); await trascina([b.x + 20, b.y + 20], [b.x + 20 + 50 * z, b.y + 20], "Alt"); assert.ok(Math.abs((await pos("riquadro-3"))[0] - x0 - 50) <= 1); await w.click("#zoom"); assert.equal(await w.innerText("#zoom"), "100%"); passo("zoom");
await vuoto(); await comando("Seleziona tutto"); assert.equal((await scelte()).length, 3); passo("seleziona tutto");
// dati del sito e controllo
await vuoto(); await w.fill("[name=descrizione]", "Computer \"d'epoca\" & altro"); await tasto("Tab"); const pesante = join(dir, "pesante.png"); execFileSync("convert", ["-size", "2600x1400", "plasma:fractal", pesante]);
await w.setInputFiles("#scegli-immagine", pesante); await w.waitForSelector("[data-id=immagine-1]", { timeout: 15000 }); await w.fill("[name=descrizione]", ""); await tasto("Tab"); await w.click("#piu-pulsante"); await w.fill("[name=x]", "2000"); await tasto("Tab"); await vuoto();
await w.click("#proprieta button >> text=Impostazioni del sito…"); await w.fill("#sito [name=indirizzo]", "brutto"); await w.click("#sito .forte"); assert.match(await w.innerText("#sito-errore"), /non va bene/); await w.fill("#sito [name=indirizzo]", "www.esempio.it/prova/"); await w.selectOption("#sito [name=lingua]", "en"); await w.click("#sito .forte");
{ const icona = join(dir, "icona.png"); execFileSync("convert", ["-size", "300x200", "xc:#0b7a75", icona]); await w.click("#apri-favicon"); assert.match(await w.innerText("#favicon-stato"), /non ha ancora/);
  const [c] = await Promise.all([w.waitForEvent("filechooser"), w.click("#sito-icona-scegli")]); await c.setFiles(icona); await w.waitForSelector("#favicon-prova:visible"); await w.waitForTimeout(150); await w.screenshot({ path: join(scatti, "favicon.png") }); await w.click("#favicon [data-chiudi]"); }
const h = await html(); assert.match(h, /<html lang="en">[\s\S]*content="Computer &quot;d'epoca&quot; &amp; altro"[\s\S]*canonical" href="https:\/\/www.esempio.it\/prova\/"[\s\S]*rel="icon" href="favicon\.ico"[^>]*>\s*<link rel="icon" type="image\/png" href="favicon-192\.png"[^>]*>\s*<link rel="apple-touch-icon"/); passo("dati per i motori di ricerca e icona");
await w.click("#apri-controllo"); const avvisi = await w.innerText("#elenco-avvisi"); for (const x of [/fuori dalla pagina/, /non porta da nessuna parte/, /Manca la descrizione per chi/, /pesa \d+,\d MB/, /La pagina non|Manca la descrizione che/]) assert.match(avvisi, x); await w.screenshot({ path: join(scatti, "controllo.png") });
await w.click("#alleggerisci"); await w.waitForFunction(() => document.getElementById("alleggerisci").hidden); await w.click("#elenco-avvisi >> text=fuori dalla pagina"); assert.deepEqual(await scelte(), ["pulsante-1"]); assert.match(await html(), /immagini\/pesante\.webp/); await w.waitForTimeout(200); assert.equal(await f.locator("#immagine-1").evaluate((i) => i.decode().then(() => i.naturalWidth)), 2000); passo("controllo: trova, porta sul posto, alleggerisce");
await imposta({ salva: join(dir, "Sito") }); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Sito"); assert.match(readFileSync(join(dir, "Sito/sitemap.xml"), "utf8"), /<loc>https:\/\/www.esempio.it\/prova\/<\/loc>/); assert.ok(!existsSync(join(dir, "Sito/immagini/pesante.png"))); passo("mappa del sito");
{ const [c] = await Promise.all([w.waitForEvent("filechooser"), comando("Immagine…")]); await c.setFiles([]); await comando("Controllo…"); await w.waitForSelector("#controllo[open]"); const n = await w.locator(".presa").count(); await comando("Testo"); await w.waitForTimeout(200); assert.equal(await w.locator(".presa").count(), n); passo("anche dalla barra dei menù del Mac"); }
{ const x = (n) => execFileSync("identify", ["-format", "%m %wx%h %[pixel:p{0,0}] %[pixel:p{w/2,h/2}]\n", join(dir, "Sito", n)], { encoding: "utf8" }).trim().split("\n");
  const i = x("favicon.ico"); assert.deepEqual(i.map((r) => r.split(" ")[1]), ["16x16", "32x32", "48x48"]); assert.match(i[2], /srgba\(0,0,0,0\) srgba\(11,122,117,1/); assert.match(x("favicon-192.png")[0], /^PNG 192x192 srgba\(0,0,0,0\)/); assert.match(x("apple-touch-icon.png")[0], /^PNG 180x180 (white|s?rgba?\(255,255,255\S*|gray\(255\)) srgba?\(11,122,117/); passo("favicon: da una sola immagine tutte le misure"); }
assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
