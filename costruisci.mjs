// SPDX-License-Identifier: GPL-3.0-only
// Dopo TypeScript: copia i file semplici e prepara il ponte per Claude.
import { build } from "esbuild";
import { packExtension } from "@anthropic-ai/mcpb";
import { cpSync, copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

copyFileSync("icona/icona.png", "dist/icona.png");
for (const f of ["index.html", "editor.css", "catalogo.json"]) copyFileSync(`src/${f}`, `dist/${f}`);

/** Le librerie finite davvero dentro ai file prodotti: sono quelle di cui va mostrata la licenza. */
const librerie = new Set();
async function impacchetta(opzioni) {
  const { metafile } = await build({ ...opzioni, metafile: true });
  for (const { inputs } of Object.values(metafile.outputs)) for (const [f, { bytesInOutput }] of Object.entries(inputs)) {
    const m = /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(f);
    if (m && bytesInOutput) librerie.add(m[1]);
  }
}

// Il ponte è un file solo, senza dipendenze: gira col Node di Claude o con l'app stessa.
rmSync("dist/ponte-mcp.js", { force: true });
await impacchetta({ entryPoints: ["src/ponte-mcp.ts"], outfile: "dist/ponte-mcp.cjs", bundle: true, platform: "node", target: "node18", format: "cjs", minify: true, legalComments: "eof" });

// La finestra, con dentro l'editor di codice (CodeMirror).
await impacchetta({ entryPoints: ["src/editor.ts"], outfile: "dist/editor.js", bundle: true, allowOverwrite: true, platform: "browser", target: "chrome140", format: "esm", minify: true, legalComments: "eof" });

// Anche il programma diventa un file solo, con dentro le librerie per pubblicare. (Le parti native di ssh2 sono facoltative.)
await impacchetta({
  entryPoints: ["src/main.ts"], outfile: "dist/main.js", bundle: true, allowOverwrite: true, platform: "node", target: "node22", format: "esm", legalComments: "eof",
  external: ["electron", "cpu-features", "*.node"], banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});

// Le licenze: l'elenco per la finestra Informazioni, e i testi interi, che chi distribuisce il programma deve includere.
const componenti = [...librerie].map((dove) => {
  const p = JSON.parse(readFileSync(join(dove, "package.json"), "utf8")), file = readdirSync(dove).filter((f) => /^(licen[cs]e|copying|notice)/i.test(f));
  const licenza = typeof p.license === "string" ? p.license : p.licenses?.map((l) => l.type).join(" o ") ?? "";
  if (!licenza && !file.length) throw new Error(`Non trovo la licenza di ${p.name}`);
  return { nome: p.name, versione: p.version, licenza, testo: file.map((f) => readFileSync(join(dove, f), "utf8").trim()).join("\n\n") };
}).sort((a, b) => a.nome.localeCompare(b.nome));
for (const c of componenti) if (!c.testo) console.warn(`senza testo della licenza: ${c.nome} (${c.licenza})`);
// Electron si scarica al primo uso: dopo un "npm ci" pulito qui può ancora mancare.
if (!existsSync("node_modules/electron/dist/LICENSE")) execFileSync(process.execPath, ["node_modules/electron/install.js"], { stdio: "inherit" });
for (const [da, a] of [["LICENSE", "licenza-electron.txt"], ["LICENSES.chromium.html", "licenze-chromium.html"]]) copyFileSync(`node_modules/electron/dist/${da}`, `dist/${a}`);
componenti.push({ nome: "Simple Icons", versione: "16.42.0", licenza: "CC0-1.0", testo: "Le icone dei social (tranne LinkedIn) vengono da Simple Icons, https://simpleicons.org, di pubblico dominio con CC0 1.0:\nhttps://creativecommons.org/publicdomain/zero/1.0/legalcode\nI marchi sono dei rispettivi proprietari." });
writeFileSync("dist/componenti.json", JSON.stringify(componenti.map(({ testo, ...c }) => c)));
writeFileSync("dist/licenza-visiweb.txt", `${readFileSync("ECCEZIONE.md", "utf8")}\n${"=".repeat(70)}\n\n${readFileSync("LICENSE", "utf8")}`);
writeFileSync("dist/licenze.txt", "VisiWeb contiene questi componenti liberi.\nElectron e Chromium hanno le loro licenze a parte.\n\n" + componenti.map((c) => `${"=".repeat(70)}\n${c.nome} ${c.versione} (${c.licenza})\n${"=".repeat(70)}\n\n${c.testo}\n`).join("\n"));

// I modelli già pronti, con le licenze dei loro font. (Si rifanno con: node modelli/crea.mjs)
rmSync("dist/modelli", { recursive: true, force: true });
cpSync("modelli/pronti", "dist/modelli", { recursive: true });
const caratteri = readdirSync("modelli/font").filter((f) => existsSync(`modelli/font/${f}/OFL.txt`));
writeFileSync("dist/licenze-font.txt", "I modelli di sito contengono questi caratteri, liberi con la SIL Open Font License.\n\n" + caratteri.map((f) => `${"=".repeat(70)}\n${JSON.parse(readFileSync(`modelli/font/${f}/famiglia.json`, "utf8")).nome ?? f}\n${"=".repeat(70)}\n\n${readFileSync(`modelli/font/${f}/OFL.txt`, "utf8").trim()}\n`).join("\n"));

// Lo stesso ponte, impacchettato per installarlo nell'app Claude con un clic.
const { version, description } = JSON.parse(readFileSync("package.json", "utf8"));
const cartella = mkdtempSync(join(tmpdir(), "mcpb-"));
copyFileSync("dist/ponte-mcp.cjs", join(cartella, "ponte-mcp.cjs"));
copyFileSync("dist/licenze.txt", join(cartella, "licenze.txt"));
copyFileSync("dist/licenza-visiweb.txt", join(cartella, "licenza-visiweb.txt"));
writeFileSync(join(cartella, "manifest.json"), JSON.stringify({
  manifest_version: "0.3", name: "editor-visivo", display_name: "VisiWeb", version, description, license: "GPL-3.0-only",
  author: { name: "VisiWeb" },
  server: { type: "node", entry_point: "ponte-mcp.cjs", mcp_config: { command: "node", args: ["${__dirname}/ponte-mcp.cjs"] } },
  tools_generated: true,
  compatibility: { platforms: ["darwin", "win32", "linux"], runtimes: { node: ">=18" } },
}, null, 2));
const fatto = await packExtension({ extensionPath: cartella, outputPath: "dist/editor-visivo.mcpb", silent: true });
rmSync(cartella, { recursive: true });
if (!fatto) throw new Error("Pacchetto per Claude non riuscito");
