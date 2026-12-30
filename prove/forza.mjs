// SPDX-License-Identifier: GPL-3.0-only
// Prova a forzare l'area riservata: il servizio vero, servito da PHP, senza passare dalla pagina. Serve php.
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { pbkdf2Sync } from "node:crypto";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
const dir = mkdtempSync(join(tmpdir(), "forza-")), passo = (t) => console.log(`ok ${t}`);
await build({ entryPoints: ["src/riservata.ts"], bundle: true, format: "esm", outfile: join(dir, "riservata.mjs"), logLevel: "error" });
const { generaServizio, paginaProtetta, cartellaRiservata, SERVIZIO } = await import(pathToFileURL(join(dir, "riservata.mjs")).href);
const impronta = (p, sale, giri) => pbkdf2Sync(p, Buffer.from(sale, "hex"), giri, 64, "sha512").toString("hex"), PASS = "Però lunga 1981 'x";
const r = { attiva: true, utente: "io", sale: "ab".repeat(16), giri: 100_000, segreto: "cd".repeat(16), spazio: 1 }; r.impronta = impronta(PASS, r.sale, r.giri);
const sito = join(dir, "sito"), chiusa = join(sito, cartellaRiservata(r)); mkdirSync(chiusa, { recursive: true });
const metti = (x) => writeFileSync(join(sito, SERVIZIO), generaServizio(x)); metti(r);
writeFileSync(join(sito, "index.html"), "pubblica"); writeFileSync(join(sito, "privata.php"), paginaProtetta("privata")); writeFileSync(join(chiusa, "privata.html"), "SEGRETISSIMA"); writeFileSync(join(chiusa, "immagini.x.png"), "0123456789"); writeFileSync(join(sito, "fuori.txt"), "fuori");
const php = spawn("php", ["-d", "opcache.enable=0", "-S", "0.0.0.0:42091", "-t", sito], { stdio: ["ignore", "ignore", "pipe"], env: { ...process.env, PHP_CLI_SERVER_WORKERS: "8" }, detached: true }); process.on("exit", () => process.platform === "win32" ? php.kill() : process.kill(-php.pid));
let registro = ""; php.stderr.on("data", (d) => { registro += d; }); await new Promise((si) => setTimeout(si, 800));
/** Una richiesta grezza: qui servono anche intestazioni e percorsi che fetch aggiusterebbe. */
const q = (percorso, { metodo = "GET", corpo, testate = {}, biscotto } = {}) => new Promise((si, no) => {
  const x = request({ host: "127.0.0.1", port: 42091, path: percorso, method: metodo, headers: { Host: "127.0.0.1:42091", ...(biscotto ? { Cookie: biscotto } : {}), ...(corpo !== undefined ? { "Content-Length": Buffer.byteLength(corpo) } : {}), ...testate } }, (y) => {
    const p = []; y.on("data", (b) => p.push(b)); y.on("end", () => { const b = Buffer.concat(p); let j; try { j = JSON.parse(b); } catch { /* non è JSON */ } si({ s: y.statusCode, h: y.headers, b, t: b.toString("latin1"), j }); });
  }); x.on("error", no); x.end(corpo);
});
const S = `/${SERVIZIO}`, modulo = { "Content-Type": "application/x-www-form-urlencoded" };
const post = (fai, dati, o = {}) => q(`${S}?fai=${fai}`, { metodo: "POST", corpo: new URLSearchParams(dati).toString(), ...o, testate: { ...modulo, ...o.testate } });
const entra = async (p = PASS, o = {}, utente = "io") => { const x = await post("entra", { utente, password: p }, o); return { ...x, biscotto: x.h["set-cookie"]?.at(-1).split(";")[0] }; };
const scorda = () => rmSync(join(chiusa, "dati/tentativi"), { recursive: true, force: true });

