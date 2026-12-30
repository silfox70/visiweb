// SPDX-License-Identifier: GPL-3.0-only
// La finestra "Caratteri": i font del progetto e il catalogo da cui prenderne altri.
import type { Faccia, Famiglia, Risorse } from "./modello.js";
import type { VoceCatalogo } from "./ponte.js";

interface Contesto {
  famiglie(): { famiglia: Famiglia; usi: number }[];
  dati(file: string): string;
  aggiungi(f: Famiglia, dati: Risorse): void;
  importa(file: File): Promise<void>;
  avvisa(testo: string): void;
  togli(nome: string): void;
  usa(id: string, nome: string): void;
}

const CONSIGLIATI = [
  "Archivo", "Hanken Grotesk", "Space Grotesk", "Inter", "IBM Plex Sans", "Work Sans", "DM Sans", "Montserrat", "Roboto", "Open Sans", "Lato", "Oswald", "Bebas Neue",
  "Source Serif 4", "Playfair Display", "Lora", "Merriweather", "EB Garamond", "Libre Baskerville", "IBM Plex Mono", "Share Tech Mono", "VT323", "Press Start 2P", "Silkscreen",
  "Caveat", "Pacifico",
];

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const finestra = $<HTMLDialogElement>("caratteri"), elenco = $("elenco-font");
const cerca = $<HTMLInputElement>("cerca-font"), categoria = $<HTMLSelectElement>("categoria-font");
let c: Contesto;
let catalogo: VoceCatalogo[] = [];
let perTesto: string | null = null; // il testo a cui dare il font scelto

// ---------- Mostrare ogni nome con il suo font ----------

const caricati = new Map<string, Promise<string>>();

/** Carica un font solo per questa finestra. Restituisce il nome provvisorio con cui usarlo. */
function carica(chiave: string, prendi: () => Promise<string>): Promise<string> {
  let p = caricati.get(chiave);
  if (!p) {
    const nome = `mostra-${caricati.size}`;
    p = prendi().then(async (dati) => {
      document.fonts.add(await new FontFace(nome, `url(${dati})`).load());
      return nome;
    });
    caricati.set(chiave, p);
    p.catch(() => caricati.delete(chiave)); // si potrà riprovare
  }
  return p;
}

let attivi = 0;
const inFila: (() => void)[] = [];
/** Al massimo sei richieste insieme, per non intasare la rete mentre si scorre. */
async function aTurno<T>(f: () => Promise<T>): Promise<T> {
  if (attivi >= 6) await new Promise<void>((si) => inFila.push(si));
  attivi++;
  try { return await f(); } finally { attivi--; inFila.shift()?.(); }
}

const occhio = new IntersectionObserver((viste) => {
  for (const v of viste) {
    if (!v.isIntersecting) continue;
    occhio.unobserve(v.target);
    const b = v.target as HTMLElement, nome = b.textContent!;
    carica(`catalogo ${nome}`, () => aTurno(async () => {
      const r = await window.ponte.anteprimaFont(nome);
      if ("errore" in r) throw new Error(r.errore);
      return r.ok;
    })).then((f) => { b.style.fontFamily = f; }, () => { /* resta scritto col carattere normale */ });
  }
}, { root: elenco, rootMargin: "200px" });

// ---------- Elenchi ----------

function bottone(testo: string, f: () => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.textContent = testo;
  b.addEventListener("click", f);
  return b;
}

function descrivi(facce: Faccia[]): string {
  const variabile = facce.find((f) => f.pesoMin !== f.pesoMax);
  const pesi = new Set(facce.map((f) => f.pesoMin)).size;
  return (variabile ? `pesi da ${variabile.pesoMin} a ${variabile.pesoMax}` : pesi === 1 ? "un peso" : `${pesi} pesi`)
    + (facce.some((f) => f.corsivo) ? ", con corsivo" : "");
}

