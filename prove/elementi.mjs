// SPDX-License-Identifier: GPL-3.0-only
// Prova gallerie, confronto, video, codice, effetti e animazioni: nell'editor e nel sito vero.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { avvia, dir, errori, passo } from "./avvia.mjs";
const { app, w, f, imposta, css, html } = await avvia();
const scatti = process.env.SCATTI ?? dir, foto = ["uno", "due", "tre", "quattro"].map((n) => join(dir, `${n}.jpg`));
foto.forEach((p, i) => execFileSync(process.platform === "win32" ? "magick" : "convert", ["-size", i % 2 ? "600x900" : "900x600", `gradient:${["#1b4965-#bee9e8", "#7f1d1d-#fecaca", "#14532d-#bbf7d0", "#4c1d95-#ddd6fe"][i]}`, p]));
const video = join(dir, "clip.webm"); execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "testsrc=size=320x180:rate=10:duration=1", video]);
const scegli = async (bottone, file) => { const [c] = await Promise.all([w.waitForEvent("filechooser"), w.click(bottone)]); await c.setFiles(file); };
const altro = async (id, file) => { await scegli(id, file); };
const vuoto = () => w.click("#tavolo", { position: { x: 5, y: 5 } });
const apri = async (n) => { const d = w.locator("#proprieta details", { hasText: n }); if (!(await d.evaluate((x) => x.open))) await d.locator("summary").click(); };

await vuoto(); await w.fill("[name=altezza]", "3600"); await w.keyboard.press("Tab");
await altro("#piu-galleria", foto); await w.waitForSelector("[data-id=galleria-1]");
assert.equal(await f.locator("#galleria-1 img").count(), 4); assert.ok(await f.locator("#galleria-1 img").first().evaluate((i) => i.decode().then(() => i.naturalWidth === 900))); passo("galleria con quattro foto");
await w.click("text=Foto (4)…"); await w.fill("#elenco-foto li:nth-child(1) input", "Commodore <64>"); await w.click("#elenco-foto li:nth-child(1) [aria-label='Sposta dopo']"); await w.click("#elenco-foto li:nth-child(4) >> text=Togli");
await w.screenshot({ path: join(scatti, "foto-galleria.png") }); await w.click("#foto [data-chiudi]");
assert.match(await html(), /due\.jpg"[\s\S]*uno\.jpg" alt="Commodore &lt;64&gt;"[\s\S]*<figcaption>Commodore &lt;64&gt;<\/figcaption>/); assert.equal(await f.locator("#galleria-1 img").count(), 3); passo("didascalie, ordine, togliere");
await w.selectOption("[name=disposizione]", "muratura"); await w.fill("[name=colonne]", "2"); await w.fill("[name=x]", "40"); await w.fill("[name=y]", "40");
await w.waitForFunction(() => document.querySelector("[data-id=galleria-1]").offsetHeight > 500); passo("foto intere: l'altezza segue le foto");
await w.selectOption("[name=disposizione]", "scorrimento"); await w.fill("[name=altezza]", "300");

