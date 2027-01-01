// SPDX-License-Identifier: GPL-3.0-only
// Quello che Claude può fare sulla pagina. Ogni richiesta è un passo solo nella storia, quindi si annulla in un colpo.
import {
  filePagina, altezzaLibera, CARATTERI, elementiDi, FACOLTATIVE, fileProgetto, generaCss, generaHtml, inTesto, leggiLink, leggiSito, nuovaPaginaId, nuovoId, sitoVuoto, testoPiano,
} from "./modello.js";
import { cambiaColore, cambiaStile, nuovoIdDi, sistemaLegami } from "./stili.js";
import { DATI, DATI_SENZA_FOTO, leggiValore, nomeVoce, nuovaRaccolta, nuovoNumero, pieno, riempi, schedaDi, SENZA_FOTO } from "./raccolte.js";
import type { CampoRaccolta, Raccolta, Valore } from "./raccolte.js";
import { controlla } from "./controllo.js";
import { allunga, eFascia, porta, posti } from "./fasce.js";
import type { Contatore, Social, VistaRaccolta, StileTesto, AreaRiservata, Fascia, Tabella, Modulo, MenuPagine, Codice, Confronto, Elemento, Famiglia, Foto, Galleria, Immagine, Media, Pagina, Progetto, Pulsante, Risorse, Riquadro, Sito, Testo } from "./modello.js";
import "./ponte.js";

export type Esito<T> = { ok: T } | { errore: string };
export interface Contesto {
  progetto(): Progetto;
  nome(): string;
  scelto(): string | null;
  daSalvare(): boolean;
  vaiAllaPagina(id: string): void;
  eliminaPagina(id: string): void;
  /** Mette il sito nuovo e mostra la pagina indicata. */
  cambia(s: Sito, pagina: string): Promise<void>; // finisce quando i font sono pronti, così le misure sono vere
  misura(id: string): number;
  annulla(): boolean;
  aggiungiFont(famiglia: Famiglia, dati: Risorse): void;
  /** Mette l'immagine tra i file del progetto e ne dice il nome e la grandezza. */
  mettiMedia(nome: string, dati: string): string;
  mettiImmagine(titolo: string, dati: string): Promise<{ file: string; larghezza: number; altezza: number }>;
  preparaIcona(file: string): Promise<{ file: string }>;
  salvato(nome: string): void;
  ricomincia(p: Progetto, nome: string): void;
}

export const progettoVuoto = (): Progetto => ({ sito: sitoVuoto(), immagini: {}, font: {}, media: {} });

export const testoNuovo = (): Omit<Testo, "id" | "x" | "y"> => ({
  tipo: "testo", larghezza: 400, tratti: [{ testo: "Scrivi qui" }], ruolo: "p", carattere: "Helvetica", corpo: 24, peso: 400,
  corsivo: false, sottolineato: false, maiuscolo: false, interlinea: 1.3, spaziatura: 0, allineamento: "left", colore: "#222222",
});
export const riquadroNuovo = (): Omit<Riquadro, "id" | "x" | "y"> => ({
  tipo: "riquadro", larghezza: 300, altezza: 200, colore: "#d9e4e3", bordo: 0, coloreBordo: "#222222", angoli: 0,
});

export const pulsanteNuovo = (): Omit<Pulsante, "id" | "x" | "y"> => ({
  tipo: "pulsante", larghezza: 180, altezza: 48, testo: "Scopri", carattere: "Helvetica", corpo: 18, peso: 700,
  colore: "#ffffff", sfondo: "#0b7a75", sfondoSopra: "#075a56", bordo: 0, coloreBordo: "#222222", angoli: 6,
});

/** Riporta sempre alla pagina di ingresso, anche se un giorno cambia. */
export const homeNuovo = (): Omit<Pulsante, "id"> => ({ ...pulsanteNuovo(), testo: "Home", x: 20, y: 20, larghezza: 100, altezza: 40, corpo: 16, link: "pagina:home", davanti: true });
export const menuNuovo = (): Nuovo<MenuPagine> => ({
  tipo: "menu", larghezza: 600, altezza: 40, carattere: "Helvetica", corpo: 17, peso: 400, colore: "#222222", coloreQui: "#0b7a75", spazio: 24, verticale: false,
});

