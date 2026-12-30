// SPDX-License-Identifier: GPL-3.0-only
// Le raccolte: una scheda disegnata una volta sola, tante voci. Da qui nascono le pagine e gli elenchi.
// Nel progetto la scheda è una pagina normale che fa vedere una voce: gli elementi legati a un campo tengono il suo valore vero.
// `sincronizza` porta nella voce ciò che si cambia sul disegno, `riempi` fa il contrario, `espandi` crea il sito da pubblicare.
import { nomeFile, testoPiano, tuttiGliElementi } from "./modello.js";
import type { Elemento, Foto, Pagina, Sito, Tratto } from "./modello.js";
import { sostituisci } from "./testi.js";

export const TIPI_DATO = ["riga", "lungo", "scelta", "numero", "data", "foto", "galleria", "link"] as const;
export type TipoDato = (typeof TIPI_DATO)[number];
/** Testo per quasi tutti; con il suo formato per "lungo"; un elenco di foto per "foto" (al massimo una) e "galleria". */
export type Valore = string | Tratto[] | Foto[];
export interface CampoRaccolta { id: string; nome: string; tipo: TipoDato }
export interface Voce { id: string; valori: Record<string, Valore>; bozza?: true } // una bozza non finisce sul sito
/** Il primo campo è sempre il nome della voce: da lì viene il nome del file. */
export interface Raccolta { id: string; nome: string; campi: CampoRaccolta[]; voci: Voce[]; ordine?: string; alContrario?: true; blog?: boolean; scheda?: string } // `scheda` solo nel sito generato: da che pagina vengono le sue

/** Per chi usa il programma una raccolta è il "Blog" o un "Catalogo": la parola raccolta resta qui dentro. */
const PAROLE = {
  blog: { cosa: "Blog", il: "il blog", nel: "Nel blog", elenco: "Elenco degli articoli", voce: "articolo", voci: "articoli", Voci: "Articoli", piu: "+ Articolo", nuova: "Nuovo articolo", scrivi: "Scrivi gli articoli…", prima: "Articolo precedente dell'elenco", dopo: "Articolo successivo dell'elenco", scheda: "Pagina dell'articolo" },
  catalogo: { cosa: "Catalogo", il: "il catalogo", nel: "Nel catalogo", elenco: "Elenco del catalogo", voce: "voce", voci: "voci", Voci: "Voci", piu: "+ Voce", nuova: "Nuova voce", scrivi: "Riempi le voci…", prima: "Voce precedente del catalogo", dopo: "Voce successiva del catalogo", scheda: "Scheda del catalogo" },
};
export const paroleDi = (r: { blog?: boolean } | undefined) => (r?.blog ? PAROLE.blog : PAROLE.catalogo);
/** Fino alla 1.4 il blog non era segnato: si riconosce dai suoi campi. */
export const sembraBlog = (campi: CampoRaccolta[]) => campi[0].nome === "Titolo" && campi.some((c) => c.tipo === "data");

export const MASSIMO_VOCI = 1000, MASSIMO_DATI = 30;
/** Sta al posto di una foto che manca, solo nell'editor: sul sito l'elemento non c'è. */
export const SENZA_FOTO = "senza-foto.svg";
export const DATI_SENZA_FOTO = `data:image/svg+xml;base64,${btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><path fill="#d5dada" d="M0 0h400v300H0z"/><path fill="none" stroke="#8b9696" stroke-width="6" stroke-linejoin="round" d="M130 200l45-55 35 40 22-24 38 39zM130 100h140v100H130z"/></svg>')}`;
/** "dati" riempie una tabella con tutti i campi brevi. */
export const DATI = "dati";
/** Quali campi può mostrare un elemento. */
export const ADATTI: Partial<Record<Elemento["tipo"], TipoDato[]>> = {
  testo: ["riga", "lungo", "scelta", "numero", "data", "link"], immagine: ["foto"], galleria: ["galleria"], pulsante: ["link"], tabella: [],
};
const BREVI = new Set<TipoDato>(["riga", "scelta", "numero", "data"]);

