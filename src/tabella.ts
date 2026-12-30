// SPDX-License-Identifier: GPL-3.0-only
// La finestra con le celle di una tabella: si scrive, si incolla da un foglio di calcolo, si aggiungono righe e colonne.
import { MASSIMO_COLONNE, MASSIMO_RIGHE } from "./modello.js";
import type { ColonnaTabella, RigaTabella, Tabella } from "./modello.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function bottone(testo: string, nome: string, f: () => void, spento = false): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = testo;
  b.title = nome;
  b.setAttribute("aria-label", nome);
  b.disabled = spento;
  b.addEventListener("click", f);
  return b;
}

/** Celle copiate da un foglio di calcolo: tabulazioni tra le colonne, a capo tra le righe, virgolette se una cella va a capo. */
export function leggiFoglio(t: string): string[][] {
  const righe: string[][] = [[""]];
  let tra = false;
  t = t.replace(/\r\n?/g, "\n").replace(/\n$/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i], riga = righe.at(-1)!;
    if (tra) { if (c !== "\"") riga[riga.length - 1] += c; else if (t[i + 1] === "\"") { riga[riga.length - 1] += c; i++; } else tra = false; }
    else if (c === "\"" && riga.at(-1) === "" && /"(\t|\n|$)/.test(t.slice(i + 1))) tra = true;
    else if (c === "\t") riga.push("");
    else if (c === "\n") righe.push([""]);
    else riga[riga.length - 1] += c;
  }
  return righe;
}

