// SPDX-License-Identifier: GPL-3.0-only
// La finestra che chiede dove porta un link.
import { leggiLink } from "./modello.js";
import { paroleDi, raccoltaDi, vociCollegabili } from "./raccolte.js";
import type { Sito } from "./modello.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Il link scelto, null per toglierlo, undefined se si rinuncia. */
export function chiediLink(sito: Sito, qui: string, ora: string | undefined, parole: boolean, file: { nomi: string[]; carica(): Promise<string | null> }): Promise<string | null | undefined> {
  const finestra = $<HTMLDialogElement>("link"), dove = $<HTMLSelectElement>("link-dove"), testo = $<HTMLInputElement>("link-indirizzo"), errore = $("link-errore");
  const mia = raccoltaDi(sito, sito.pagine.find((p) => p.id === qui) ?? {});
  const togli = $<HTMLButtonElement>("link-togli");
  $("titolo-link").textContent = parole ? "Link sulle parole selezionate" : "Link";
  dove.replaceChildren(
    new Option("Home, la pagina di ingresso", "pagina:home"),
    ...sito.pagine.map((p) => new Option(`Pagina: ${p.nome}${p.id === qui ? " (questa)" : ""}`, `pagina:${p.id}`)),
    ...(mia ? [new Option(paroleDi(mia).prima, "voce:prima"), new Option(paroleDi(mia).dopo, "voce:dopo")] : []),
    ...vociCollegabili(sito).map(([v, t]) => new Option(t, v)),
    new Option("Un altro sito, un'email o un telefono", ""),
    ...file.nomi.map((f) => new Option(`Scarica: ${f}`, `file:${f}`)),
    new Option("Scarica un file dal computer…", "+"),
  );
  const altra = sito.pagine.find((p) => p.id !== qui);
  dove.value = ora ? (/^(pagina|file|voce):/.test(ora) ? ora : "") : altra ? `pagina:${altra.id}` : "";
  testo.value = ora && !/^(pagina|file|voce):/.test(ora) ? ora.replace(/^(mailto|tel):/, "") : "";
  errore.textContent = "";
  togli.hidden = !ora;
  const mostra = () => { $("link-altro").hidden = dove.value !== ""; if (!dove.value) testo.focus(); };

  return new Promise((si) => {
    const fine = new AbortController(), ascolta = { signal: fine.signal };
    let scelta: string | null | undefined;
    const chiudi = (v: string | null | undefined) => { scelta = v; finestra.close(); };
    dove.addEventListener("change", mostra, ascolta);
    togli.addEventListener("click", () => chiudi(null), ascolta);
    finestra.querySelector("[data-chiudi]")!.addEventListener("click", () => finestra.close(), ascolta);
    $("link-modulo").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (dove.value === "+") { const f = await file.carica(); if (f && finestra.open) chiudi(`file:${f}`); return; }
      const link = dove.value || leggiLink(testo.value);
      if (link) chiudi(link);
      else errore.textContent = "Scrivi un indirizzo come www.esempio.it, un'email o un numero di telefono.";
    }, ascolta);
    finestra.addEventListener("close", () => { fine.abort(); si(scelta); }, ascolta);
    finestra.showModal();
    mostra();
  });
}
