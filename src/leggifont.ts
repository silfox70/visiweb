// SPDX-License-Identifier: GPL-3.0-only
// Legge nome, peso e stile da un file di font, così chi importa non deve scriverli a mano.
import { brotliDecompressSync, inflateSync } from "node:zlib";
import { NOME_FAMIGLIA } from "./modello.js";

export interface DatiFont {
  nome: string; generico: string; estensione: string; pesoMin: number; pesoMax: number; corsivo: boolean; vietato: boolean;
}

const MASSIMO = 60_000_000;
const TABELLE = ("cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX " +
  "vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar " +
  "hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill").match(/.{4}( |$)/g)!.map((t) => t.slice(0, 4));

function tabelle(b: Buffer): { estensione: string; prendi: (nome: string) => Buffer | undefined } {
  const firma = b.toString("latin1", 0, 4), trovate = new Map<string, () => Buffer>();
  let estensione: string;
  if (firma === "wOF2") {
    estensione = "woff2";
    if (b.toString("latin1", 4, 8) === "ttcf") throw new Error("È una raccolta di più font: serve un file per ogni font.");
    let i = 48;
    const numero = () => { // UIntBase128
      let n = 0;
      for (let k = 0; k < 5; k++) { const x = b[i++]; n = n * 128 + (x & 127); if (!(x & 128)) return n; }
      throw new Error("File danneggiato.");
    };
    const elenco: [string, number][] = [];
    for (let t = 0; t < b.readUInt16BE(12); t++) {
      const f = b[i++], indice = f & 63, versione = f >> 6;
      let nome = TABELLE[indice];
      if (indice === 63) { nome = b.toString("latin1", i, i + 4); i += 4; }
      let lunga = numero();
      if (nome === "glyf" || nome === "loca" ? versione !== 3 : versione !== 0) lunga = numero();
      elenco.push([nome, lunga]);
    }
    const tutto = brotliDecompressSync(b.subarray(i, i + b.readUInt32BE(20)), { maxOutputLength: MASSIMO });
    let da = 0;
    for (const [nome, lunga] of elenco) { const inizio = da; trovate.set(nome, () => tutto.subarray(inizio, inizio + lunga)); da += lunga; }
  } else if (firma === "wOFF") {
    estensione = "woff";
    for (let t = 0; t < b.readUInt16BE(12); t++) {
      const i = 44 + t * 20, da = b.readUInt32BE(i + 4), corta = b.readUInt32BE(i + 8), lunga = b.readUInt32BE(i + 12);
      const pezzo = b.subarray(da, da + corta);
      trovate.set(b.toString("latin1", i, i + 4), () => (corta < lunga ? inflateSync(pezzo, { maxOutputLength: MASSIMO }) : pezzo));
    }
  } else if (firma === "OTTO" || firma === "true" || firma === "\0\x01\0\0") {
    estensione = firma === "OTTO" ? "otf" : "ttf";
    for (let t = 0; t < b.readUInt16BE(4); t++) {
      const i = 12 + t * 16, da = b.readUInt32BE(i + 8), lunga = b.readUInt32BE(i + 12);
      trovate.set(b.toString("latin1", i, i + 4), () => b.subarray(da, da + lunga));
    }
  } else if (firma === "ttcf") throw new Error("È una raccolta di più font (.ttc): serve un file per ogni font.");
  else throw new Error("Non è un font leggibile: servono file TTF, OTF, WOFF o WOFF2.");
  return { estensione, prendi: (nome) => trovate.get(nome)?.() };
}

function nomeFamiglia(t: Buffer): string | undefined {
  const testi = t.readUInt16BE(4), nomi = new Map<number, string>();
  for (let k = 0; k < t.readUInt16BE(2); k++) {
    const i = 6 + k * 12, piattaforma = t.readUInt16BE(i), lingua = t.readUInt16BE(i + 4), id = t.readUInt16BE(i + 6);
    if (id !== 1 && id !== 16) continue;
    const pezzo = t.subarray(testi + t.readUInt16BE(i + 10), testi + t.readUInt16BE(i + 10) + t.readUInt16BE(i + 8));
    const testo = piattaforma === 1 ? pezzo.toString("latin1") : new TextDecoder("utf-16be").decode(pezzo);
    if (!nomi.has(id) || (piattaforma === 3 && lingua === 0x409)) nomi.set(id, testo); // meglio il nome inglese
  }
  return nomi.get(16) ?? nomi.get(1);
}

export function leggiFont(b: Buffer): DatiFont {
  try {
    const { estensione, prendi } = tabelle(b);
    const nomi = prendi("name"), os2 = prendi("OS/2"), post = prendi("post"), fvar = prendi("fvar");
    const nome = (nomi && nomeFamiglia(nomi) || "").replace(/[^\p{L}\p{N} ._+&'-]/gu, "").trim().slice(0, 80);
    if (!NOME_FAMIGLIA.test(nome)) throw new Error("Nel file manca il nome del font.");
    let peso = os2?.readUInt16BE(4) || 400;
    if (peso < 10) peso *= 100; // alcuni font vecchi usano 4 per dire 400
    peso = Math.min(1000, peso);
    let pesoMin = peso, pesoMax = peso;
    if (fvar) for (let k = 0; k < fvar.readUInt16BE(8); k++) {
      const i = fvar.readUInt16BE(4) + k * fvar.readUInt16BE(10);
      if (fvar.toString("latin1", i, i + 4) !== "wght") continue;
      pesoMin = Math.max(1, Math.round(fvar.readInt32BE(i + 4) / 65536));
      pesoMax = Math.min(1000, Math.round(fvar.readInt32BE(i + 12) / 65536));
    }
    const segni = os2 ? os2.readUInt16BE(62) : 0, [tipo, grazie] = os2 ? [os2[32], os2[33]] : [0, 0];
    return {
      nome, estensione, pesoMin, pesoMax, corsivo: (segni & 1) !== 0 || (segni & 512) !== 0,
      generico: post?.readUInt32BE(12) ? "monospace" : tipo === 3 ? "cursive" : tipo === 2 && grazie >= 2 && grazie <= 10 ? "serif" : "sans-serif",
      vietato: os2 ? (os2.readUInt16BE(8) & 15) === 2 : false,
    };
  } catch (e) {
    throw e instanceof RangeError || (e as NodeJS.ErrnoException).code ? new Error("Il file del font è danneggiato.") : e;
  }
}