type Nuovo<T> = Omit<T, "id" | "x" | "y">;
export const galleriaNuova = (foto: Foto[]): Nuovo<Galleria> => ({
  tipo: "galleria", larghezza: 720, altezza: 480, foto, disposizione: "griglia", colonne: Math.min(3, Math.max(1, foto.length)), spazio: 12, angoli: 0,
  didascalie: true, ingrandisci: true, secondi: 0,
});
export const confrontoNuovo = (a: Foto, b: Foto): Nuovo<Confronto> => ({
  tipo: "confronto", larghezza: 600, altezza: 400, file: a.file, file2: b.file, descrizione: a.didascalia || "Prima", descrizione2: b.didascalia || "Dopo", angoli: 0,
});
export const mediaNuovo = (m: { file: string; esterno: string }): Nuovo<Media> => ({
  tipo: "media", larghezza: 640, altezza: /\.(mp3|m4a|ogg|wav)$/.test(m.file) ? 54 : 360, ...m, descrizione: "", comandi: true, automatico: false, ripeti: false, angoli: 0,
});
export const codiceNuovo = (): Nuovo<Codice> => ({ tipo: "codice", larghezza: 400, altezza: 200, html: "<p>Scrivi qui il tuo codice</p>" });
export const moduloNuovo = (): Nuovo<Modulo> => ({
  tipo: "modulo", larghezza: 460, invia: "Invia", grazie: "Grazie! Ti risponderò presto.", invio: "php", destinatario: "", mittente: "", servizio: "",
  campi: [{ nome: "Nome", tipo: "riga", obbligatorio: true }, { nome: "Email", tipo: "email", obbligatorio: true }, { nome: "Messaggio", tipo: "lungo", obbligatorio: true }],
  carattere: "Helvetica", corpo: 16, peso: 400, colore: "#222222", sfondo: "#0b7a75", angoli: 5,
});
export const contatoreNuovo = (): Nuovo<Contatore> => ({
  tipo: "contatore", larghezza: 320, etichetta: "Visitatori", aspetto: "cifre", minimo: 6, partenza: 0, allineamento: "center", carattere: "Helvetica", corpo: 20, peso: 400,
  colore: "#222222", coloreCifre: "#ffffff", sfondo: "#000000", angoli: 0,
});
export const socialNuovo = (): Nuovo<Social> => ({
  tipo: "social", larghezza: 320, profili: (["instagram", "facebook", "youtube"] as const).map((rete) => ({ rete, indirizzo: "" })), forma: "tondo", marca: false, misura: 44, spazio: 12, verticale: false, allineamento: "left",
  colore: "#ffffff", sfondo: "#222222", coloreSopra: "#0b7a75",
});
export const riservataNuova = (): Nuovo<AreaRiservata> => ({
  tipo: "riservata", larghezza: 520, altezza: 420, titolo: "Accesso Area Riservata", carattere: "Helvetica", corpo: 16, peso: 400, colore: "#222222", sfondo: "#0b7a75", angoli: 5,
});
export const fasciaNuova = (): Nuovo<Fascia> & { x: number } => ({ tipo: "fascia", x: 0, larghezza: 100, altezza: 400, colore: "#e4ecec" });
const tabella = (larghezza: number, spazio: number): Omit<Nuovo<Tabella>, "righe" | "colonne"> => ({
  tipo: "tabella", larghezza, intestazione: false, carattere: "Helvetica", corpo: 17, peso: 400, colore: "#222222", coloreSopra: "#0b7a75", linea: 1, coloreLinea: "#222222", spazio,
});
export const tabellaNuova = (): Nuovo<Tabella> => ({
  ...tabella(480, 10), colonne: [{ larghezza: 1 }, { larghezza: 3, peso: 700 }],
  righe: [["Produttore", "Scrivi qui"], ["Periodo", ""], ["Processore", ""], ["Memoria", ""]].map((celle) => ({ celle })),
});
export const elencoNuovo = (): Nuovo<Tabella> => ({
  ...tabella(800, 16), colonne: [{ larghezza: 4, corpo: 30, peso: 700 }, { larghezza: 6 }, { larghezza: 1, corpo: 24, peso: 700, allineamento: "right" }],
  righe: [1, 2, 3].map((n) => ({ celle: [`Voce ${n}`, "Una breve descrizione", String(n)] })),
});
/** L'aspetto dei testi che il sito usa già: quello degli stili "Titolo" e "Testo", se ci sono. */
function aspettoDi(s: Sito, p: Pagina, titolo: boolean): Partial<Testo> {
  const st = s.stili?.find((x) => x.nome === (titolo ? "Titolo" : "Testo"));
  if (st) { const { id, nome: _, ...x } = structuredClone(st); return { ...x, corpo: titolo ? Math.min(64, x.corpo) : x.corpo, ...(titolo && x.corpo > 64 ? {} : { stile: id }) }; }
  const altro = elementiDi(s, p).find((e): e is Testo => e.tipo === "testo" && (e.ruolo === "h1") === titolo);
  return altro ? { carattere: altro.carattere, colore: altro.colore, ...(titolo ? { peso: altro.peso } : {}) } : {};
}
export const vistaNuova = (s: Sito, r: Raccolta): Nuovo<VistaRaccolta> => {
  const testo = aspettoDi(s, s.pagine[0], false);
  return {
    tipo: "raccolta", raccolta: r.id, larghezza: 880, disposizione: "schede", colonne: 3, spazio: 20, foto: r.campi.find((c) => c.tipo === "foto")?.id ?? "", altezzaFoto: 190, intera: false,
    mostra: r.campi.slice(1).filter((c) => (r.blog ? c.tipo === "data" || c.nome === "Riassunto" : ["scelta", "numero", "data"].includes(c.tipo))).slice(0, 2).map((c) => c.id), massimo: 0,
    carattere: testo.carattere ?? "Helvetica", corpo: 19, peso: 700, colore: testo.colore ?? "#222222", coloreSopra: "#0b7a75", sfondo: "#ffffff", vuoto: true, bordo: 0, coloreBordo: "#cccccc", angoli: 0, margine: 10,
  };
};
/** La pagina della scheda, già legata ai campi: è un punto di partenza da ridisegnare. */
export function schedaNuova(s: Sito, r: Raccolta, come: Pagina): Pagina {
  const { larghezza, sfondo, fondo, usa } = come, L = Math.min(880, larghezza - 80), x = Math.round((larghezza - L) / 2);
  const p: Pagina = { id: nuovaPaginaId(s), nome: r.blog ? "Articolo" : `${r.nome}: scheda`, titolo: `{${r.campi[0].nome}}`, ...(r.blog && r.campi.some((c) => c.nome === "Riassunto") ? { descrizione: "{Riassunto}" } : {}), larghezza, altezza: 1200, sfondo, ...(fondo ? { fondo: structuredClone(fondo) } : {}), ...(usa ? { usa: { ...usa } } : {}), raccolta: r.id, elementi: [] };
  const finto = { ...s, pagine: [...s.pagine, p] };
  const metti = <T extends Elemento>(e: Omit<T, "id" | "x" | "y">, dove: Partial<T>) => p.elementi.push({ ...e, x, id: nuovoId(finto, e.tipo as Elemento["tipo"]), ...dove } as unknown as T);
  const primo = (...tipi: string[]) => r.campi.slice(1).find((c) => tipi.includes(c.tipo)), foto = primo("foto"), testo = primo("lungo"), galleria = primo("galleria"), link = primo("link");
  const brevi = r.campi.slice(1).some((c) => ["riga", "scelta", "numero", "data"].includes(c.tipo)), lato = foto && brevi ? Math.round(L * 0.62) : L;
  const comuni = s.comuni.filter((e) => e.y < 160 && !eFascia(e)).map((e) => e.y + ("altezza" in e ? e.altezza : 40));
  let y = Math.max(60, ...comuni.map((b) => b + 40));
  metti<Testo>(testoNuovo(), { corpo: 48, peso: 700, interlinea: 1.15, ...aspettoDi(s, come, true), y, larghezza: L, ruolo: "h1", campo: r.campi[0].id });
  y += 90;
  if (r.blog) { // un articolo si legge dall'alto in basso: data, foto larga, testo
    const data = primo("data");
    if (data) { metti<Testo>(testoNuovo(), { corpo: 17, ...aspettoDi(s, come, false), y: y - 14, larghezza: L, campo: data.id }); y += 34; }
    if (foto) { metti<Immagine>({ tipo: "immagine", larghezza: L, altezza: Math.round(L * 0.5), file: SENZA_FOTO, descrizione: "", ingrandisci: true }, { y, campo: foto.id }); y += Math.round(L * 0.5) + 40; }
  } else if (foto) metti<Immagine>({ tipo: "immagine", larghezza: lato, altezza: Math.round(lato * 0.7), file: SENZA_FOTO, descrizione: "", ingrandisci: true }, { y, campo: foto.id });
  if (brevi && !r.blog) metti<Tabella>(tabellaNuova(), { x: foto ? x + lato + 30 : x, y, larghezza: foto ? L - lato - 30 : L, colonne: [{ larghezza: 2 }, { larghezza: 3, peso: 700 }], ...(({ carattere, colore }) => ({ ...(carattere ? { carattere } : {}), ...(colore ? { colore, coloreLinea: colore } : {}) }))(aspettoDi(s, come, false)), campo: DATI });
  if (!r.blog) y += foto ? Math.round(lato * 0.7) + 40 : brevi ? 220 : 0;
  if (testo) { metti<Testo>(testoNuovo(), { corpo: 18, interlinea: 1.6, ...aspettoDi(s, come, false), y, larghezza: Math.min(L, 720), campo: testo.id }); y += 160; }
  if (galleria) { metti<Galleria>(galleriaNuova([]), { y, larghezza: L, altezza: 260, campo: galleria.id }); y += 300; }
  if (link) { metti<Pulsante>(pulsanteNuovo(), { y, campo: link.id, testo: link.nome }); y += 90; }
  metti<Pulsante>(pulsanteNuovo(), { y, testo: "‹ Precedente", link: "voce:prima" });
  metti<Pulsante>(pulsanteNuovo(), { x: x + L - 180, y, testo: "Successiva ›", link: "voce:dopo" });
  p.altezza = y + 48 + 80;
  return p;
}
/** Il blog in un sito che c'è già: la pagina con l'elenco, quella dell'articolo e un primo articolo. */
export function blogNuovo(s: Sito, come: Pagina): { raccolta: Raccolta; elenco: Pagina } {
  const r = nuovaRaccolta(s, "articoli"), { larghezza, sfondo, fondo, usa } = come, L = Math.min(880, larghezza - 80), x = Math.round((larghezza - L) / 2);
  const p: Pagina = { id: nuovaPaginaId(s), nome: "Blog", titolo: "Blog", descrizione: "", larghezza, altezza: 1000, sfondo, ...(fondo ? { fondo: structuredClone(fondo) } : {}), ...(usa ? { usa: { ...usa } } : {}), elementi: [] };
  const y = Math.max(60, ...s.comuni.filter((e) => e.y < 160 && !eFascia(e)).map((e) => e.y + ("altezza" in e ? e.altezza : 40) + 40));
  s.pagine.push(p);
  p.elementi.push({ ...testoNuovo(), corpo: 48, peso: 700, interlinea: 1.15, ...aspettoDi(s, come, true), id: nuovoId(s, "testo"), x, y, larghezza: L, ruolo: "h1", tratti: [{ testo: "Blog" }] } as Testo);
  p.elementi.push({ ...vistaNuova(s, r), id: nuovoId(s, "raccolta"), x, y: y + 100, larghezza: L } as VistaRaccolta);
  s.pagine.push(schedaNuova(s, r, come));
  return { raccolta: r, elenco: p };
}
const BASI: Record<string, () => Omit<Elemento, "id" | "x" | "y">> = {
  raccolta: () => vistaNuova({ ...sitoVuoto() }, { id: "", nome: "", campi: [], voci: [] }), riservata: riservataNuova, fascia: fasciaNuova, tabella: tabellaNuova, testo: testoNuovo, pulsante: pulsanteNuovo, riquadro: riquadroNuovo, menu: menuNuovo, modulo: moduloNuovo, codice: codiceNuovo, galleria: () => galleriaNuova([]),
  contatore: contatoreNuovo, social: () => ({ ...socialNuovo(), profili: [] }), confronto: () => confrontoNuovo({ file: "", didascalia: "" }, { file: "", didascalia: "" }), media: () => mediaNuovo({ file: "", esterno: "" }),
};