await altro("#piu-confronto", foto.slice(0, 2)); await w.waitForSelector("[data-id=confronto-1]"); await w.fill("[name=x]", "40"); await w.fill("[name=y]", "400"); await w.fill("[name=altezza]", "300");
await w.click("#piu-media"); await w.fill("#video-indirizzo", "https://esempio.it/x"); await w.keyboard.press("Enter"); assert.match(await w.innerText("#video-errore"), /Non riconosco/);
await w.fill("#video-indirizzo", "https://youtu.be/dQw4w9WgXcQ?t=3"); await w.keyboard.press("Enter"); await w.waitForSelector("[data-id=media-1]"); await w.fill("[name=x]", "40"); await w.fill("[name=y]", "750"); await w.fill("[name=altezza]", "200"); await w.fill("[name=larghezza]", "300");
assert.match(await html(), /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ"/); assert.equal(await f.locator("#media-1").innerText(), "Video di YouTube");
await w.click("#piu-media"); await scegli("#video-file", video); await w.waitForSelector("[data-id=media-2]"); await w.fill("[name=x]", "400"); await w.fill("[name=y]", "750"); await w.fill("[name=altezza]", "180"); await w.fill("[name=larghezza]", "320");
assert.match(await html(), /<video id="media-2" src="media\/clip.webm" controls playsinline/); await w.waitForTimeout(700); assert.deepEqual(await f.locator("#media-2").evaluate((v) => [v.videoWidth, v.networkState, v.readyState, v.error?.message ?? ""]).then((x) => x[0]), 320); passo("video di YouTube e video da file");

await w.click("#piu-codice"); await w.fill("[name=html]", "<!-- mai chiuso <b>ciao"); await w.keyboard.press("Tab");
assert.equal(await w.locator(".presa").count(), 5); assert.equal(await f.locator("#galleria-1 img").count(), 3);
await w.click("#piu-riquadro"); await w.click("#apri-controllo"); assert.match(await w.innerText("#elenco-avvisi"), /tag non chiuso/); await w.click("#controllo [data-chiudi]");
await w.click("#annulla"); await w.click("#vedi-livelli"); await w.click("#righe >> text=Codice HTML 1"); await w.fill("[name=html]", "<p>Visite: <b id=\"conta\">0</b></p><script>document.getElementById('conta').textContent = 6 * 7</script>"); await w.keyboard.press("Tab"); await w.fill("[name=x]", "740"); await w.fill("[name=y]", "750"); await w.fill("[name=larghezza]", "200");
assert.equal(await f.locator("#conta").innerText(), "0"); passo("codice libero: rotto non rovina il resto, e nell'editor non viene eseguito");

// effetti e movimento
await w.click("#piu-riquadro"); await w.fill("[name=y]", "1800"); await w.selectOption("[name=riempimento]", "lineare"); await w.fill("[name=direzione]", "90"); await w.keyboard.press("Tab"); await apri("Effetti"); await w.selectOption("[name=ombra]", "media"); await w.fill("[name=opacita]", "80"); await w.fill("[name=rotazione]", "10"); await w.keyboard.press("Tab");
await apri("Movimento"); await w.click("text=Prova l'animazione"); assert.match(await w.innerText("#avviso"), /scegli un'animazione/); await w.selectOption("[name=entrata]", "dal-basso"); await w.selectOption("[name=sopra]", "alza"); await w.click("text=Prova l'animazione"); assert.equal(await f.locator("#riquadro-1.prova").evaluate((e) => getComputedStyle(e).animationName), "dal-basso");
assert.match(await css(), /linear-gradient\(90deg, #d9e4e3, #000000\);[\s\S]*opacity: 0\.8;\s+rotate: 10deg;\s+box-shadow/); await w.fill("[name=opacita]", "100"); await w.keyboard.press("Tab"); assert.doesNotMatch(await css(), /opacity: 1;/); passo("effetti e animazione di prova");
await w.screenshot({ path: join(scatti, "effetti.png") });
await w.click("#piu-riquadro"); await w.fill("[name=x]", "0"); await w.fill("[name=y]", "0"); await w.fill("[name=larghezza]", "960"); await w.fill("[name=altezza]", "30"); await w.click("text=Fermo mentre scorri"); assert.match(await html(), /<div class="corsia"><div id="riquadro-2"><\/div><\/div>/);
await w.setInputFiles("#scegli-immagine", foto[2]); await w.waitForSelector("[data-id=immagine-1]"); await w.fill("[name=x]", "500"); await w.fill("[name=y]", "1100"); await w.fill("[name=larghezza]", "300"); await w.selectOption("[name=filtro]", "fosfori"); await w.fill("[name=angoli]", "20"); await w.check("[name=ingrandisci]"); assert.match(await html(), /<a id="immagine-1" href="immagini\/tre.jpg" data-foto>/); passo("elemento fermo e immagine con filtro");
await vuoto(); await w.screenshot({ path: join(scatti, "elementi.png") });

const sito = join(dir, "Sito"); await imposta({ salva: sito }); await w.click("#salva"); await w.waitForFunction(() => document.getElementById("nome").textContent === "Sito");
assert.deepEqual(readdirSync(sito).sort(), ["immagini", "index.html", "media", "progetto.json", "sito.js", "stile.css"]); assert.deepEqual(readFileSync(join(sito, "media/clip.webm")), readFileSync(video));
// il sito vero, in un browser vero
const vero = async (file, passi) => app.evaluate(async ({ BrowserWindow }, [p, passi]) => {
  const x = new BrowserWindow({ show: true, width: 1100, height: 700, webPreferences: { backgroundThrottling: false } }), esiti = [], guai = [];
  x.webContents.on("console-message", (e) => { if (e.level === "error") guai.push(e.message); });
  x.webContents.session.webRequest.onBeforeRequest({ urls: ["https://*/*"] }, (_d, si) => si({ cancel: true }));
  await x.loadFile(p);
  for (const s of passi) { esiti.push(await x.webContents.executeJavaScript(`(async () => { const q = (s) => document.querySelector(s), dopo = (ms) => new Promise((si) => setTimeout(si, ms)); ${s} })()`)); }
  const img = (await x.webContents.capturePage()).toPNG().toString("base64"); x.destroy(); return { esiti, guai, img };
}, [file, passi]);
const r = await vero(join(sito, "index.html"), [
  "return q('#conta').textContent",
  "const g = q('#galleria-1'); q('.freccia + .freccia, .freccia').click(); await dopo(900); return [g.scrollWidth > g.clientWidth || document.querySelectorAll('.freccia').length === 0, document.querySelectorAll('.freccia').length]",
  "const i = q('#confronto-1 input'); i.value = 20; i.dispatchEvent(new Event('input')); return getComputedStyle(q('#confronto-1 img + img')).clipPath",
  "return [getComputedStyle(q('#riquadro-1')).animationPlayState, q('#riquadro-1').className]",
  "scrollTo(0, 1600); await dopo(500); return [getComputedStyle(q('#riquadro-1')).animationPlayState, q('#riquadro-2').getBoundingClientRect().top]",
  "q('#immagine-1').click(); await dopo(200); const d = q('dialog'); const r = [d.open, d.querySelector('img').src.endsWith('tre.jpg'), d.querySelector('button').hidden]; d.close(); return r",
  "scrollTo(0, 0); q('#galleria-1 a').click(); await dopo(100); const d = q('dialog'); d.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); await dopo(100); const t = [d.open, d.querySelector('p').textContent]; d.close(); return t",
  "return q('#media-2').videoWidth",
]);
console.log(JSON.stringify(r.esiti));
assert.equal(r.esiti[0], "42"); assert.match(r.esiti[2], /20%/); assert.deepEqual(r.esiti[3], ["paused", ""]); assert.deepEqual(r.esiti[4], ["running", 0]); assert.deepEqual(r.esiti[5], [true, true, true]); assert.deepEqual(r.esiti[6], [true, "Commodore <64>"]); assert.equal(r.esiti[7], 320); assert.deepEqual(r.guai.filter((g) => !/ERR_BLOCKED_BY_CLIENT/.test(g)), []);
passo("nel sito vero: ingrandimento, linea, animazione allo scorrimento, barra ferma, codice, video");
await imposta({ apri: sito }); await w.click("#apri"); await w.waitForTimeout(500); assert.equal(await w.locator(".presa").count(), 8); assert.equal(await f.locator("#media-2").evaluate((v) => v.src.slice(0, 15)), "data:video/webm"); passo("riapre tutto");
for (const e of ["#galleria-1", "#media-2"]) assert.ok(await f.locator(e).count());
assert.ok(existsSync(join(sito, "immagini/quattro.jpg")) === false); assert.deepEqual(errori, []); passo("nessun errore"); process.exit(0);
