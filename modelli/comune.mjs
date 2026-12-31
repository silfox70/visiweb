// SPDX-License-Identifier: GPL-3.0-only
// Gli attrezzi con cui si scrivono i modelli: ogni modello è un sito normale, fatto di elementi dell'editor.
const N = { peso: 400, corsivo: false, sottolineato: false, maiuscolo: false, spaziatura: 0, allineamento: "left", ruolo: "p", interlinea: 1.5 };

/** Gli elementi di un modello, con i suoi caratteri e colori già pronti. */
export function attrezzi({ titoli, testi, inchiostro, accento, sopra = accento, angoli = 0 }) {
  const testo = (x, y, larghezza, corpo, scritto, o = {}) => ({
    tipo: "testo", x, y, larghezza, corpo, ...N, carattere: testi, colore: inchiostro, ...o, tratti: Array.isArray(scritto) ? scritto : [{ testo: scritto }],
  });
  return {
    testo,
    titolo: (x, y, larghezza, corpo, scritto, o = {}) => testo(x, y, larghezza, corpo, scritto, { ruolo: "h2", carattere: titoli, interlinea: 1.08, ...o }),
    fascia: (nome, y, altezza, colore, o = {}) => ({ tipo: "fascia", nome, x: 0, y, larghezza: 100, altezza, colore, ...o }),
    riquadro: (x, y, larghezza, altezza, colore, o = {}) => ({ tipo: "riquadro", x, y, larghezza, altezza, colore, bordo: 0, coloreBordo: inchiostro, angoli: 0, ...o }),
    immagine: (x, y, larghezza, altezza, file, descrizione, o = {}) => ({ tipo: "immagine", x, y, larghezza, altezza, file, descrizione, ...o }),
    pulsante: (x, y, larghezza, scritto, link, o = {}) => ({
      tipo: "pulsante", x, y, larghezza, altezza: 52, testo: scritto, carattere: testi, corpo: 17, peso: 600, colore: "#ffffff", sfondo: accento, sfondoSopra: sopra, bordo: 0, coloreBordo: inchiostro, angoli, link, ...o,
    }),
    tabella: (x, y, larghezza, colonne, righe, o = {}) => ({
      tipo: "tabella", x, y, larghezza, colonne, righe: righe.map((r) => (Array.isArray(r) ? { celle: r } : r)), intestazione: false, carattere: testi, corpo: 17, peso: 400, colore: inchiostro, coloreSopra: accento, linea: 1, coloreLinea: inchiostro, spazio: 12, ...o,
    }),
    menu: (x, y, larghezza, o = {}) => ({ tipo: "menu", x, y, larghezza, altezza: 32, carattere: testi, corpo: 17, peso: 500, colore: inchiostro, coloreQui: accento, spazio: 32, verticale: false, css: "justify-content: flex-end;", ...o }),
    galleria: (x, y, larghezza, altezza, foto, o = {}) => ({
      tipo: "galleria", x, y, larghezza, altezza, foto: foto.map(([file, didascalia]) => ({ file, didascalia })), disposizione: "griglia", colonne: 3, spazio: 16, angoli: 0, didascalie: true, ingrandisci: true, secondi: 0, ...o,
    }),
    /** L'elenco di un blog o di un catalogo: le voci stanno in `raccolte`. */
    elenco: (x, y, larghezza, raccolta, o = {}) => ({
      tipo: "raccolta", raccolta, x, y, larghezza, disposizione: "schede", colonne: 3, spazio: 32, foto: "", altezzaFoto: 220, intera: false, mostra: [], massimo: 0, carattere: titoli, corpo: 24, peso: 700, colore: inchiostro, coloreSopra: accento, sfondo: "#ffffff", vuoto: true, bordo: 0, coloreBordo: inchiostro, angoli: 0, margine: 0, ...o,
    }),
    modulo: (x, y, larghezza, o = {}) => ({
      tipo: "modulo", x, y, larghezza, invia: "Invia il messaggio", grazie: "Grazie, ti risponderò presto.", invio: "php", destinatario: "", mittente: "", servizio: "",
      campi: [{ nome: "Nome", tipo: "riga", obbligatorio: true }, { nome: "Email", tipo: "email", obbligatorio: true }, { nome: "Messaggio", tipo: "lungo", obbligatorio: true }],
      carattere: testi, corpo: 16, peso: 400, colore: inchiostro, sfondo: accento, angoli, ...o,
    }),
  };
}

/** Mette insieme le pagine: assegna gli id e chiude ogni pagina alla fine dell'ultima fascia. */
export function sito({ larghezza = 1200, sfondo, icona, comuni, css, pagine, font, raccolte }) {
  const conti = {}, id = (e) => ({ id: `${e.tipo}-${(conti[e.tipo] = (conti[e.tipo] ?? 0) + 1)}`, ...e });
  return {
    versione: 4, lingua: "it", indirizzo: "", ...(css ? { css } : {}), ...(icona ? { icona } : {}), font, ...(raccolte ? { raccolte } : {}), comuni: comuni.map(id),
    pagine: pagine.map(({ nome, titolo, descrizione, elementi, ...altro }, i) => ({
      id: `p${i + 1}`, nome, titolo, larghezza, altezza: Math.max(...elementi.filter((e) => e.tipo === "fascia").map((e) => e.y + e.altezza)), sfondo, descrizione, ...altro, elementi: elementi.map(id),
    })),
  };
}
