// SPDX-License-Identifier: GPL-3.0-only
// Le parole formattate dentro un testo: applicare uno stile, cambiare il testo, leggerlo dalla pagina.
import type { Tratto } from "./modello.js";

type Stile = Omit<Tratto, "testo">;
interface Lettera { c: string; s: Stile }

const smonta = (tratti: Tratto[]): Lettera[] => tratti.flatMap(({ testo, ...s }) => testo.split("").map((c) => ({ c, s })));

/** Rimette insieme le lettere vicine che hanno lo stesso aspetto. */
function monta(lettere: Lettera[]): Tratto[] {
  const tratti: Tratto[] = [];
  let prima = "";
  for (const { c, s } of lettere) {
    const chiave = [s.grassetto, s.corsivo, s.sottolineato, s.colore, s.link].join();
    if (tratti.length && chiave === prima) tratti[tratti.length - 1].testo += c;
    else tratti.push({ testo: c, ...s });
    prima = chiave;
  }
  return tratti;
}

/** Cambia un solo aspetto delle lettere da `da` ad `a`; con `undefined` lo toglie. */
export function applica<K extends keyof Stile>(tratti: Tratto[], da: number, a: number, chiave: K, valore: Stile[K]): Tratto[] {
  return monta(smonta(tratti).map((l, i) => {
    if (i < da || i >= a) return l;
    const s = { ...l.s };
    if (valore === undefined) delete s[chiave]; else s[chiave] = valore;
    return { c: l.c, s };
  }));
}

export const tuttiHanno = (tratti: Tratto[], da: number, a: number, chiave: keyof Stile) =>
  smonta(tratti).slice(da, a).every((l) => l.s[chiave] !== undefined);

/** Mette un testo nuovo conservando l'aspetto delle parti che non sono cambiate. */
export function sostituisci(tratti: Tratto[], nuovo: string): Tratto[] {
  const vecchie = smonta(tratti);
  const minimo = Math.min(vecchie.length, nuovo.length);
  let inizio = 0, fine = 0;
  while (inizio < minimo && vecchie[inizio].c === nuovo[inizio]) inizio++;
  while (fine < minimo - inizio && vecchie[vecchie.length - 1 - fine].c === nuovo[nuovo.length - 1 - fine]) fine++;
  const s = (vecchie[inizio - 1] ?? vecchie[0])?.s ?? {};
  return monta([
    ...vecchie.slice(0, inizio),
    ...nuovo.slice(inizio, nuovo.length - fine).split("").map((c) => ({ c, s })),
    ...vecchie.slice(vecchie.length - fine),
  ]);
}

/** Legge ciò che si è scritto sulla pagina. */
export function leggiNodo(radice: Node): Tratto[] {
  const lettere: Lettera[] = [];
  const visita = (n: Node, s: Stile) => {
    if (n.nodeType === Node.TEXT_NODE) for (const c of (n.nodeValue ?? "").split("")) lettere.push({ c, s });
    else if (n.nodeName === "BR") lettere.push({ c: "\n", s });
    else for (const f of n.childNodes) {
      const suo = { ...s };
      if (f.nodeName === "STRONG" || f.nodeName === "B") suo.grassetto = true;
      if (f.nodeName === "EM" || f.nodeName === "I") suo.corsivo = true;
      if (f.nodeName === "U") suo.sottolineato = true;
      if (f.nodeName === "A" && (f as HTMLElement).dataset.link) suo.link = (f as HTMLElement).dataset.link;
      const colore = f.nodeName === "SPAN" ? /rgb\((\d+), (\d+), (\d+)\)/.exec((f as HTMLElement).style.color) : null;
      if (colore) suo.colore = "#" + colore.slice(1).map((x) => Number(x).toString(16).padStart(2, "0")).join("");
      visita(f, suo);
    }
  };
  visita(radice, {});
  if (lettere.at(-1)?.c === "\n") lettere.pop(); // il browser ne tiene uno in più in fondo
  return monta(lettere);
}

/** Le posizioni della selezione, contate in lettere. */
export function leggiSelezione(radice: HTMLElement): { da: number; a: number } | null {
  const sel = radice.ownerDocument.getSelection();
  if (!sel?.rangeCount || !radice.contains(sel.anchorNode)) return null;
  const scelta = sel.getRangeAt(0);
  const conta = (nodo: Node, posto: number) => {
    const r = radice.ownerDocument.createRange();
    r.selectNodeContents(radice);
    r.setEnd(nodo, posto);
    const pezzo = r.cloneContents();
    return (pezzo.textContent ?? "").length + pezzo.querySelectorAll("br").length;
  };
  return { da: conta(scelta.startContainer, scelta.startOffset), a: conta(scelta.endContainer, scelta.endOffset) };
}

export function mettiSelezione(radice: HTMLElement, da: number, a: number): void {
  const doc = radice.ownerDocument, r = doc.createRange();
  const cammino = doc.createTreeWalker(radice, NodeFilter.SHOW_TEXT);
  let contate = 0, iniziata = false;
  for (let n = cammino.nextNode(); n; n = cammino.nextNode()) {
    const lunga = n.nodeValue!.length;
    if (!iniziata && da < contate + lunga) { r.setStart(n, da - contate); iniziata = true; }
    if (iniziata && a <= contate + lunga) { r.setEnd(n, a - contate); break; }
    contate += lunga;
  }
  const sel = doc.getSelection()!;
  sel.removeAllRanges();
  sel.addRange(r);
}
