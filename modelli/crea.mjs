// SPDX-License-Identifier: GPL-3.0-only
// Costruisce i modelli in pronti/: node modelli/crea.mjs [NOME…]. I font arrivano da Google Fonts, con la loro licenza.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
const qui = import.meta.dirname, pronti = join(qui, "pronti"), prova = process.env.PROVA ?? mkdtempSync(join(tmpdir(), "modelli-")), cassa = mkdtempSync(join(tmpdir(), "motore-"));
await build({ entryPoints: [join(qui, "../src/modello.ts"), join(qui, "../src/dotazione.ts"), join(qui, "../src/stili.ts"), join(qui, "../src/googlefont.ts"), join(qui, "../src/raccolte.ts")], bundle: true, platform: "node", format: "esm", outdir: cassa, logLevel: "error", plugins: [{ name: "senza-electron", setup(b) { b.onResolve({ filter: /^electron$/ }, () => ({ path: "e", namespace: "finto" })); b.onLoad({ filter: /.*/, namespace: "finto" }, () => ({ contents: "export const net = { fetch };" })); } }] });
writeFileSync(join(cassa, "catalogo.json"), readFileSync(join(qui, "../src/catalogo.json")));
const m = await import(join(cassa, "modello.js")), { generaScript } = await import(join(cassa, "dotazione.js")), { scaricaFont } = await import(join(cassa, "googlefont.js")), { espandi, riempi } = await import(join(cassa, "raccolte.js")), { raccogliColori, raccogliStili } = await import(join(cassa, "stili.js"));
const dep = join(qui, "font"); mkdirSync(dep, { recursive: true });
/** Un font si scarica una volta sola; la licenza OFL va distribuita con lui. */
async function font(nome) {
  const base = nome.toLowerCase().replaceAll(" ", ""), dove = join(dep, base), scheda = join(dove, "famiglia.json");
  if (!existsSync(scheda)) {
    const { famiglia, dati } = await scaricaFont(nome), r = await fetch(`https://raw.githubusercontent.com/google/fonts/main/ofl/${base}/OFL.txt`);
    if (!r.ok) throw new Error(`Licenza di ${nome}: ${r.status}`);
    mkdirSync(dove, { recursive: true }); writeFileSync(join(dove, "OFL.txt"), await r.text());
    for (const [f, d] of Object.entries(dati)) writeFileSync(join(dove, f), Buffer.from(d.split(",")[1], "base64"));
    writeFileSync(scheda, JSON.stringify(famiglia));
  }
  return [JSON.parse(readFileSync(scheda, "utf8")), dove];
}
/** Ogni modello nasce con i suoi colori e stili condivisi: cambiarne uno cambia tutto il sito. */
const conStili = (s) => { raccogliColori(s); raccogliStili(s); riempi(s); return m.leggiSito(s); };
const nomi = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(qui).filter((f) => /^\d-/.test(f)).map((f) => f.slice(0, -4));
const pagine = [];
for (const n of nomi) {
  const { default: modello } = await import(join(qui, `${n}.mjs`)), dove = join(pronti, n), fuori = join(prova, n);
  for (const d of [dove, fuori]) rmSync(d, { recursive: true, force: true });
  const presi = await Promise.all(modello.font.map(font)), s = conStili(m.leggiSito({ ...modello.sito, font: presi.map(([f]) => f) })), usati = m.fileProgetto(s), risorse = modello.risorse;
  const metti = (d, f, b) => { mkdirSync(join(d, f, ".."), { recursive: true }); writeFileSync(join(d, f), b); };
  for (const d of [dove, fuori]) {
    // Nel modello solo le facce che servono: il corsivo o le lettere in più pesano.
    for (const f of usati.immagini) metti(d, `immagini/${f}`, risorse[f] ?? readFileSync(join(qui, "immagini", f)));
    for (const f of usati.media) metti(d, `media/${f}`, risorse[f] ?? readFileSync(join(qui, "immagini", f)));
    presi.forEach(([fam, da]) => fam.facce.forEach((x) => metti(d, `font/${x.file}`, readFileSync(join(da, x.file)))));
  }
  metti(dove, "progetto.json", JSON.stringify(s, null, 1)); metti(dove, "modello.json", JSON.stringify({ nome: modello.nome, descrizione: modello.descrizione }));
  const parti = new Set(), v = espandi(s), nf = m.nomiFile(v); // una pagina per ogni voce, come sul sito
  for (const p of v.pagine) { for (const x of m.partiScript(v, p)) parti.add(x); const f = nf.get(p.id); metti(fuori, `${f}.html`, m.inTesto(m.generaHtml(v, p))); metti(fuori, m.fileCss(f), m.inTesto(m.generaCss(v, p))); pagine.push({ modello: n, file: join(fuori, `${f}.html`), larghezza: p.larghezza, altezza: p.altezza, foto: join(prova, `${n}-${f}.png`), ...(f === "index" ? { anteprima: join(dove, "anteprima.jpg") } : {}) }); }
  if (parti.size) metti(fuori, "sito.js", generaScript(parti));
}
writeFileSync(join(prova, "pagine.json"), JSON.stringify(pagine));
const r = spawnSync("node_modules/.bin/electron", ["--no-sandbox", join(qui, "foto.cjs"), join(prova, "pagine.json")], { stdio: ["ignore", "inherit", "pipe"], cwd: join(qui, "..") });
if (r.status) { console.log(String(r.stderr).slice(-2000)); process.exit(1); }
