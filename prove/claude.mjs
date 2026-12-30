// SPDX-License-Identifier: GPL-3.0-only
// Prova il collegamento con Claude come farebbe Claude: client MCP vero, ponte vero, editor vero.
import assert from "node:assert/strict";
import { existsSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { avvia, dir, errori, passo, presa } from "./avvia.mjs";
let { app, w, css, html } = await avvia();
const mcp = new Client({ name: "prova", version: "1" });
await mcp.connect(new StdioClientTransport({ command: process.execPath, args: ["dist/ponte-mcp.cjs"], env: { ...process.env, EDITOR_VISIVO_PRESA: presa } }));
const chiama = async (name, a = {}) => { const r = await mcp.callTool({ name, arguments: a }); if (r.isError) throw new Error(r.content[0].text); const c = r.content[0]; if (c.type === "image") return c; try { return JSON.parse(c.text); } catch { return c.text; } };
assert.equal((await mcp.listTools()).tools.length, 23);
await assert.rejects(chiama("leggi_pagina"), /attivare "Permetti a Claude/); assert.equal(existsSync(presa), false); passo("spento: Claude non entra, e sa cosa chiedere");
await w.click("#apri-claude"); await w.check("#mcp-acceso"); await w.waitForFunction(() => document.getElementById("comando-claude").textContent.includes("claude mcp add"));
await w.screenshot({ path: join(process.env.SCATTI ?? dir, "claude.png") }); await w.click("#claude [data-chiudi]");
if (process.platform !== "win32") assert.equal(statSync(presa).mode & 0o777, 0o600); assert.equal((await chiama("leggi_pagina")).progetto, "Senza nome"); passo("acceso: legge la pagina");
assert.ok((await chiama("cerca_font", { testo: "vt323" })).primi.length === 1); await chiama("aggiungi_font", { nome: "VT323" }); passo("cerca e aggiunge un font");
await chiama("modifica_pagina", { titolo: "Museo", altezza: 700, sfondo: "#f3efe6" });
const fatti = await chiama("aggiungi_elementi", { elementi: [
  { tipo: "riquadro", x: 60, y: 60, larghezza: 840, altezza: 200, colore: "#16302e" },
  { tipo: "testo", x: 100, y: 100, larghezza: 760, testo: "RETRO COMPUTER", ruolo: "h1", carattere: "VT323", corpo: 90, colore: "#9fe8b8" },
  { tipo: "testo", x: 60, y: 300, larghezza: 500, tratti: [{ testo: "Dal " }, { testo: "1982", grassetto: true }, { testo: " a oggi" }] }] });
assert.deepEqual(fatti.map((e) => e.id), ["riquadro-1", "testo-1", "testo-2"]); assert.equal(fatti[1].altezza, 117);
assert.match(await html(), /Dal <strong>1982<\/strong> a oggi/); assert.match(await w.innerText("#avviso"), /Claude ha modificato/); passo("aggiunge elementi, con misure vere");
await w.click("#annulla"); assert.equal(await w.locator(".presa").count(), 0); await w.click("#ripeti"); assert.equal(await w.locator(".presa").count(), 3); passo("la persona annulla tutto in un colpo");
const png = join(dir, "foto.png"); writeFileSync(png, Buffer.from(await w.evaluate(() => { const c = document.createElement("canvas"); c.width = 600; c.height = 300; c.getContext("2d").fillStyle = "#c33"; c.getContext("2d").fillRect(0, 0, 600, 300); return c.toDataURL().split(",")[1]; }), "base64"));
assert.deepEqual((await chiama("aggiungi_immagine", { percorso: png, x: 600, y: 300, larghezza: 300 }))[0], { id: "immagine-1", x: 600, y: 300, larghezza: 300, altezza: 150 });
await assert.rejects(chiama("aggiungi_immagine", { percorso: "/etc/passwd" }), /Tipo di file non previsto/); passo("immagini dal disco, e solo immagini");
await chiama("modifica_elementi", { modifiche: [{ id: "testo-2", corpo: 32, peso: 700 }, { id: "riquadro-1", angoli: 12 }] }); assert.match(await css(), /bold 32px/);
const ora = await css();
for (const [m, r] of [[{ id: "testo-9", x: 1 }, /nessun elemento/], [{ id: "riquadro-1", colore: "red;}" }, /non valido: colore/], [{ id: "testo-1", altezza: 5 }, /non esiste per questo/], [{ id: "testo-1", carattere: "Inventato" }, /Inventato/]]) await assert.rejects(chiama("modifica_elementi", { modifiche: [{ id: "testo-2", x: 5 }, m] }), r);
assert.equal(await css(), ora); passo("richieste sbagliate: spiega, e non cambia nulla");
assert.deepEqual(await chiama("sposta_livello", { id: "immagine-1", livello: 0 }), ["immagine-1", "riquadro-1", "testo-1", "testo-2"]);
const foto = await chiama("schermata"); writeFileSync(join(process.env.SCATTI ?? dir, "foto.png"), Buffer.from(foto.data, "base64")); passo("schermata");
const pg = await chiama("aggiungi_pagina", { nome: "Collezione" }); assert.deepEqual([pg[1].id, pg[1].file, pg[1].aperta], ["p2", "collezione.html", true]);
const menu = await chiama("aggiungi_elementi", { elementi: [{ tipo: "pulsante", x: 700, y: 10, testo: "Home", link: "pagina:p1", ovunque: true }, { tipo: "testo", x: 10, y: 10, tratti: [{ testo: "vedi " }, { testo: "Rai", link: "https://www.rai.it" }] }] }); assert.deepEqual(menu.map((e) => e.id), ["pulsante-1", "testo-3"]);
assert.match(await html(), /<a id="pulsante-1" href="index.html">Home<\/a>[\s\S]*vedi <a href="https:\/\/www.rai.it">Rai<\/a>/);
await assert.rejects(chiama("modifica_elementi", { modifiche: [{ id: "testo-3", link: "javascript:alert(1)" }] }), /Link non valido/); await assert.rejects(chiama("modifica_elementi", { modifiche: [{ id: "testo-3", link: "pagina:p7" }] }), /pagina che non c/);
await chiama("vai_a_pagina", { id: "p1" }); assert.equal((await chiama("leggi_pagina")).elementi.find((e) => e.id === "pulsante-1").ovunque, true); await chiama("modifica_elementi", { modifiche: [{ id: "pulsante-1", ovunque: false }] }); assert.equal(await w.locator(".presa.comune").count(), 0);
// cose nuove della 0.5
const carica = (await chiama("carica_file", { percorso: png })).file; await assert.rejects(chiama("carica_file", { percorso: "/etc/passwd" }), /Tipo di file/);
const speciali = await chiama("aggiungi_elementi", { elementi: [{ tipo: "galleria", x: 10, y: 400, foto: [{ file: carica, didascalia: "Una" }, { file: carica }], disposizione: "griglia", entrata: "zoom" }, { tipo: "confronto", x: 10, y: 500, file: carica, file2: carica }, { tipo: "media", x: 10, y: 500, esterno: "https://vimeo.com/76979871" }, { tipo: "codice", x: 10, y: 600, html: "<b>x</b>" }] });
assert.deepEqual(speciali.map((e) => e.id), ["galleria-1", "confronto-1", "media-1", "codice-1"]); assert.match(await css(), /animation: zoom/);
writeFileSync(join(process.env.SCATTI ?? dir, "foto2.png"), Buffer.from((await chiama("schermata")).data, "base64"));
await chiama("modifica_elementi", { modifiche: [{ id: "galleria-1", entrata: null, rotazione: 5, ombra: "media" }] }); assert.doesNotMatch(await css(), /animation: zoom/); assert.match(await css(), /rotate: 5deg/);
await assert.rejects(chiama("aggiungi_elementi", { elementi: [{ tipo: "confronto", x: 1, y: 1, file: "manca.png", file2: carica }] }), /prima caricala/); await assert.rejects(chiama("modifica_elementi", { modifiche: [{ id: "testo-1", vuoto: true }] }), /non esiste per questo/);
await chiama("modifica_sito", { lingua: "en", indirizzo: "https://www.esempio.it" }); assert.match(await html(), /lang="en"/); assert.ok((await chiama("controlla_sito")).some((a) => a.nome_pagina && a.testo)); await chiama("elimina_elementi", { id: speciali.map((e) => e.id) }); passo("gallerie, effetti, dati del sito e controllo");
// cose nuove della 0.7
await chiama("modifica_pagina", { css: "p:hover { color: red }", testa: "<!-- ciao -->" }); await chiama("modifica_sito", { css: "body { line-break: strict }" }); assert.match(await css(), /line-break: strict[^]*p:hover \{ color: red \}/); assert.match(await html(), /<!-- ciao -->/);
const [mod] = await chiama("aggiungi_elementi", { elementi: [{ tipo: "modulo", x: 10, y: 600, destinatario: "io@esempio.it", campi: [{ nome: "Email", tipo: "email", obbligatorio: true }], css: "outline: 1px solid red" }] }); assert.equal(mod.id, "modulo-1"); assert.match(await html(), /type="email" name="campo0" autocomplete="email" required/); assert.match(await css(), /outline: 1px solid red/);
await assert.rejects(chiama("modifica_elementi", { modifiche: [{ id: "modulo-1", destinatario: "a@b.it\nBcc: x@y.it" }] })); await assert.rejects(chiama("modifica_elementi", { modifiche: [{ id: "modulo-1", css: "} body { display: none" }] })); await assert.rejects(chiama("modifica_elementi", { modifiche: [{ id: "modulo-1", attr: { onclick: "x" , 'a"b': "c" } }] })); await assert.rejects(chiama("modifica_pagina", { css: "</style><script>" }));
const [az] = await chiama("aggiungi_elementi", { elementi: [{ tipo: "pulsante", x: 1, y: 1, testo: "Apri", azione: { fa: "mostra", chi: "modulo-1" } }] }); await chiama("modifica_elementi", { modifiche: [{ id: "modulo-1", nascosto: true }] }); assert.match(await html(), /data-mostra="modulo-1"/); assert.match(await css(), /#modulo-1:not\(\.aperto\)/); await chiama("modifica_elementi", { modifiche: [{ id: az.id, link: "pagina:home" }] }); assert.doesNotMatch(await html(), /data-mostra/); await assert.rejects(chiama("modifica_elementi", { modifiche: [{ id: az.id, azione: { fa: "mostra", chi: "x\" onclick=1" } }] })); await chiama("elimina_elementi", { id: [az.id] });
await chiama("elimina_elementi", { id: ["modulo-1"] }); await chiama("aggiungi_pagina", { nome: "Orari" }); await chiama("modifica_pagina", { finestra: true, larghezza: 400, altezza: 300 }); const apre = (await chiama("aggiungi_elementi", { elementi: [{ tipo: "pulsante", x: 1, y: 1, testo: "x", link: "pagina:p1" }] }))[0]; assert.match(await html(), /<base target="_top">/); await chiama("elimina_elementi", { id: [apre.id] }); await chiama("elimina_pagina", { id: (await chiama("leggi_pagina")).pagine?.find((x) => x.aperta)?.id ?? "p3" }); await chiama("vai_a_pagina", { id: "p1" }); passo("CSS, moduli e finestre da Claude");
assert.equal((await chiama("elimina_pagina", { id: "p2" })).length, 1); assert.ok(!(await html()).includes("collezione")); await chiama("elimina_elementi", { id: ["pulsante-1"] }); passo("pagine, link, pulsanti ed elementi comuni");
await w.dblclick(".presa[data-id=testo-2]"); let finita = false; const attesa = chiama("modifica_pagina", { titolo: "Dopo" }).then(() => { finita = true; });
await w.waitForTimeout(1500); assert.equal(finita, false); await w.keyboard.type("Scritto dalla persona"); await w.evaluate(() => document.getElementById("pagina").contentDocument.activeElement.blur()); await attesa;
assert.match(await html(), /<title>Dopo<[\s\S]*Scritto dalla persona/); passo("aspetta mentre la persona scrive");
await assert.rejects(chiama("nuovo_progetto"), /non salvate/); await assert.rejects(chiama("salva_progetto"), /nome/); await assert.rejects(chiama("salva_progetto", { nome: "../fuori" }), /non valido/);
await chiama("salva_progetto", { nome: "Da Claude" }); assert.ok(existsSync(join(dir, "Da Claude/font/vt323-400.woff2"))); await chiama("nuovo_progetto"); await assert.rejects(chiama("salva_progetto", { nome: "Da Claude" }), /c'è già/);
await assert.rejects(chiama("apri_progetto", { cartella: "/etc" }), /recenti/); await chiama("apri_progetto", { cartella: join(dir, "Da Claude") }); assert.equal((await chiama("leggi_pagina")).elementi.length, 4); passo("salva in una cartella nuova, riapre solo i recenti");
await chiama("nuovo_progetto"); { const m = await chiama("aggiungi_elementi", { elementi: [{ tipo: "fascia", nome: "Su", y: 0, altezza: 300, colore: "#111111" }, { tipo: "fascia", y: 300, altezza: 300 }, { tipo: "testo", x: 40, y: 400, testo: "Sotto" }, { tipo: "tabella", x: 40, y: 450, larghezza: 300, colonne: [{ larghezza: 1 }, { larghezza: 2, peso: 700 }], righe: [{ celle: ["RAM", "1 KB"], link: "https://esempio.it" }] }] });
  assert.deepEqual(m.map((e) => [e.id, e.y]), [["fascia-1", 0], ["fascia-2", 300], ["testo-1", 400], ["tabella-1", 450]]); assert.equal(m[0].larghezza, 960); assert.ok(m[3].altezza > 30);
  await chiama("modifica_elementi", { modifiche: [{ id: "fascia-1", altezza: 500, colore: "#222222" }] }); let e = (await chiama("leggi_pagina")); assert.deepEqual(e.elementi.map((x) => x.y), [0, 500, 600, 650]); assert.equal(e.pagina.altezza, 1400);
  await chiama("modifica_elementi", { modifiche: [{ id: "fascia-2", y: 550 }] }); assert.deepEqual((await chiama("leggi_pagina")).elementi.map((x) => x.y), [0, 550, 650, 700]);
  await assert.rejects(chiama("modifica_elementi", { modifiche: [{ id: "tabella-1", righe: [{ celle: ["a", "b", "c"] }] }] }), /più celle/); passo("fasce che portano con sé il contenuto, e tabelle"); }
{ const testo = join(dir, "Guida.pdf"); writeFileSync(testo, "%PDF-1.4"); const { file } = await chiama("carica_file", { percorso: testo }); assert.equal(file, "guida.pdf");
  await chiama("aggiungi_elementi", { elementi: [{ tipo: "pulsante", testo: "Scarica", link: `file:${file}` }] }); assert.match(await chiama("leggi_codice"), /href="media\/guida\.pdf" download/); await assert.rejects(chiama("aggiungi_elementi", { elementi: [{ tipo: "pulsante", link: "file:manca.pdf" }] }), /non c'è il file/); passo("file da scaricare");
  await assert.rejects(chiama("aggiungi_elementi", { elementi: [{ tipo: "riservata" }] }), /Chiedi alla persona/); await assert.rejects(chiama("modifica_pagina", { riservata: true }), /Chiedi alla persona/); await assert.rejects(chiama("modifica_pagina", { riservata: false })); assert.match((await chiama("leggi_pagina")).sito.area_riservata, /spenta/);
  await w.click("#apri-riservata"); await w.check("#riservata [name=attiva]"); await w.fill("#riservata [name=utente]", "io"); await w.fill("#riservata [name=password]", "lunghissima1"); await w.click("#riservata .forte"); await w.waitForSelector("#riservata", { state: "hidden" });
  await chiama("aggiungi_elementi", { elementi: [{ tipo: "riservata", x: 40, y: 800, titolo: "File" }] }); await chiama("aggiungi_pagina", { nome: "Solo mia" }); await chiama("modifica_pagina", { riservata: true }); const p = await chiama("leggi_pagina"); assert.equal(p.pagine.at(-1).file, "solo-mia.php"); assert.doesNotMatch(JSON.stringify(p), /impronta|segreto|lunghissima/);
  await assert.rejects(chiama("modifica_pagina", { riservata: false })); assert.ok((await chiama("schermata")) !== null); passo("l'area riservata la accende solo la persona, e Claude non vede la password"); } await chiama("salva_progetto", { nome: "Fasce" });
await chiama("nuovo_progetto"); {
  const r = await chiama("modifica_raccolta", { nome: "Computer", campi: [{ nome: "Nome", tipo: "riga" }, { nome: "Marca", tipo: "scelta" }, { nome: "Uscita", tipo: "data" }, { nome: "Storia", tipo: "lungo" }], ordine: "Uscita", voci: [{ valori: { Nome: "Amiga 500", Marca: "Commodore", Uscita: "1987-04-01", Storia: "Grafica e suono" } }, { valori: { Nome: "QL", Marca: "Sinclair", Uscita: "12/1/1984" }, bozza: true }], crea_scheda: true });
  assert.deepEqual([r.id, r.voci.length, r.scheda], ["r1", 2, "p2"]); await chiama("aggiungi_elementi", { elementi: [{ tipo: "raccolta", raccolta: "r1", x: 40, y: 40, gruppi: "f2" }] }); assert.match(await chiama("leggi_codice"), /href="amiga-500\.html"/); assert.doesNotMatch(await chiama("leggi_codice"), /QL/);
  await chiama("modifica_raccolta", { id: "r1", voci: [{ id: "v2", bozza: false }] }); assert.match(await chiama("leggi_codice"), /ql\.html[^]*/); await chiama("vai_a_pagina", { id: "p2" }); await chiama("modifica_pagina", { voce: "v2" }); const p = await chiama("leggi_pagina"); assert.equal(p.elementi[0].testo, "QL"); assert.match(JSON.stringify(p.elementi), /12 gennaio 1984/); assert.equal(p.raccolte[0].voci, 2);
  await assert.rejects(chiama("modifica_raccolta", { id: "r1", voci: [{ valori: { Prezzo: "1" } }] }), /non ha il campo/); assert.equal((await chiama("leggi_raccolta", { id: "r1" })).voci[0].Nome, "Amiga 500"); await chiama("salva_progetto", { nome: "Computer" }); passo("raccolte: campi, voci, scheda ed elenco");
}
assert.deepEqual(errori, []); await app.close(); await assert.rejects(chiama("leggi_pagina"), /non è raggiungibile/);
({ app, w } = await avvia()); await w.waitForTimeout(500); assert.equal((await chiama("leggi_pagina")).elementi.length, 0); passo("il permesso resta dopo il riavvio, e il ponte si ricollega");
await w.click("#apri-claude"); await w.uncheck("#mcp-acceso"); await w.waitForTimeout(300); await assert.rejects(chiama("leggi_pagina"), /non è raggiungibile/); passo("spegnerlo chiude subito");
assert.deepEqual(errori, []); process.exit(0);