export const raccoltaDi = (s: Sito, p: { raccolta?: string }): Raccolta | undefined => (p.raccolta ? s.raccolte?.find((r) => r.id === p.raccolta) : undefined);
export const schedaDi = (s: Sito, r: Raccolta): Pagina | undefined => s.pagine.find((p) => p.raccolta === r.id);
/** La voce che la scheda sta mostrando nell'editor. */
export const voceDi = (r: Raccolta, p: Pagina): Voce | undefined => r.voci.find((v) => v.id === p.voce) ?? r.voci[0];
export const pieno = (v: Valore | undefined): boolean => (typeof v === "string" ? v.trim() !== "" : v !== undefined && (v.length > 0 && "file" in v[0] ? true : testoPiano((v ?? []) as Tratto[]).trim() !== ""));
export const nomeVoce = (r: Raccolta, v: Voce): string => String(v.valori[r.campi[0].id] ?? "").trim() || "Senza nome";
const lungo = (v: Valore | undefined): Tratto[] => (typeof v === "string" ? (v ? [{ testo: v }] : []) : ((v ?? []) as Tratto[]));
export const foto = (v: Valore | undefined): Foto[] => (typeof v === "string" ? [] : ((v ?? []) as Foto[]));

/** Un valore scritto come lo legge chi visita. */
export function detto(s: Sito, c: CampoRaccolta, v: Valore | undefined): string {
  if (v === undefined || c.tipo === "foto" || c.tipo === "galleria") return "";
  if (typeof v !== "string") return testoPiano(v as Tratto[]);
  if (c.tipo === "data" && /^\d{4}-\d\d-\d\d$/.test(v)) return new Date(`${v}T12:00:00Z`).toLocaleDateString(s.lingua, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return v;
}

function confronta(s: Sito, c: CampoRaccolta, a: Voce, b: Voce): number {
  const x = detto({ ...s, lingua: "it" }, { ...c, tipo: c.tipo === "data" ? "riga" : c.tipo }, a.valori[c.id]).trim(), y = detto(s, { ...c, tipo: c.tipo === "data" ? "riga" : c.tipo }, b.valori[c.id]).trim();
  if (!x || !y) return Number(!x) - Number(!y); // chi non ce l'ha va in fondo
  return x.localeCompare(y, s.lingua, { numeric: true, sensitivity: "base" });
}
/** Le voci nell'ordine scelto. Senza un campo per l'ordine vale quello dell'elenco. */
export function ordinate(s: Sito, r: Raccolta, bozze = false): Voce[] {
  const voci = r.voci.filter((v) => bozze || !v.bozza), c = r.campi.find((x) => x.id === r.ordine), verso = r.alContrario ? -1 : 1;
  if (r.alContrario) voci.reverse(); // così, a parità, viene prima l'ultima scritta
  if (!c) return voci;
  const vuota = (v: Voce) => !pieno(v.valori[c.id]);
  return voci.sort((a, b) => (vuota(a) !== vuota(b) ? Number(vuota(a)) - Number(vuota(b)) : confronta(s, c, a, b) * verso));
}

export interface GruppoVoci { nome: string; voci: Voce[] }
export interface Vista { raccolta: string; gruppi?: string; solo?: { campo: string; valore: string }; massimo: number }
/** Le voci di un elenco, divise in gruppi se lo chiede. */
export function gruppiDi(s: Sito, e: Vista): GruppoVoci[] {
  const r = raccoltaDi(s, e);
  if (!r) return [];
  const dato = (id: string) => r.campi.find((c) => c.id === id), filtro = e.solo && dato(e.solo.campo), per = e.gruppi ? dato(e.gruppi) : undefined;
  const uguale = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
  let voci = ordinate(s, r).filter((v) => !filtro || uguale(detto(s, filtro, v.valori[filtro.id]), e.solo!.valore));
  if (e.massimo) voci = voci.slice(0, e.massimo);
  if (!per) return voci.length ? [{ nome: "", voci }] : [];
  const gruppi: GruppoVoci[] = [];
  for (const v of voci) {
    const nome = detto(s, per, v.valori[per.id]).trim(), g = gruppi.find((x) => uguale(x.nome, nome));
    if (g) g.voci.push(v); else gruppi.push({ nome, voci: [v] });
  }
  return gruppi.sort((a, b) => (!a.nome || !b.nome ? Number(!a.nome) - Number(!b.nome) : a.nome.localeCompare(b.nome, s.lingua, { numeric: true }))).map((g) => ({ ...g, nome: g.nome || "Altro" }));
}

// ---------- Tra la voce e il disegno ----------

const senzaLink = ({ link: _, ...t }: Tratto): Tratto => t;
/** Mette in un elemento il valore del suo campo. */
function riempiElemento(s: Sito, r: Raccolta, v: Voce, e: Elemento): void {
  if (!e.campo) return;
  if (e.tipo === "tabella") {
    if (e.campo !== DATI || e.colonne.length < 2) return;
    const righe = r.campi.slice(1).filter((c) => BREVI.has(c.tipo) && pieno(v.valori[c.id])).map((c) => ({ celle: e.colonne.map((_, i) => (i === 0 ? c.nome : i === 1 ? detto(s, c, v.valori[c.id]) : "")) }));
    e.righe = [...(e.intestazione ? e.righe.slice(0, 1) : []), ...righe];
    if (!e.righe.length) e.righe = [{ celle: e.colonne.map(() => "") }];
    return;
  }
  const c = r.campi.find((x) => x.id === e.campo), dato = c && v.valori[c.id];
  if (!c) return;
  if (e.tipo === "testo") {
    if (c.tipo === "lungo") e.tratti = structuredClone(lungo(dato));
    else { const t = detto(s, c, dato); if (testoPiano(e.tratti) !== t) e.tratti = t ? [{ ...senzaLink(e.tratti[0] ?? { testo: "" }), testo: t }] : []; }
  } else if (e.tipo === "immagine") { const f = foto(dato)[0]; e.file = f?.file ?? SENZA_FOTO; e.descrizione = f?.didascalia ?? ""; }
  else if (e.tipo === "galleria") e.foto = structuredClone(foto(dato));
  else if (e.tipo === "pulsante") { if (typeof dato === "string" && dato) e.link = dato; else delete e.link; }
}
/** Porta nella voce ciò che è stato cambiato su un elemento. */
function raccogliElemento(s: Sito, r: Raccolta, v: Voce, e: Elemento): void {
  if (!e.campo) return;
  const metti = (id: string, x: Valore) => { if (pieno(x)) v.valori[id] = x; else delete v.valori[id]; };
  if (e.tipo === "tabella") {
    if (e.campo === DATI) for (const riga of e.righe) { const c = r.campi.find((x) => x.nome === riga.celle[0]); if (c && c.tipo !== "data" && BREVI.has(c.tipo) && riga.celle[1]?.trim()) v.valori[c.id] = riga.celle[1]; }
    return;
  }
  const c = r.campi.find((x) => x.id === e.campo);
  if (!c) return;
  if (e.tipo === "testo") {
    if (c.tipo === "lungo") metti(c.id, structuredClone(e.tratti));
    else if (c.tipo !== "data" && c.tipo !== "link") metti(c.id, testoPiano(e.tratti));
  } else if (e.tipo === "immagine") metti(c.id, e.file === SENZA_FOTO ? [] : [{ file: e.file, didascalia: e.descrizione }]);
  else if (e.tipo === "galleria") metti(c.id, structuredClone(e.foto));
  else if (e.tipo === "pulsante") metti(c.id, e.link ?? "");
}
const schede = (s: Sito) => s.pagine.flatMap((p) => { const r = raccoltaDi(s, p), v = r && voceDi(r, p); return r ? [{ p, r, v }] : []; });

/** Dopo aver cambiato le voci: le schede fanno vedere i valori nuovi. */
export function riempi(s: Sito): void {
  for (const { p, r, v } of schede(s)) {
    if (v) p.voce = v.id; else delete p.voce;
    for (const e of p.elementi) riempiElemento(s, r, v ?? { id: "", valori: {} }, e);
  }
}
/** Dopo aver cambiato il disegno. Se due elementi mostrano lo stesso campo vince quello cambiato. */
export function sincronizza(s: Sito): void {
  for (const { p, r, v } of schede(s)) {
    if (!v) continue;
    const prima = structuredClone(v);
    for (const e of p.elementi) {
      const era = structuredClone(e);
      riempiElemento(s, r, prima, era);
      if (JSON.stringify(era) !== JSON.stringify(e)) raccogliElemento(s, r, v, e);
    }
  }
  riempi(s);
}

/** Toglie ciò che punta a raccolte, campi o voci che non ci sono più. */
export function sistemaRaccolte(s: Sito): void {
  if (s.raccolte && !s.raccolte.length) delete s.raccolte;
  if (raccoltaDi(s, s.pagine[0])) { // la pagina di ingresso è una sola: non può essere una scheda
    const i = s.pagine.findIndex((p) => !raccoltaDi(s, p));
    if (i > 0) s.pagine.unshift(...s.pagine.splice(i, 1)); else delete s.pagine[0].raccolta;
  }
  for (const p of s.pagine) {
    const r = raccoltaDi(s, p);
    if (!r) { delete p.raccolta; delete p.voce; }
    for (const e of p.elementi) {
      const c = r?.campi.find((x) => x.id === e.campo);
      if (e.campo && !(r && (e.tipo === "tabella" ? e.campo === DATI : c && ADATTI[e.tipo]?.includes(c.tipo)))) { delete e.campo; if (e.tipo === "immagine" && e.file === SENZA_FOTO) e.descrizione ||= "Foto da scegliere"; }
      if (e.soloSe && !r?.campi.some((x) => x.id === e.soloSe)) delete e.soloSe;
      if (!r && /^voce:/.test(e.link ?? "")) delete e.link;
      if (!e.campo && e.tipo !== "raccolta") delete e.alta;
    }
  }
  for (const e of s.comuni) { delete e.campo; delete e.soloSe; if (e.tipo !== "raccolta") delete e.alta; if (/^voce:/.test(e.link ?? "")) delete e.link; }
  for (const r of s.raccolte ?? []) if (r.ordine && !r.campi.some((c) => c.id === r.ordine)) delete r.ordine;
  const viste = (l: Elemento[]) => l.filter((e) => {
    if (e.tipo !== "raccolta") return true;
    const r = raccoltaDi(s, e), c = (id: string | undefined) => r?.campi.some((x) => x.id === id);
    if (!r) return false;
    if (e.foto && !c(e.foto)) e.foto = "";
    if (e.gruppi && !c(e.gruppi)) delete e.gruppi;
    if (e.solo && !c(e.solo.campo)) delete e.solo;
    e.mostra = e.mostra.filter(c);
    return true;
  });
  for (const o of [{ di: s, k: "comuni" as const }, ...s.pagine.map((p) => ({ di: p, k: "elementi" as const }))]) {
    const lista = (o.di as unknown as Record<string, Elemento[]>)[o.k], buoni = viste(lista);
    if (buoni.length < lista.length) (o.di as unknown as Record<string, Elemento[]>)[o.k] = buoni;
  }
  // I link a una voce sola.
  const vivo = (l: string | undefined) => { const m = /^pagina:(p\d+)-(v\d+)$/.exec(l ?? ""); if (!m) return true; const p = s.pagine.find((x) => x.id === m[1]), r = p && raccoltaDi(s, p); return r?.voci.some((v) => v.id === m[2]) === true; };
  for (const e of tuttiGliElementi(s)) {
    if (!vivo(e.link)) delete e.link;
    if (e.tipo === "testo") for (const t of e.tratti) if (!vivo(t.link)) delete t.link;
    if (e.tipo === "tabella") for (const r of e.righe) if (!vivo(r.link)) delete r.link;
  }
}

// ---------- Il sito da pubblicare ----------

/** "{Nome}" nel titolo o nella descrizione diventa il valore di quel campo. */
const conCampi = (s: Sito, r: Raccolta, v: Voce, t: string) => t.replace(/\{([^{}]+)\}/g, (tutto, n: string) => { const c = r.campi.find((x) => x.nome.toLocaleLowerCase() === n.trim().toLocaleLowerCase()); return c ? detto(s, c, v.valori[c.id]) : tutto; }).replace(/\s+/g, " ").trim();

function paginaVoce(s: Sito, p: Pagina, r: Raccolta, v: Voce, prima: Voce | undefined, dopo: Voce | undefined): Pagina {
  const { raccolta: _r, voce: _v, ...copia } = structuredClone(p), nome = nomeVoce(r, v);
  const primo = (tipo: TipoDato) => r.campi.find((c) => c.tipo === tipo && pieno(v.valori[c.id])), scritto = primo("lungo"), figura = primo("foto") ?? primo("galleria");
  const testo = scritto ? detto(s, scritto, v.valori[scritto.id]).replace(/\s+/g, " ").trim() : "";
  const descrizione = (p.descrizione && conCampi(s, r, v, p.descrizione)) || (testo.length > 155 ? `${testo.slice(0, 154).replace(/\s+\S*$/, "")}…` : testo);
  const condivisione = p.condivisione ?? (figura && foto(v.valori[figura.id])[0]?.file);
  for (const e of copia.elementi) {
    const vuoto = (e.campo && e.campo !== DATI && !pieno(v.valori[e.campo])) || (e.campo === DATI && !r.campi.slice(1).some((c) => BREVI.has(c.tipo) && pieno(v.valori[c.id]))) || (e.soloSe && !pieno(v.valori[e.soloSe]));
    riempiElemento(s, r, v, e);
    const verso = e.link === "voce:prima" ? prima : e.link === "voce:dopo" ? dopo : null;
    if (verso) e.link = `pagina:${p.id}-${verso.id}`; else if (verso === undefined) delete e.link;
    if (vuoto || verso === undefined) e.manca = true;
  }
  return {
    ...copia, id: `${p.id}-${v.id}`, nome, titolo: /\{[^{}]+\}/.test(p.titolo) ? conCampi(s, r, v, p.titolo) || nome : `${nome} - ${p.titolo}`,
    ...(descrizione ? { descrizione } : {}), ...(condivisione && !condivisione.endsWith(".svg") ? { condivisione } : {}), fuoriMenu: true,
  };
}

/** Il sito vero: al posto di ogni scheda, una pagina per ogni voce. Con `bozze` ci sono anche quelle non finite. */
export function espandi(s: Sito, bozze = false): Sito {
  if (!s.raccolte) return s;
  const raccolte = s.raccolte.map((r) => ({ ...r, scheda: schedaDi(s, r)?.id, voci: r.voci.filter((v) => bozze || !v.bozza).map((v) => (v.bozza ? { ...v, bozza: undefined } : v)) }));
  const t = { ...s, raccolte };
  return {
    ...t, pagine: s.pagine.flatMap((p) => {
      const r = raccoltaDi(t, p);
      if (!r) return [p];
      const voci = ordinate(t, r);
      return voci.map((v, i) => paginaVoce(t, p, r, v, voci[i - 1], voci[i + 1]));
    }),
  };
}

/** Il nome del file di ogni voce si conta anche senza creare le pagine. */
export function pagineConNome(s: Sito): { id: string; nome: string }[] {
  return s.pagine.flatMap((p) => { const r = raccoltaDi(s, p); return r ? ordinate(s, r).map((v) => ({ id: `${p.id}-${v.id}`, nome: nomeVoce(r, v) })) : [{ id: p.id, nome: p.nome }]; });
}

/** I file che le voci tengono, anche quelle in bozza o non ancora disegnate. */
export function fileVoci(s: Sito): { immagini: string[]; media: string[] } {
  const immagini: string[] = [], media: string[] = [];
  for (const r of s.raccolte ?? []) for (const v of r.voci) for (const c of r.campi) {
    const x = v.valori[c.id];
    if (c.tipo === "foto" || c.tipo === "galleria") immagini.push(...foto(x).map((f) => f.file));
    else if (c.tipo === "link" && typeof x === "string" && x.startsWith("file:")) media.push(x.slice(5));
    else if (c.tipo === "lungo") for (const t of lungo(x)) if (t.link?.startsWith("file:")) media.push(t.link.slice(5));
  }
  return { immagini, media };
}

// ---------- Scrivere le voci ----------

export const nuovoNumero = (lista: { id: string }[], lettera: string) => `${lettera}${Math.max(0, ...lista.map((x) => Number(x.id.slice(1)))) + 1}`;

/** Un valore scritto in un campo della finestra, o arrivato da un foglio di calcolo o da Claude. */
export function leggiValore(c: CampoRaccolta, scritto: string, ora?: Valore): Valore {
  const t = scritto.trim();
  if (c.tipo === "lungo") return ora && typeof ora !== "string" && ora.length ? sostituisci(ora as Tratto[], scritto) : t ? [{ testo: scritto }] : [];
  if (c.tipo === "data") {
    const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t);
    return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : /^\d{4}-\d\d-\d\d$/.test(t) ? t : "";
  }
  return c.tipo === "foto" || c.tipo === "galleria" ? ora ?? [] : t.replace(/\s*\n\s*/g, " ");
}

