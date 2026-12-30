// SPDX-License-Identifier: GPL-3.0-only
// Prova i collegamenti ai social: gli indirizzi, l'aspetto, il codice, il sito salvato.
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const cassa = join(mkdtempSync(join(tmpdir(), "social-")), "social.mjs");
await build({ entryPoints: ["src/social.ts"], bundle: true, format: "esm", outfile: cassa, logLevel: "error" });
const { indirizzoSocial: di, reteDi } = await import(pathToFileURL(cassa).href);
for (const [rete, scritto, atteso] of [
  ["instagram", "@rc.retro", "https://www.instagram.com/rc.retro"], ["instagram", "instagram.com/rc", "https://instagram.com/rc"], ["facebook", "http://facebook.com/x", "https://facebook.com/x"], ["youtube", "canale", "https://www.youtube.com/@canale"],
  ["whatsapp", "333 1234567", "https://wa.me/393331234567"], ["whatsapp", "+44 7700 900123", "https://wa.me/447700900123"], ["whatsapp", "0039 333 1234567", "https://wa.me/393331234567"], ["telefono", "+39 02 123456", "tel:+3902123456"],
  ["email", "io@esempio.it", "mailto:io@esempio.it"], ["email", "io", null], ["mastodon", "@io@mastodon.uno", "https://mastodon.uno/@io"], ["mastodon", "io", null], ["sito", "www.esempio.it", "https://www.esempio.it"], ["bluesky", "io.bsky.social", "https://bsky.app/profile/io.bsky.social"],
  ["facebook", "javascript:alert(1)", null], ["instagram", "https://a.it/\"onclick=x", null], ["x", "due parole", null], ["x", "", ""],
]) assert.equal(di(rete, scritto), atteso, `${rete} ${scritto}`);
assert.equal(reteDi("https://m.youtube.com/@a"), "youtube"); assert.equal(reteDi("https://falsoinstagram.com/a"), null); assert.equal(reteDi("https://twitter.com/a"), "x"); passo("dal nome all'indirizzo");

const { app, w } = await avvia(), scatti = process.env.SCATTI ?? dir, f = w.frameLocator("iframe#pagina"), righe = w.locator("#elenco-social li");
const scrivi = async (i, v) => { await righe.nth(i).locator("input").fill(v); await righe.nth(i).locator("input").blur(); };
await w.click("#piu-social"); await w.waitForSelector("#social[open]"); assert.equal(await righe.count(), 3); assert.equal(await f.locator("#social-1").innerText(), "Collegamenti ai social: scrivi i tuoi profili");
await scrivi(0, "rcretro"); await scrivi(1, "https://t.me/rcretro"); assert.equal(await righe.nth(1).locator("select").inputValue(), "telegram"); await scrivi(2, "due parole"); assert.match(await righe.nth(2).innerText(), /Non lo riconosco/); assert.equal(await f.locator("#social-1 a").count(), 2);
await w.click("#aggiungi-social"); await righe.nth(3).locator("select").selectOption("whatsapp"); await scrivi(3, "3331234567"); await w.screenshot({ path: join(scatti, "social-finestra.png") });
await righe.nth(2).locator("text=Togli").click(); await righe.nth(2).locator('[aria-label="Sposta prima"]').click(); await w.click("#social [data-chiudi]");
const link = () => f.locator("#social-1 a").evaluateAll((l) => l.map((a) => `${a.getAttribute("aria-label")} ${a.getAttribute("href")}`));
assert.deepEqual(await link(), ["Instagram https://www.instagram.com/rcretro", "WhatsApp https://wa.me/393331234567", "Telegram https://t.me/rcretro"]); passo("finestra: aggiungere, riconoscere, spostare, togliere");
const stile = (c) => f.locator("#social-1 a").first().evaluate((a, c) => getComputedStyle(a)[c], c);
assert.equal(await stile("borderRadius"), "50%"); assert.equal(await stile("backgroundColor"), "rgb(34, 34, 34)");
await w.check("#proprieta [name=marca]"); assert.equal(await stile("backgroundColor"), "rgb(255, 0, 105)"); assert.equal(await w.isVisible("#proprieta [name=sfondo]"), false); await w.screenshot({ path: join(scatti, "social-marca.png") });
await w.selectOption("#proprieta [name=forma]", "semplice"); assert.equal(await stile("color"), "rgb(255, 0, 105)"); await w.selectOption("#proprieta [name=allineamento]", "right"); await w.check("#proprieta [name=verticale]"); const b = await f.locator("#social-1").boundingBox(); assert.ok(b.height > 150, "in colonna"); await w.uncheck("#proprieta [name=verticale]"); await w.selectOption("#proprieta [name=forma]", "tondo"); passo("forme e colori");
const dove = join(dir, "Social"); await app.evaluate((_e, x) => Object.assign(globalThis.d, x), { salva: dove }); await w.click("#salva"); await w.waitForFunction(() => document.querySelector("#nome").textContent === "Social");
const html = readFileSync(join(dove, "index.html"), "utf8"); assert.match(html, /<a href="https:\/\/t\.me\/rcretro" target="_blank" rel="me noopener" aria-label="Telegram" title="Telegram"><svg/); assert.doesNotMatch(html, /simpleicons|<script/); passo("nel sito solo link e disegni, nessun codice dei social");
await w.keyboard.press("Escape"); await w.click("#apri-controllo"); await w.waitForTimeout(100); assert.doesNotMatch(await w.innerText("#controllo"), /social/i); await w.click("#controllo [data-chiudi]");
await w.click("#vedi-html"); await w.click("#copia"); await w.waitForTimeout(60); const testo = await w.evaluate(() => navigator.clipboard.readText().then((t) => t.replaceAll("\r\n", "\n"))); await w.evaluate((t) => navigator.clipboard.writeText(t), testo.replace("https://t.me/rcretro", "https://t.me/altro")); await w.click(".cm-content"); await w.keyboard.press("Control+a"); await w.keyboard.press("Control+v"); await w.waitForTimeout(900); assert.match((await link())[2], /altro/); passo("si cambia anche dall'HTML");
assert.deepEqual(errori, []); console.log("tutto bene"); await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); process.exit(0);