// senza password
for (const p of ["/privata.php", `${S}?f=immagini.x.png`, `${S}?f=privata.html`, `${S}?scarica=${"0".repeat(32)}`]) { const x = await q(p); assert.equal(x.s, 401, p); assert.doesNotMatch(x.t, /SEGRETISSIMA|0123456789/); }
for (const f of ["inizio", "elimina", "esci", "pezzo&id=x&da=0"]) assert.equal((await post(f, { nome: "a", grandezza: "1" })).s, 401, f);
assert.deepEqual((await q(`${S}?fai=stato`)).j, { ok: true, fuori: true });
for (const b of ["riservata_abababab=../../../../etc/passwd", "riservata_abababab=inventata123456789012345", "riservata_abababab[]=1", `riservata_abababab=${"a".repeat(5000)}`]) assert.equal((await q("/privata.php", { biscotto: b })).s, 401); passo("senza password: pagine, immagini, file e comandi restano chiusi");
// entra
const io = await entra(); assert.equal(io.s, 200); const biscotto = io.biscotto, G = { "X-Gettone": io.j.gettone }; const c = io.h["set-cookie"].at(-1); assert.match(c, /HttpOnly/i); assert.match(c, /SameSite=Strict/i); assert.match(io.h["cache-control"], /no-store/);
assert.equal((await q("/privata.php", { biscotto })).t, "SEGRETISSIMA"); assert.equal((await q(`${S}?f=immagini.x.png`, { biscotto })).t, "0123456789"); passo("con la password si aprono");
const fisso = await entra(PASS, { biscotto: "riservata_abababab=sceltodaunaltro1234567890" }); assert.notEqual(fisso.biscotto, "riservata_abababab=sceltodaunaltro1234567890"); assert.equal((await q("/privata.php", { biscotto: "riservata_abababab=sceltodaunaltro1234567890" })).s, 401); passo("la sessione non la può scegliere un altro");
// percorsi
for (const f of ["../fuori.txt", "..%2Ffuori.txt", ".htaccess", "dati", "dati/file", "%00", "privata.html%00.png", "/etc/passwd", "index", "a.b/../../fuori.txt"]) assert.equal((await q(`${S}?f=${f}`, { biscotto })).s, 404, f);
assert.equal((await q(`${S}?f[]=x`, { biscotto })).s, 404); for (const i of ["../../x", "..", `${"a".repeat(32)}%0a`, "A".repeat(32), "f".repeat(32)]) assert.equal((await q(`${S}?scarica=${i}`, { biscotto })).s, 404, i); passo("nessun percorso porta fuori dalla cartella");
// gettone e origine
const con = { biscotto, testate: G };
assert.equal((await post("elimina", { id: "0".repeat(32) }, { biscotto })).s, 403); assert.equal((await post("elimina", {}, { biscotto, testate: { "X-Gettone": "x" } })).s, 403); assert.equal((await post("inizio", { nome: "a", grandezza: "1" }, { biscotto, testate: { ...G, Origin: "https://cattivo.it" } })).s, 403);
assert.equal((await entra(PASS, { testate: { Origin: "null" } })).s, 403); assert.equal((await q("/privata.php", { metodo: "POST", corpo: `utente=io&password=${encodeURIComponent(PASS)}`, testate: { ...modulo, Origin: "http://cattivo.it" } })).s, 403); passo("un altro sito non può dare comandi");
// carica
const pezzo = (id, da, b, o = con) => q(`${S}?fai=pezzo&id=${id}&da=${da}`, { metodo: "POST", corpo: b, ...o });
const carica = async (nome, b) => { const i = await post("inizio", { nome, grandezza: String(b.length) }, con); assert.equal(i.s, 200, i.t); if (b.length) assert.equal((await pezzo(i.j.id, 0, b)).j.finito, true); return i.j.id; };
const cattivo = Buffer.from("<?php echo 'ESEGUITO'; ?>");
for (const n of ["../../ombra.php", "x.php", ".htaccess", "a\r\nX-Male: 1.txt", "\u202Egnp.exe", "<script>.html", "", "..", "è".repeat(300) + ".pdf", "\xff\xfe"]) await carica(n, cattivo);
const suDisco = readdirSync(join(chiusa, "dati/file")); assert.ok(suDisco.every((f) => /^[0-9a-f]{32}\.(dati|scheda)$/.test(f)), suDisco.join()); assert.deepEqual(readdirSync(sito).sort(), ["fuori.txt", "index.html", "privata.php", cartellaRiservata(r), SERVIZIO].sort());
assert.equal(statSync(join(chiusa, "dati/file", suDisco.find((f) => f.endsWith(".dati")))).mode & 0o777, 0o600);
const elenco = (await q(`${S}?fai=stato`, con)).j.file; assert.equal(elenco.length, 10); assert.ok(elenco.every((f) => !/[\/\\\r\n<>\u202e]/.test(f.nome) && !f.nome.startsWith(".") && f.nome && Buffer.byteLength(f.nome) <= 190), JSON.stringify(elenco)); assert.equal(new Set(elenco.map((f) => f.nome)).size, 10);
for (const f of elenco) { const x = await q(`${S}?scarica=${f.id}`, { biscotto }); assert.equal(x.t, cattivo.toString()); assert.match(x.h["content-disposition"], /^attachment/); assert.equal(x.h["content-type"], "application/octet-stream"); assert.equal(x.h["x-male"], undefined); assert.equal(x.h["x-content-type-options"], "nosniff"); assert.equal((await q(`${S}?scarica=${f.id}`)).s, 401); }
for (const f of suDisco) assert.doesNotMatch((await q(`/${cartellaRiservata(r)}/dati/file/${f}`)).t, /^ESEGUITO/); assert.match(readFileSync(join(chiusa, "dati/.htaccess"), "utf8"), /denied/); passo("un programma caricato non si esegue, e i nomi strani si puliscono");
// pezzi
const { j: { id } } = await post("inizio", { nome: "a.txt", grandezza: "10" }, con);
assert.equal((await pezzo(id, 0, "01234")).j.qui, 5); const fuori = await pezzo(id, 0, "01234"); assert.deepEqual([fuori.s, fuori.j.qui], [409, 5]); assert.equal((await pezzo(id, 5, "5678901")).s, 400); assert.equal((await q(`${S}?scarica=${id}`, { biscotto })).s, 404);
assert.ok(!(await q(`${S}?fai=stato`, con)).j.file.some((f) => f.id === id)); assert.equal((await pezzo(id, 5, "56789")).j.finito, true); assert.equal((await pezzo(id, 10, "x")).s, 404); assert.equal((await q(`${S}?scarica=${id}`, { biscotto })).t, "0123456789"); passo("pezzi ripetuti, troppo lunghi o fuori posto");
const g = async (h) => { const x = await q(`${S}?scarica=${id}`, { biscotto, testate: { Range: h } }); return [x.s, x.t, x.h["content-range"]]; };
assert.deepEqual(await g("bytes=2-4"), [206, "234", "bytes 2-4/10"]); assert.deepEqual(await g("bytes=-3"), [206, "789", "bytes 7-9/10"]); assert.deepEqual(await g("bytes=8-99"), [206, "89", "bytes 8-9/10"]); assert.equal((await g("bytes=50-"))[0], 416); assert.equal((await g("bytes=x"))[0], 200); passo("si scarica anche a pezzi");
assert.equal((await post("inizio", { nome: "a", grandezza: String(2 * 1048576) }, con)).s, 413); for (const n of ["-1", "1e9", "9".repeat(16), ""]) assert.equal((await post("inizio", { nome: "a", grandezza: n }, con)).s, 400); passo("non si supera lo spazio scelto");
const lasciato = (await post("inizio", { nome: "a", grandezza: "900000" }, con)).j.id; assert.equal((await post("inizio", { nome: "b", grandezza: "100000" }, con)).s, 413); for (const x of ["attesa", "parte"]) utimesSync(join(chiusa, "dati/file", `${lasciato}.${x}`), 1e9, 1e9); assert.equal((await post("inizio", { nome: "b", grandezza: "100000" }, con)).s, 200); passo("i caricamenti lasciati a metà non occupano spazio per sempre");
assert.equal((await post("elimina", { id }, con)).s, 200); assert.equal((await q(`${S}?scarica=${id}`, { biscotto })).s, 404);
// senza https
const altrove = { testate: { Host: "www.esempio.it" } }; assert.equal((await entra(PASS, altrove)).s, 403); const chiede = await q("/privata.php", altrove); assert.doesNotMatch(chiede.t, /type="password"/); assert.match(chiede.t, /https:\/\/www\.esempio\.it\/privata\.php/); assert.doesNotMatch((await q("/privata.php", { testate: { Host: '"><script>x' } })).t, /<script>x/);
const dietro = await entra(PASS, { testate: { Host: "www.esempio.it", "X-Forwarded-Proto": "https" } }); assert.equal(dietro.s, 200); assert.match(dietro.h["set-cookie"].at(-1), /secure/i); passo("senza https la password non si chiede nemmeno");
// sessioni
const vai = (await entra()); assert.equal((await post("esci", {}, { biscotto: vai.biscotto, testate: { "X-Gettone": vai.j.gettone } })).s, 200); assert.equal((await q("/privata.php", { biscotto: vai.biscotto })).s, 401);
const cartS = join(chiusa, "dati/sessioni"), mia = join(cartS, `sess_${biscotto.split("=")[1]}`), dati = readFileSync(mia, "utf8"); writeFileSync(mia, dati.replace(/visto\|i:(\d+)/, (_, n) => `visto|i:${n - 3700}`)); assert.equal((await q("/privata.php", { biscotto })).s, 401); writeFileSync(mia, dati.replace(/\bda\|i:(\d+)/, (_, n) => `da|i:${n - 43300}`)); 
const x12 = await q("/privata.php", { biscotto }); const seconda = await entra(); passo("si esce, e la sessione scade");
metti({ ...r, impronta: impronta("Tutta un'altra", r.sale, r.giri) }); await new Promise((si) => setTimeout(si, 100)); assert.equal((await q("/privata.php", { biscotto: seconda.biscotto })).s, 401); metti(r); passo("cambiata la password, chi era dentro è fuori");
assert.equal(x12.s, 401);
// tentativi, anche tutti insieme
scorda(); const tanti = await Promise.all(Array.from({ length: 30 }, () => entra("sbagliata!!!"))); assert.equal(tanti.filter((x) => /sbagliati\./.test(x.j.errore)).length, 5); assert.equal(tanti.filter((x) => /Troppi/.test(x.j.errore)).length, 25);
assert.match((await entra()).j.errore, /Troppi tentativi sbagliati: riprova tra 1[45] minuti/); assert.match((await entra(PASS, { testate: { "X-Forwarded-For": "1.2.3.4" } })).j.errore, /Troppi/); const dove = join(chiusa, "dati/tentativi"), conto = join(dove, readdirSync(dove)[0]); writeFileSync(conto, `5 ${Math.floor(Date.now() / 1000) - 901}`); assert.equal((await entra()).s, 200); passo("dopo cinque password sbagliate si aspetta un quarto d'ora");
assert.equal((await entra("x", {}, "un altro")).j.errore, (await entra("sbagliata!!!")).j.errore); assert.equal((await entra("a".repeat(5000))).s, 403); passo("non dice quale dei due è sbagliato");
assert.doesNotMatch(registro, /PHP (Warning|Fatal|Notice|Deprecated|Parse)/); passo("PHP non segnala nulla"); process.exit(0);