/** Mette le righe di un foglio di calcolo. La prima riga può avere i nomi dei campi; se una voce con quel nome c'è già, la aggiorna. */
export function daFoglio(r: Raccolta, righe: string[][]): { nuove: number; cambiate: number } {
  const chiaro = (t: string) => t.trim().toLocaleLowerCase(), testa = righe[0]?.map(chiaro) ?? [];
  const nomi = new Map(r.campi.map((c) => [chiaro(c.nome), c])), conTesta = testa.some((t) => nomi.has(t)) && testa.filter((t) => nomi.has(t)).length >= Math.min(2, testa.filter(Boolean).length);
  const scrivibili = r.campi.filter((c) => c.tipo !== "foto" && c.tipo !== "galleria");
  const colonne = conTesta ? testa.map((t) => { const c = nomi.get(t); return c && scrivibili.includes(c) ? c : undefined; }) : scrivibili, posto = colonne.indexOf(r.campi[0]);
  let nuove = 0, cambiate = 0;
  if (posto < 0) return { nuove, cambiate };
  for (const riga of conTesta ? righe.slice(1) : righe) {
    const nome = riga[posto]?.trim();
    if (!nome) continue;
    let v = r.voci.find((x) => chiaro(nomeVoce(r, x)) === chiaro(nome));
    if (v) cambiate++;
    else if (r.voci.length < MASSIMO_VOCI) { v = { id: nuovoNumero(r.voci, "v"), valori: {} }; r.voci.push(v); nuove++; }
    else break;
    colonne.forEach((c, i) => { if (c && riga[i]?.trim()) { const x = leggiValore(c, riga[i]); if (pieno(x)) v.valori[c.id] = x; } });
  }
  return { nuove, cambiate };
}

