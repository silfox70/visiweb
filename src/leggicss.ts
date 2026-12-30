// SPDX-License-Identifier: GPL-3.0-only
// Legge un CSS scritto a mano: lo divide in regole e dichiarazioni, senza interpretarle.
export interface Blocco { selettore: string; corpo: string | null; testo: string } // corpo null: "@import ...;"
export interface Dichiarazione { prop: string; valore: string }

/** Scorre il testo saltando commenti e stringhe, e chiama `f` per ogni carattere che conta. */
function scorri(t: string, f: (c: string, i: number) => void): void {
  for (let i = 0; i < t.length; i++) {
    if (t.startsWith("/*", i)) {
      const fine = t.indexOf("*/", i + 2);
      if (fine < 0) throw new Error("Un commento non è chiuso: manca */");
      i = fine + 1;
    } else if (t[i] === "\\") i++;
    else if (t[i] === '"' || t[i] === "'") {
      const inizio = i, v = t[i];
      for (i++; t[i] !== v; i++) {
        if (i >= t.length || t[i] === "\n") throw new Error(`Riga ${riga(t, inizio)}: le virgolette non sono chiuse.`);
        if (t[i] === "\\") i++;
      }
    } else f(t[i], i);
  }
}
const riga = (t: string, i: number) => t.slice(0, i).split("\n").length;
const senzaCommenti = (t: string) => t.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\/\*[^]*?\*\//g, (_t, stringa: string | undefined) => stringa ?? " ");
export const stretto = (t: string) => senzaCommenti(t).replace(/\s+/g, " ").trim();

/** Le regole una dopo l'altra. Lancia un errore comprensibile se una parentesi non torna. */
export function blocchi(t: string): Blocco[] {
  const trovati: Blocco[] = [];
  let inizio = 0, apre = -1, dentro = 0;
  scorri(t, (c, i) => {
    if (c === "{") { if (dentro++ === 0) apre = i; }
    else if (c === "}") {
      if (dentro === 0) throw new Error(`Riga ${riga(t, i)}: c'è una } di troppo.`);
      if (--dentro === 0) {
        trovati.push({ selettore: stretto(t.slice(inizio, apre)), corpo: t.slice(apre + 1, i), testo: t.slice(inizio, i + 1).trim() });
        inizio = i + 1;
      }
    } else if (c === ";" && dentro === 0) {
      const testo = t.slice(inizio, i + 1).trim();
      if (testo !== ";") trovati.push({ selettore: stretto(testo.slice(0, -1)), corpo: null, testo });
      inizio = i + 1;
    }
  });
  if (dentro) throw new Error(`Riga ${riga(t, apre)}: manca la } che chiude la regola.`);
  const resto = stretto(t.slice(inizio));
  if (resto) throw new Error(`"${resto.slice(0, 40)}" non è una regola completa: manca { … }.`);
  return trovati;
}

export function dichiarazioni(corpo: string): Dichiarazione[] {
  const trovate: Dichiarazione[] = [];
  let inizio = 0, tonde = 0;
  const prendi = (fine: number) => {
    const pezzo = stretto(corpo.slice(inizio, fine)), i = pezzo.indexOf(":");
    inizio = fine + 1;
    if (!pezzo) return;
    const prop = pezzo.slice(0, i).trim();
    if (i < 0 || !/^-{0,2}[a-z][a-z0-9-]*$/i.test(prop)) throw new Error(`"${pezzo.slice(0, 40)}" non è completo: si scrive proprietà: valore;`);
    trovate.push({ prop: prop.startsWith("--") ? prop : prop.toLowerCase(), valore: pezzo.slice(i + 1).trim() });
  };
  scorri(corpo, (c, i) => {
    if (c === "{" || c === "}") throw new Error("Una regola dentro un'altra qui non si può tenere: scrivila fuori, come regola a parte.");
    if (c === "(") tonde++;
    else if (c === ")") { if (--tonde < 0) throw new Error("C'è una ) di troppo."); }
    else if (c === ";" && tonde === 0) prendi(i);
  });
  if (tonde) throw new Error("Una parentesi ( non è chiusa.");
  prendi(corpo.length);
  return trovate;
}
export const inRighe = (d: Dichiarazione[]) => d.map((x) => `${x.prop}: ${x.valore};`).join("\n");