function mostraProgetto(): void {
  const famiglie = c.famiglie();
  $("nel-progetto").querySelector("ul")!.replaceChildren(...famiglie.map(({ famiglia, usi }) => {
    const li = document.createElement("li"), b = document.createElement("b"), s = document.createElement("small"), div = document.createElement("div");
    b.textContent = famiglia.nome;
    s.textContent = `${descrivi(famiglia.facce)}${usi ? `, usato in ${usi} ${usi === 1 ? "testo" : "testi"}` : ""}`;
    const normali = famiglia.facce.filter((f) => !f.corsivo);
    const { file } = (normali.length ? normali : famiglia.facce).reduce((x, y) => (Math.abs(y.pesoMin - 400) < Math.abs(x.pesoMin - 400) ? y : x));
    void carica(`progetto ${c.dati(file).length} ${file}`, async () => c.dati(file)).then((f) => { b.style.fontFamily = f; }, () => {});
    if (perTesto) div.append(bottone("Usa", () => { c.usa(perTesto!, famiglia.nome); finestra.close(); }));
    const via = bottone("Togli", () => { c.togli(famiglia.nome); mostraProgetto(); mostraCatalogo(); });
    via.disabled = usi > 0;
    if (usi) via.title = "Prima cambia il carattere dei testi che lo usano";
    div.append(via);
    li.append(b, s, div);
    return li;
  }));
  if (!famiglie.length) {
    const li = document.createElement("li");
    li.textContent = "Ancora nessuno.";
    $("nel-progetto").querySelector("ul")!.append(li);
  }
}

let trovati: VoceCatalogo[] = [];

function mostraCatalogo(): void {
  const testo = cerca.value.trim().toLowerCase(), quale = categoria.value;
  trovati = !testo && !quale
    ? CONSIGLIATI.map((n) => catalogo.find((v) => v[0] === n)).filter((v) => v !== undefined)
    : catalogo.filter((v) => v[0].toLowerCase().includes(testo) && (!quale || quale === "*" || v[1] === quale));
  occhio.disconnect();
  elenco.replaceChildren();
  elenco.scrollTop = 0;
  altri();
  if (!trovati.length) elenco.textContent = "Nessun font con questo nome.";
}

function altri(): void {
  const presenti = new Set(c.famiglie().map((f) => f.famiglia.nome));
  for (const [nome, , pesi, corsivi] of trovati.slice(elenco.children.length, elenco.children.length + 40)) {
    const li = document.createElement("li"), b = document.createElement("b"), s = document.createElement("small");
    b.textContent = nome;
    s.textContent = `${nome}, ${pesi.length === 1 ? "un peso" : `${pesi.length} pesi`}${corsivi.length ? ", con corsivo" : ""}`;
    const aggiungi = bottone(presenti.has(nome) ? "Nel progetto" : perTesto ? "Usa" : "Aggiungi", () => void prendi(nome, aggiungi));
    aggiungi.disabled = presenti.has(nome);
    li.append(b, s, aggiungi);
    elenco.append(li);
    occhio.observe(b);
  }
}

async function prendi(nome: string, b: HTMLButtonElement): Promise<void> {
  const prima = b.textContent, testo = perTesto;
  b.disabled = true;
  b.textContent = "Scarico…";
  const r = await window.ponte.scaricaFont(nome);
  if ("errore" in r) {
    b.disabled = false;
    b.textContent = prima;
    s(b, r.errore);
    return;
  }
  c.aggiungi(r.ok.famiglia, r.ok.dati);
  b.textContent = "Nel progetto";
  if (testo && finestra.open) { c.usa(testo, nome); finestra.close(); }
  mostraProgetto();
}
/** L'errore si scrive accanto al font: gli avvisi della finestra principale qui sotto non si vedono. */
const s = (b: HTMLButtonElement, testo: string) => { b.closest("li")!.querySelector("small")!.textContent = testo; };

export function apriCaratteri(testo: string | null): void {
  perTesto = testo;
  finestra.showModal();
  mostraProgetto();
  mostraCatalogo();
  cerca.focus();
}

export function preparaCaratteri(contesto: Contesto): void {
  c = contesto;
  void window.ponte.catalogo().then((v) => { catalogo = v; });
  finestra.querySelector("[data-chiudi]")!.addEventListener("click", () => finestra.close());
  cerca.addEventListener("input", mostraCatalogo);
  categoria.addEventListener("change", mostraCatalogo);
  elenco.addEventListener("scroll", () => {
    if (elenco.scrollTop + elenco.clientHeight > elenco.scrollHeight - 400 && elenco.children.length < trovati.length) altri();
  });
  const file = $<HTMLInputElement>("scegli-font");
  $("importa-font").addEventListener("click", () => file.click());
  file.addEventListener("change", async () => {
    for (const f of [...file.files ?? []]) await c.importa(f);
    file.value = "";
    mostraProgetto();
  });
}