export function apriTabella(
  e: Tabella, pesi: number[], nomiPesi: Record<number, string>,
  chiediLink: (ora: string | undefined) => Promise<string | null | undefined>, cambia: (righe: RigaTabella[], colonne: ColonnaTabella[]) => void,
): void {
  const righe = structuredClone(e.righe), colonne = structuredClone(e.colonne), titoli = e.intestazione;
  const dai = () => cambia(structuredClone(righe), structuredClone(colonne)), fatto = () => { dai(); mostra(); };
  const vaiA = (r: number, c: number) => document.querySelector<HTMLElement>(`#griglia-tabella textarea[data-cella="${r}-${c}"]`)?.focus();
  const colonnaNuova = () => { colonne.push({ larghezza: 1 }); for (const r of righe) r.celle.push(""); };

  function testaColonna(c: ColonnaTabella, i: number): HTMLElement {
    const th = document.createElement("th"), riga = document.createElement("div");
    const campo = (testo: string, nodo: HTMLInputElement | HTMLSelectElement, f: () => void) => {
      const l = document.createElement("label");
      l.append(testo, nodo);
      nodo.setAttribute("aria-label", `${testo}, colonna ${i + 1}`);
      nodo.addEventListener("change", f);
      th.append(l);
    };
    const numero = (v: number | undefined, minimo: number, vuoto = "") => {
      const n = document.createElement("input");
      Object.assign(n, { type: "number", min: String(minimo), max: "1000", step: "any", value: v === undefined ? "" : String(v), placeholder: vuoto });
      return n;
    };
    riga.className = "comandi";
    riga.append(`Colonna ${i + 1} `, bottone("Togli", `Togli la colonna ${i + 1}`, () => { colonne.splice(i, 1); for (const r of righe) r.celle.splice(i, 1); fatto(); }, colonne.length === 1));
    th.append(riga);
    const larga = numero(c.larghezza, 0.1), corpo = numero(c.corpo, 1, String(e.corpo));
    larga.title = "In parti: 1 e 3 vuol dire un quarto e tre quarti";
    campo("Larga", larga, () => { if (larga.value && larga.validity.valid) c.larghezza = Number(larga.value); fatto(); });
    const lato = document.createElement("select");
    lato.append(new Option("Sinistra", ""), new Option("Centro", "center"), new Option("Destra", "right"));
    lato.value = c.allineamento ?? "";
    campo("Allinea", lato, () => { if (lato.value) c.allineamento = lato.value as "center"; else delete c.allineamento; fatto(); });
    campo("Corpo", corpo, () => { if (!corpo.value) delete c.corpo; else if (corpo.validity.valid) c.corpo = Number(corpo.value); fatto(); });
    const peso = document.createElement("select");
    peso.append(new Option("Come il resto", ""), ...[...new Set([...pesi, ...(c.peso ? [c.peso] : [])])].map((p) => new Option(nomiPesi[p] ?? String(p), String(p))));
    peso.value = c.peso ? String(c.peso) : "";
    campo("Peso", peso, () => { if (peso.value) c.peso = Number(peso.value); else delete c.peso; fatto(); });
    const colore = document.createElement("input");
    colore.type = "color";
    colore.value = c.colore ?? e.colore;
    campo("Colore", colore, () => { if (colore.value === e.colore) delete c.colore; else c.colore = colore.value; fatto(); }); // uguale al resto: segue il resto
    return th;
  }

  function mostra(): void {
    const tabella = document.createElement("table"), testa = document.createElement("thead"), corpo = document.createElement("tbody"), prima = document.createElement("tr");
    prima.append(...colonne.map(testaColonna), document.createElement("th"));
    testa.append(prima);
    righe.forEach((r, i) => {
      const tr = document.createElement("tr"), comandi = document.createElement("td");
      r.celle.forEach((testo, n) => {
        const td = document.createElement("td"), t = document.createElement("textarea");
        t.rows = 1;
        t.value = testo;
        t.dataset.cella = `${i}-${n}`;
        t.setAttribute("aria-label", `Riga ${i + 1}, colonna ${n + 1}`);
        t.addEventListener("change", () => { r.celle[n] = t.value; dai(); }); // senza rifare la griglia: chi preme Tab non perde il posto
        t.addEventListener("keydown", (ev) => {
          if (ev.key !== "Enter" || ev.shiftKey || ev.isComposing) return; // Maiuscole e Invio va a capo nella cella
          ev.preventDefault();
          if (i === righe.length - 1 && righe.length < MASSIMO_RIGHE) { r.celle[n] = t.value; righe.push({ celle: colonne.map(() => "") }); fatto(); }
          vaiA(i + 1, n);
        });
        t.addEventListener("paste", (ev) => {
          const incollate = leggiFoglio(ev.clipboardData!.getData("text/plain"));
          if (incollate.length === 1 && incollate[0].length === 1) return;
          ev.preventDefault();
          incollate.slice(0, MASSIMO_RIGHE - i).forEach((nuova, a) => {
            if (!righe[i + a]) righe.push({ celle: colonne.map(() => "") });
            nuova.slice(0, MASSIMO_COLONNE - n).forEach((v, b) => { while (colonne.length <= n + b) colonnaNuova(); righe[i + a].celle[n + b] = v; });
          });
          fatto();
          vaiA(i, n);
        });
        td.append(t);
        tr.append(td);
      });
      const sposta = (verso: number) => { [righe[i], righe[i + verso]] = [righe[i + verso], righe[i]]; fatto(); };
      const titolo = titoli && i === 0;
      const link = bottone(r.link ? "Link ✓" : "Link…", titolo ? "La riga dei titoli non può avere un link" : r.link ? `Porta a ${r.link}` : "Un clic su tutta la riga porta a…", async () => {
        const l = await chiediLink(r.link);
        if (l === undefined) return;
        if (l) r.link = l; else delete r.link;
        fatto();
      }, titolo);
      link.classList.toggle("con-link", Boolean(r.link));
      comandi.className = "comandi";
      comandi.append(link, " ", bottone("↑", `Sposta su la riga ${i + 1}`, () => sposta(-1), i === 0), " ", bottone("↓", `Sposta giù la riga ${i + 1}`, () => sposta(1), i === righe.length - 1), " ",
        bottone("Togli", `Togli la riga ${i + 1}`, () => { righe.splice(i, 1); fatto(); }, righe.length === 1));
      tr.append(comandi);
      corpo.append(tr);
    });
    tabella.append(testa, corpo);
    $("griglia-tabella").replaceChildren(tabella);
    $<HTMLButtonElement>("aggiungi-colonna").disabled = colonne.length >= MASSIMO_COLONNE;
    $<HTMLButtonElement>("aggiungi-riga").disabled = righe.length >= MASSIMO_RIGHE;
  }
  $("aggiungi-riga").onclick = () => { righe.push({ celle: colonne.map(() => "") }); fatto(); vaiA(righe.length - 1, 0); };
  $("aggiungi-colonna").onclick = () => { colonnaNuova(); fatto(); vaiA(0, colonne.length - 1); };
  mostra();
  $<HTMLDialogElement>("tabella").showModal();
  vaiA(0, 0);
}
