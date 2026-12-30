// SPDX-License-Identifier: GPL-3.0-only
// La finestra "Colori e stili": un cambio qui si vede subito in tutto il sito.
import { CARATTERI, pesiDi, pesoVicino } from "./modello.js";
import type { ColoreSito, Sito, StileTesto } from "./modello.js";
import { cambiaColore, cambiaFont, cambiaStile, fontUsati, MASSIMI, nomeColore, nuovoIdDi, raccogliColori, raccogliStili, usiColore, usiStile } from "./stili.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export interface ContestoStili { sito: () => Sito; mostra: () => void; registra: () => void; concludi: () => void; avvisa: (t: string) => void; pila: (carattere: string) => string; pesi: Record<number, string> }

const crea = <K extends keyof HTMLElementTagNameMap>(tipo: K, testo = "", classe = "") => { const n = document.createElement(tipo); n.textContent = testo; n.className = classe; return n; };
function bottone(testo: string, nome: string, f: () => void): HTMLButtonElement {
  const b = crea("button", testo);
  b.type = "button"; b.title = nome; b.setAttribute("aria-label", nome);
  b.addEventListener("click", f);
  return b;
}
const volte = (n: number) => (n === 1 ? "1 volta" : `${n} volte`);

export function preparaStili(c: ContestoStili): { apri: () => void; aggiorna: () => void } {
  const finestra = $<HTMLDialogElement>("stili"), aperti = new Set<string>();
  /** Un campo che cambia dal vivo, e scrive nella storia quando si lascia. */
  const vivo = (i: HTMLInputElement | HTMLSelectElement, f: () => void) => {
    i.addEventListener("input", () => { if (i.checkValidity() && i.value !== "") { f(); c.mostra(); } });
    i.addEventListener("change", () => { c.registra(); aggiorna(); });
  };
  const nome = (x: ColoreSito | StileTesto) => {
    const i = crea("input");
    i.value = x.nome; i.maxLength = 40; i.setAttribute("aria-label", "Nome");
    const id = x.id;
    i.addEventListener("change", () => {
      const s = c.sito(), v = [...(s.colori ?? []), ...(s.stili ?? [])].find((y) => y.id === id);
      if (v && i.value.trim()) { v.nome = i.value.trim(); c.registra(); } else i.value = v?.nome ?? "";
    });
    return i;
  };

  function rigaColore(x: ColoreSito): HTMLElement {
    const li = crea("li", "", "colore"), i = crea("input"), n = usiColore(c.sito(), x.id);
    i.type = "color"; i.value = x.valore; i.setAttribute("aria-label", `Colore ${x.nome}`);
    vivo(i, () => {
      const v = c.sito().colori!.find((y) => y.id === x.id)!, nuovo = nomeColore(i.value);
      if (v.nome === nomeColore(v.valore) && !c.sito().colori!.some((y) => y.nome === nuovo)) v.nome = nuovo; // "Rosso" che diventa blu cambia nome da solo
      cambiaColore(c.sito(), x.id, i.value);
    });
    li.append(i, nome(x), crea("small", volte(n)), bottone("×", `Togli ${x.nome} dall'elenco: chi lo usa tiene il colore`, () => { const s = c.sito(); s.colori = s.colori!.filter((y) => y.id !== x.id); c.registra(); aggiorna(); }));
    return li;
  }

  function rigaStile(x: StileTesto): HTMLElement {
    const s = c.sito(), d = crea("details"), t = crea("summary"), esempio = crea("span", x.nome), corpo = crea("div", "", "campi");
    esempio.style.cssText = `font-size: ${Math.min(26, Math.max(13, x.corpo))}px; font-weight: ${x.peso};${x.corsivo ? " font-style: italic;" : ""}${x.maiuscolo ? " text-transform: uppercase;" : ""}`;
    esempio.style.fontFamily = c.pila(x.carattere);
    t.append(esempio, crea("small", volte(usiStile(s, x.id))));
    d.open = aperti.has(x.id);
    d.addEventListener("toggle", () => { if (d.open) aperti.add(x.id); else aperti.delete(x.id); });
    const campo = <T extends HTMLElement>(etichetta: string, i: T) => { const l = crea("label", etichetta); l.append(i); return l; };
    const scelta = (voci: [string, string][], valore: string, f: (v: string) => void) => { const i = crea("select"); for (const [v, testo] of voci) i.append(new Option(testo, v)); i.value = valore; vivo(i, () => f(i.value)); return i; };
    const numero = (k: "corpo" | "interlinea" | "spaziatura", min: number, passo: string) => { const i = crea("input"); i.type = "number"; i.min = String(min); i.max = "2000"; i.step = passo; i.value = String(x[k]); vivo(i, () => cambiaStile(c.sito(), x.id, { [k]: Number(i.value) })); return i; };
    const pesi = pesiDi(s, x.carattere);
    if (!pesi.includes(x.peso)) pesi.push(x.peso);
    const colore = crea("input");
    colore.type = "color"; colore.value = x.colore;
    vivo(colore, () => cambiaStile(c.sito(), x.id, { colore: colore.value, usa: undefined }));
    const interruttore = (k: "corsivo" | "maiuscolo", testo: string) => { const b = bottone(testo, testo, () => { cambiaStile(c.sito(), x.id, { [k]: !x[k] }); c.registra(); aggiorna(); }); b.setAttribute("aria-pressed", String(x[k])); return b; };
    const azioni = crea("div", "", "largo azioni");
    azioni.append(interruttore("corsivo", "Corsivo"), interruttore("maiuscolo", "Maiuscolo"), bottone("Togli lo stile", "I testi restano come sono", () => { const v = c.sito(); v.stili = v.stili!.filter((y) => y.id !== x.id); c.registra(); aggiorna(); }));
    const largo = campo("Nome", nome(x)); largo.className = "largo";
    corpo.append(
      largo,
      campo("Carattere", scelta([...s.font.map((f) => f.nome), ...Object.keys(CARATTERI)].map((n) => [n, n]), x.carattere, (v) => cambiaStile(c.sito(), x.id, { carattere: v, peso: pesoVicino(pesiDi(c.sito(), v), x.peso) }))),
      campo("Peso", scelta(pesi.map((p) => [String(p), c.pesi[p] ?? String(p)]), String(x.peso), (v) => cambiaStile(c.sito(), x.id, { peso: Number(v) }))),
      campo("Corpo", numero("corpo", 1, "1")), campo("Colore", scelta([...(s.colori ?? []).map((y): [string, string] => [y.id, y.nome]), ["", "Un altro…"]], x.usa?.colore ?? "", (v) => { const y = c.sito().colori?.find((z) => z.id === v); if (y) cambiaStile(c.sito(), x.id, { colore: y.valore, usa: { colore: y.id } }); })),
      campo("Interlinea", numero("interlinea", 0, "0.05")), campo("Spaziatura", numero("spaziatura", -100, "0.1")),
    );
    if (!x.usa?.colore) corpo.append(campo("Colore scelto", colore));
    corpo.append(azioni);
    d.append(t, corpo);
    return d;
  }

  function aggiorna(): void {
    if (!finestra.open) return;
    const s = c.sito(), colori = s.colori ?? [], stili = s.stili ?? [], font = fontUsati(s);
    $("stili-colori").replaceChildren(...colori.map(rigaColore));
    $("stili-colori-vuoto").hidden = colori.length > 0;
    $("stili-testi").replaceChildren(...stili.map(rigaStile));
    $("stili-testi-vuoto").hidden = stili.length > 0;
    $("stili-font").replaceChildren(...font.map(([f, n]) => {
      const l = crea("label"), scelta = crea("select");
      for (const v of new Set([f, ...s.font.map((x) => x.nome), ...Object.keys(CARATTERI)])) scelta.append(new Option(v, v));
      scelta.value = f;
      scelta.setAttribute("aria-label", `Al posto di ${f}`);
      scelta.addEventListener("change", () => { cambiaFont(c.sito(), f, scelta.value); c.registra(); aggiorna(); });
      l.append(scelta, crea("small", volte(n)));
      return l;
    }));
    $("stili-font-vuoto").hidden = font.length > 0;
    $<HTMLButtonElement>("stili-piu-colore").disabled = colori.length >= MASSIMI;
  }

  $("stili-piu-colore").addEventListener("click", () => {
    const s = c.sito(), lista = s.colori ?? [];
    s.colori = [...lista, { id: nuovoIdDi(lista, "c"), nome: `Colore ${lista.length + 1}`, valore: "#0b7a75" }];
    c.registra();
    aggiorna();
    $("stili-colori").lastElementChild!.querySelector<HTMLInputElement>("input:not([type=color])")!.select();
  });
  $("stili-raccogli").addEventListener("click", () => {
    const s = c.sito(), a = raccogliColori(s), b = raccogliStili(s);
    c.registra();
    aggiorna();
    c.avvisa(a + b ? `Trovati ${a === 1 ? "1 colore" : `${a} colori`} e ${b === 1 ? "1 stile" : `${b} stili`} di testo.` : "Non c'è altro da raccogliere.");
  });
  return { apri: () => { c.concludi(); finestra.showModal(); aggiorna(); }, aggiorna };
}