type Dati = Record<string, unknown>;

/** Applica le proprietà richieste, rifiutando quelle che l'elemento non ha. */
function conProprieta<T extends object>(base: T, dati: Dati): T {
  const { testo, link, ovunque: _, ...resto } = dati, nuovo = { ...base } as T & { link?: string };
  if (testo !== undefined && "tratti" in base) { if (resto.tratti === undefined) resto.tratti = testo ? [{ testo }] : []; }
  else if (testo !== undefined && "testo" in base) resto.testo = testo;
  else if (testo !== undefined) throw new Error("Questo elemento non ha un testo.");
  const facoltative = [...FACOLTATIVE.tutti, ...FACOLTATIVE[(base as unknown as Elemento).tipo]];
  for (const k of Object.keys(resto)) if (resto[k] === null && facoltative.includes(k)) { delete resto[k]; delete (nuovo as Dati)[k]; }
    else if (!(k in base) && !facoltative.includes(k)) throw new Error(`La proprietà "${k}" non esiste per questo elemento.`);
  if (resto.azione) delete nuovo.link; else if (link) delete (nuovo as Dati).azione;
  if (link === "") delete nuovo.link;
  else if (link !== undefined) {
    const vero = leggiLink(String(link));
    if (!vero) throw new Error(`Link non valido: "${String(link)}". Usa "pagina:ID", un indirizzo https, un'email o un telefono.`);
    nuovo.link = vero;
  }
  return Object.assign(nuovo, resto);
}