export const INIZI: Record<string, { nome: string; campi: [string, TipoDato][] }> = {
  oggetti: { nome: "Collezione", campi: [["Nome", "riga"], ["Marca", "scelta"], ["Anno", "numero"], ["Foto", "foto"], ["Storia", "lungo"], ["Altre foto", "galleria"]] },
  articoli: { nome: "Blog", campi: [["Titolo", "riga"], ["Data", "data"], ["Categoria", "scelta"], ["Riassunto", "riga"], ["Foto", "foto"], ["Testo", "lungo"], ["Altre foto", "galleria"]] },
  vuota: { nome: "Catalogo", campi: [["Nome", "riga"], ["Foto", "foto"], ["Testo", "lungo"]] },
};
export function nuovaRaccolta(s: Sito, inizio: string): Raccolta {
  const { nome, campi } = INIZI[inizio] ?? INIZI.vuota, presi = new Set((s.raccolte ?? []).map((r) => r.nome));
  let n = nome;
  for (let i = 2; presi.has(n); i++) n = `${nome} ${i}`;
  const r: Raccolta = { id: nuovoNumero(s.raccolte ?? [], "r"), nome: n, campi: campi.map(([x, tipo], i) => ({ id: `f${i + 1}`, nome: x, tipo })), voci: [], blog: inizio === "articoli" };
  if (inizio === "articoli") { r.ordine = "f2"; r.alContrario = true; } // prima gli ultimi scritti
  s.raccolte = [...s.raccolte ?? [], r];
  return r;
}

