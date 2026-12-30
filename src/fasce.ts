// SPDX-License-Identifier: GPL-3.0-only
// Le fasce contengono ciò che ci sta sopra: qui si decide chi sta dentro, e come si spostano insieme.
// Chi sta dentro lo dice la posizione, non un elenco: così basta trascinare un elemento per metterlo in un'altra fascia.
import type { Elemento, Fascia, Pagina, Sito } from "./modello.js";

export type Misura = (e: Elemento) => { y: number; altezza: number };
/** Una fascia con ciò che contiene, com'erano in un certo momento. */
export interface Posto { fascia: Fascia; y: number; altezza: number; dentro: Elemento[] }

const mezzo = (r: { y: number; altezza: number }) => r.y + r.altezza / 2;
export const eFascia = (e: Elemento): e is Fascia => e.tipo === "fascia";
/** Una fascia presente in tutte le pagine non tocca gli elementi di una pagina sola, e viceversa. */
const compagni = (s: Sito, p: Pagina, f: Fascia) => (s.comuni.includes(f) ? s.comuni : p.elementi);

export function dentro(s: Sito, p: Pagina, f: Fascia, m: Misura): Elemento[] {
  const r = m(f);
  return compagni(s, p, f).filter((e) => { const q = mezzo(m(e)); return !eFascia(e) && !e.fermo && q >= r.y && q < r.y + r.altezza; });
}
/** Gli elementi scelti, più ciò che sta nelle fasce scelte. */
export function conContenuto(s: Sito, p: Pagina, chi: Elemento[], m: Misura): Elemento[] {
  return [...new Set(chi.flatMap((e) => (eFascia(e) ? [e, ...dentro(s, p, e, m)] : [e])))];
}
/** Tutte le fasce sorelle, dalla più alta. */
export function posti(s: Sito, p: Pagina, f: Fascia, m: Misura): Posto[] {
  return compagni(s, p, f).filter(eFascia).map((x) => ({ fascia: x, ...m(x), dentro: dentro(s, p, x, m) })).sort((a, b) => a.y - b.y);
}
export function porta(q: Posto, y: number): void {
  const d = Math.round(y - q.y);
  for (const e of [q.fascia, ...q.dentro]) e.y += d;
  q.y += d;
}

/** Rimette le fasce una sotto l'altra nel nuovo ordine, con gli stessi spazi vuoti di prima. */
function disponi(prima: { y: number; altezza: number }[], ordine: Posto[]): void {
  let y = prima[0].y;
  ordine.forEach((q, i) => {
    porta(q, y);
    y += q.altezza + (prima[i + 1] ? prima[i + 1].y - prima[i].y - prima[i].altezza : 0);
  });
}
export function scambia(tutti: Posto[], q: Posto, verso: 1 | -1): boolean {
  const i = tutti.indexOf(q), j = i + verso;
  if (!tutti[j]) return false;
  const ordine = [...tutti];
  [ordine[i], ordine[j]] = [ordine[j], ordine[i]];
  disponi(tutti.map(({ y, altezza }) => ({ y, altezza })), ordine);
  return true;
}
/** Dopo un trascinamento: se ha superato una vicina prende il suo posto, se le finisce sopra si appoggia al suo bordo. */
export function assesta(tutti: Posto[], q: Posto, partenza: number): void {
  const altre = tutti.filter((x) => x !== q), giu = q.y > partenza, bordo = giu ? q.y + q.altezza : q.y;
  const i = altre.filter((x) => mezzo(x) < bordo).length, era = tutti.indexOf(q);
  if (giu ? i > era : i < era) {
    const ordine = [...altre];
    ordine.splice(i, 0, q);
    disponi(tutti.map((x) => ({ y: x === q ? partenza : x.y, altezza: x.altezza })), ordine);
    return;
  }
  const su = altre[era - 1], sotto = altre[era];
  let y = q.y;
  if (sotto) y = Math.min(y, sotto.y - q.altezza);
  if (su) y = Math.max(y, su.y + su.altezza);
  porta(q, y);
}

/** Apre (o chiude, se `quanto` è negativo) uno spazio all'altezza `y`: tutto ciò che sta sotto si sposta, e la pagina cambia altezza. */
export function apriSpazio(s: Sito, p: Pagina, comune: boolean, y: number, quanto: number, m: Misura, senza: Elemento[] = []): void {
  const stima: Misura = (e) => ({ y: e.y, altezza: "altezza" in e ? e.altezza : 0 }); // delle altre pagine non si vedono i testi
  const sposta = (chi: Elemento[], quale: Misura) => {
    for (const e of chi.filter((x) => !x.fermo && !senza.includes(x) && (eFascia(x) ? quale(x).y >= y - 0.5 : mezzo(quale(x)) >= y))) e.y += quanto;
  };
  if (comune) sposta(s.comuni, m);
  for (const x of comune ? s.pagine.filter((x) => !x.finestra) : [p]) {
    sposta(x.elementi, x === p ? m : stima);
    x.altezza = Math.max(100, x.altezza + quanto);
  }
}

/** Fin dove arriva ciò che contiene, contando dall'alto della fascia. */
function fondo(s: Sito, p: Pagina, f: Fascia, m: Misura): number {
  return Math.ceil(Math.max(0, ...dentro(s, p, f, m).map((e) => { const r = m(e); return r.y + r.altezza - m(f).y; })));
}
/** Cambia l'altezza di una fascia. Non scende sotto a ciò che contiene; con `sola` il resto della pagina non si muove. */
export function allunga(s: Sito, p: Pagina, f: Fascia, altezza: number, m: Misura, sola = false): void {
  const r = m(f), nuova = Math.min(20000, Math.max(Math.min(r.altezza, Math.max(20, fondo(s, p, f, m))), Math.round(altezza))), quanto = nuova - r.altezza;
  if (!quanto) return;
  if (!sola) apriSpazio(s, p, s.comuni.includes(f), r.y + r.altezza, quanto, m, [f, ...dentro(s, p, f, m)]);
  f.altezza = nuova;
}
/** L'altezza giusta: sotto lascia lo stesso spazio che c'è sopra. */
export function altezzaAdatta(s: Sito, p: Pagina, f: Fascia, m: Misura): number | null {
  const chi = dentro(s, p, f, m), sopra = Math.max(0, Math.min(...chi.map((e) => m(e).y)) - m(f).y);
  return chi.length ? Math.round(fondo(s, p, f, m) + sopra) : null;
}
/** Fa posto a una fascia nuova. Se lì non ce ne sono altre non sposta nulla: ciò che trova finisce dentro. */
export function faiPosto(s: Sito, p: Pagina, y: number, altezza: number, m: Misura): void {
  if (p.elementi.some((e) => eFascia(e) && m(e).y < y + altezza && m(e).y + m(e).altezza > y)) apriSpazio(s, p, false, y, altezza, m);
  p.altezza = Math.max(p.altezza, y + altezza);
}
/** Toglie lo spazio lasciato da una fascia eliminata. */
export const chiudiSpazio = (s: Sito, p: Pagina, comune: boolean, y: number, altezza: number, m: Misura) => apriSpazio(s, p, comune, y + altezza, -altezza, m);