function apri<T>(r: Esito<T>): T {
  if ("errore" in r) throw new Error(r.errore);
  return r.ok;
}

export async function eseguiStrumento(c: Contesto, nome: string, a: Dati): Promise<unknown> {
  // Si lavora su una copia: leggiSito controlla tutti i valori, e se uno non va il sito resta com'era.
  const { sito: vero, aperta } = c.progetto(), sito = structuredClone(vero);
  const pagina = sito.pagine.find((p) => p.id === aperta)!;
  const elementi = elementiDi(sito, pagina);
  const listaDi = (e: Elemento) => (sito.comuni.includes(e) ? sito.comuni : pagina.elementi);
  const trova = (id: unknown): Elemento => {
    const e = elementi.find((x) => x.id === id);
    if (!e) throw new Error(`In questa pagina non c'è nessun elemento "${String(id)}". Usa leggi_pagina per vedere gli id.`);
    return e;
  };
  const trovaPagina = (id: unknown): Pagina => {
    const p = sito.pagine.find((x) => x.id === id);
    if (!p) throw new Error(`Non c'è nessuna pagina "${String(id)}". Usa leggi_pagina per vedere gli id delle pagine.`);
    return p;
  };
  /** Un valore come lo scrive Claude: testo per quasi tutto, nomi di file per le foto. */
  const valoreDi = (c: CampoRaccolta, v: unknown): Valore => {
    if (v === null || v === "") return "";
    if (c.tipo === "foto" || c.tipo === "galleria") return (Array.isArray(v) ? v : [v]).map((f) => (typeof f === "string" ? { file: f, didascalia: "" } : { file: String((f as Foto).file), didascalia: String((f as Foto).didascalia ?? "") }));
    if (c.tipo === "lungo" && Array.isArray(v)) return v as Valore;
    if (c.tipo === "link") { const l = leggiLink(String(v)); if (!l) throw new Error(`Link non valido: "${String(v)}".`); return l; }
    const letto = leggiValore(c, String(v));
    if (!pieno(letto)) throw new Error(`"${String(v)}" non va bene per ${c.nome}.`);
    return letto;
  };
  const cambia = (quale = pagina.id) => {
    if (sito.raccolte) c.progetto().immagini[SENZA_FOTO] ??= DATI_SENZA_FOTO;
    const nuovo = leggiSito(sito), usati = fileProgetto(nuovo), p = c.progetto();
    for (const f of usati.immagini) if (!p.immagini[f]) throw new Error(`Nel progetto non c'è l'immagine "${f}": prima caricala con carica_file.`);
    for (const f of usati.media) if (!p.media[f]) throw new Error(`Nel progetto non c'è il file "${f}": prima caricalo con carica_file.`);
    return c.cambia(nuovo, quale);
  };
  const riassunti = (id: string[]) => {
    const p = c.progetto(), ora = elementiDi(p.sito, p.sito.pagine.find((x) => x.id === p.aperta)!);
    return ora.filter((e) => id.includes(e.id)).map((e) => ({ id: e.id, x: e.x, y: e.y, larghezza: eFascia(e) ? pagina.larghezza : e.larghezza, altezza: c.misura(e.id) }));
  };
  const elencoPagine = () => {
    const s = c.progetto().sito;
    return s.pagine.map((p) => ({ id: p.id, nome: p.nome, file: filePagina(s, p), aperta: p.id === c.progetto().aperta }));
  };
  const serveRiservata = () => { if (!sito.riservata?.attiva) throw new Error("L'area riservata è spenta. Chiedi alla persona di attivarla dal menù Sito, \"Area riservata…\": la password la sceglie lei."); };
  const senzaModifiche = () => {
    if (c.daSalvare()) throw new Error("Ci sono modifiche non salvate: chiedi alla persona se salvarle.");
  };

  switch (nome) {
    case "progetto":
      return c.progetto();
    case "leggi_pagina": {
      const { elementi: _, ...dati } = pagina;
      return {
        progetto: c.nome(), da_salvare: c.daSalvare(), scelto_dalla_persona: c.scelto(), pagine: elencoPagine(),
        pagina: dati, sito: { lingua: sito.lingua, indirizzo: sito.indirizzo, icona: sito.icona, colori: sito.colori ?? [], stili: sito.stili ?? [], area_riservata: sito.riservata?.attiva ? "attiva" : "spenta: la accende solo la persona, dal menù Sito" },
        raccolte: (sito.raccolte ?? []).map((r) => ({ id: r.id, nome: r.nome, campi: r.campi, voci: r.voci.length, scheda: schedaDi(sito, r)?.id })),
        font_di_sistema: Object.keys(CARATTERI),
        font_del_progetto: sito.font.map((f) => ({ nome: f.nome, pesi: [...new Set(f.facce.map((x) => (x.pesoMin === x.pesoMax ? `${x.pesoMin}` : `${x.pesoMin}-${x.pesoMax}`)))], corsivo: f.facce.some((x) => x.corsivo) })),
        elementi: elementi.map((e) => ({
          ...e, ...(e.tipo === "testo" ? { testo: testoPiano(e.tratti) } : {}), ...(altezzaLibera(e) ? { altezza: c.misura(e.id) } : {}), ...(sito.comuni.includes(e) ? { ovunque: true } : {}),
        })),
        progetti_recenti: (await window.ponte.recenti()).map((r) => r.dove),
      };
    }
    case "leggi_codice":
      return `${filePagina(sito, pagina)} e il suo CSS\n\n${inTesto(generaHtml(sito, pagina))}\n\n${inTesto(generaCss(sito, pagina))}`;
    case "vai_a_pagina":
      c.vaiAllaPagina(trovaPagina(a.id).id);
      return elencoPagine();
    case "aggiungi_pagina": {
      const { larghezza, altezza, sfondo, fondo } = pagina, id = nuovaPaginaId(sito), quale = String(a.nome);
      const nuova: Pagina = { id, nome: quale, titolo: String(a.titolo ?? quale), larghezza, altezza, sfondo, ...(fondo ? { fondo: structuredClone(fondo) } : {}), ...(pagina.usa ? { usa: { ...pagina.usa } } : {}), elementi: [] };
      const origine = a.copia_di === undefined ? null : trovaPagina(a.copia_di);
      sito.pagine.push(nuova);
      if (origine) {
        Object.assign(nuova, { larghezza: origine.larghezza, altezza: origine.altezza, sfondo: origine.sfondo, fondo: structuredClone(origine.fondo), usa: structuredClone(origine.usa), ...(origine.riservata ? { riservata: true } : {}) });
        for (const e of [...origine.elementi]) nuova.elementi.push({ ...structuredClone(e), id: nuovoId(sito, e.tipo) });
      }
      await cambia(id);
      return elencoPagine();
    }
    case "elimina_pagina":
      if (sito.pagine.length < 2) throw new Error("È l'unica pagina del sito.");
      c.eliminaPagina(trovaPagina(a.id).id);
      return elencoPagine();
    case "aggiungi_elementi": {
      const id: string[] = [];
      for (const { tipo, ...dati } of a.elementi as Dati[]) {
        if (tipo === "riservata") serveRiservata();
        const r = tipo === "raccolta" ? sito.raccolte?.find((x) => x.id === dati.raccolta) : undefined;
        if (tipo === "raccolta" && !r) throw new Error("Serve l'id di una raccolta: creala prima con modifica_raccolta.");
        const base = r ? vistaNuova(sito, r) : BASI[String(tipo)]();
        const e = conProprieta({ ...base, id: nuovoId(sito, base.tipo), x: 0, y: 0 } as Elemento, dati);
        (dati.ovunque ? sito.comuni : pagina.elementi).push(e);
        id.push(e.id);
      }
      riempi(sito);
      await cambia();
      return riassunti(id);
    }
    case "aggiungi_immagine": {
      const { titolo, dati, ...resto } = a;
      const img = await c.mettiImmagine(String(titolo), String(dati));
      // Nel frattempo la persona può aver cambiato qualcosa: si riparte dal sito di adesso.
      const p = c.progetto(), ora = structuredClone(p.sito), larghezza = Number(resto.larghezza ?? Math.min(img.larghezza, 480));
      const e = conProprieta({
        tipo: "immagine", id: nuovoId(ora, "immagine"), x: 0, y: 0, larghezza,
        altezza: Math.max(1, Math.round(larghezza * img.altezza / img.larghezza)), file: img.file, descrizione: String(titolo),
      } as Elemento, resto);
      (resto.ovunque ? ora.comuni : ora.pagine.find((x) => x.id === p.aperta)!.elementi).push(e);
      await c.cambia(leggiSito(ora), p.aperta!);
      return riassunti([e.id]);
    }
    case "modifica_elementi": {
      const modifiche = a.modifiche as Dati[];
      // Prima le fasce: ciò che contengono e ciò che sta sotto le segue. Chi ha una posizione sua in questa richiesta la riceve dopo.
      const alto = (e: Elemento) => ({ y: e.y, altezza: eFascia(e) ? e.altezza : c.misura(e.id) });
      for (const m of modifiche) {
        const f = trova(m.id);
        if (!eFascia(f)) continue;
        if (typeof m.y === "number") porta(posti(sito, pagina, f, alto).find((q) => q.fascia === f)!, m.y);
        if (typeof m.altezza === "number" && m.altezza !== f.altezza) allunga(sito, pagina, f, m.altezza, alto);
        delete m.y;
        delete m.altezza;
      }
      for (const { id, ...dati } of modifiche) {
        const e = elementiDi(sito, pagina).find((x) => x.id === id) ?? trova(id), lista = listaDi(e), nuovo = conProprieta(e, dati);
        lista[lista.indexOf(e)] = nuovo;
        const meta = dati.ovunque === undefined ? lista : dati.ovunque ? sito.comuni : pagina.elementi;
        if (meta !== lista) { lista.splice(lista.indexOf(nuovo), 1); meta.push(nuovo); }
      }
      if (modifiche.some((m) => m.campo)) riempi(sito); // un legame nuovo prende il valore dalla voce
      await cambia();
      return riassunti(modifiche.map((m) => m.id as string));
    }
    case "elimina_elementi": {
      for (const e of (a.id as string[]).map(trova)) { const lista = listaDi(e), i = lista.indexOf(e); if (i >= 0) lista.splice(i, 1); }
      await cambia();
      return `Eliminati: ${(a.id as string[]).join(", ")}`;
    }
    case "sposta_livello": {
      const e = trova(a.id), lista = listaDi(e);
      lista.splice(lista.indexOf(e), 1);
      lista.splice(Number(a.livello), 0, e);
      await cambia();
      return lista.map((x) => x.id);
    }
    case "modifica_pagina": {
      const { nome: n = pagina.nome, titolo = pagina.titolo, larghezza = pagina.larghezza, altezza = pagina.altezza, sfondo = pagina.sfondo, posizione, ...altro } = a as Partial<Pagina> & { posizione?: number };
      if (altro.riservata) serveRiservata();
      else if ("riservata" in altro) throw new Error("La password da una pagina la toglie solo la persona.");
      Object.assign(pagina, { nome: n, titolo, larghezza, altezza, sfondo }, altro);
      if (altro.voce !== undefined) {
        const r = sito.raccolte?.find((x) => x.id === pagina.raccolta);
        if (!r?.voci.some((v) => v.id === altro.voce)) throw new Error(`Questa pagina non mostra la voce "${altro.voce}".`);
        riempi(sito);
      }
      if (posizione !== undefined) { sito.pagine.splice(sito.pagine.indexOf(pagina), 1); sito.pagine.splice(posizione, 0, pagina); }
      await cambia();
      return { nome: n, titolo, larghezza, altezza, sfondo, pagine: elencoPagine() };
    }
    case "modifica_sito":
      for (const k of ["css", "lingua", "indirizzo", "icona"] as const) if (a[k] !== undefined) sito[k] = String(a[k]);
      if (a.icona === "") delete sito.icona;
      else if (a.icona !== undefined) {
        if (!c.progetto().immagini[String(a.icona)]) throw new Error(`Nel progetto non c'è l'immagine "${String(a.icona)}": prima caricala con carica_file.`);
        sito.icona = (await c.preparaIcona(String(a.icona))).file;
      }
      for (const x of (a.colori ?? []) as { id?: string; nome: string; valore: string }[]) {
        const c0 = x.id && sito.colori?.find((y) => y.id === x.id);
        if (c0) { c0.nome = x.nome; cambiaColore(sito, c0.id, x.valore); }
        else sito.colori = [...sito.colori ?? [], { nome: x.nome, valore: x.valore, id: nuovoIdDi(sito.colori, "c") }];
      }
      for (const { id, ...x } of (a.stili ?? []) as StileTesto[]) {
        if (id && sito.stili?.some((y) => y.id === id)) cambiaStile(sito, id, x);
        else sito.stili = [...sito.stili ?? [], { ...x, id: nuovoIdDi(sito.stili, "s") }];
      }
      sistemaLegami(sito);
      await cambia();
      return { colori: sito.colori, stili: sito.stili, lingua: sito.lingua, indirizzo: sito.indirizzo, icona: sito.icona };
    case "leggi_raccolta": {
      const r = sito.raccolte?.find((x) => x.id === a.id);
      if (!r) throw new Error(`Non c'è nessuna raccolta "${String(a.id)}". Usa leggi_pagina per vederle.`);
      return { ...r, voci: r.voci.map((v) => ({ id: v.id, ...(v.bozza ? { bozza: true } : {}), ...Object.fromEntries(r.campi.map((x) => [x.nome, v.valori[x.id]])) })) };
    }
    case "modifica_raccolta": {
      let r = sito.raccolte?.find((x) => x.id === a.id);
      if (a.id !== undefined && !r) throw new Error(`Non c'è nessuna raccolta "${String(a.id)}".`);
      const nuova = !r;
      r ??= nuovaRaccolta(sito, a.blog ? "articoli" : "vuota");
      if (a.nome) r.nome = String(a.nome);
      if (a.campi) {
        const prima = r.campi;
        r.campi = [];
        for (const x of a.campi as Partial<CampoRaccolta>[]) r.campi.push({ id: !nuova && prima.some((y) => y.id === x.id) ? x.id! : nuovoNumero([...(nuova ? [] : prima), ...r.campi], "f"), nome: String(x.nome), tipo: x.tipo! });
        for (const v of r.voci) for (const k of Object.keys(v.valori)) if (r.campi.find((x) => x.id === k)?.tipo !== prima.find((x) => x.id === k)?.tipo) delete v.valori[k];
        if (nuova && r.blog) r.ordine = r.campi.find((x) => x.tipo === "data")?.id;
        if (!r.campi.some((x) => x.id === r!.ordine)) delete r.ordine;
      }
      const cerca = (k: string) => { const x = r!.campi.find((y) => y.id === k || y.nome.toLowerCase() === k.toLowerCase()); if (!x) throw new Error(`La raccolta non ha il campo "${k}". Ci sono: ${r!.campi.map((y) => y.nome).join(", ")}.`); return x; };
      if (a.ordine === "") delete r.ordine; else if (a.ordine !== undefined) r.ordine = cerca(String(a.ordine)).id;
      if (a.alContrario === true) r.alContrario = true; else if (a.alContrario === false) delete r.alContrario;
      for (const x of (a.voci ?? []) as { id?: string; bozza?: boolean; valori?: Dati }[]) {
        let v = r.voci.find((y) => y.id === x.id);
        if (x.id && !v) throw new Error(`Non c'è nessuna voce "${x.id}".`);
        if (!v) r.voci.push(v = { id: nuovoNumero(r.voci, "v"), valori: {} });
        for (const [k, z] of Object.entries(x.valori ?? {})) { const d = cerca(k), letto = valoreDi(d, z); if (pieno(letto)) v.valori[d.id] = letto; else delete v.valori[d.id]; }
        if (x.bozza === true) v.bozza = true; else if (x.bozza === false) delete v.bozza;
      }
      if (a.elimina_voci) r.voci = r.voci.filter((v) => !(a.elimina_voci as string[]).includes(v.id));
      if (a.crea_scheda && !schedaDi(sito, r)) sito.pagine.push(schedaNuova(sito, r, pagina));
      riempi(sito);
      await cambia();
      const s = c.progetto().sito, viva = s.raccolte!.find((x) => x.id === r!.id)!;
      return { id: viva.id, campi: viva.campi, voci: viva.voci.map((v) => ({ id: v.id, nome: nomeVoce(viva, v) })), scheda: schedaDi(s, viva)?.id };
    }
    case "carica_file": {
      const { titolo, dati, estensione } = a as { titolo: string; dati: string; estensione: string }, tipo = /^data:(\w+)\//.exec(dati)![1];
      if (tipo === "image") return c.mettiImmagine(titolo, dati);
      return { file: c.mettiMedia(`${titolo}.${estensione}`, dati) };
    }
    case "controlla_sito": {
      const nomi = new Map(sito.pagine.map((p) => [p.id, p.nome]));
      return controlla(c.progetto()).map((x) => ({ ...x, nome_pagina: nomi.get(x.pagina) }));
    }
    case "aggiungi_font": {
      const { famiglia, dati, vietato } = a as unknown as { famiglia: Famiglia; dati: Risorse; vietato?: boolean };
      c.aggiungiFont(famiglia, dati);
      return `Aggiunto "${famiglia.nome}".` + (vietato ? " Attenzione: il file dichiara che la licenza non permette di incorporarlo in un sito. Dillo alla persona." : "");
    }
    case "annulla":
      if (!c.annulla()) throw new Error("Non c'è nulla da annullare.");
      return "Annullata l'ultima modifica.";
    case "salva_progetto": {
      const n = apri(await window.ponte.salvaClaude(c.progetto(), a.nome as string | undefined));
      c.salvato(n);
      return `Salvato "${n}".`;
    }
    case "nuovo_progetto": {
      senzaModifiche();
      const p = apri(await window.ponte.nuovo(a.modello as string | undefined));
      c.ricomincia(p ?? progettoVuoto(), "Senza nome");
      return p ? "Modello aperto: testi e immagini sono esempi da sostituire. Leggi la pagina per vedere che cosa contiene." : "Pagina vuota pronta.";
    }
    case "apri_progetto": {
      senzaModifiche();
      const p = apri(await window.ponte.apriClaude(String(a.cartella)));
      c.ricomincia(p, p.nome);
      return `Aperto "${p.nome}".`;
    }
    default:
      throw new Error(`Strumento sconosciuto: ${nome}`);
  }
}