// ---------- Le altezze ----------

export interface Pezzo { x: number; y: number; l: number; h: number; ora: number; fascia: boolean; cassa: boolean; manca: boolean }
/**
 * Se un testo è più lungo o più corto di quando la pagina è stata disegnata, sposta ciò che sta sotto tenendo le stesse distanze,
 * e allunga fasce e riquadri che lo contengono. `h` è l'altezza disegnata, `ora` quella vera; restituisce le posizioni nuove.
 * Gira anche dentro alle pagine pubblicate: il suo testo finisce in sito.js, quindi non deve usare nulla di esterno.
 */
export function ridisponi(pezzi: Pezzo[], altezza: number): { y: number[]; h: number[]; altezza: number } {
  const y = pezzi.map((p) => p.y), h = pezzi.map((p) => (p.manca ? 0 : p.ora));
  const contiene = (a: Pezzo, b: Pezzo): boolean => a !== b && a.cassa && (a.fascia
    ? !b.fascia && b.y + b.h / 2 >= a.y && b.y + b.h / 2 < a.y + a.h
    : !b.fascia && a.h * a.l > b.h * b.l && b.x >= a.x - 1 && b.x + b.l <= a.x + a.l + 1 && b.y >= a.y - 1 && b.y + Math.min(b.h, b.ora) <= a.y + a.h + 1);
  // Di chi è ogni pezzo: la cassa più piccola che lo contiene, o la pagina (-1).
  const dove = pezzi.map((b) => pezzi.reduce((m, a, i) => (contiene(a, b) && (m < 0 || (pezzi[m].fascia && !a.fascia) || (pezzi[m].fascia === a.fascia && a.h * a.l < pezzi[m].h * pezzi[m].l)) ? i : m), -1));
  const sistema = (padre: number): number => { // di quanto cresce il contenuto
    const figli = pezzi.map((_p, i) => i).filter((i) => dove[i] === padre).sort((a, b) => pezzi[a].y - pezzi[b].y || pezzi[a].h - pezzi[b].h), fondo = new Map<number, number | null>();
    let prima = -Infinity, poi = -Infinity;
    for (const i of figli) {
      const p = pezzi[i];
      if (p.cassa && !p.manca) h[i] = Math.max(1, p.h + sistema(i));
      const sopra = figli.filter((j) => j !== i && fondo.has(j) && pezzi[j].y + pezzi[j].h <= p.y + 4 && (p.fascia || pezzi[j].fascia || (pezzi[j].x < p.x + p.l && p.x < pezzi[j].x + pezzi[j].l)));
      const pieni = sopra.filter((j) => fondo.get(j) !== null);
      if (pieni.length) y[i] = Math.max(...pieni.map((j) => fondo.get(j)!)) + p.y - Math.max(...sopra.map((j) => pezzi[j].y + pezzi[j].h));
      else if (sopra.length) y[i] = Math.min(...sopra.map((j) => y[j]));
      // Chi manca non lascia il suo spazio: sotto di lui si riparte da dove finiva chi stava prima.
      fondo.set(i, p.manca ? (pieni.length ? Math.max(...pieni.map((j) => fondo.get(j)!)) : null) : y[i] + h[i]);
      prima = Math.max(prima, p.y + p.h);
      if (fondo.get(i) !== null) poi = Math.max(poi, fondo.get(i)!);
    }
    return figli.length && poi > -Infinity ? poi - prima : 0;
  };
  const cresce = sistema(-1);
  // Chi sta in una cassa si muove con lei.
  const scende = (i: number): number => (dove[i] < 0 ? 0 : scende(dove[i]) + y[dove[i]] - pezzi[dove[i]].y);
  const giu = pezzi.map((_p, i) => scende(i));
  return { y: y.map((v, i) => Math.round(v + giu[i])), h: h.map(Math.round), altezza: Math.max(1, Math.round(altezza + cresce)) };
}

/** I nomi che due voci uguali darebbero allo stesso file sono risolti da `nomiFile`; qui solo il controllo di quelli vuoti. */
export const senzaNome = (r: Raccolta) => r.voci.filter((v) => nomeFile(nomeVoce(r, v), "") === "" || nomeVoce(r, v) === "Senza nome").length;

/** Le voci a cui può portare un link, con la loro etichetta. */
export const vociCollegabili = (s: Sito): [string, string][] => s.pagine.flatMap((p) => { const r = raccoltaDi(s, p); return r ? ordinate(s, r).map((v): [string, string] => [`pagina:${p.id}-${v.id}`, `${r.nome}: ${nomeVoce(r, v)}`]) : []; });
