// SPDX-License-Identifier: GPL-3.0-only
// Prende i font gratuiti da Google Fonts e li mette nel progetto.
// Così il sito finito non chiama mai Google: i file sono accanto alla pagina.
import { net } from "electron";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { nomeFile } from "./modello.js";
import type { Faccia, Famiglia, Risorse } from "./modello.js";

type Voce = [nome: string, categoria: "s" | "r" | "d" | "h" | "m", pesi: number[], corsivi: number[]];
export const catalogo = JSON.parse(readFileSync(join(import.meta.dirname, "catalogo.json"), "utf8")) as Voce[];
const GENERICO = { s: "sans-serif", r: "serif", d: "sans-serif", h: "cursive", m: "monospace" };
// Serve un browser moderno perché Google risponda con file WOFF2.
const CHI = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

/** Molti file non dicono se hanno le grazie; se il font è nel catalogo lo si sa da lì. */
export function genericoNoto(nome: string): string | undefined {
  const v = catalogo.find((x) => x[0] === nome);
  return v && GENERICO[v[1]];
}

async function prendi(url: string): Promise<Response> {
  if (!/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) throw new Error("Indirizzo non previsto.");
  let r: Response;
  try {
    r = await net.fetch(url, { headers: { "User-Agent": CHI }, signal: AbortSignal.timeout(20000), credentials: "omit" });
  } catch { throw new Error("Non riesco a raggiungere Google Fonts. Controlla la connessione."); }
  if (!r.ok) throw new Error(`Google Fonts ha risposto con un errore (${r.status}).`);
  return r;
}
const inDati = async (url: string) => `data:font/woff2;base64,${Buffer.from(await (await prendi(url)).arrayBuffer()).toString("base64")}`;

function voce(nome: string): Voce {
  const v = catalogo.find((x) => x[0].toLowerCase() === nome.toLowerCase());
  if (!v) throw new Error(`"${nome}" non è nel catalogo.`);
  return v;
}

/** Solo le lettere del nome, per mostrarlo nell'elenco: pochi KB. */
export async function anteprimaFont(nome: string): Promise<string> {
  const [vero, , pesi] = voce(nome), peso = pesi.includes(400) ? 400 : pesi[0];
  const css = await (await prendi(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(vero)}:wght@${peso}&text=${encodeURIComponent(vero)}`)).text();
  const url = /url\((https:[^)]+)\)/.exec(css);
  if (!url) throw new Error("Anteprima non disponibile.");
  return inDati(url[1]);
}

export async function scaricaFont(nome: string): Promise<{ famiglia: Famiglia; dati: Risorse }> {
  const [vero, categoria, pesi, corsivi] = voce(nome);
  const stili = corsivi.length ? "ital,wght@" + [...pesi.map((p) => `0,${p}`), ...corsivi.map((p) => `1,${p}`)].join(";") : "wght@" + pesi.join(";");
  const css = await (await prendi(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(vero)}:${stili}`)).text();

  // Un font variabile usa lo stesso file per tutti i pesi: qui si riuniscono.
  const perUrl = new Map<string, Faccia>(), base = nomeFile(vero, "font");
  for (const [, gruppo, corpo] of css.matchAll(/\/\* ([\w-]+) \*\/\s*@font-face \{([^}]+)\}/g)) {
    if (gruppo !== "latin" && gruppo !== "latin-ext") continue;
    const leggi = (r: RegExp) => r.exec(corpo)?.[1] ?? "";
    const url = leggi(/url\(([^)]+)\)/), peso = Number(leggi(/font-weight: (\d+)/)), corsivo = leggi(/font-style: (\w+)/) === "italic";
    const gia = perUrl.get(url);
    if (gia) { gia.pesoMin = Math.min(gia.pesoMin, peso); gia.pesoMax = Math.max(gia.pesoMax, peso); }
    else perUrl.set(url, { file: gruppo, pesoMin: peso, pesoMax: peso, corsivo, intervallo: leggi(/unicode-range: ([^;]+)/) });
  }
  if (!perUrl.size) throw new Error(`Google Fonts non ha dato file per "${vero}".`);
  const dati: Risorse = {};
  await Promise.all([...perUrl].map(async ([url, f]) => {
    const pesiNome = f.pesoMin === f.pesoMax ? f.pesoMin : "variabile";
    f.file = `${base}-${pesiNome}${f.corsivo ? "-corsivo" : ""}${f.file === "latin" ? "" : "-ext"}.woff2`;
    dati[f.file] = await inDati(url);
  }));
  // Prima il latino di base, poi le lettere aggiuntive.
  const facce = [...perUrl.values()].sort((a, b) => Number(a.corsivo) - Number(b.corsivo) || a.pesoMin - b.pesoMin || a.file.localeCompare(b.file));
  return { famiglia: { nome: vero, generico: GENERICO[categoria], facce }, dati };
}
