// SPDX-License-Identifier: GPL-3.0-only
// La parte dell'editor che ascolta Claude. Riceve una riga JSON per richiesta e risponde con una riga.
import { chmodSync, mkdirSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import type { Server } from "node:net";
import { dirname } from "node:path";
import { percorsoPresa } from "./presa.js";

export type Contenuto = { type: "text"; text: string } | { type: "image"; mimeType: string; data: string };
export type Esecutore = (nome: string, argomenti: Record<string, unknown>) => Promise<Contenuto[]>;

let server: Server | null = null;
let coda: Promise<unknown> = Promise.resolve(); // una richiesta alla volta, nell'ordine di arrivo

export async function accendiMcp(esegui: Esecutore): Promise<void> {
  if (server) return;
  const presa = percorsoPresa(), file = process.platform !== "win32";
  if (file) { mkdirSync(dirname(presa), { recursive: true }); rmSync(presa, { force: true }); }
  const s = createServer((filo) => {
    let arrivato = "";
    filo.setEncoding("utf8");
    filo.on("error", () => { /* Claude ha chiuso prima della risposta */ });
    filo.on("data", (pezzo: string) => {
      arrivato += pezzo;
      if (arrivato.length > 80_000_000) { filo.destroy(); return; }
      if (!pezzo.includes("\n")) return;
      const riga = arrivato.slice(0, arrivato.indexOf("\n"));
      filo.removeAllListeners("data");
      const lavoro = coda.then(async () => {
        const { strumento, argomenti } = JSON.parse(riga) as { strumento: string; argomenti: Record<string, unknown> };
        return esegui(strumento, argomenti ?? {});
      });
      coda = lavoro.catch(() => {});
      lavoro.then((contenuto) => ({ contenuto }), (e: Error) => ({ errore: e.message }))
        .then((r) => filo.end(JSON.stringify(r) + "\n"));
    });
  });
  await new Promise<void>((si, no) => { s.once("error", no); s.listen(presa, si); });
  if (file) chmodSync(presa, 0o600); // solo per chi usa questo account
  server = s;
}

export async function spegniMcp(): Promise<void> {
  server?.close();
  server = null;
}
