// SPDX-License-Identifier: GPL-3.0-only
// La finestra dell'editor: disegno, proprietà e codice.
// Tutto parte da `sito`: si cambia quello, poi `mostra()` aggiorna il resto.
import {
  senzaFermi, filePagina, NOME_DOCUMENTO, altezzaLibera, IMMAGINE_CSS, paginaDelLink, CARATTERI, CON_LINK, elementiDi, facceUsate, fileCss, generaCss, generaHtml, htmlTratti, inTesto, leggiSito, nomeFile, nomiFile, nuovaPaginaId, nuovoId,
  pesiDi, pilaFont, pesoVicino, regoleFaccia, sitoVuoto, testoPiano, tuttiGliElementi,
} from "./modello.js";
import type { Contatore, VistaRaccolta, AreaRiservata, Fascia, Tabella, Modulo, MenuPagine, Elemento, Famiglia, Fondo, Foto, Progetto, Pulsante, Risorse, Sito, Testo } from "./modello.js";
import { applica, leggiNodo, leggiSelezione, mettiSelezione, sostituisci, tuttiHanno } from "./testi.js";
import { contatoreNuovo, schedaNuova, socialNuovo, blogNuovo, vistaNuova, riservataNuova, codiceNuovo, elencoNuovo, fasciaNuova, tabellaNuova, moduloNuovo, homeNuovo, menuNuovo, confrontoNuovo, eseguiStrumento, galleriaNuova, mediaNuovo, progettoVuoto, pulsanteNuovo, riquadroNuovo, testoNuovo } from "./strumenti.js";
import { apriCaratteri, preparaCaratteri } from "./caratteri.js";
import { preparaClaude } from "./claude.js";
import { chiediLink } from "./link.js";
import { descrivi } from "./controllo.js";
import { allunga, altezzaAdatta, assesta, chiudiSpazio, conContenuto, eFascia, faiPosto, posti, scambia } from "./fasce.js";
import type { Posto } from "./fasce.js";
import { apriTabella } from "./tabella.js";
import { allinea, contorno, distribuisci, ridimensiona, ruota } from "./disposizione.js";
import type { Allinea, Rettangolo } from "./disposizione.js";
import { applicaStile, cambiaStile, diverso, lega, MASSIMI, nomeColore, nuovoIdDi, sistemaLegami, stileDa } from "./stili.js";
import { preparaStili } from "./stili-finestra.js";
import { apriSfondo } from "./sfondo.js";
import type { Aspetto } from "./sfondo.js";
import { colonne, disegnaRighello, leggiAiuti, LIMITI, sfondoGriglia, valida } from "./righelli.js";
import type { Verso } from "./righelli.js";
import { alClic, inSospeso } from "./alclic.js";
import { ADATTI, DATI, DATI_SENZA_FOTO, detto, foto as fotoDi, nomeVoce, paroleDi, raccoltaDi, ridisponi, riempi, schedaDi, SENZA_FOTO, sincronizza, sistemaRaccolte, voceDi } from "./raccolte.js";
import { preparaRaccolte } from "./raccolte-finestra.js";
import { creaMiniature } from "./miniature.js";
import { daCss, daHtml } from "./amano.js";
import { creaCodice } from "./codice.js";
import { menuAperto, preparaMenu } from "./menu.js";
import { chiediRiservata, apriCampi, apriSocial, apriFoto, chiediMedia, preparaFinestre, prendiFile } from "./finestre.js";
import { preparaPubblica } from "./pubblica-finestra.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const tavolo = $("tavolo"), foglio = $("foglio"), sopra = $("sopra"), righe = $("righe");
const cornice = $<HTMLIFrameElement>("pagina");
const modulo = $<HTMLFormElement>("proprieta");

let sito = sitoVuoto();
let pagina = sito.pagine[0]; // quella che si vede: è sempre una di sito.pagine
let immagini: Risorse = {};
let font: Risorse = {};
let media: Risorse = {};
let scelto: string | null = null; // quello di cui si vedono le proprietà
let insieme: string[] = []; // tutti quelli scelti, `scelto` compreso
let nome = "Senza nome";
let vista: "html" | "css" | "livelli" = "css";
let zoom = 1;
let scrittura: string | null = null; // il testo che si sta scrivendo sulla pagina
let trascina = false;

const elementi = () => elementiDi(sito, pagina);
const trova = (id: string | null | undefined) => elementi().find((e) => e.id === id);
const elementoScelto = () => trova(scelto);
const scelti = () => elementi().filter((e) => insieme.includes(e.id));
const mobili = () => scelti().filter((e) => !e.bloccato);
function imposta(id: string[]): void { insieme = id; scelto = id.at(-1) ?? null; }
/** Un elemento con tutto il suo gruppo; l'elemento resta l'ultimo, cioè il principale. */
function conGruppo(id: string): string[] {
  const g = trova(id)?.gruppo;
  return g ? [...elementi().filter((e) => e.gruppo === g && e.id !== id).map((e) => e.id), id] : [id];
}
const nodo = (id: string) => cornice.contentDocument!.querySelector<HTMLElement>(`main > #${id}, main > .corsia > #${id}`)!;
/** La lista in cui sta un elemento: quella della pagina o quella comune a tutte. */
const listaDi = (id: string | null) => (sito.comuni.some((e) => e.id === id) ? sito.comuni : pagina.elementi);

// ---------- Storia: annulla e ripeti ----------

interface Momento { dati: string; pagina: string } // `pagina` è quella che si guardava
let storia: Momento[] = [{ dati: JSON.stringify(sito), pagina: pagina.id }];
let punto = 0;
let salvato = storia[0].dati;
const daSalvare = () => JSON.stringify(sito) !== salvato;

/** Gli elementi che cambiano altezza con le voci di una raccolta. */
const liquidi = () => elementi().filter((e) => altezzaLibera(e) && (e.campo !== undefined || e.tipo === "raccolta") && nodo(e.id));
/** Se una voce ha un testo più lungo o più corto, ciò che sta sotto si sposta: lo stesso conto che fa il sito pubblicato. */
function riassesta(): void {
  const chi = liquidi();
  if (chi.some((e) => e.alta !== undefined && e.alta !== altezza(e))) {
    const tutti = elementi().filter((e) => !e.fermo && nodo(e.id)), pezzi = tutti.map((e) => {
      const m = misure(e);
      return { x: eFascia(e) ? 0 : m.x, y: m.y, l: m.larghezza, h: chi.includes(e) ? e.alta ?? m.altezza : m.altezza, ora: m.altezza, fascia: eFascia(e), cassa: eFascia(e) || e.tipo === "riquadro", manca: false };
    });
    const nuovi = ridisponi(pezzi, pagina.altezza);
    tutti.forEach((e, i) => {
      if (sito.comuni.includes(e)) return; // chi sta in tutte le pagine si sposta solo sul sito
      e.y += nuovi.y[i] - pezzi[i].y;
      if (pezzi[i].cassa && "altezza" in e) e.altezza += nuovi.h[i] - pezzi[i].h;
    });
    pagina.altezza = Math.max(100, nuovi.altezza);
  }
  for (const e of chi) e.alta = altezza(e);
}
/** Con il font giusto le altezze cambiano: è la misura che era sbagliata, il disegno resta com'è. */
function rimisura(): void {
  const chi = liquidi().filter((e) => e.alta !== altezza(e));
  if (!chi.length || scrittura || trascina || JSON.stringify(sito) !== storia[punto].dati) return;
  const pulito = storia[punto].dati === salvato;
  for (const e of chi) e.alta = altezza(e);
  storia[punto].dati = JSON.stringify(sito);
  if (pulito) salvato = storia[punto].dati;
}

function registra(): void {
  if (sito.raccolte || sito.pagine.some((p) => p.raccolta)) {
    immagini[SENZA_FOTO] ??= DATI_SENZA_FOTO;
    sistemaRaccolte(sito);
    sincronizza(sito);
    if (liquidi().length || elementi().some((e) => e.campo || e.tipo === "raccolta")) { mostraPagina(); if (!scrittura) riassesta(); }
  }
  sistemaLegami(sito);
  const dati = JSON.stringify(sito);
  if (dati !== storia[punto].dati) {
    storia = [...storia.slice(0, punto + 1), { dati, pagina: pagina.id }];
    punto++;
  }
  mostra();
}

function vaiA(nuovo: number): void {
  if (nuovo < 0 || nuovo >= storia.length) return;
  const cambiata = storia[Math.max(punto, nuovo)].pagina; // si mostra la pagina in cui è successo
  punto = nuovo;
  sito = JSON.parse(storia[punto].dati) as Sito;
  pagina = sito.pagine.find((p) => p.id === cambiata) ?? sito.pagine.find((p) => p.id === storia[punto].pagina) ?? sito.pagine[0];
  mostra();
}

function ricomincia(p: Progetto, n: string): void {
  ({ sito, immagini, font, media } = p);
  pagina = sito.pagine[0];
  nome = n;
  imposta([]);
  storia = [{ dati: JSON.stringify(sito), pagina: pagina.id }];
  punto = 0;
  salvato = storia[0].dati;
  mostra();
  corpoMostrato = ""; // immagini con lo stesso nome possono essere diverse
  mostraPagina();
  tavolo.scrollTo(0, 0);
  void mostraRecenti();
}

// ---------- Pagine ----------

function vaiAllaPagina(id: string): void {
  const p = sito.pagine.find((x) => x.id === id);
  if (!p || p === pagina) return;
  pagina = p;
  imposta([]);
  mostra();
  tavolo.scrollTo(0, 0);
}

let schede = "";
function mostraSchede(): void {
  // Uscire da un campo ridisegna tutto: rifare le schede uguali farebbe perdere il clic che si sta facendo proprio lì.
  const come = JSON.stringify([pagina.id, sito.pagine.map((p) => [p.id, p.nome, p.finestra])]);
  if (come === schede) return;
  schede = come;
  $("schede").replaceChildren(...sito.pagine.map((p) => {
    const b = bottone(p.nome || "Senza nome", () => { concludi(); vaiAllaPagina(p.id); });
    b.setAttribute("aria-pressed", String(p === pagina));
    if (p.finestra) { b.classList.add("finestra"); b.title = "Si apre sopra alle altre pagine"; }
    return b;
  }));
}

function nuovaPagina(copia: boolean): void {
  concludi();
  const id = nuovaPaginaId(sito), quale = `Pagina ${sito.pagine.length + 1}`, { larghezza, altezza, sfondo, fondo } = pagina;
  const nuova = { id, nome: quale, titolo: quale, larghezza, altezza, sfondo, ...(pagina.usa ? { usa: { ...pagina.usa } } : {}), ...(fondo ? { fondo: structuredClone(fondo) } : {}), ...(copia && pagina.riservata ? { riservata: true as const } : {}), ...(copia && pagina.guide ? { guide: structuredClone(pagina.guide) } : {}), elementi: [] as Elemento[] };
  const origine = pagina.elementi;
  sito.pagine.splice(sito.pagine.indexOf(pagina) + 1, 0, nuova);
  if (copia) for (const e of origine) nuova.elementi.push({ ...structuredClone(e), id: nuovoId(sito, e.tipo) });
  pagina = nuova;
  if (copia) riferisci(origine, nuova.elementi.map((e) => e.id));
  imposta([]);
  registra();
  tavolo.scrollTo(0, 0);
  (modulo.elements.namedItem("nome") as HTMLInputElement).select(); // per darle subito un nome
}

function eliminaPagina(id = pagina.id): void {
  const i = sito.pagine.findIndex((p) => p.id === id);
  if (sito.pagine.length < 2 || i < 0) return;
  if (sito.pagine.every((p, n) => n === i || p.raccolta)) { avvisa("Serve almeno una pagina che non sia una scheda: è quella di ingresso."); return; }
  sito.pagine.splice(i, 1);
  // I link che ci portavano non portano più da nessuna parte: si tolgono.
  for (const e of tuttiGliElementi(sito)) {
    if (e.link === `pagina:${id}`) delete e.link;
    if (e.tipo === "testo") for (const t of e.tratti) if (t.link === `pagina:${id}`) delete t.link;
    if (e.tipo === "tabella") for (const r of e.righe) if (r.link === `pagina:${id}`) delete r.link;
  }
  if (pagina.id === id) pagina = sito.pagine[Math.min(i, sito.pagine.length - 1)];
  registra();
}

function spostaPagina(verso: 1 | -1): void {
  const i = sito.pagine.indexOf(pagina), j = i + verso;
  if (j < 0 || j >= sito.pagine.length) return;
  [sito.pagine[i], sito.pagine[j]] = [sito.pagine[j], sito.pagine[i]];
  registra();
}

$("piu-pagina").addEventListener("click", () => nuovaPagina(false));

/** Aggiunge un elemento a tutte le pagine, anche a quelle che verranno. Se c'è già, lo mostra. */
function inOgniPagina(ce: (e: Elemento) => boolean, nuovo: () => Elemento, detto: string): void {
  concludi();
  if (pagina.finestra) vaiAllaPagina(sito.pagine[0].id); // le finestre non hanno elementi comuni
  const gia = sito.comuni.find(ce), e = gia ?? nuovo();
  if (!gia) sito.comuni.push(e);
  imposta([e.id]);
  registra();
  tavolo.scrollTo({ top: Math.max(0, e.y * zoom - 40) });
  avvisa(gia ? "C'è già: eccolo." : detto);
}
const mettiHome = () => inOgniPagina((e) => e.link === "pagina:home", () => ({ ...homeNuovo(), id: nuovoId(sito, "pulsante") }),
  "Il pulsante Home è in ogni pagina, anche in quelle che aggiungerai. Spostalo dove vuoi.");
const mettiMenu = () => inOgniPagina((e) => e.tipo === "menu", () => ({ ...menuNuovo(), id: nuovoId(sito, "menu"), x: 140, y: 20, davanti: true }),
  "Il menù è in ogni pagina e si aggiorna da solo quando aggiungi o rinomini le pagine.");

// ---------- Disegno ----------

let corpoMostrato = "", fontMostrati = "";

/** Mette nella cornice la pagina vera, con lo stesso codice che verrà salvato. */
function mostraPagina(): void {
  const doc = cornice.contentDocument!;
  // Mentre si disegna le animazioni stanno ferme: si guardano con "Prova".
  const css = senzaFermi(inTesto(generaCss(sito, pagina, false)), pagina).replace(IMMAGINE_CSS, (_t, f: string) => `url("${immagini[f] ?? ""}")`);
  doc.getElementById("stile")!.textContent = `${css}\nmain *:not(.prova) { animation: none !important; transition: none !important; }`;
  // I font pesano: si rimettono solo quando cambiano quelli usati.
  const usate = facceUsate(sito, pagina);
  const quali = JSON.stringify(sito.font.map((f) => f.facce.filter((x) => usate.has(x)).map((x) => [f, x])));
  if (quali !== fontMostrati) {
    fontMostrati = quali;
    doc.getElementById("font")!.textContent = sito.font.flatMap((f) =>
      f.facce.filter((x) => usate.has(x)).map((x) => `@font-face { ${regoleFaccia(f, x, font[x.file]).join(" ")} }`)).join("\n");
  }
  // Il codice libero si mette dopo, a parte: se è scritto male non deve rompere il resto.
  const codici = elementi().filter((e) => e.tipo === "codice");
  const senza = (l: Elemento[]) => l.map((e) => (e.tipo === "codice" ? { ...e, html: "" } : e));
  const pulita = { ...pagina, elementi: senza(pagina.elementi) };
  const html = inTesto(generaHtml({ ...sito, comuni: senza(sito.comuni), pagine: sito.pagine.map((p) => (p === pagina ? pulita : p)) }, pulita).filter((r) => r.id));
  const chiave = html + codici.map((e) => e.html).join("\0");
  if (chiave === corpoMostrato || scrittura) return;
  corpoMostrato = chiave;
  // Un documento a parte: così il browser non cerca le immagini prima di averle.
  const nuovo = document.implementation.createHTMLDocument().createElement("main");
  nuovo.innerHTML = html;
  for (const img of nuovo.querySelectorAll("img")) {
    img.removeAttribute("loading");
    img.src = immagini[img.getAttribute("src")!.replace("immagini/", "")] ?? "";
    // L'altezza di una galleria a foto intere si sa solo quando le foto ci sono.
    if (img.closest(".muratura")) img.addEventListener("load", () => { if (!trascina) mostra(); }, { once: true });
  }
  for (const m of nuovo.querySelectorAll<HTMLMediaElement>("video, audio")) {
    m.removeAttribute("autoplay");
    m.src = media[m.getAttribute("src")!.replace("media/", "")] ?? "";
  }
  for (const c of nuovo.querySelectorAll(":is(.modulo, .riservata) :is(input, textarea, select, button)")) c.setAttribute("tabindex", "-1");
  for (const f of nuovo.querySelectorAll("iframe")) { // i video esterni qui non si caricano
    const finto = nuovo.ownerDocument.createElement("div");
    finto.id = f.id;
    finto.textContent = /vimeo/.test(f.src) ? "Video di Vimeo" : "Video di YouTube";
    finto.style.cssText = "display:grid;place-items:center;color:#fff;font:18px system-ui";
    f.replaceWith(finto);
  }
  for (const e of codici) nuovo.querySelector(`#${e.id}`)!.innerHTML = e.html;
  // Un campo vuoto sul sito non c'è; qui si deve poter prendere.
  const di = raccoltaDi(sito, pagina);
  for (const e of elementi()) {
    const n = nuovo.querySelector<HTMLElement>(`#${e.id}`), dice = e.tipo === "social" && !e.profili.some((x) => x.indirizzo) ? "Collegamenti ai social: scrivi i tuoi profili" : e.tipo === "raccolta" && !n?.querySelector("li") ? `Elenco vuoto: aggiungi ${paroleDi(raccoltaDi(sito, e)).voci} da Sito, ${paroleDi(raccoltaDi(sito, e)).cosa}` : e.tipo === "testo" && e.campo && !testoPiano(e.tratti) ? `[${di?.campi.find((c) => c.id === e.campo)?.nome}]` : e.tipo === "galleria" && e.campo && !e.foto.length ? `[${di?.campi.find((c) => c.id === e.campo)?.nome}: nessuna foto]` : "";
    if (n && dice) { n.textContent = dice; n.style.opacity = "0.45"; }
  }
  doc.querySelector("main")!.replaceWith(doc.adoptNode(nuovo));
}

/** Dove sta davvero: il CSS scritto a mano può spostare un elemento. */
function misure(e: Elemento): Rettangolo {
  if (eFascia(e) && !e.css) return { x: 0, y: e.y, larghezza: pagina.larghezza, altezza: e.altezza };
  const n = e.css && !e.fermo ? nodo(e.id) : null;
  return n ? { x: n.offsetLeft, y: n.offsetTop, larghezza: n.offsetWidth, altezza: n.offsetHeight } : { x: e.x, y: e.y, larghezza: e.larghezza, altezza: altezza(e) };
}
/** Prima di spostarlo con il mouse, le misure scritte a mano diventano le sue. */
function assorbi(e: Elemento): void {
  if (!e.css || !/(^|\n)(left|top|right|bottom|inset|margin|width|height)[a-z-]*:/.test(e.css)) return;
  const m = misure(e);
  Object.assign(e, { x: m.x, y: m.y, larghezza: m.larghezza }, "altezza" in e && !altezzaLibera(e) ? { altezza: m.altezza } : {});
  e.css = e.css.split("\n").filter((r) => !/^(left|top|right|bottom|inset|margin|width|height)[a-z-]*:/.test(r)).join("\n");
  if (!e.css) delete e.css;
}

/** L'altezza di un testo la decide il browser: qui si misura. */
function altezza(e: Elemento): number {
  return !("altezza" in e) || altezzaLibera(e) ? nodo(e.id).offsetHeight : e.altezza;
}

function mostraPrese(): void {
  const vive = new Set<string>();
  elementi().forEach((e, i) => {
    vive.add(e.id);
    let presa = sopra.querySelector<HTMLElement>(`[data-id="${e.id}"]`);
    if (!presa) {
      presa = document.createElement("div");
      presa.dataset.id = e.id;
      sopra.append(presa);
    }
    presa.className = `presa${insieme.includes(e.id) ? " scelta" : ""}${sito.comuni.includes(e) ? " comune" : ""}${e.bloccato ? " bloccata" : ""}${e.nascosto ? " nascosta" : ""}${eFascia(e) ? " di-fascia" : ""}`;
    const m = misure(e);
    Object.assign(presa.style, {
      left: `${m.x}px`, top: `${m.y}px`, width: `${m.larghezza}px`, height: `${m.altezza}px`, zIndex: String(i + (e.fermo ? 1000 : e.davanti ? 500 : eFascia(e) ? -10000 : 0)), rotate: `${e.rotazione ?? 0}deg`,
    });
  });
  for (const p of sopra.querySelectorAll<HTMLElement>(".presa")) if (!vive.has(p.dataset.id!)) p.remove();

  // Le maniglie stanno in un telaio che ruota insieme all'elemento.
  let telaio = sopra.querySelector<HTMLElement>(".telaio");
  const e = elementoScelto();
  if (!e || scrittura || insieme.length > 1 || e.bloccato) { telaio?.remove(); return; }
  if (!telaio) {
    telaio = document.createElement("div");
    telaio.className = "telaio";
    for (const [classe, titolo] of [["maniglia", "Trascina per cambiare misura"], ["gira", "Trascina per ruotare"]]) {
      const m = document.createElement("div");
      m.className = classe;
      m.title = titolo;
      telaio.append(m);
    }
    sopra.append(telaio);
  }
  const libera = altezzaLibera(e), { x, y, larghezza, altezza: h } = misure(e);
  Object.assign(telaio.style, { left: `${x}px`, top: `${y}px`, width: `${larghezza}px`, height: `${h}px`, rotate: `${e.rotazione ?? 0}deg` });
  const [maniglia, gira] = telaio.children as unknown as HTMLElement[];
  const fascia = eFascia(e);
  gira.hidden = fascia;
  maniglia.classList.toggle("larga", fascia);
  Object.assign(maniglia.style, { left: `${fascia ? larghezza / 2 - 28 : larghezza - 6}px`, top: `${(libera ? h / 2 : h) - 6}px`, cursor: fascia ? "ns-resize" : libera ? "ew-resize" : "nwse-resize", scale: String(1 / zoom) });
  Object.assign(gira.style, { left: `${larghezza / 2 - 6}px`, top: `${-26 / zoom}px`, scale: String(1 / zoom) });
}

let livelli: { di: Elemento[]; come: string } | null = null;
function mostraLivelli(): void {
  const tutti = elementi();
  // Come per le schede: righe uguali non si rifanno, o si perde il clic di chi arriva da un campo.
  const come = JSON.stringify(tutti.map((e) => [descrivi(e, sito), insieme.includes(e.id), e.bloccato, sito.comuni.includes(e)]));
  if (livelli?.come === come && livelli.di.length === tutti.length && livelli.di.every((e, i) => e === tutti[i])) return;
  livelli = { di: [...tutti], come };
  righe.replaceChildren(...[...tutti].reverse().map((e) => {
    const riga = document.createElement("div");
    riga.className = `livello${insieme.includes(e.id) ? " scelta" : ""}`;
    riga.draggable = true;
    const nomeRiga = bottone(descrivi(e, sito), () => {});
    nomeRiga.addEventListener("click", (ev) => scegli(e.id, ev.shiftKey || ev.metaKey || ev.ctrlKey));
    const lucchetto = bottone(e.bloccato ? "Sblocca" : "Blocca", () => { if (e.bloccato) delete e.bloccato; else e.bloccato = true; registra(); });
    lucchetto.setAttribute("aria-pressed", String(e.bloccato === true));
    if (sito.comuni.includes(e)) { const s = document.createElement("small"); s.textContent = "in tutte"; riga.append(nomeRiga, s, lucchetto); }
    else riga.append(nomeRiga, lucchetto);
    riga.addEventListener("dragstart", (ev) => { ev.dataTransfer!.setData("text/x-livello", e.id); });
    riga.addEventListener("dragover", (ev) => { if (ev.dataTransfer!.types.includes("text/x-livello")) { ev.preventDefault(); riga.classList.add("sotto"); } });
    riga.addEventListener("dragleave", () => riga.classList.remove("sotto"));
    riga.addEventListener("drop", (ev) => {
      const chi = ev.dataTransfer!.getData("text/x-livello"), lista = listaDi(chi);
      if (!chi || chi === e.id || listaDi(e.id) !== lista) return; // chi sta in tutte le pagine resta sotto agli altri
      const [mosso] = lista.splice(lista.findIndex((x) => x.id === chi), 1);
      lista.splice(lista.indexOf(e) + (tutti.indexOf(mosso) < tutti.indexOf(e) ? 1 : 0), 0, mosso);
      registra();
    });
    return riga;
  }));
  if (!tutti.length) righe.textContent = "  La pagina è vuota.";
}

function mostraCodice(): void {
  $("vedi-livelli").setAttribute("aria-pressed", String(vista === "livelli"));
  $("copia").hidden = $("scritto").hidden = vista === "livelli";
  righe.hidden = vista !== "livelli";
  mostraNomiFile();
  if (vista === "livelli") { mostraLivelli(); return; }
  // Chi sta scrivendo il codice non se lo vede cambiare sotto le mani; se cambia altro, si riparte dal codice nuovo.
  if (aMano && aMano.vista === vista && aMano.pagina === pagina.id && aMano.fatto === JSON.stringify(sito) && (aMano.guai || riquadro.attivo())) return;
  aMano = null;
  mostraGuai([]);
  riquadro.mostra(vista === "html" ? generaHtml(sito, pagina) : generaCss(sito, pagina), vista, insieme);
}

/** Ciò che si sta scrivendo a mano: da quale sito si è partiti e che sito ne è venuto fuori. */
let aMano: { vista: "html" | "css"; pagina: string; prima: Sito; fatto: string; fondo: number; guai: boolean } | null = null;
let daApplicare = 0;
function mostraGuai(guai: string[]): void {
  $("guai").textContent = guai[0] ? guai[0] + (guai.length > 1 ? ` (e altri ${guai.length - 1})` : "") : "";
}
function applicaCodice(): void {
  clearTimeout(daApplicare);
  daApplicare = 0;
  if (!aMano) return;
  try {
    const scritto = riquadro.testo(), file = { immagini: new Set(Object.keys(immagini)), media: new Set(Object.keys(media)) };
    const r = aMano.vista === "css" ? daCss(aMano.prima, aMano.pagina, scritto) : daHtml(aMano.prima, aMano.pagina, scritto, file, aMano.fondo);
    const nuovo = leggiSito(r.sito);
    sito = JSON.stringify(nuovo) === JSON.stringify(leggiSito(aMano.prima)) ? structuredClone(aMano.prima) : nuovo;
    pagina = sito.pagine.find((p) => p.id === aMano!.pagina)!;
    aMano.fatto = JSON.stringify(sito);
    aMano.guai = r.guai.length > 0;
    mostraGuai(r.guai);
  } catch (e) { // non è ancora finito: la pagina resta com'era all'ultima versione buona
    aMano.guai = true;
    mostraGuai([(e as Error).message.replace("Progetto non valido: ", "Non va bene: ")]);
  }
  mostra();
}
const riquadro = creaCodice($("scritto"), {
  scritto: () => {
    if (vista === "livelli") return;
    aMano ??= { vista, pagina: pagina.id, prima: structuredClone(sito), fatto: JSON.stringify(sito), fondo: Math.max(20, ...elementi().map((e) => e.y + altezza(e) + 20)), guai: false };
    clearTimeout(daApplicare);
    daApplicare = window.setTimeout(applicaCodice, 250);
  },
  finito: () => { if (daApplicare) applicaCodice(); if (aMano) registra(); },
  clic: (id) => { if (!insieme.includes(id)) scegli(id); },
});

function mostraNomiFile(): void {
  const file = nomiFile(sito).get(pagina.id)!;
  for (const [id, n] of [["vedi-html", filePagina(sito, pagina)], ["vedi-css", fileCss(file)]]) { // di un nome lungo si vedono l'inizio e il tipo
    $(id).title = n;
    $(id).textContent = n.replace(/^(.{4}).{6,}(\.\w+)$/, "$1…$2");
  }
  $("vedi-html").setAttribute("aria-pressed", String(vista === "html"));
  $("vedi-css").setAttribute("aria-pressed", String(vista === "css"));
}

function mostraRigaScelta(): void {
  if (vista === "livelli") righe.querySelector(".scelta")?.scrollIntoView({ block: "nearest" });
  else riquadro.vaiAScelta();
}

function mostra(): void {
  imposta(insieme.filter((id) => trova(id)));
  mostraSchede();
  foglio.style.width = `${pagina.larghezza}px`;
  foglio.style.height = `${pagina.altezza}px`;
  foglio.style.scale = String(zoom);
  $("spazio").style.width = `${pagina.larghezza * zoom}px`;
  $("spazio").style.height = `${pagina.altezza * zoom}px`;
  $("zoom").textContent = `${Math.round(zoom * 100)}%`;
  mostraPagina();
  // Un margine scritto a mano può spostare tutta la pagina: le prese la seguono.
  const { left, top } = $<HTMLIFrameElement>("pagina").contentDocument!.querySelector("main")!.getBoundingClientRect();
  sopra.style.translate = $("griglia").style.translate = `${left}px ${top}px`;
  posaFermo();
  mostraPrese();
  mostraAiuti();
  mostraCodice();
  mostraProprieta();
  $("vuoto").hidden = elementi().length > 0;
  $<HTMLButtonElement>("annulla").disabled = punto === 0;
  $<HTMLButtonElement>("ripeti").disabled = punto === storia.length - 1;
  const modificato = daSalvare();
  $("nome").textContent = nome + (modificato ? " (da salvare)" : "");
  document.title = `${nome} - VisiWeb`;
  window.ponte.modificato(modificato);
}

/** Con `aggiungi` lo unisce a quelli già scelti, o lo toglie se c'era. */
function scegli(id: string | null, aggiungi = false): void {
  const nuovi = id ? conGruppo(id) : [];
  const finale = !aggiungi ? nuovi : id && insieme.includes(id) ? insieme.filter((x) => !nuovi.includes(x)) : [...insieme, ...nuovi];
  if (finale.join() === insieme.join()) return;
  imposta(finale);
  mostra();
  mostraRigaScelta();
}

// ---------- Righelli, griglia, guide e fine pagina ----------

const CASSETTO = "aiuti";
const aiuti = leggiAiuti(localStorage.getItem(CASSETTO));
const righelli = { x: $<HTMLCanvasElement>("righello-x"), y: $<HTMLCanvasElement>("righello-y") };
const miniature = creaMiniature($("miniature"), {
  stato: () => ({ sito, pagina, immagini, font }),
  apri: (id) => { fineScrittura(); concludi(); vaiAllaPagina(id); },
  sposta: (id, dove) => {
    concludi();
    const [p] = sito.pagine.splice(sito.pagine.findIndex((x) => x.id === id), 1);
    sito.pagine.splice(dove, 0, p);
    registra();
  },
});
let mouse: { x: number; y: number } | null = null;

function cambiaAiuti(): void {
  localStorage.setItem(CASSETTO, JSON.stringify(aiuti));
  mostraAiuti();
}

function mostraAiuti(): void {
  document.documentElement.classList.toggle("nero", aiuti.nero);
  document.body.classList.toggle("righelli", aiuti.righelli);
  $("miniature").hidden = !aiuti.miniature;
  $("apri-miniature").setAttribute("aria-pressed", String(aiuti.miniature));
  if (aiuti.miniature) miniature.aggiorna();
  $("griglia").style.background = sfondoGriglia(aiuti, pagina.larghezza, zoom);
  mostraMieGuide();
  const escono = elementi().filter((e) => { const r = misure(e); return r.y + r.altezza > pagina.altezza + 0.5; }).length;
  $("fine").classList.toggle("escono", escono > 0);
  $("fine").setAttribute("aria-valuenow", String(pagina.altezza));
  $("fine").firstElementChild!.textContent = `Fine ${pagina.finestra ? "finestra" : "pagina"}: ${pagina.altezza} px${escono ? `. ${escono === 1 ? "Un elemento esce" : `${escono} elementi escono`}` : ""}`;
  chiediRighelli();
}

let inAttesa = false;
/** Li ridisegna una volta sola per fotogramma, anche se mouse e scorrimento lo chiedono di continuo. */
function chiediRighelli(): void {
  if (inAttesa || !aiuti.righelli) return;
  inAttesa = true;
  requestAnimationFrame(() => {
    inAttesa = false;
    const s = sopra.getBoundingClientRect(), chi = scelti(), c = chi.length ? contorno(chi.map(misure)) : null;
    disegnaRighello(righelli.x, "x", { zero: s.left - righelli.x.getBoundingClientRect().left, zoom, lunga: pagina.larghezza, scelti: c && [c.x, c.x + c.larghezza], mouse: mouse && (mouse.x - s.left) / zoom });
    disegnaRighello(righelli.y, "y", { zero: s.top - righelli.y.getBoundingClientRect().top, zoom, lunga: pagina.altezza, scelti: c && [c.y, c.y + c.altezza], mouse: mouse && (mouse.y - s.top) / zoom });
  });
}
/** Uno sfondo fermo si vede fermo anche qui: sta sulla parte di foglio che si guarda. */
function posaFermo(): void {
  if (!pagina.fondo?.immagine) return;
  const s = cornice.contentDocument!.body.style, t = tavolo.getBoundingClientRect(), schermo = Math.min(pagina.altezza, tavolo.clientHeight / zoom);
  s.setProperty("--schermo", `${schermo}px`);
  s.setProperty("--su", `${Math.max(0, Math.min(pagina.altezza - schermo, (t.top - foglio.getBoundingClientRect().top) / zoom))}px`);
}
tavolo.addEventListener("scroll", () => { chiediRighelli(); posaFermo(); });
new ResizeObserver(() => { chiediRighelli(); posaFermo(); }).observe(tavolo);
window.addEventListener("pointermove", (ev) => {
  const t = tavolo.getBoundingClientRect(), dentro = trascina || (ev.clientX >= t.left && ev.clientX < t.right && ev.clientY >= t.top && ev.clientY < t.bottom);
  if (!dentro && !mouse) return;
  mouse = dentro ? { x: ev.clientX, y: ev.clientY } : null;
  chiediRighelli();
});

function mostraMieGuide(): void {
  sopra.style.setProperty("--zoom", String(zoom));
  for (const v of ["x", "y"] as const) {
    const posti = aiuti.guide ? pagina.guide?.[v] ?? [] : [], nodi = [...sopra.querySelectorAll<HTMLElement>(`.mia.${v}`)];
    nodi.slice(posti.length).forEach((n) => n.remove());
    posti.forEach((p, i) => {
      let n = nodi[i];
      if (!n) {
        n = document.createElement("div");
        n.className = `mia ${v}`;
        n.dataset.guida = String(i);
        n.title = "Trascinala fuori dalla pagina per toglierla";
        sopra.append(n);
      }
      n.style[v === "x" ? "left" : "top"] = `${p}px`;
    });
  }
}

/** Le linee a cui ci si può agganciare: bordi e centri degli altri elementi, della pagina, colonne e guide. */
function lineeDi(v: Verso, senza: Elemento[]): number[] {
  const altri = elementi().filter((a) => !senza.includes(a)).map(misure), mie = aiuti.guide ? pagina.guide?.[v] ?? [] : [];
  return v === "x"
    ? [0, pagina.larghezza / 2, pagina.larghezza, ...altri.flatMap((a) => [a.x, a.x + a.larghezza / 2, a.x + a.larghezza]), ...(aiuti.colonne ? colonne(aiuti, pagina.larghezza).flat() : []), ...mie]
    : [0, pagina.altezza, ...altri.flatMap((a) => [a.y, a.y + a.altezza / 2, a.y + a.altezza]), ...mie];
}

/** Come `aggancia`, ma con la griglia accesa il primo punto finisce sempre almeno su una sua linea. */
function agganciaTutto(punti: number[], linee: number[]): { sposta: number; linea?: number } | null {
  const a = aggancia(punti, linee);
  if (!aiuti.griglia || !aiuti.aggancia) return a;
  const sposta = Math.round(punti[0] / aiuti.passo) * aiuti.passo - punti[0];
  return a && Math.abs(a.sposta) <= Math.abs(sposta) ? a : { sposta };
}

/** Sposta una guida, o ne tira fuori una nuova da un righello (`quale` è null). Lasciata fuori dalla pagina, sparisce. */
function trascinaGuida(ev: PointerEvent, bersaglio: HTMLElement, v: Verso, quale: number | null): void {
  const fino = v === "x" ? pagina.larghezza : pagina.altezza, linee = lineeDi(v, []).filter((n) => n !== (quale === null ? NaN : pagina.guide![v][quale]));
  const quota = document.createElement("div");
  quota.id = "quota";
  let i = quale, qui = 0;
  segui(ev, bersaglio, (_x, _y, m) => {
    const s = sopra.getBoundingClientRect();
    qui = Math.round(((v === "x" ? m.clientX - s.left : m.clientY - s.top)) / zoom);
    if (!m.altKey) qui = Math.round(qui + (agganciaTutto([qui], linee)?.sposta ?? 0));
    if (i === null) { aiuti.guide = true; pagina.guide ??= { x: [], y: [] }; i = pagina.guide[v].push(qui) - 1; }
    pagina.guide![v][i] = qui;
    const resta = qui >= 0 && qui <= fino;
    quota.textContent = resta ? `${qui} px` : "Togli";
    quota.style.left = `${m.clientX + 14}px`;
    quota.style.top = `${m.clientY + 14}px`;
    document.body.append(quota);
    mostraMieGuide();
  }, () => {
    quota.remove();
    if (i !== null && (qui < 0 || qui > fino) && pagina.guide && quota.textContent) pagina.guide[v].splice(i, 1);
    if (pagina.guide && !pagina.guide.x.length && !pagina.guide.y.length) delete pagina.guide;
    registra();
  });
}
for (const v of ["x", "y"] as const) righelli[v].addEventListener("pointerdown", (ev) => {
  if (ev.button !== 0) return;
  (document.activeElement as HTMLElement | null)?.blur();
  concludi();
  ev.preventDefault();
  trascinaGuida(ev, righelli[v], v === "x" ? "y" : "x", null); // dal righello in alto scende una linea orizzontale
});

function finePagina(): void {
  if (!elementi().length) return;
  const c = contorno(elementi().map(misure));
  pagina.altezza = Math.max(100, Math.ceil(c.y + c.altezza + (elementi().some((e) => eFascia(e) && e.y + e.altezza >= c.y + c.altezza) ? 0 : pagina.finestra ? 20 : 40)));
  registra();
}
$("fine").addEventListener("pointerdown", (ev) => {
  if (ev.button !== 0) return;
  (document.activeElement as HTMLElement | null)?.blur();
  concludi();
  ev.preventDefault();
  const prima = pagina.altezza, linee = lineeDi("y", []).filter((n) => n !== prima);
  segui(ev, $("fine"), (_x, dy, m) => {
    const y = prima + dy;
    pagina.altezza = Math.max(100, Math.round(y + (m.altKey ? 0 : agganciaTutto([y], linee)?.sposta ?? 0)));
    mostra();
  }, (mosso) => { if (mosso) registra(); });
});
$("fine").addEventListener("dblclick", finePagina);
$("fine").addEventListener("keydown", (ev) => {
  const verso = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
  if (!verso) return;
  ev.preventDefault();
  ev.stopPropagation();
  pagina.altezza = Math.max(100, pagina.altezza + verso * (ev.shiftKey ? 10 : 1));
  registra();
});

const misureModulo = $<HTMLFormElement>("misure-modulo");
function mostraMisure(): void {
  const campi = [...misureModulo.elements] as HTMLInputElement[], male = campi.some((c) => !valida(c.name as keyof typeof LIMITI, c.valueAsNumber));
  const c = colonne(aiuti, pagina.larghezza);
  $("misure-esito").textContent = male ? "Un numero è troppo grande, troppo piccolo o manca: resta quello di prima." : c.length ? `Ogni colonna è larga circa ${c[0][1] - c[0][0]} px.` : "Così le colonne non ci stanno: riduci margine o spazio.";
}
misureModulo.addEventListener("submit", (ev) => ev.preventDefault());
misureModulo.addEventListener("input", (ev) => {
  const c = ev.target as HTMLInputElement, k = c.name as keyof typeof LIMITI;
  if (valida(k, c.valueAsNumber)) {
    aiuti[k] = c.valueAsNumber;
    if (k === "passo") aiuti.griglia = true; else aiuti.colonne = true; // chi le regola le vuole vedere
    cambiaAiuti();
  }
  mostraMisure();
});
function apriMisure(): void {
  for (const c of [...misureModulo.elements] as HTMLInputElement[]) c.value = String(aiuti[c.name as keyof typeof LIMITI]);
  mostraMisure();
  $<HTMLDialogElement>("misure").showModal();
}

// ---------- Zoom ----------

/** Cambia lo zoom tenendo fermo il punto indicato, di solito quello sotto il mouse. */
function cambiaZoom(nuovo: number, x?: number, y?: number): void {
  const t = tavolo.getBoundingClientRect(), px = x ?? t.left + t.width / 2, py = y ?? t.top + t.height / 2;
  const f = foglio.getBoundingClientRect(), dentroX = (px - f.left) / zoom, dentroY = (py - f.top) / zoom;
  zoom = Math.min(4, Math.max(0.1, nuovo));
  mostra();
  const g = foglio.getBoundingClientRect();
  tavolo.scrollBy(g.left + dentroX * zoom - px, g.top + dentroY * zoom - py);
}
const zoomAdatta = () => cambiaZoom(Math.min(2, (tavolo.clientWidth - 56) / pagina.larghezza));
tavolo.addEventListener("wheel", (ev) => {
  if (!ev.ctrlKey && !ev.metaKey) return; // il gesto di pizzicare arriva come rotella con ctrl
  ev.preventDefault();
  cambiaZoom(zoom * Math.exp(-ev.deltaY / 200), ev.clientX, ev.clientY);
}, { passive: false });
$("zoom-meno").addEventListener("click", () => cambiaZoom(zoom / 1.25));
$("zoom-piu").addEventListener("click", () => cambiaZoom(zoom * 1.25));
$("zoom").addEventListener("click", () => (zoom === 1 ? zoomAdatta() : cambiaZoom(1)));

// ---------- Trascinare e ridimensionare ----------

/** Cerca un allineamento vicino (entro 5 px) tra i bordi e i centri. */
function aggancia(punti: number[], linee: number[]): { sposta: number; linea: number } | null {
  let migliore: { sposta: number; linea: number } | null = null;
  for (const p of punti) for (const linea of linee) {
    const sposta = linea - p;
    if (Math.abs(sposta) <= 5 && (!migliore || Math.abs(sposta) < Math.abs(migliore.sposta))) migliore = { sposta, linea };
  }
  return migliore;
}

function mostraGuide(x?: number, y?: number): void {
  sopra.querySelectorAll(".guida").forEach((g) => g.remove());
  for (const [verso, lato, v] of [["v", "left", x], ["o", "top", y]] as const) {
    if (v === undefined) continue;
    const g = document.createElement("div");
    g.className = `guida ${verso}`;
    g.style[lato] = `${v}px`;
    g.style.zIndex = "99999";
    sopra.append(g);
  }
}

const rettangolo = misure;

/** Segue il puntatore finché si lascia il pulsante, poi mette il risultato nella storia. */
function segui(ev: PointerEvent, bersaglio: HTMLElement, muovi: (dx: number, dy: number, m: PointerEvent) => void, fine: (mosso: boolean) => void): void {
  const daX = ev.clientX + tavolo.scrollLeft, daY = ev.clientY + tavolo.scrollTop;
  let mosso = false;
  trascina = true;
  let ultimo: PointerEvent | null = null, giro = 0;
  const suMuovi = (m: PointerEvent) => {
    ultimo = m;
    const dx = (m.clientX + tavolo.scrollLeft - daX) / zoom, dy = (m.clientY + tavolo.scrollTop - daY) / zoom;
    if (!mosso && Math.hypot(dx, dy) * zoom < 2) return; // un clic con la mano che trema non sposta
    mosso = true;
    muovi(Math.round(dx), Math.round(dy), m);
  };
  // Vicino al bordo in alto o in basso l'area scorre da sola. Una guida nuova invece parte proprio da lì.
  const scorri = () => {
    giro = requestAnimationFrame(scorri);
    if (!mosso || !ultimo) return;
    const t = tavolo.getBoundingClientRect(), sotto = ultimo.clientY - (t.bottom - 24), sopraDi = t.top + 24 - ultimo.clientY;
    const v = sotto > 0 ? Math.min(24, 2 + sotto / 3) : sopraDi > 0 ? -Math.min(24, 2 + sopraDi / 3) : 0, prima = tavolo.scrollTop;
    if (!v) return;
    tavolo.scrollTop += v;
    if (tavolo.scrollTop !== prima) suMuovi(ultimo);
  };
  if (!(bersaglio instanceof HTMLCanvasElement) && !bersaglio.dataset.guida) giro = requestAnimationFrame(scorri);
  const suFine = () => {
    cancelAnimationFrame(giro);
    window.removeEventListener("pointermove", suMuovi);
    window.removeEventListener("pointerup", suFine);
    window.removeEventListener("pointercancel", suFine);
    trascina = false;
    fine(mosso);
  };
  window.addEventListener("pointermove", suMuovi);
  window.addEventListener("pointerup", suFine);
  window.addEventListener("pointercancel", suFine);
  // Senza questo, la cornice ruberebbe il puntatore durante il trascinamento.
  bersaglio.setPointerCapture(ev.pointerId);
}

function trascinaElementi(ev: PointerEvent, bersaglio: HTMLElement): void {
  const id = bersaglio.dataset.id!, unisci = ev.shiftKey || ev.metaKey, eraScelto = insieme.includes(id);
  if (unisci || !eraScelto) scegli(id, unisci);
  const fasce = mobili().filter(eFascia), sola = insieme.length === 1 ? fasce[0] : undefined;
  if (fasce.length) elementi().forEach(assorbi);
  const mossi = conContenuto(sito, pagina, mobili(), misure);
  if (!mossi.length || (unisci && eraScelto)) return;
  mossi.forEach(assorbi);
  const prima = sola && posti(sito, pagina, sola, misure), partenza = sola?.y ?? 0;
  const inizio = mossi.map((e) => ({ x: e.x, y: e.y })), tutto = contorno(mossi.map(rettangolo));
  const lineeX = lineeDi("x", mossi), lineeY = lineeDi("y", mossi);
  segui(ev, bersaglio, (dx, dy, m) => {
    if (sola) dx = 0;
    const x = tutto.x + dx, y = tutto.y + dy;
    const ax = m.altKey || sola ? null : agganciaTutto([x, x + tutto.larghezza / 2, x + tutto.larghezza], lineeX);
    const ay = m.altKey ? null : agganciaTutto([y, y + tutto.altezza / 2, y + tutto.altezza], lineeY);
    mossi.forEach((e, i) => {
      if (!eFascia(e)) e.x = Math.round(inizio[i].x + dx + (ax?.sposta ?? 0));
      e.y = Math.round(inizio[i].y + dy + (ay?.sposta ?? 0));
    });
    mostraGuide(ax?.linea, ay?.linea);
    mostra();
  }, (mosso) => {
    mostraGuide();
    if (!mosso && eraScelto && !unisci) scegli(id); // un clic su uno dei tanti sceglie solo lui
    if (mosso && prima) { const q = prima.find((x) => x.fascia === sola)!; q.y = sola!.y; assesta(prima, q, partenza); }
    registra();
  });
}

/** La maniglia in basso di una fascia: ciò che sta sotto la segue. Con Alt invece resta dov'è. */
function allungaFascia(ev: PointerEvent, maniglia: HTMLElement, f: Fascia): void {
  elementi().forEach(assorbi);
  const prima = f.altezza, linee = conContenuto(sito, pagina, [f], misure).filter((e) => e !== f).flatMap((e) => { const r = misure(e); return [r.y, r.y + r.altezza]; });
  segui(ev, maniglia, (_x, dy, m) => {
    const giu = f.y + prima + dy, a = m.altKey ? null : agganciaTutto([giu], linee);
    allunga(sito, pagina, f, prima + dy + (a?.sposta ?? 0), misure, m.altKey);
    mostra();
  }, () => { mostraGuide(); registra(); });
}
/** Uno dei comandi che riordinano le fasce, dal pannello o con le frecce. */
function spostaFascia(f: Fascia, verso: 1 | -1): void {
  elementi().forEach(assorbi);
  const tutti = posti(sito, pagina, f, misure);
  if (scambia(tutti, tutti.find((q) => q.fascia === f) as Posto, verso)) registra();
}

function cambiaMisura(ev: PointerEvent, maniglia: HTMLElement, e: Elemento): void {
  if (eFascia(e)) { allungaFascia(ev, maniglia, e); return; }
  assorbi(e);
  const r = rettangolo(e), gradi = e.rotazione ?? 0, lineeX = lineeDi("x", [e]), lineeY = lineeDi("y", [e]);
  segui(ev, maniglia, (dx, dy, m) => {
    const d = ruota(dx, dy, -gradi);
    let l = Math.max(10, Math.round(r.larghezza + d.x)), h = Math.max(4, Math.round(r.altezza + d.y));
    // Le immagini tengono le proporzioni, il resto no; Maiuscole fa il contrario.
    const pari = !altezzaLibera(e) && (e.tipo === "immagine") !== m.shiftKey;
    // Il bordo che si tira si aggancia come quando si sposta; se è girato non è più dritto, e si lascia stare.
    const ax = m.altKey || gradi ? null : agganciaTutto([r.x + l], lineeX), ay = m.altKey || gradi || pari || altezzaLibera(e) ? null : agganciaTutto([r.y + h], lineeY);
    if (ax && l + ax.sposta >= 10) l = Math.round(l + ax.sposta);
    if (ay && h + ay.sposta >= 4) h = Math.round(h + ay.sposta);
    mostraGuide(ax?.linea, ay?.linea);
    if (pari) h = Math.max(1, Math.round(l * r.altezza / r.larghezza));
    e.larghezza = l;
    if (!altezzaLibera(e)) (e as { altezza: number }).altezza = h;
    else { mostraPagina(); h = altezza(e); }
    Object.assign(e, ridimensiona(r, l, h, gradi));
    mostra();
  }, () => { mostraGuide(); registra(); });
}

function giraElemento(ev: PointerEvent, maniglia: HTMLElement, e: Elemento): void {
  segui(ev, maniglia, (_x, _y, m) => {
    const f = sopra.getBoundingClientRect(), r = rettangolo(e);
    const a = Math.atan2(m.clientY - f.top - (r.y + r.altezza / 2) * zoom, m.clientX - f.left - (r.x + r.larghezza / 2) * zoom);
    let gradi = Math.round((a * 180) / Math.PI + 90);
    if (gradi > 180) gradi -= 360;
    const vicino = Math.round(gradi / 45) * 45;
    if (m.shiftKey) gradi = Math.round(gradi / 15) * 15;
    else if (Math.abs(gradi - vicino) <= 3) gradi = vicino; // si ferma volentieri a 0, 45, 90
    if (gradi) e.rotazione = gradi; else delete e.rotazione;
    mostra();
  }, registra);
}

/** Trascinando sul vuoto si disegna un rettangolo che sceglie ciò che tocca. */
function scegliConRettangolo(ev: PointerEvent, fascia?: string): void {
  const f = sopra.getBoundingClientRect(), x0 = (ev.clientX - f.left) / zoom, y0 = (ev.clientY - f.top) / zoom;
  const unisci = ev.shiftKey || ev.metaKey, prima = unisci ? insieme : [], area = document.createElement("div");
  area.className = "area";
  segui(ev, sopra, (dx, dy) => {
    const a = { x: Math.min(x0, x0 + dx), y: Math.min(y0, y0 + dy), larghezza: Math.abs(dx), altezza: Math.abs(dy) };
    Object.assign(area.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${a.larghezza}px`, height: `${a.altezza}px` });
    sopra.append(area);
    const toccati = elementi().filter((e) => {
      const r = rettangolo(e);
      return !e.bloccato && !eFascia(e) && r.x < a.x + a.larghezza && r.x + r.larghezza > a.x && r.y < a.y + a.altezza && r.y + r.altezza > a.y;
    });
    const nuovi = [...new Set([...prima, ...toccati.flatMap((e) => conGruppo(e.id))])];
    if (nuovi.join() !== insieme.join()) { imposta(nuovi); mostra(); }
  }, (mosso) => { area.remove(); if (mosso) return; if (fascia) scegli(fascia, unisci); else if (!prima.length) scegli(null); });
}

sopra.addEventListener("pointerdown", (ev) => {
  if (ev.button !== 0) return;
  const bersaglio = ev.target as HTMLElement, e = elementoScelto();
  if (indicando) {
    ev.preventDefault();
    const fatto = indicando;
    if (bersaglio.dataset.id) { indica(null); $("avviso").hidePopover(); fatto(bersaglio.dataset.id); }
    return;
  }
  (document.activeElement as HTMLElement | null)?.blur();
  getSelection()!.removeAllRanges();
  ev.preventDefault();
  if (bersaglio.classList.contains("maniglia") && e) cambiaMisura(ev, bersaglio, e);
  else if (bersaglio.classList.contains("gira") && e) giraElemento(ev, bersaglio, e);
  else if (bersaglio.dataset.guida) trascinaGuida(ev, bersaglio, bersaglio.classList.contains("x") ? "x" : "y", Number(bersaglio.dataset.guida));
  // Su una fascia non ancora scelta si comincia un rettangolo, come sul vuoto: un clic la sceglie, e poi si può spostare.
  else if (bersaglio.classList.contains("di-fascia") && (!insieme.includes(bersaglio.dataset.id!) || ev.shiftKey || ev.metaKey)) scegliConRettangolo(ev, bersaglio.dataset.id);
  else if (bersaglio.dataset.id) trascinaElementi(ev, bersaglio);
  else scegliConRettangolo(ev);
});

// Un clic fuori dalla pagina non sceglie più nulla. (Le barre di scorrimento non contano.)
tavolo.addEventListener("pointerdown", (ev) => {
  if (ev.target === tavolo && ev.offsetX < tavolo.clientWidth && ev.offsetY < tavolo.clientHeight) { fineScrittura(); scegli(null); }
});

// ---------- Scrivere direttamente sulla pagina ----------

function scrivi(e: Testo): void {
  const nodoTesto = nodo(e.id);
  scrittura = e.id;
  sopra.style.pointerEvents = "none";
  sopra.classList.add("scrittura");
  nodoTesto.innerHTML = htmlTratti(e, null);
  nodoTesto.style.whiteSpace = "pre-wrap";
  nodoTesto.style.outline = "none";
  nodoTesto.contentEditable = "plaintext-only";
  cornice.contentWindow!.focus();
  nodoTesto.focus();
  cornice.contentWindow!.getSelection()!.selectAllChildren(nodoTesto);
  nodoTesto.addEventListener("input", () => {
    e.tratti = leggiNodo(nodoTesto);
    mostra();
  });
  nodoTesto.addEventListener("keydown", (k) => { if (k.key === "Escape") nodoTesto.blur(); else tastiFormato(k); });
  nodoTesto.addEventListener("blur", fineScrittura, { once: true });
  mostra();
}

function fineScrittura(): void {
  if (!scrittura) return;
  const e = trova(scrittura);
  if (e?.tipo === "testo" && !testoPiano(e.tratti).trim()) togliElemento(e.id); // un testo vuoto non si vedrebbe più
  scrittura = null;
  corpoMostrato = ""; // ridisegna il testo pulito
  sopra.style.pointerEvents = "";
  sopra.classList.remove("scrittura");
  registra();
}

sopra.addEventListener("dblclick", (ev) => {
  const e = trova((ev.target as HTMLElement).dataset.id);
  if (e?.tipo === "testo") scrivi(e);
  if (e?.tipo === "pulsante") (modulo.elements.namedItem("testo") as HTMLInputElement).select();
  if (e?.tipo === "galleria") cambiaFoto();
  if (e?.tipo === "modulo") cambiaCampi();
  if (e?.tipo === "social") cambiaSocial();
  if (e?.tipo === "tabella") cambiaTabella();
  if (e?.tipo === "riservata") (modulo.elements.namedItem("titolo") as HTMLInputElement).select();
  if (e?.tipo === "codice") (modulo.elements.namedItem("html") as HTMLTextAreaElement).focus();
});

// ---------- Aggiungere elementi ----------

/** Il centro della parte di pagina visibile, un po' sfalsato se il posto è occupato. */
function posto(larghezza: number, alto: number): { x: number; y: number } {
  const t = tavolo.getBoundingClientRect(), f = foglio.getBoundingClientRect();
  const visibile = (Math.max(t.top, f.top) - f.top) / zoom;
  let x = Math.round((pagina.larghezza - larghezza) / 2);
  let y = Math.max(0, Math.round(visibile + Math.max(20, ((Math.min(t.bottom, f.bottom) - Math.max(t.top, f.top)) / zoom - alto) / 3)));
  while (elementi().some((e) => e.x === x && e.y === y)) { x += 20; y += 20; }
  return { x, y };
}

function aggiungi(e: Elemento): void {
  pagina.elementi.push(e);
  imposta([e.id]);
  registra();
  mostraRigaScelta();
}

$("piu-testo").addEventListener("click", () => aggiungi({ ...testoNuovo(), id: nuovoId(sito, "testo"), ...posto(400, 40) }));
$("piu-riquadro").addEventListener("click", () => aggiungi({ ...riquadroNuovo(), id: nuovoId(sito, "riquadro"), ...posto(300, 200) }));
$("piu-pulsante").addEventListener("click", () => aggiungi({ ...pulsanteNuovo(), id: nuovoId(sito, "pulsante"), ...posto(180, 48) }));

const TIPI_IMMAGINE = "image/png,image/jpeg,image/gif,image/webp,image/svg+xml";

const AGGIUNTE: Record<string, () => Promise<void>> = {
  "piu-galleria": async () => {
    const foto = await scegliFoto();
    if (foto.length) aggiungi({ ...galleriaNuova(foto), id: nuovoId(sito, "galleria"), ...posto(720, 480) });
  },
  "piu-confronto": async () => {
    const foto = await scegliFoto();
    if (foto.length !== 2) { if (foto.length) avvisa("Scegli due immagini insieme: prima e dopo."); return; }
    const { width, height } = await misuraImmagine(immagini[foto[0].file]);
    aggiungi({ ...confrontoNuovo(foto[0], foto[1]), altezza: Math.round(600 * height / width) || 400, id: nuovoId(sito, "confronto"), ...posto(600, 400) });
  },
  "piu-media": async () => {
    const scelta = await scegliMedia();
    if (scelta) aggiungi({ ...mediaNuovo(scelta), id: nuovoId(sito, "media"), ...posto(640, 360) });
  },
  "piu-social": async () => { aggiungi({ ...socialNuovo(), id: nuovoId(sito, "social"), ...posto(320, 44) }); cambiaSocial(); },
  "piu-contatore": async () => { aggiungi({ ...contatoreNuovo(), id: nuovoId(sito, "contatore"), ...posto(320, 34) }); (modulo.elements.namedItem("etichetta") as HTMLInputElement).select(); },
  "piu-modulo": async () => { aggiungi({ ...moduloNuovo(), id: nuovoId(sito, "modulo"), ...posto(460, 400) }); (modulo.elements.namedItem("destinatario") as HTMLElement).focus(); },
  "piu-fascia": async () => {
    concludi();
    elementi().forEach(assorbi);
    const mie = pagina.elementi.filter(eFascia).sort((a, b) => a.y - b.y), dopo = mie.find((f) => f.id === scelto) ?? mie.at(-1), nuova = { ...fasciaNuova(), id: nuovoId(sito, "fascia"), y: dopo ? dopo.y + dopo.altezza : 0 };
    if (mie.length % 2) nuova.colore = "#ffffff"; // una sì e una no, così si distinguono
    faiPosto(sito, pagina, nuova.y, nuova.altezza, misure);
    aggiungi(nuova);
    tavolo.scrollTo({ top: Math.max(0, nuova.y * zoom - 40) });
  },
  "piu-tabella": async () => { aggiungi({ ...tabellaNuova(), id: nuovoId(sito, "tabella"), ...posto(480, 180) }); cambiaTabella(); },
  "piu-elenco": async () => { aggiungi({ ...elencoNuovo(), id: nuovoId(sito, "tabella"), ...posto(800, 220) }); cambiaTabella(); },
  "piu-blog": () => elencoDi(true),
  "piu-catalogo": () => elencoDi(false),
  "piu-file": async () => { const f = await caricaDocumento(); if (f) pulsanteScarica(f); },
  "piu-riservata": async () => {
    concludi();
    if (!sito.riservata?.attiva && !(await attivaRiservata())) return;
    aggiungi({ ...riservataNuova(), id: nuovoId(sito, "riservata"), ...posto(520, 420) });
  },
  "piu-codice": async () => { aggiungi({ ...codiceNuovo(), id: nuovoId(sito, "codice"), ...posto(400, 200) }); (modulo.elements.namedItem("html") as HTMLElement).focus(); },
};
async function elencoDi(blog: boolean): Promise<void> {
  concludi();
  const r = sito.raccolte?.find((x) => x.blog === blog);
  if (!r) { avvisa(`Prima crea ${paroleDi({ blog }).il}: poi l'elenco si aggiunge da qui.`); raccolte.apri(blog); return; }
  aggiungi({ ...vistaNuova(sito, r), id: nuovoId(sito, "raccolta"), ...posto(Math.min(880, pagina.larghezza - 80), 400) });
}
for (const [id, f] of Object.entries(AGGIUNTE)) $(id).addEventListener("click", () => void f());

async function misuraImmagine(dati: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = dati;
  await img.decode();
  return img;
}
/** Carica un'immagine nel progetto e ne dice il nome, o avvisa se non va. */
async function caricaImmagine(f: File): Promise<string | null> {
  try { return (await mettiImmagine(f.name.replace(/\.[^.]*$/, ""), await leggiFile(f))).file; } catch (e) { avvisa((e as Error).message); return null; }
}
async function scegliFoto(): Promise<Foto[]> {
  const foto: Foto[] = [];
  for (const f of await prendiFile(TIPI_IMMAGINE, true)) {
    const file = await caricaImmagine(f);
    if (file) foto.push({ file, didascalia: "" });
  }
  return foto;
}
async function scegliMedia(ora?: string): Promise<{ file: string; esterno: string } | null> {
  const scelta = await chiediMedia(ora);
  if (!scelta) return null;
  if ("esterno" in scelta) return { file: "", esterno: scelta.esterno };
  if (scelta.file.size > 60_000_000) { avvisa("Il file supera 60 MB: mettilo su YouTube o Vimeo e usa l'indirizzo."); return null; }
  return { file: mettiMedia(scelta.file.name, await leggiFile(scelta.file)), esterno: "" };
}
function mettiMedia(nomeOriginale: string, dati: string): string {
  const estensione = nomeOriginale.split(".").pop()!.toLowerCase();
  const file = nomeLibero(`${nomeFile(nomeOriginale.replace(/\.[^.]*$/, ""), "media")}.${estensione}`, dati, media);
  media[file] = dati;
  return file;
}
/** I file del progetto che un link può far scaricare: prima i documenti, poi audio e video. */
const documenti = () => Object.keys(media).sort((a, b) => Number(NOME_DOCUMENTO.test(b)) - Number(NOME_DOCUMENTO.test(a)) || a.localeCompare(b));
const ESTENSIONI_DOCUMENTI = NOME_DOCUMENTO.source.slice(NOME_DOCUMENTO.source.indexOf("(") + 1, -2).split("|").flatMap((x) => (x.endsWith("?") ? [x.slice(0, -2), x.slice(0, -1)] : [x]));
const eDocumento = (f: File) => ESTENSIONI_DOCUMENTI.includes(f.name.split(".").pop()!.toLowerCase());
async function mettiDocumento(f: File): Promise<string | null> {
  if (f.size > 60_000_000) { avvisa("Il file supera 60 MB: è troppo grande per stare nel progetto."); return null; }
  return mettiMedia(f.name, await leggiFile(f));
}
async function caricaDocumento(): Promise<string | null> {
  const [f] = await prendiFile([...ESTENSIONI_DOCUMENTI, "mp3", "m4a", "ogg", "wav", "mp4", "webm", "mov"].map((x) => `.${x}`).join(","));
  return f ? mettiDocumento(f) : null;
}
function pulsanteScarica(file: string): void {
  const testo = `Scarica ${/\.pdf$/.test(file) ? "il PDF" : "il file"}`;
  aggiungi({ ...pulsanteNuovo(), testo, link: `file:${file}`, id: nuovoId(sito, "pulsante"), ...posto(200, 48), larghezza: 200 });
}
const attivaRiservata = () => chiediRiservata(() => sito, registra, true);
const link = (ora: string | undefined, parole: boolean) => chiediLink(sito, pagina.id, ora, parole, { nomi: documenti(), carica: caricaDocumento });
function cambiaSocial(): void {
  const e = elementoScelto();
  if (e?.tipo !== "social") return;
  const { id } = e;
  apriSocial(e.profili, (profili) => { const m = trova(id); if (m?.tipo === "social") { m.profili = profili; registra(); } });
}
function cambiaCampi(): void {
  const e = elementoScelto();
  if (e?.tipo !== "modulo") return;
  const { id } = e;
  apriCampi(e.campi, (campi) => { const m = trova(id); if (m?.tipo === "modulo") { m.campi = campi; registra(); } });
}
function cambiaTabella(): void {
  const e = elementoScelto();
  if (e?.tipo !== "tabella") return;
  const { id } = e;
  apriTabella(e, pesiDi(sito, e.carattere), NOMI_PESI, (ora) => link(ora, false), (righe, colonne) => { const t = trova(id); if (t?.tipo === "tabella") { t.righe = righe; t.colonne = colonne; registra(); } });
}
function cambiaFoto(): void {
  const e = elementoScelto();
  if (e?.tipo !== "galleria") return;
  const { id } = e;
  apriFoto(e.foto, immagini, scegliFoto, (foto) => { const g = trova(id); if (g?.tipo === "galleria") { g.foto = foto; registra(); } });
}
const leggiFile = (f: File) => new Promise<string>((si, no) => {
  const l = new FileReader();
  l.onload = () => si(l.result as string);
  l.onerror = () => no(l.error);
  l.readAsDataURL(f);
});

const ESTENSIONI: Record<string, string> = {
  "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp", "image/svg+xml": "svg",
};

/** Un nome libero per un file: se c'è già ma è diverso, aggiunge un numero. */
function nomeLibero(file: string, dati: string, tra: Risorse): string {
  const [base, estensione] = file.split(".");
  for (let i = 2; tra[file] && tra[file] !== dati; i++) file = `${base}-${i}.${estensione}`;
  return file;
}

async function mettiImmagine(titolo: string, dati: string): Promise<{ file: string; larghezza: number; altezza: number }> {
  const img = new Image();
  img.src = dati;
  try { await img.decode(); } catch { throw new Error(`"${titolo}" non è un'immagine leggibile`); }
  const estensione = ESTENSIONI[/^data:([^;]+)/.exec(dati)![1]];
  const file = nomeLibero(`${nomeFile(titolo, "immagine")}.${estensione}`, dati, immagini);
  immagini[file] = dati;
  return { file, larghezza: img.naturalWidth || 300, altezza: img.naturalHeight || 200 };
}

async function aggiungiImmagine(file: File): Promise<void> {
  if (!ESTENSIONI[file.type]) return;
  const dati = await leggiFile(file);
  const titolo = file.name.replace(/\.[^.]*$/, "");
  let messa: Awaited<ReturnType<typeof mettiImmagine>>;
  try { messa = await mettiImmagine(titolo, dati); } catch (e) { avvisa((e as Error).message); return; }
  const { larghezza: w, altezza: h } = messa;
  const larghezza = Math.min(w, 480), alto = Math.max(1, Math.round(h * larghezza / w));
  aggiungi({
    tipo: "immagine", id: nuovoId(sito, "immagine"), ...posto(larghezza, alto), larghezza, altezza: alto,
    file: messa.file, descrizione: titolo,
  });
}

const sceltaFile = $<HTMLInputElement>("scegli-immagine");
$("piu-immagine").addEventListener("click", () => sceltaFile.click());
sceltaFile.addEventListener("change", async () => {
  const file = sceltaFile.files?.[0];
  if (file) await aggiungiImmagine(file);
  sceltaFile.value = "";
});
// Immagini e font si possono anche trascinare dal computer sulla pagina.
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", async (e) => {
  e.preventDefault();
  for (const f of [...e.dataTransfer?.files ?? []]) {
    if (/\.(ttf|otf|woff2?)$/i.test(f.name)) await importaFont(f);
    else if (eDocumento(f)) { const d = await mettiDocumento(f); if (d) pulsanteScarica(d); }
    else await aggiungiImmagine(f);
  }
});

let orologioAvviso = 0;
function avvisa(testo: string): void {
  $("avviso").textContent = testo;
  $("avviso").hidePopover();
  $("avviso").showPopover(); // sta sopra anche alle finestre aperte
  clearTimeout(orologioAvviso);
  orologioAvviso = window.setTimeout(() => { $("avviso").hidePopover(); }, 5000);
}

// ---------- Font del progetto ----------

function aggiungiFont(nuova: Famiglia, dati: Risorse): void {
  const facce = nuova.facce.map((f) => {
    const file = nomeLibero(f.file, dati[f.file], font);
    font[file] = dati[f.file];
    return { ...f, file };
  });
  const gia = sito.font.find((f) => f.nome === nuova.nome);
  const uguale = (a: typeof facce[number], b: typeof facce[number]) =>
    a.pesoMin === b.pesoMin && a.pesoMax === b.pesoMax && a.corsivo === b.corsivo && a.intervallo === b.intervallo;
  if (gia) gia.facce = [...gia.facce.filter((f) => !facce.some((n) => uguale(f, n))), ...facce];
  else sito.font.push({ ...nuova, facce });
  registra();
}

async function importaFont(file: File): Promise<void> {
  const r = await window.ponte.importaFont(await file.arrayBuffer());
  if ("errore" in r) { avvisa(`${file.name}: ${r.errore}`); return; }
  aggiungiFont(r.ok.famiglia, r.ok.dati);
  avvisa(r.ok.vietato
    ? `"${r.ok.famiglia.nome}" aggiunto, ma il file dichiara che la licenza non permette di usarlo in un sito.`
    : `"${r.ok.famiglia.nome}" aggiunto al progetto.`);
}

function cambiaCarattere(e: Testo | Pulsante | MenuPagine | Modulo | Tabella | AreaRiservata | VistaRaccolta | Contatore, carattere: string): void {
  e.carattere = carattere;
  e.peso = pesoVicino(pesiDi(sito, carattere), e.peso);
  if (e.tipo === "tabella") for (const c of e.colonne) if (c.peso) c.peso = pesoVicino(pesiDi(sito, carattere), c.peso);
}

// ---------- Azioni sull'elemento scelto ----------

function togliElemento(id: string | null): void {
  const lista = listaDi(id), i = lista.findIndex((e) => e.id === id);
  if (i >= 0) lista.splice(i, 1);
}
function elimina(): void {
  const fasce = mobili().filter(eFascia);
  if (fasce.length) elementi().forEach(assorbi);
  const tutti = conContenuto(sito, pagina, mobili(), misure), via = tutti.map((e) => e.id), pieni = tutti.length - mobili().length;
  // Dal basso in alto, così le altezze delle prossime restano giuste.
  for (const f of [...fasce].sort((a, b) => b.y - a.y)) chiudiSpazio(sito, pagina, sito.comuni.includes(f), f.y, f.altezza, misure);
  via.forEach(togliElemento);
  if (pieni > 0) avvisa(`Eliminat${fasce.length === 1 ? "a la fascia" : "e le fasce"} con ${pieni === 1 ? "l'elemento che conteneva" : `i ${pieni} elementi che ${fasce.length === 1 ? "conteneva" : "contenevano"}`}. Annulla li rimette.`);
  for (const e of tuttiGliElementi(sito)) if (e.azione && via.includes(e.azione.chi)) delete e.azione;
  registra();
}

/** Mette nella pagina una copia degli elementi, con id e gruppi nuovi. */
function inserisci(copie: Elemento[], sposta: number): void {
  const gruppi = new Map<string, string>(), id: string[] = [], fasce = copie.filter(eFascia);
  let giu = sposta;
  if (fasce.length) { // le copie delle fasce vanno sotto a quella scelta, o all'ultima, e fanno scendere il resto
    elementi().forEach(assorbi);
    const mie = pagina.elementi.filter(eFascia), basso = (f: Fascia) => f.y + f.altezza, scelte = mie.filter((f) => insieme.includes(f.id));
    const y = Math.max(0, ...(scelte.length ? scelte : mie).map(basso)), alto = Math.min(...fasce.map((f) => f.y));
    faiPosto(sito, pagina, y, Math.max(...fasce.map(basso)) - alto, misure);
    giu = y - alto;
  }
  for (const c of copie) {
    const e = { ...structuredClone(c), id: nuovoId(sito, c.tipo), x: c.x + (fasce.length ? 0 : sposta), y: c.y + giu };
    if (e.gruppo) { if (!gruppi.has(e.gruppo)) gruppi.set(e.gruppo, nuovoGruppo([...gruppi.values()])); e.gruppo = gruppi.get(e.gruppo); }
    delete e.bloccato;
    pagina.elementi.push(e);
    id.push(e.id);
  }
  riferisci(copie, id);
  imposta(fasce.length ? id.filter((i) => i.startsWith("fascia-")) : id); // il contenuto viene da sé
  registra();
}
/** Un pulsante copiato insieme a ciò che mostra deve mostrare la copia, non l'originale. */
function riferisci(copie: Elemento[], nuovi: string[]): void {
  const vecchi = copie.map((c) => c.id);
  for (const e of pagina.elementi) {
    const i = nuovi.includes(e.id) && e.azione ? vecchi.indexOf(e.azione.chi) : -1;
    if (i >= 0) e.azione!.chi = nuovi[i];
  }
}
const duplica = () => inserisci(conContenuto(sito, pagina, scelti(), misure), 20);

function nuovoGruppo(presi: string[] = []): string {
  const usati = [...tuttiGliElementi(sito).map((e) => e.gruppo ?? "g0"), ...presi].map((g) => Number(g.slice(1)));
  return `g${Math.max(0, ...usati) + 1}`;
}
function raggruppa(): void {
  if (insieme.length < 2) return;
  const g = nuovoGruppo();
  for (const e of scelti()) e.gruppo = g;
  registra();
}
function separa(): void {
  for (const e of scelti()) delete e.gruppo;
  registra();
}

function sistema(come: Allinea | "distribuisci-x" | "distribuisci-y"): void {
  const chi = mobili().filter((e) => !eFascia(e)), r = chi.map(rettangolo);
  if (!chi.length) return;
  const dentro = chi.length > 1 ? contorno(r) : { x: 0, y: 0, larghezza: pagina.larghezza, altezza: pagina.altezza };
  const nuovi = come === "distribuisci-x" || come === "distribuisci-y" ? distribuisci(r, come === "distribuisci-x" ? "x" : "y") : allinea(r, come, dentro);
  chi.forEach((e, i) => Object.assign(e, nuovi[i]));
  registra();
}

// ---------- Copiare e incollare ----------

let appunti: Elemento[] = [], incollati = 0;
const inCampo = (t: EventTarget | null) => (t instanceof HTMLElement && t.closest("input, textarea, select, .cm-editor") !== null) || document.querySelector("dialog[open]") !== null;
/** Vero se copia e incolla riguardano un testo, non gli elementi della pagina. */
const scrivendo = (t: EventTarget | null) => inCampo(t) || !getSelection()!.isCollapsed;
function copiaElementi(ev: ClipboardEvent, taglia: boolean): void {
  if (scrivendo(ev.target) || !insieme.length) return;
  ev.preventDefault();
  appunti = structuredClone(conContenuto(sito, pagina, scelti(), misure));
  incollati = taglia ? -1 : 0; // dopo un taglio si incolla nello stesso punto
  ev.clipboardData!.setData("text/plain", appunti.map((e) => (e.tipo === "testo" ? testoPiano(e.tratti) : descrivi(e))).join("\n"));
  if (taglia) elimina();
}
document.addEventListener("copy", (ev) => copiaElementi(ev, false));
document.addEventListener("cut", (ev) => copiaElementi(ev, true));
document.addEventListener("paste", async (ev) => {
  if (scrivendo(ev.target)) return;
  ev.preventDefault();
  const file = [...ev.clipboardData!.files].filter((f) => ESTENSIONI[f.type]);
  if (file.length) { for (const f of file) await aggiungiImmagine(f); return; }
  if (appunti.length) inserisci(appunti, 20 * ++incollati);
});

/** Le proprietà che fanno l'aspetto di un elemento, non il suo contenuto o il posto. */
const NON_ASPETTO = ["id", "tipo", "x", "y", "larghezza", "altezza", "link", "azione", "nuovaScheda", "nascosto", "gruppo", "bloccato", "fermo", "testo", "tratti", "file", "file2", "descrizione", "descrizione2", "titolo", "foto", "esterno", "html", "nome", "righe", "colonne"];
let aspetto: Elemento | null = null;
function incollaAspetto(): void {
  if (!aspetto) return;
  for (const e of mobili()) {
    const stesso = e.tipo === aspetto.tipo, d = e as unknown as Record<string, unknown>, o = aspetto as unknown as Record<string, unknown>;
    // Tra tipi diversi passano solo gli effetti che hanno tutti.
    for (const k of new Set([...Object.keys(d), ...Object.keys(o)])) {
      if (NON_ASPETTO.includes(k) || eFascia(e) !== eFascia(aspetto) || (!stesso && !["opacita", "ombra", "entrata", "entrataDurata", "entrataRitardo", "sopra", "parallasse"].includes(k))) continue;
      if (o[k] === undefined) delete d[k]; else d[k] = structuredClone(o[k]);
    }
  }
  registra();
}

function livello(verso: 1 | -1): void {
  const lista = listaDi(scelto), i = lista.findIndex((e) => e.id === scelto), j = i + verso;
  if (i < 0 || j < 0 || j >= lista.length) return;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  registra();
}
/** Mette l'elemento in tutte le pagine, oppure lo lascia solo in questa. */
function ovunque(): void {
  const e = elementoScelto();
  if (!e) return;
  const era = listaDi(e.id) === sito.comuni;
  for (const x of conContenuto(sito, pagina, scelti(), misure)) { togliElemento(x.id); (era ? pagina.elementi : sito.comuni).push(x); }
  registra();
}

/** Con delle parole selezionate il link va su quelle, altrimenti su tutto l'elemento. */
async function cambiaLink(): Promise<void> {
  const e = elementoScelto();
  if (!e) return;
  const s = e.tipo === "testo" ? selezione() : null;
  concludi();
  const ora = s ? applicati((e as Testo).tratti, s) : e.link;
  const scelta = await link(ora, s !== null);
  const vivo = trova(e.id);
  if (scelta === undefined || !vivo) return;
  if (s && vivo.tipo === "testo") {
    vivo.tratti = applica(vivo.tratti, s.da, s.a, "link", scelta ?? undefined);
    if (scelta && !ora) vivo.tratti = applica(vivo.tratti, s.da, s.a, "sottolineato", true); // si riconosce; si può togliere
    delete vivo.azione;
    delete vivo.link; // un link dentro un altro non esiste
  } else if (scelta === null) delete vivo.link;
  else {
    vivo.link = scelta;
    delete vivo.azione;
    if (vivo.tipo === "testo") vivo.tratti = applica(vivo.tratti, 0, testoPiano(vivo.tratti).length, "link", undefined);
  }
  registra();
}
/** Il link delle lettere scelte, se ce l'hanno. */
function applicati(tratti: Testo["tratti"], s: { da: number; a: number }): string | undefined {
  let i = 0;
  for (const t of tratti) {
    if (i < s.a && i + t.testo.length > s.da && t.link) return t.link;
    i += t.testo.length;
  }
  return undefined;
}

// ---------- Pannello delle proprietà ----------

interface Campo {
  chiave: string;
  etichetta: string;
  tipo: "numero" | "colore" | "testo" | "lungo" | "si" | (() => Record<string, string>);
  classe?: string;
  minimo?: number;
  massimo?: number;
  passo?: number;
  base?: string | number | boolean; // il valore quando la proprietà manca
}

const POSIZIONE: Campo[] = [
  { chiave: "x", etichetta: "Sinistra", tipo: "numero", minimo: -20000 },
  { chiave: "y", etichetta: "Alto", tipo: "numero", minimo: -20000 },
  { chiave: "larghezza", etichetta: "Larghezza", tipo: "numero", minimo: 1 },
];
const ALTEZZA: Campo = { chiave: "altezza", etichetta: "Altezza", tipo: "numero", minimo: 1 };
const NOMI_PESI: Record<number, string> = {
  100: "Sottilissimo", 200: "Molto chiaro", 300: "Chiaro", 400: "Normale", 500: "Medio", 600: "Seminero", 700: "Grassetto", 800: "Molto nero", 900: "Nerissimo",
};
const COLORE: Campo = { chiave: "colore", etichetta: "Colore", tipo: "colore" };
const CARATTERE: Campo[] = [
  { chiave: "carattere", etichetta: "Carattere", classe: "mezzo", tipo: () => {
    const tutti = [...sito.font.map((f) => f.nome), ...Object.keys(CARATTERI)];
    return Object.fromEntries(tutti.map((n) => [n, n]));
  } },
  { chiave: "peso", etichetta: "Peso", classe: "mezzo", tipo: () => {
    const e = elementoScelto() as Testo | Pulsante, pesi = pesiDi(sito, e.carattere);
    if (!pesi.includes(e.peso)) pesi.push(e.peso);
    return Object.fromEntries(pesi.map((p) => [String(p), NOMI_PESI[p] ?? String(p)]));
  } },
];
const BORDO: Campo[] = [
  { chiave: "angoli", etichetta: "Angoli tondi", tipo: "numero", minimo: 0 },
  { chiave: "bordo", etichetta: "Bordo", tipo: "numero", minimo: 0 },
  { chiave: "coloreBordo", etichetta: "Colore bordo", tipo: "colore" },
];
const scelta = (vuoto: string, voci: Record<string, string>) => () => ({ "": vuoto, ...voci });
const FILTRO: Campo = { chiave: "filtro", etichetta: "Filtro", classe: "mezzo", base: "", tipo: scelta("Nessuno", {
  grigio: "Bianco e nero", seppia: "Seppia", contrasto: "Contrasto", vivace: "Colori vivaci", sfocata: "Sfocata", fosfori: "Fosfori verdi", ambra: "Monitor ambra",
}) };
const EFFETTI: Campo[] = [
  { chiave: "ombra", etichetta: "Ombra", classe: "mezzo", base: "", tipo: scelta("Nessuna", { leggera: "Leggera", media: "Media", grande: "Grande", netta: "Netta", bagliore: "Bagliore" }) },
  { chiave: "opacita", etichetta: "Opacità %", tipo: "numero", minimo: 0, base: 100 },
  { chiave: "rotazione", etichetta: "Rotazione", tipo: "numero", minimo: -360, base: 0 },
];
const MOVIMENTO: Campo[] = [
  { chiave: "entrata", etichetta: "Quando appare", classe: "mezzo", base: "", tipo: scelta("Nessuna animazione", {
    dissolvenza: "Dissolvenza", "dal-basso": "Sale dal basso", "dall-alto": "Scende dall'alto", "da-sinistra": "Entra da sinistra", "da-destra": "Entra da destra",
    zoom: "Zoom", sfocatura: "Mette a fuoco", capovolta: "Si gira", acceso: "Si accende come un monitor",
  }) },
  { chiave: "entrataDurata", etichetta: "Durata (s)", tipo: "numero", minimo: 0.05, passo: 0.1, base: 0.8 },
  { chiave: "entrataRitardo", etichetta: "Ritardo (s)", tipo: "numero", minimo: 0, passo: 0.1, base: 0 },
  { chiave: "sopra", etichetta: "Con il mouse sopra", classe: "mezzo", base: "", tipo: scelta("Niente", { alza: "Si alza", ingrandisci: "Si ingrandisce", illumina: "Si illumina", inclina: "Si inclina" }) },
  { chiave: "parallasse", etichetta: "Profondità (parallasse)", classe: "largo", base: 0, tipo: () => ({ 0: "Scorre con la pagina", 20: "Un po' lontano", 40: "Lontano", 65: "Molto lontano", [-20]: "Vicino", [-45]: "Molto vicino", ...(![0, 20, 40, 65, -20, -45].includes(elementoScelto()?.parallasse ?? 0) ? { [elementoScelto()!.parallasse!]: `${elementoScelto()!.parallasse}` } : {}) }) },
];
const SEZIONI: [nome: string, campi: Campo[]][] = [["Effetti", EFFETTI], ["Movimento", MOVIMENTO]];
const sezioniAperte = new Set<string>();

/** I campi della raccolta dell'elenco scelto, di certi tipi. */
const datiDi = (adatto: (t: string) => boolean) => { const e = elementoScelto(), r = e?.tipo === "raccolta" ? raccoltaDi(sito, e) : undefined; return Object.fromEntries((r?.campi ?? []).filter((c) => adatto(c.tipo)).map((c) => [c.id, c.nome])); };
const CAMPI: Record<Elemento["tipo"] | "pagina", Campo[]> = {
  pagina: [
    { chiave: "nome", etichetta: "Nome della pagina", tipo: "testo", classe: "largo" },
    { chiave: "titolo", etichetta: "Titolo (si legge nella scheda del browser)", tipo: "testo", classe: "largo" },
    { chiave: "larghezza", etichetta: "Larghezza", tipo: "numero", minimo: 100 },
    { chiave: "altezza", etichetta: "Altezza", tipo: "numero", minimo: 100 },
    { chiave: "sfondo", etichetta: "Sfondo", tipo: "colore" },
    { chiave: "descrizione", etichetta: "Descrizione per i motori di ricerca", tipo: "lungo", classe: "largo", base: "" },
    { chiave: "finestra", etichetta: "È una finestra: i link la aprono sopra alla pagina", tipo: "si", classe: "largo", base: false },
    { chiave: "finestraDopo", etichetta: "Si apre da sola dopo (s)", tipo: "numero", minimo: 0, classe: "mezzo", base: 0 },
    { chiave: "fuoriMenu", etichetta: "Non mostrare nel menù delle pagine", tipo: "si", classe: "largo", base: false },
    { chiave: "nascosta", etichetta: "Nascondi ai motori di ricerca", tipo: "si", classe: "largo", base: false },
    { chiave: "riservata", etichetta: "Riservata: si apre solo con la password", tipo: "si", classe: "largo", base: false },
  ],
  riservata: [
    { chiave: "titolo", etichetta: "Titolo", tipo: "testo", classe: "largo" }, ...CARATTERE, { chiave: "corpo", etichetta: "Corpo", tipo: "numero", minimo: 1 },
    { chiave: "colore", etichetta: "Testo", tipo: "colore" }, { chiave: "sfondo", etichetta: "Pulsanti", tipo: "colore" }, { chiave: "angoli", etichetta: "Angoli", tipo: "numero", minimo: 0 }, ...POSIZIONE, ALTEZZA,
  ],
  testo: [
    { chiave: "testo", etichetta: "Testo", tipo: "lungo", classe: "largo" },
    ...CARATTERE,
    { chiave: "corpo", etichetta: "Corpo", tipo: "numero", minimo: 1 },
    { chiave: "interlinea", etichetta: "Interlinea", tipo: "numero", minimo: 0, passo: 0.05 },
    { chiave: "spaziatura", etichetta: "Spaziatura", tipo: "numero", minimo: -100, passo: 0.1 },
    COLORE,
    { chiave: "ruolo", etichetta: "Tipo", classe: "mezzo", tipo: () => ({ h1: "Titolo", h2: "Sottotitolo", p: "Paragrafo" }) },
    ...POSIZIONE,
  ],
  immagine: [{ chiave: "descrizione", etichetta: "Descrizione (per chi non vede l'immagine)", tipo: "testo", classe: "largo" }, ...POSIZIONE, ALTEZZA,
    { chiave: "angoli", etichetta: "Angoli tondi", tipo: "numero", minimo: 0, base: 0 }, FILTRO,
    { chiave: "ingrandisci", etichetta: "Un clic la ingrandisce", tipo: "si", classe: "largo", base: false }],
  galleria: [
    { chiave: "disposizione", etichetta: "Disposizione", classe: "mezzo", tipo: () => ({ griglia: "Griglia", muratura: "Foto intere, a colonne", scorrimento: "A scorrimento" }) },
    { chiave: "colonne", etichetta: "Colonne", tipo: "numero", minimo: 1 }, { chiave: "spazio", etichetta: "Spazio", tipo: "numero", minimo: 0 },
    ...POSIZIONE, ALTEZZA, { chiave: "angoli", etichetta: "Angoli tondi", tipo: "numero", minimo: 0 },
    { chiave: "secondi", etichetta: "Avanza (s)", tipo: "numero", minimo: 0 }, FILTRO,
    { chiave: "didascalie", etichetta: "Mostra didascalie", tipo: "si", classe: "mezzo" }, { chiave: "ingrandisci", etichetta: "Un clic ingrandisce", tipo: "si", classe: "mezzo" },
  ],
  confronto: [
    { chiave: "descrizione", etichetta: "Che cosa mostra la prima", tipo: "testo", classe: "largo" }, { chiave: "descrizione2", etichetta: "Che cosa mostra la seconda", tipo: "testo", classe: "largo" },
    ...POSIZIONE, ALTEZZA, { chiave: "angoli", etichetta: "Angoli tondi", tipo: "numero", minimo: 0 },
  ],
  media: [
    { chiave: "descrizione", etichetta: "Titolo", tipo: "testo", classe: "largo" }, ...POSIZIONE, ALTEZZA,
    { chiave: "angoli", etichetta: "Angoli tondi", tipo: "numero", minimo: 0 }, { chiave: "comandi", etichetta: "Comandi", tipo: "si", classe: "mezzo" },
    { chiave: "automatico", etichetta: "Parte da solo, muto", tipo: "si", classe: "mezzo" }, { chiave: "ripeti", etichetta: "Ripeti", tipo: "si", classe: "mezzo" },
  ],
  codice: [{ chiave: "html", etichetta: "HTML, con CSS e JavaScript se servono", tipo: "lungo", classe: "largo codice" }, ...POSIZIONE, ALTEZZA],
  riquadro: [
    ...POSIZIONE, ALTEZZA, COLORE, { chiave: "colore2", etichetta: "Secondo", tipo: "colore", base: "#000000" },
    { chiave: "riempimento", etichetta: "Riempimento", classe: "mezzo", base: "", tipo: scelta("Tinta unita", { lineare: "Gradiente", radiale: "Gradiente dal centro", righe: "Righe da monitor", griglia: "Quadretti", punti: "Punti" }) },
    { chiave: "direzione", etichetta: "Direzione", tipo: "numero", minimo: -360, base: 180 }, ...BORDO,
    { chiave: "vuoto", etichetta: "Trasparente (vale il secondo colore)", tipo: "si", classe: "largo", base: false },
  ],
  fascia: [
    { chiave: "nome", etichetta: "Nome, per ritrovarla nei link e nei livelli", tipo: "testo", classe: "largo", base: "" },
    COLORE, { chiave: "colore2", etichetta: "Secondo", tipo: "colore", base: "#000000" }, ALTEZZA,
    { chiave: "riempimento", etichetta: "Riempimento", classe: "mezzo", base: "", tipo: scelta("Tinta unita", { lineare: "Gradiente", radiale: "Gradiente dal centro", righe: "Righe da monitor", griglia: "Quadretti", punti: "Punti" }) },
    { chiave: "direzione", etichetta: "Direzione", tipo: "numero", minimo: -360, base: 180 },
    { chiave: "vuoto", etichetta: "Trasparente (vale il secondo colore)", tipo: "si", classe: "largo", base: false },
  ],
  raccolta: [
    { chiave: "raccolta", etichetta: "Da dove prende le voci", classe: "largo", tipo: () => Object.fromEntries((sito.raccolte ?? []).map((r) => [r.id, r.nome])) },
    { chiave: "disposizione", etichetta: "Disposizione", classe: "mezzo", tipo: () => ({ schede: "Schede", righe: "Righe" }) },
    { chiave: "gruppi", etichetta: "Divisa per", classe: "mezzo", base: "", tipo: () => ({ "": "Nessun gruppo", ...datiDi((t) => ["scelta", "riga", "numero"].includes(t)) }) },
    { chiave: "colonne", etichetta: "Colonne", tipo: "numero", minimo: 1 }, { chiave: "spazio", etichetta: "Spazio", tipo: "numero", minimo: 0 }, { chiave: "massimo", etichetta: "Al massimo", tipo: "numero", minimo: 0 },
    { chiave: "foto", etichetta: "Foto", classe: "mezzo", tipo: () => ({ "": "Senza foto", ...datiDi((t) => t === "foto" || t === "galleria") }) }, { chiave: "altezzaFoto", etichetta: "Alta", tipo: "numero", minimo: 1 },
    { chiave: "intera", etichetta: "Foto intera, senza tagli", tipo: "si", classe: "largo" },
    ...CARATTERE, { chiave: "corpo", etichetta: "Corpo", tipo: "numero", minimo: 1 }, COLORE, { chiave: "coloreSopra", etichetta: "Col mouse", tipo: "colore" }, { chiave: "sfondo", etichetta: "Sfondo", tipo: "colore" },
    { chiave: "margine", etichetta: "Margine", tipo: "numero", minimo: 0 }, ...BORDO, { chiave: "vuoto", etichetta: "Sfondo trasparente", tipo: "si", classe: "largo", base: false }, ...POSIZIONE,
  ],
  tabella: [
    ...CARATTERE, { chiave: "corpo", etichetta: "Corpo", tipo: "numero", minimo: 1 }, { chiave: "colore", etichetta: "Testo", tipo: "colore" }, { chiave: "coloreSopra", etichetta: "Col mouse", tipo: "colore" },
    { chiave: "linea", etichetta: "Linea", tipo: "numero", minimo: 0 }, { chiave: "coloreLinea", etichetta: "Colore linea", tipo: "colore" }, { chiave: "spazio", etichetta: "Spazio righe", tipo: "numero", minimo: 0 },
    ...POSIZIONE, { chiave: "intestazione", etichetta: "La prima riga fa da titolo delle colonne", tipo: "si", classe: "largo" },
  ],
  contatore: [
    { chiave: "etichetta", etichetta: "Scritta davanti", tipo: "testo", classe: "largo" },
    { chiave: "aspetto", etichetta: "Aspetto", classe: "mezzo", tipo: () => ({ cifre: "Cifre in caselle", testo: "Numero semplice" }) }, { chiave: "allineamento", etichetta: "Allineato", classe: "mezzo", tipo: () => ({ left: "A sinistra", center: "Al centro", right: "A destra" }) },
    { chiave: "partenza", etichetta: "Parte da (conta solo sul sito pubblicato)", tipo: "numero", minimo: 0, massimo: 999_999_999, passo: 1, classe: "largo" }, { chiave: "minimo", etichetta: "Quante cifre", tipo: "numero", minimo: 1, massimo: 9, passo: 1 },
    ...CARATTERE, { chiave: "corpo", etichetta: "Corpo", tipo: "numero", minimo: 1 }, { chiave: "colore", etichetta: "Testo", tipo: "colore" },
    { chiave: "coloreCifre", etichetta: "Cifre", tipo: "colore" }, { chiave: "sfondo", etichetta: "Caselle", tipo: "colore" }, { chiave: "angoli", etichetta: "Angoli", tipo: "numero", minimo: 0 }, ...POSIZIONE,
  ],
  social: [
    { chiave: "forma", etichetta: "Forma", classe: "mezzo", tipo: () => ({ semplice: "Solo il segno", tondo: "In un tondo", quadro: "In un quadro" }) }, { chiave: "allineamento", etichetta: "Allineate", classe: "mezzo", tipo: () => ({ left: "A sinistra", center: "Al centro", right: "A destra" }) },
    { chiave: "misura", etichetta: "Misura", tipo: "numero", minimo: 4 }, { chiave: "spazio", etichetta: "Spazio", tipo: "numero", minimo: 0 },
    { chiave: "marca", etichetta: "Con i colori di ogni social", tipo: "si", classe: "largo" },
    { chiave: "colore", etichetta: "Segno", tipo: "colore" }, { chiave: "sfondo", etichetta: "Forma", tipo: "colore" }, { chiave: "coloreSopra", etichetta: "Col mouse", tipo: "colore" },
    { chiave: "verticale", etichetta: "Una sotto l'altra", tipo: "si", classe: "largo" }, ...POSIZIONE,
  ],
  modulo: [
    { chiave: "invio", etichetta: "I messaggi arrivano", classe: "largo", tipo: () => ({ php: "Per email, dal mio server (serve PHP)", servizio: "A un servizio esterno, come Formspree" }) },
    { chiave: "destinatario", etichetta: "Email che li riceve", tipo: "testo", classe: "largo" }, { chiave: "mittente", etichetta: "Partono dalla casella (vuoto: sito@ e il tuo dominio)", tipo: "testo", classe: "largo" }, { chiave: "servizio", etichetta: "Indirizzo del servizio (https://…)", tipo: "testo", classe: "largo" },
    { chiave: "grazie", etichetta: "Dopo l'invio dice", tipo: "testo", classe: "largo" }, { chiave: "invia", etichetta: "Pulsante", tipo: "testo", classe: "mezzo" },
    { chiave: "sfondo", etichetta: "Colore", tipo: "colore" }, { chiave: "angoli", etichetta: "Angoli", tipo: "numero", minimo: 0 },
    ...CARATTERE, { chiave: "corpo", etichetta: "Corpo", tipo: "numero", minimo: 1 }, { chiave: "colore", etichetta: "Testo", tipo: "colore" }, ...POSIZIONE,
  ],
  menu: [
    ...CARATTERE, { chiave: "corpo", etichetta: "Corpo", tipo: "numero", minimo: 1 },
    ...POSIZIONE, ALTEZZA, { chiave: "colore", etichetta: "Colore", tipo: "colore" }, { chiave: "coloreQui", etichetta: "Pagina aperta", tipo: "colore" },
    { chiave: "spazio", etichetta: "Spazio", tipo: "numero", minimo: 0 }, { chiave: "verticale", etichetta: "In verticale", tipo: "si", classe: "largo" },
  ],
  pulsante: [
    { chiave: "testo", etichetta: "Testo", tipo: "testo", classe: "largo" }, ...CARATTERE,
    { chiave: "corpo", etichetta: "Corpo", tipo: "numero", minimo: 1 },
    { chiave: "colore", etichetta: "Colore testo", tipo: "colore" }, { chiave: "sfondo", etichetta: "Sfondo", tipo: "colore" },
    { chiave: "sfondoSopra", etichetta: "Col mouse", tipo: "colore" }, ...BORDO, ...POSIZIONE, ALTEZZA,
  ],
};
const TITOLI = { pagina: "Pagina", testo: "Testo", immagine: "Immagine", riquadro: "Riquadro", pulsante: "Pulsante", galleria: "Galleria", confronto: "Prima e dopo", media: "Video o audio", codice: "Codice HTML", menu: "Menù delle pagine", modulo: "Modulo di contatto", fascia: "Fascia", tabella: "Tabella", riservata: "Area riservata", raccolta: "Elenco", social: "Collegamenti ai social", contatore: "Contatore di visite" };

// "Annulla" e il codice a mano rifanno gli oggetti: il pannello deve lavorare su quelli vivi.
const serieDi = new WeakMap<Elemento, number>();
let ultimaSerie = 0;
function serie(e: Elemento): number {
  if (!serieDi.has(e)) serieDi.set(e, ++ultimaSerie);
  return serieDi.get(e)!;
}
let moduloPer = "", rifacendo = false;

function mostraProprieta(): void {
  if (rifacendo) return;
  if (insieme.length > 1) { mostraInsieme(); return; }
  const e = elementoScelto();
  const campi = [...CAMPI[e?.tipo ?? "pagina"], ...(e && !eFascia(e) ? [...EFFETTI, ...MOVIMENTO] : [])];
  const chi = [
    e?.id ?? pagina.id,
    pagina.finestra, pagina.raccolta, !e && pagina.voce, pagina.raccolta || e?.tipo === "raccolta" ? JSON.stringify(sito.raccolte?.map((r) => [r.nome, r.campi, e ? 0 : r.voci.map((v) => nomeVoce(r, v))])) : "", e?.campo, e?.soloSe, e?.tipo === "raccolta" && JSON.stringify([e.raccolta, e.mostra, e.solo]), ...(e ? [serie(e), e.link, JSON.stringify(e.azione), e.nuovaScheda, inSospeso(e.id), ...(e.azione || inSospeso(e.id) ? elementi().map((x) => `${descrivi(x)}${x.gruppo}${x.nascosto}`) : []), ...sito.pagine.map((p) => p.id + p.nome + p.finestra), sito.comuni.includes(e), e.fermo, e.davanti, e.bloccato, e.gruppo, "foto" in e && e.foto.length, "campi" in e && e.campi.length, eFascia(e) && listaDi(e.id).filter(eFascia).sort((a, b) => a.y - b.y).map((f) => f.id), "righe" in e && `${e.righe.length}x${e.colonne.length}`] : [sito.pagine.indexOf(pagina), sito.pagine.length, pagina.condivisione]),
    ...(e && "carattere" in e ? [e.carattere, e.peso, ...sito.font.map((f) => f.nome + f.facce.length)] : []),
  ].join("|");
  if (chi !== moduloPer) {
    const attivo = (document.activeElement as HTMLInputElement | null)?.closest("#proprieta") && moduloPer.split("|")[0] === chi.split("|")[0]
      ? (document.activeElement as HTMLInputElement).name : "";
    rifacendo = true; // togliere un campo attivo fa scattare il suo blur
    moduloPer = chi;
    const titolo = document.createElement("h2");
    titolo.textContent = e?.tipo === "raccolta" ? paroleDi(raccoltaDi(sito, e)).elenco : TITOLI[e?.tipo ?? "pagina"];
    modulo.replaceChildren(titolo, ...CAMPI[e?.tipo ?? "pagina"].map(creaCampo));
    if (!e && pagina.raccolta) titolo.after(pannelloScheda());
    if (e?.tipo === "raccolta") modulo.children[1].after(pannelloVista(e));
    if (e?.tipo === "pulsante") modulo.children[1].after(pannelloClic(e)); // per un pulsante è la cosa che conta di più
    else if (e && CON_LINK.has(e.tipo)) modulo.append(pannelloClic(e));
    if (e?.tipo === "testo") modulo.children[1].after(formato(), pannelloStile());
    if (e && pagina.raccolta && !eFascia(e) && pagina.elementi.includes(e)) titolo.after(pannelloCampo(e));
    if (e && "carattere" in e) {
      (modulo.elements.namedItem("peso") as HTMLElement).closest("label")!.after(bottone("Altri caratteri…", () => apriCaratteri(e.id), "altri"));
    }
    if (!e || eFascia(e)) (modulo.elements.namedItem(e ? "direzione" : "sfondo") as HTMLElement).closest("label")!.after(bottone("Gradiente, trama o immagine…", scegliSfondo, "largo"));
    if (e?.tipo === "fascia") titolo.after(nota("Nel sito il colore arriva ai bordi dello schermo. Contiene ciò che ci sta sopra."));
    modulo.append(...(e && eFascia(e) ? [azioniFascia(e)] : e ? [...SEZIONI.map(([n, c]) => sezione(n, c)), legami(e), azioni()] : [azioniPagina()]));
    rifacendo = false;
    if (attivo) (modulo.elements.namedItem(attivo) as HTMLElement | null)?.focus();
  }
  const valori = { ...(e ?? pagina), ...(e?.tipo === "testo" ? { testo: testoPiano(e.tratti) } : {}) } as unknown as Record<string, string | number>;
  for (const { chiave, tipo, base } of campi) {
    const c = modulo.elements.namedItem(chiave) as HTMLInputElement, v = valori[chiave] ?? base;
    if (tipo === "si") c.checked = v as unknown as boolean;
    else if (c !== document.activeElement) c.value = String(v); // non disturba chi scrive
  }
  mostraLegami();
  // Il secondo colore e la direzione si vedono solo quando servono.
  if (e && "colore" in e && (e.tipo === "riquadro" || eFascia(e))) for (const [k, serve] of [["colore2", e.riempimento !== undefined], ["direzione", e.riempimento === "lineare"]] as const)
    (modulo.elements.namedItem(k) as HTMLElement).closest("label")!.hidden = !serve;
  if (e?.tipo === "contatore") for (const k of ["coloreCifre", "sfondo", "angoli"]) (modulo.elements.namedItem(k) as HTMLElement).closest("label")!.hidden = e.aspetto !== "cifre";
  if (e?.tipo === "social") for (const [k, serve] of [["colore", !e.marca], ["sfondo", !e.marca && e.forma !== "semplice"], ["coloreSopra", !e.marca]] as const) (modulo.elements.namedItem(k) as HTMLElement).closest("label")!.hidden = !serve;
  mostraFormato();
}

// ---------- Colori del sito e stili di testo ----------

let campoColore = "";
/** I colori condivisi, accanto a ogni campo di colore. */
function apriTavolozza(b: HTMLElement, chiave: string): void {
  const t = $("tavolozza"), o = elementoScelto() ?? pagina, r = b.getBoundingClientRect(), usato = o.usa?.[chiave], parole = chiave === "colore" && trattenuta !== null;
  campoColore = chiave;
  $("tavolozza-vuota").hidden = Boolean(sito.colori);
  $("tavolozza-colori").replaceChildren(...(sito.colori ?? []).map((c) => {
    const x = document.createElement("button"), quadro = document.createElement("i");
    x.type = "button";
    quadro.style.background = c.valore;
    x.append(quadro, c.nome);
    x.setAttribute("aria-pressed", String(c.id === usato && !parole));
    x.addEventListener("click", () => { t.hidePopover(); usaColore(c.id); });
    return x;
  }));
  $("tavolozza-stacca").hidden = !usato || parole;
  $("tavolozza-piu").hidden = Boolean(usato) || parole || (sito.colori?.length ?? 0) >= MASSIMI;
  t.showPopover();
  t.style.left = `${Math.max(8, Math.min(innerWidth - 230, r.right - 220))}px`;
  t.style.top = `${Math.max(8, Math.min(innerHeight - t.offsetHeight - 8, r.bottom + 4))}px`;
}
function usaColore(id: string): void {
  const e = elementoScelto(), c = sito.colori?.find((x) => x.id === id), k = campoColore;
  if (!c) return;
  if (e?.tipo === "testo" && k === "colore" && trattenuta) { e.tratti = applica(e.tratti, trattenuta.da, trattenuta.a, "colore", c.valore); trattenuta = null; registra(); return; }
  ((e ?? pagina) as unknown as Record<string, unknown>)[k] = c.valore;
  lega(e ?? pagina, k, c);
  registra();
}
$("tavolozza-piu").addEventListener("click", () => {
  const o = (elementoScelto() ?? pagina) as unknown as Record<string, string>, valore = o[campoColore] ?? "#000000";
  $("tavolozza").hidePopover();
  const id = nuovoIdDi(sito.colori, "c"), nomeSuo = nomeColore(valore);
  sito.colori = [...sito.colori ?? [], { id, nome: sito.colori?.some((x) => x.nome === nomeSuo) ? `${nomeSuo} ${sito.colori.length + 1}` : nomeSuo, valore }];
  usaColore(id);
  avvisa(`"${sito.colori.at(-1)!.nome}" ora è un colore del sito: lo trovi in Sito, Colori e stili.`);
});
$("tavolozza-stacca").addEventListener("click", () => {
  const o = elementoScelto() ?? pagina;
  $("tavolozza").hidePopover();
  const { [campoColore]: _, ...resto } = o.usa ?? {};
  if (Object.keys(resto).length) o.usa = resto; else delete o.usa;
  registra();
});

function pannelloStile(): HTMLElement {
  const div = document.createElement("div"), l = document.createElement("label"), t = document.createElement("span"), s = document.createElement("select");
  div.className = "stile";
  t.textContent = "Stile";
  s.name = "stile";
  l.append(t, s);
  s.addEventListener("change", () => {
    const e = elementoScelto(), st = sito.stili?.find((x) => x.id === s.value);
    if (e?.tipo !== "testo") return;
    if (s.value === "+") {
      const id = nuovoIdDi(sito.stili, "s");
      sito.stili = [...sito.stili ?? [], stileDa(e, id, `Stile ${id.slice(1)}`)];
      e.stile = id;
      avvisa(`Creato "Stile ${id.slice(1)}": il nome si cambia in Sito, Colori e stili.`);
    } else if (st) applicaStile(e, st);
    else delete e.stile;
    registra();
  });
  const con = (f: (e: Testo, id: string) => void) => () => { const e = elementoScelto(); if (e?.tipo === "testo" && e.stile) { f(e, e.stile); registra(); } };
  const aggiorna = bottone("Aggiorna lo stile", con((e, id) => { const { nome: _, ...x } = stileDa(e, id, ""); cambiaStile(sito, id, { ...x, usa: x.usa }); })), torna = bottone("Torna allo stile", con((e, id) => applicaStile(e, sito.stili!.find((x) => x.id === id)!)));
  aggiorna.name = "stileAggiorna"; aggiorna.title = "Dà questo aspetto a tutti i testi con lo stesso stile";
  torna.name = "stileTorna"; torna.title = "Toglie le modifiche fatte solo qui";
  div.append(l, aggiorna, torna);
  return div;
}
/** Quali campi seguono un colore del sito, e se il testo è diverso dal suo stile. */
function mostraLegami(): void {
  const e = elementoScelto(), o = e ?? pagina;
  for (const b of modulo.querySelectorAll<HTMLElement>(".tavolozza")) {
    const c = sito.colori?.find((x) => x.id === o.usa?.[b.dataset.di!]);
    b.setAttribute("aria-pressed", String(c !== undefined));
    b.title = c ? `Colore del sito: ${c.nome}` : "Colori del sito";
    b.setAttribute("aria-label", b.title);
  }
  if (e?.tipo !== "testo") return;
  const s = modulo.elements.namedItem("stile") as HTMLSelectElement | null, st = sito.stili?.find((x) => x.id === e.stile), voci = [["", "Nessuno"], ...(sito.stili ?? []).map((x) => [x.id, x.nome]), ["+", "Nuovo stile da questo testo…"]], chiave = JSON.stringify(voci);
  if (!s) return;
  if (s.dataset.voci !== chiave) { s.dataset.voci = chiave; s.replaceChildren(...voci.map(([v, t]) => new Option(t, v))); }
  s.value = st?.id ?? "";
  const cambiato = st !== undefined && diverso(e, st).length > 0;
  for (const n of ["stileAggiorna", "stileTorna"]) modulo.querySelector<HTMLElement>(`button[name=${n}]`)!.hidden = !cambiato;
}

// ---------- Raccolte ----------

const riquadroRaccolta = () => { const div = document.createElement("div"); div.className = "raccolta"; return div; };
function menuA(etichetta: string, nomeCampo: string, voci: [string, string][], ora: string, f: (v: string) => void): HTMLLabelElement {
  const l = document.createElement("label"), t = document.createElement("span"), s = document.createElement("select");
  t.textContent = etichetta;
  s.name = nomeCampo;
  s.append(...voci.map(([v, x]) => new Option(x, v)));
  s.value = ora;
  s.addEventListener("change", () => f(s.value));
  l.append(t, s);
  return l;
}
/** Quale voce si vede nella scheda mentre la si disegna. */
function mostraVoce(id: string): void {
  concludi();
  pagina.voce = id;
  riempi(sito);
  registra();
}
function pannelloScheda(): HTMLElement {
  const div = riquadroRaccolta(), r = raccoltaDi(sito, pagina)!, v = voceDi(r, pagina), i = v ? r.voci.indexOf(v) : -1, riga = document.createElement("div");
  div.append(nota(r.blog ? "Questa è la pagina dell'articolo: la disegni una volta e vale per tutti. Sul sito ognuno ha la sua." : `Questa è la scheda di "${r.nome}": la disegni una volta e vale per tutte le voci. Sul sito ognuna ha la sua pagina.`));
  if (v) {
    const s = menuA("", "voceScheda", r.voci.map((x) => [x.id, nomeVoce(r, x)]), v.id, mostraVoce).querySelector("select")!;
    s.setAttribute("aria-label", "Voce da guardare");
    const verso = (d: number, segno: string, detta: string) => { const b = bottone(segno, () => mostraVoce(r.voci[i + d].id)); b.disabled = !r.voci[i + d]; b.setAttribute("aria-label", detta); return b; };
    riga.className = "riga";
    riga.append(verso(-1, "‹", "Voce prima"), s, verso(1, "›", "Voce dopo"));
    div.append(riga);
  }
  div.append(bottone(paroleDi(r).scrivi, () => raccolte.apri(r.id, v?.id)));
  return div;
}
/** A quale campo della voce è legato un elemento della scheda. */
function pannelloCampo(e: Elemento): HTMLElement {
  const div = riquadroRaccolta(), r = raccoltaDi(sito, pagina)!, tipi = ADATTI[e.tipo];
  const imposta = (k: "campo" | "soloSe") => (x: string) => {
    const vivo = trova(e.id);
    if (!vivo) return;
    if (x) vivo[k] = x; else delete vivo[k];
    if (k === "campo") { delete vivo.alta; riempi(sito); }
    registra();
  };
  if (tipi) div.append(menuA(e.tipo === "pulsante" ? "Porta a" : "Che cosa mostra", "campo", [["", e.tipo === "pulsante" ? r.blog ? "Lo stesso posto per tutti gli articoli" : "Lo stesso posto per tutte le voci" : "Sempre lo stesso contenuto"],
    ...(e.tipo === "tabella" ? [[DATI, "Tutti i dati brevi della voce"] as [string, string]] : r.campi.filter((c) => tipi.includes(c.tipo)).map((c): [string, string] => [c.id, `${r.nome}: ${c.nome}`]))], e.campo ?? "", imposta("campo")));
  if (!e.campo) div.append(menuA(r.blog ? "C'è solo se l'articolo ha" : "C'è solo se la voce ha", "soloSe", [["", "C'è sempre"], ...r.campi.slice(1).map((c): [string, string] => [c.id, c.nome])], e.soloSe ?? "", imposta("soloSe")));
  return div;
}
/** Quali campi e quali voci si vedono in un elenco. */
function pannelloVista(e: VistaRaccolta): HTMLElement {
  const div = riquadroRaccolta(), r = raccoltaDi(sito, e), gruppo = document.createElement("fieldset"), titolo = document.createElement("legend");
  const vivo = () => trova(e.id) as VistaRaccolta;
  if (!r) return div;
  titolo.textContent = r.blog ? "Sotto al titolo" : "Sotto al nome";
  gruppo.append(titolo, ...r.campi.slice(1).filter((c) => !["foto", "galleria", "link"].includes(c.tipo)).map((c) => {
    const l = document.createElement("label"), i = document.createElement("input");
    l.className = "spunta";
    i.type = "checkbox"; i.name = `mostra-${c.id}`; i.checked = e.mostra.includes(c.id);
    i.addEventListener("change", () => { const x = vivo(); x.mostra = r.campi.map((y) => y.id).filter((y) => (y === c.id ? i.checked : x.mostra.includes(y))); registra(); });
    l.append(i, c.nome);
    return l;
  }));
  const adatti = r.campi.filter((c) => ["scelta", "numero"].includes(c.tipo)), c = r.campi.find((x) => x.id === e.solo?.campo);
  const valori = c ? [...new Set(r.voci.map((v) => detto(sito, c, v.valori[c.id]).trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, sito.lingua, { numeric: true })) : [];
  div.append(gruppo);
  if (adatti.length) div.append(menuA(r.blog ? "Quali articoli" : "Quali voci", "solo", [["", r.blog ? "Tutti" : "Tutte"], ...adatti.map((x): [string, string] => [x.id, `Solo con ${x.nome}…`])], e.solo?.campo ?? "", (v) => {
    const x = vivo(), primo = r.campi.find((y) => y.id === v);
    if (primo) x.solo = { campo: v, valore: r.voci.map((y) => detto(sito, primo, y.valori[v]).trim()).find(Boolean) ?? "" }; else delete x.solo;
    registra();
  }));
  if (c) div.append(menuA(c.nome, "soloValore", valori.map((v) => [v, v]), e.solo!.valore, (v) => { vivo().solo!.valore = v; registra(); }));
  div.append(bottone(paroleDi(r).scrivi, () => raccolte.apri(e.raccolta)));
  return div;
}
const raccolte = preparaRaccolte({
  sito: () => sito, immagini: () => immagini, concludi, avvisa, scegliFoto: () => scegliFoto(), link: (ora) => link(ora, false),
  cambiate: () => { sistemaRaccolte(sito); riempi(sito); registra(); },
  creaScheda: (id) => {
    const r = sito.raccolte!.find((x) => x.id === id)!;
    sito.pagine.push(schedaNuova(sito, r, pagina));
    sistemaRaccolte(sito); riempi(sito); registra();
    avvisa(`Ho creato la pagina "${sito.pagine.at(-1)!.nome}". Disegnala come vuoi: vale per ${r.blog ? "tutti gli articoli" : "tutte le voci"}.`);
  },
  creaBlog: () => {
    const { raccolta, elenco } = blogNuovo(sito, pagina);
    raccolte.primo(raccolta);
    sistemaRaccolte(sito); riempi(sito); registra();
    vaiAllaPagina(elenco.id);
    avvisa("Ho aggiunto due pagine: \"Blog\", con l'elenco, e \"Articolo\", da disegnare una volta per tutti.");
    return raccolta.id;
  },
  vaiAllaScheda: (id, voce) => {
    const p = schedaDi(sito, sito.raccolte!.find((r) => r.id === id)!);
    if (p) { vaiAllaPagina(p.id); mostraVoce(voce); }
  },
});
for (const blog of [true, false]) $(blog ? "apri-blog" : "apri-catalogo").addEventListener("click", () => {
  const r = raccoltaDi(sito, pagina);
  if (r?.blog === blog) raccolte.apri(r.id, pagina.voce); else raccolte.apri(blog);
});

function nota(testo: string): HTMLElement {
  const p = document.createElement("p");
  p.className = "nota";
  p.textContent = testo;
  return p;
}
function azioniFascia(f: Fascia): HTMLElement {
  const div = document.createElement("div"), vicine = posti(sito, pagina, f, misure).map((q) => q.fascia), i = vicine.indexOf(f);
  div.className = "azioni";
  const su = bottone("Sposta su", () => spostaFascia(f, -1)), giu = bottone("Sposta giù", () => spostaFascia(f, 1)), tutte = bottone("In tutte le pagine", ovunque);
  su.name = "fasciaSu";
  giu.name = "fasciaGiu";
  su.disabled = i <= 0;
  giu.disabled = i === vicine.length - 1;
  tutte.setAttribute("aria-pressed", String(sito.comuni.includes(f)));
  tutte.hidden = pagina.finestra === true;
  div.append(su, giu, bottone("Adatta al contenuto", () => {
    elementi().forEach(assorbi);
    const h = altezzaAdatta(sito, pagina, f, misure);
    if (h === null) { avvisa("Questa fascia è vuota: prima mettici sopra qualcosa."); return; }
    allunga(sito, pagina, f, h, misure);
    registra();
  }), tutte, bottone("Duplica", duplica), bottone("Elimina", elimina));
  if (f.bloccato) div.append(bottone("Sblocca", () => { delete f.bloccato; registra(); }));
  return div;
}

/** Effetti e movimento: chiusi finché non servono, e poi restano come li lasci. */
function sezione(nomeSezione: string, campi: Campo[]): HTMLElement {
  const d = document.createElement("details"), t = document.createElement("summary"), griglia = document.createElement("div");
  t.textContent = nomeSezione;
  griglia.append(...campi.map(creaCampo));
  if (campi === MOVIMENTO) griglia.append(bottone("Prova l'animazione", provaAnimazione, "largo"));
  d.append(t, griglia);
  d.open = sezioniAperte.has(nomeSezione);
  d.addEventListener("toggle", () => { if (d.open) sezioniAperte.add(nomeSezione); else sezioniAperte.delete(nomeSezione); });
  return d;
}

function provaAnimazione(): void {
  const e = elementoScelto();
  if (!e?.entrata) { avvisa("Prima scegli un'animazione in \"Quando appare\"."); return; }
  const n = nodo(e.id);
  n.classList.remove("prova");
  void n.offsetWidth; // la fa ripartire da capo
  n.classList.add("prova");
  n.addEventListener("animationend", () => n.classList.remove("prova"), { once: true });
}

const ALLINEAMENTI: [Parameters<typeof sistema>[0], string][] = [
  ["sinistra", "A sinistra"], ["centro", "Al centro"], ["destra", "A destra"], ["alto", "In alto"], ["mezzo", "A metà"], ["basso", "In basso"],
];
function gruppoBottoni(titolo: string, b: HTMLButtonElement[]): HTMLElement[] {
  const h = document.createElement("h3"), div = document.createElement("div");
  h.textContent = titolo;
  div.className = "azioni";
  div.append(...b);
  return [h, div];
}
/** Il pannello quando sono scelti più elementi. */
function mostraInsieme(): void {
  const chi = `insieme|${insieme.join()}|${scelti().map((e) => e.gruppo).join()}`;
  if (chi === moduloPer) return;
  rifacendo = true;
  moduloPer = chi;
  const titolo = document.createElement("h2"), gruppo = scelti().every((e) => e.gruppo && e.gruppo === scelti()[0].gruppo);
  titolo.textContent = `${insieme.length} elementi${gruppo ? ", un gruppo" : ""}`;
  modulo.replaceChildren(
    titolo, ...gruppoBottoni("Allinea tra loro", ALLINEAMENTI.map(([k, t]) => bottone(t, () => sistema(k)))),
    ...(insieme.length > 2 ? gruppoBottoni("Stesso spazio", [bottone("In orizzontale", () => sistema("distribuisci-x")), bottone("In verticale", () => sistema("distribuisci-y"))]) : []),
    ...gruppoBottoni("Insieme", [gruppo ? bottone("Separa il gruppo", separa) : bottone("Raggruppa", raggruppa), bottone("Duplica", duplica), bottone("Elimina", elimina)]),
  );
  rifacendo = false;
}

function creaCampo({ chiave, etichetta, tipo, classe = "", minimo = 0, massimo, passo, base }: Campo): HTMLElement {
  const label = document.createElement("label"), nomeCampo = document.createElement("span");
  label.className = classe;
  nomeCampo.textContent = etichetta;
  let c: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  if (typeof tipo === "function") {
    c = document.createElement("select");
    for (const [v, t] of Object.entries(tipo())) c.append(new Option(t, v));
  } else if (tipo === "lungo") {
    c = document.createElement("textarea");
  } else {
    c = document.createElement("input");
    c.type = { numero: "number", colore: "color", testo: "text", si: "checkbox" }[tipo];
    if (tipo === "numero") { c.min = String(minimo); c.max = String(massimo ?? 20000); if (passo) c.step = String(passo); }
  }
  c.name = chiave;
  if (tipo === "si") { label.classList.add("spunta"); label.append(c, nomeCampo); } else label.append(nomeCampo, c);
  c.addEventListener("input", () => {
    const e = elementoScelto(), valori = (e ?? pagina) as unknown as Record<string, unknown>;
    const v = c.validity;
    if (e && eFascia(e) && chiave === "altezza") return; // sposta tutto ciò che sta sotto: si aspetta il numero intero
    if (tipo === "numero") {
      if (c.value === "" || v.badInput || v.rangeUnderflow || v.rangeOverflow || (passo === 1 && !Number.isInteger(Number(c.value)))) return; // valore a metà: si aspetta
      valori[chiave] = Number(c.value);
    } else if (chiave === "riservata" && (c as HTMLInputElement).checked && !sito.riservata?.attiva) {
      const { id } = pagina; // prima il servizio, poi la pagina: in mezzo il progetto non sarebbe valido
      (c as HTMLInputElement).checked = false;
      void attivaRiservata().then((si) => { const p = sito.pagine.find((x) => x.id === id); if (si && p) { p.riservata = true; registra(); } });
      return;
    } else if (tipo === "si") valori[chiave] = (c as HTMLInputElement).checked;
    else if (e?.tipo === "testo" && chiave === "testo") e.tratti = sostituisci(e.tratti, c.value);
    else if (e && "carattere" in e && chiave === "carattere") cambiaCarattere(e, c.value);
    else if (e?.tipo === "testo" && chiave === "colore" && trattenuta) e.tratti = applica(e.tratti, trattenuta.da, trattenuta.a, "colore", c.value);
    else if (!e && chiave === "nome") {
      if (pagina.titolo === pagina.nome) pagina.titolo = c.value; // finché sono uguali, vanno insieme
      pagina.nome = c.value;
    } else valori[chiave] = chiave === "peso" || chiave === "parallasse" ? Number(c.value) : c.value;
    if (base !== undefined && valori[chiave] === base) delete valori[chiave]; // il valore normale non si scrive
    mostra();
  });
  if (tipo === "colore") {
    const b = bottone("◆", () => apriTavolozza(b, chiave), "tavolozza");
    b.dataset.di = chiave;
    b.addEventListener("pointerdown", () => { trattenuta = selezione(); });
    label.append(b);
  }
  // Il selettore del colore ruba la selezione delle parole: la si mette da parte prima.
  if (chiave === "colore") {
    c.addEventListener("pointerdown", () => { trattenuta = selezione(); });
    c.addEventListener("blur", () => { trattenuta = null; });
  }
  c.addEventListener("change", () => {
    const f = elementoScelto();
    if (f && eFascia(f) && chiave === "altezza" && c.value !== "" && c.validity.valid) {
      const voluta = Number(c.value);
      elementi().forEach(assorbi);
      allunga(sito, pagina, f, voluta, misure);
      if (f.altezza > voluta) avvisa(`La fascia non può essere più bassa di ciò che contiene: ${f.altezza} px.`);
      c.value = String(f.altezza);
    }
    registra();
  });
  c.addEventListener("blur", mostra); // rimette il valore vero se quello scritto non andava bene
  return label;
}

function bottone(testo: string, f: () => void, classe = ""): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = testo;
  b.className = classe;
  b.addEventListener("click", f);
  return b;
}

// ---------- Grassetto, corsivo, sottolineato, maiuscolo ----------

type Formato = "grassetto" | "corsivo" | "sottolineato" | "maiuscolo";
const FORMATI: [Formato, string, string, string][] = [
  ["grassetto", "G", "Grassetto", "font-weight: 700"], ["corsivo", "C", "Corsivo", "font-style: italic"],
  ["sottolineato", "S", "Sottolineato", "text-decoration: underline"], ["maiuscolo", "TT", "Tutto maiuscolo", ""],
];

/** Le righette di ogni pulsante: inizio e lunghezza, in sedicesimi. */
const RIGHETTE: [Testo["allineamento"], string, [number, number][]][] = [
  ["left", "Allinea a sinistra", [[1, 14], [1, 8], [1, 12], [1, 6]]], ["center", "Allinea al centro", [[1, 14], [4, 8], [2, 12], [5, 6]]],
  ["right", "Allinea a destra", [[1, 14], [7, 8], [3, 12], [9, 6]]], ["justify", "Giustificato: pari da tutte e due le parti", [[1, 14], [1, 14], [1, 14], [1, 14]]],
];

let trattenuta: { da: number; a: number } | null = null;

/** Le parole selezionate mentre si scrive, se ce ne sono. */
function selezione(): { da: number; a: number } | null {
  if (!scrittura) return trattenuta;
  const s = leggiSelezione(nodo(scrittura));
  return s && s.a > s.da ? s : null;
}

function formato(): HTMLElement {
  const div = document.createElement("div");
  div.className = "formato";
  for (const [quale, lettera, titolo, stile] of FORMATI) {
    const b = bottone(lettera, () => formatta(quale));
    b.name = quale;
    b.title = titolo;
    b.setAttribute("aria-label", titolo);
    b.style.cssText = stile;
    b.addEventListener("mousedown", (ev) => ev.preventDefault()); // non toglie il cursore dal testo
    div.append(b);
  }
  const gruppo = document.createElement("div");
  gruppo.className = "allinea";
  gruppo.role = "group";
  gruppo.setAttribute("aria-label", "Allineamento");
  for (const [come, titolo, righe] of RIGHETTE) {
    const b = bottone("", () => {
      const e = elementoScelto();
      if (e?.tipo !== "testo" || e.allineamento === come) return;
      e.allineamento = come;
      if (scrittura) mostra(); else registra();
    });
    b.name = `allinea-${come}`;
    b.title = titolo;
    b.setAttribute("aria-label", titolo);
    b.innerHTML = `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="${righe.map(([x, l], i) => `M${x} ${2.5 + i * 3.5}h${l}`).join("")}" stroke="currentColor" stroke-width="1.6"/></svg>`;
    b.addEventListener("mousedown", (ev) => ev.preventDefault());
    gruppo.append(b);
  }
  div.append(gruppo);
  return div;
}

function haFormato(e: Testo, quale: Formato, s: { da: number; a: number } | null): boolean {
  const intero = quale === "grassetto" ? e.peso >= 700 : e[quale];
  return intero || (s !== null && quale !== "maiuscolo" && tuttiHanno(e.tratti, s.da, s.a, quale));
}

function mostraFormato(): void {
  const e = elementoScelto();
  if (e?.tipo !== "testo") return;
  const s = selezione();
  modulo.querySelector("button[name=link]")!.textContent = s ? "Link sulle parole…" : "Link…";
  for (const [quale] of FORMATI)
    modulo.querySelector(`button[name=${quale}]`)?.setAttribute("aria-pressed", String(haFormato(e, quale, s)));
  for (const [come] of RIGHETTE) modulo.querySelector(`button[name=allinea-${come}]`)?.setAttribute("aria-pressed", String(e.allineamento === come));
  const c = modulo.elements.namedItem("colore") as HTMLElement | null;
  if (c) c.previousElementSibling!.textContent = s ? "Colore parole" : "Colore";
}

/** Con delle parole selezionate cambia solo quelle, altrimenti tutto il testo. */
function formatta(quale: Formato): void {
  const e = elementoScelto();
  if (e?.tipo !== "testo") return;
  const s = selezione();
  if (s && quale !== "maiuscolo") {
    e.tratti = applica(e.tratti, s.da, s.a, quale, tuttiHanno(e.tratti, s.da, s.a, quale) ? undefined : true);
    if (scrittura) {
      nodo(scrittura).innerHTML = htmlTratti(e, null);
      mettiSelezione(nodo(scrittura), s.da, s.a);
    }
  } else if (quale === "grassetto") e.peso = pesoVicino(pesiDi(sito, e.carattere), e.peso >= 700 ? 400 : 700);
  else e[quale] = !e[quale];
  if (scrittura) mostra(); else registra();
}

function tastiFormato(k: KeyboardEvent): boolean {
  if (scrittura && k.key.toLowerCase() === "k" && (k.metaKey || k.ctrlKey)) { k.preventDefault(); void cambiaLink(); return true; }
  const quale = ({ b: "grassetto", i: "corsivo", u: "sottolineato" } as const)[k.key.toLowerCase()];
  if (!quale || !(k.metaKey || k.ctrlKey) || k.altKey || k.shiftKey || elementoScelto()?.tipo !== "testo") return false;
  k.preventDefault();
  formatta(quale);
  return true;
}

/** Il prossimo clic sulla pagina non sceglie: dice a "Al clic" quale elemento si intende. */
let indicando: ((id: string) => void) | null = null;
function indica(fatto: ((id: string) => void) | null): void {
  indicando = fatto;
  sopra.classList.toggle("indica", fatto !== null);
  if (fatto) avvisa("Clicca l'elemento sulla pagina. Esc per rinunciare.");
}
const pannelloClic = (e: Elemento) => alClic(e, {
  sito, pagina, elementi: elementi(), cambiato: registra, indica, documenti: documenti(), caricaFile: caricaDocumento,
  ridisegna: () => { moduloPer = ""; mostraProprieta(); },
});

/** I pulsanti per cambiare il contenuto di un elemento. */
function contenuto(e: Elemento): [string, () => void][] {
  const cambia = (f: (vivo: Elemento, file: string) => void) => async () => {
    const [scelto] = await prendiFile(TIPI_IMMAGINE), file = scelto && (await caricaImmagine(scelto)), vivo = trova(e.id);
    if (file && vivo) { f(vivo, file); registra(); }
  };
  switch (e.tipo) {
    case "immagine": return [["Cambia immagine…", cambia((v, file) => Object.assign(v, { file }))]];
    case "riservata": return [["Utente, password e spazio…", () => void attivaRiservata()]];
    case "modulo": return [[`Campi (${e.campi.length})…`, cambiaCampi]];
    case "social": return [["Profili…", cambiaSocial]];
    case "tabella": return [[`Righe e colonne (${e.righe.length} × ${e.colonne.length})…`, cambiaTabella]];
    case "galleria": return [[`Foto (${e.foto.length})…`, cambiaFoto]];
    case "confronto": return [["Cambia la prima…", cambia((v, file) => Object.assign(v, { file }))], ["Cambia la seconda…", cambia((v, file2) => Object.assign(v, { file2 }))]];
    case "media": return [["Cambia video o audio…", async () => {
      const nuovo = await scegliMedia(e.esterno), vivo = trova(e.id);
      if (nuovo && vivo) { Object.assign(vivo, nuovo); registra(); }
    }]];
    case "raccolta": return [[`${paroleDi(raccoltaDi(sito, e)).Voci}…`, () => raccolte.apri(e.raccolta)]];
    default: return [];
  }
}

/** Dove porta l'elemento, e se compare in tutte le pagine. */
function legami(e: Elemento): HTMLElement {
  const div = document.createElement("div");
  div.className = "azioni";
  for (const [testo, f] of contenuto(e)) div.append(bottone(testo, f));
  const link = bottone("Link sulle parole…", () => void cambiaLink(), "taglia");
  link.name = "link";
  link.title = "Seleziona le parole nel campo Testo o sulla pagina, poi scegli dove portano";
  link.addEventListener("mousedown", (ev) => ev.preventDefault()); // non perde le parole selezionate
  if (e.tipo === "testo") div.append(link);
  const meta = paginaDelLink(sito, e.link);
  if (meta && meta !== pagina) div.append(bottone(`Vai a ${meta.nome}`, () => vaiAllaPagina(meta.id), "taglia"));
  const tutte = bottone("In tutte le pagine", ovunque);
  tutte.setAttribute("aria-pressed", String(sito.comuni.includes(e)));
  const fermo = bottone("Fermo mentre scorri", () => { if (e.fermo) delete e.fermo; else e.fermo = true; registra(); });
  fermo.setAttribute("aria-pressed", String(e.fermo === true));
  fermo.title = "Resta visibile alla stessa altezza mentre la pagina scorre";
  const davanti = bottone("Davanti a tutto", () => { if (e.davanti) delete e.davanti; else e.davanti = true; registra(); });
  davanti.setAttribute("aria-pressed", String(e.davanti === true));
  tutte.hidden = pagina.finestra === true;
  div.append(tutte, davanti, fermo);
  if (e.bloccato) div.append(bottone("Sblocca", () => { delete e.bloccato; registra(); }));
  return div;
}

/** Lo sfondo della fascia scelta o, se non c'è, quello della pagina. */
function scegliSfondo(): void {
  concludi();
  const e = elementoScelto(), idPagina = pagina.id, idFascia = e && eFascia(e) ? e.id : null;
  // "Annulla" e Claude rifanno gli oggetti: ogni volta si cerca quello vivo.
  const viva = () => sito.pagine.find((p) => p.id === idPagina), fascia = () => { const f = idFascia && trova(idFascia); return f && eFascia(f) ? f : null; };
  const f = fascia(), prima = JSON.stringify(sito);
  const togli = (o: Fondo) => { delete o.riempimento; delete o.colore2; delete o.direzione; delete o.immagine; };
  const metti = ({ colore, ...fondo }: Aspetto) => {
    const p = viva(), x = fascia();
    if (x) { togli(x); delete x.vuoto; Object.assign(x, { colore }, fondo); }
    else if (p && !idFascia) { p.sfondo = colore; if (Object.keys(fondo).length) p.fondo = fondo; else delete p.fondo; }
    mostra();
  };
  apriSfondo({
    titolo: f ? `Sfondo della fascia${f.nome ? ` "${f.nome}"` : ""}` : `Sfondo di "${pagina.nome}"`, pagina: !f, piuPagine: !f && sito.pagine.filter((p) => !p.finestra).length > 1 && !pagina.finestra,
    ora: f ? { colore: f.colore, riempimento: f.riempimento, colore2: f.colore2, direzione: f.direzione, immagine: f.immagine } : { colore: pagina.sfondo, ...pagina.fondo },
    immagini: () => immagini,
    carica: async () => {
      const [scelto] = await prendiFile(TIPI_IMMAGINE), file = scelto && (await caricaImmagine(scelto));
      return file ? { file, piccola: (await misuraImmagine(immagini[file])).naturalWidth <= 512 } : null;
    },
    prova: metti,
    fine: (come) => {
      if (come === "annulla") { sito = JSON.parse(storia[punto].dati) as Sito; pagina = viva() ?? sito.pagine[0]; mostra(); return; } // la prova non è nella storia: si torna all'ultimo punto scritto
      const p = viva();
      if (come === "tutte" && p) for (const q of sito.pagine) if (!q.finestra) { q.sfondo = p.sfondo; if (p.fondo) q.fondo = structuredClone(p.fondo); else delete q.fondo; }
      if (JSON.stringify(sito) === prima) return;
      registra();
      if (come === "tutte") avvisa("Ora lo sfondo è uguale in tutte le pagine. Le fasce restano come sono.");
    },
  });
}
$("apri-sfondo").addEventListener("click", scegliSfondo);

function azioniPagina(): HTMLElement {
  const div = document.createElement("div"), i = sito.pagine.indexOf(pagina);
  div.className = "azioni";
  const prima = bottone("Sposta prima", () => spostaPagina(-1)), dopo = bottone("Sposta dopo", () => spostaPagina(1));
  const via = bottone("Elimina pagina", () => eliminaPagina());
  prima.disabled = i === 0;
  dopo.disabled = i === sito.pagine.length - 1;
  via.disabled = sito.pagine.length < 2;
  const quale = pagina, condividi = bottone(pagina.condivisione ? "Togli l'immagine per le condivisioni" : "Immagine per le condivisioni…", async () => {
    if (quale.condivisione) delete quale.condivisione;
    else {
      const [f] = await prendiFile("image/png,image/jpeg,image/webp"), file = f && (await caricaImmagine(f));
      const viva = sito.pagine.find((p) => p.id === quale.id);
      if (!file || !viva) return;
      viva.condivisione = file;
    }
    registra();
  });
  condividi.title = "Quella che si vede quando qualcuno manda il link in una chat o su un social";
  div.append(prima, dopo, bottone("Duplica pagina", () => nuovaPagina(true)), via, condividi, bottone("Impostazioni del sito…", () => finestre.impostazioni()));
  return div;
}

function azioni(): HTMLElement {
  const div = document.createElement("div");
  div.className = "azioni";
  for (const [testo, f] of [["Porta avanti", () => livello(1)], ["Porta dietro", () => livello(-1)], ["Duplica", duplica], ["Elimina", elimina]] as const) {
    div.append(bottone(testo, f));
  }
  return div;
}
modulo.addEventListener("submit", (e) => e.preventDefault());

// ---------- Codice ----------

$("vedi-livelli").addEventListener("click", () => { vista = "livelli"; mostraCodice(); });
$("vedi-html").addEventListener("click", () => { vista = "html"; mostraCodice(); mostraRigaScelta(); });
$("vedi-css").addEventListener("click", () => { vista = "css"; mostraCodice(); mostraRigaScelta(); });
$("copia").addEventListener("click", () =>
  navigator.clipboard.writeText(riquadro.testo()));
$("allarga").addEventListener("click", () => $("allarga").setAttribute("aria-pressed", String(document.body.classList.toggle("largo"))));

// ---------- Comandi ----------

/** Chiude ciò che si sta scrivendo, così la modifica entra nella storia. */
function concludi(): void {
  (document.activeElement as HTMLElement | null)?.blur();
  if (daApplicare) applicaCodice();
  fineScrittura();
  registra();
}

const progetto = (): Progetto => ({ sito, immagini, font, media, aperta: pagina.id });

/** Risponde true se il progetto è stato salvato davvero. */
async function salva(conNome: boolean): Promise<boolean> {
  concludi();
  const scritto = JSON.stringify(sito);
  const n = await window.ponte.salva(progetto(), conNome);
  if (n === null) return false;
  nome = n;
  salvato = scritto;
  mostra();
  void mostraRecenti();
  return true;
}

/** Prima di lasciare il progetto: se ci sono modifiche chiede se salvarle. */
async function puoiLasciare(): Promise<boolean> {
  concludi();
  if (!daSalvare()) return true;
  const scelta = await window.ponte.chiediModifiche(nome);
  return scelta === "salva" ? salva(false) : scelta === "perdi";
}

/** Chiede da dove partire: "" è la pagina vuota, null se la persona ci ripensa. */
async function scegliModello(): Promise<string | null> {
  const dialogo = $<HTMLDialogElement>("modelli"), griglia = $("elenco-modelli");
  if (griglia.childElementCount === 1) griglia.append(...(await window.ponte.modelli()).map((m) => {
    const b = document.createElement("button"), foto = document.createElement("img"), nomeModello = document.createElement("strong"), detto = document.createElement("span");
    b.value = m.id; foto.src = m.anteprima; foto.alt = ""; nomeModello.textContent = m.nome; detto.textContent = m.descrizione;
    b.append(foto, nomeModello, detto);
    return b;
  }));
  dialogo.returnValue = "";
  dialogo.showModal();
  griglia.querySelector("button")!.focus();
  return new Promise((fatto) => {
    let scelto: string | null = null;
    griglia.onclick = (ev) => { const b = (ev.target as HTMLElement).closest("button"); if (b) { scelto = b.value; dialogo.close(); } };
    dialogo.addEventListener("close", () => fatto(scelto), { once: true });
  });
}

async function mostraRecenti(): Promise<void> {
  const elenco = await window.ponte.recenti();
  $("recenti").hidden = elenco.length === 0;
  $("recenti").querySelector("ul")!.replaceChildren(...elenco.map((r) => {
    const voce = document.createElement("li"), b = document.createElement("button"), dove = document.createElement("small");
    dove.textContent = r.in;
    b.append(r.nome, dove);
    b.addEventListener("click", () => esegui("apri", r.dove));
    voce.append(b);
    return voce;
  }));
}

const COMANDI: Record<string, (dato?: string) => unknown> = {
  salva: () => salva(false),
  salvaCome: () => salva(true),
  anteprima: () => { concludi(); return window.ponte.anteprima(progetto()); },
  annulla: () => { concludi(); vaiA(punto - 1); },
  ripeti: () => { concludi(); vaiA(punto + 1); },
  duplica: () => { concludi(); duplica(); },
  elimina: () => { concludi(); elimina(); },
  raggruppa: () => { concludi(); raggruppa(); },
  separa: () => { concludi(); separa(); },
  nuovaPagina: () => nuovaPagina(false),
  nuovaFinestra: () => {
    nuovaPagina(false);
    let n = 1;
    while (sito.pagine.some((p) => p.nome === `Finestra ${n}`)) n++;
    Object.assign(pagina, { nome: `Finestra ${n}`, titolo: `Finestra ${n}`, larghezza: 520, altezza: 360, sfondo: "#ffffff", finestra: true });
    delete pagina.fondo;
    storia.splice(punto, 1); // la pagina e le sue misure sono un'operazione sola
    punto--;
    registra();
    (modulo.elements.namedItem("nome") as HTMLInputElement).select();
    avvisa("Disegna qui la finestra, poi da un pulsante di un'altra pagina fai un link a questa.");
  },
  duplicaPagina: () => nuovaPagina(true),
  mettiHome,
  mettiMenu,
  collega: () => cambiaLink(),
  copiaAspetto: () => { aspetto = structuredClone(elementoScelto() ?? null); if (aspetto) avvisa("Aspetto copiato: scegli un altro elemento e incollalo."); },
  incollaAspetto: () => { concludi(); incollaAspetto(); },
  zoomPiu: () => cambiaZoom(zoom * 1.25),
  zoomMeno: () => cambiaZoom(zoom / 1.25),
  zoomReale: () => cambiaZoom(1),
  zoomAdatta,
  ...Object.fromEntries((["nero", "miniature", "righelli", "griglia", "colonne", "guide", "aggancia"] as const).map((k) => [k, () => { aiuti[k] = !aiuti[k]; cambiaAiuti(); }])),
  misureGriglia: apriMisure,
  togliGuide: () => { concludi(); delete pagina.guide; registra(); },
  finePagina: () => { concludi(); finePagina(); },
  tutto: () => {
    if (scrittura) cornice.contentWindow!.getSelection()!.selectAllChildren(nodo(scrittura));
    else if (inCampo(document.activeElement)) document.execCommand("selectAll");
    else { imposta(elementi().filter((e) => !e.bloccato).map((e) => e.id)); mostra(); }
  },
  nuovo: async () => {
    const modello = await scegliModello();
    if (modello === null || !(await puoiLasciare())) return;
    const r = await window.ponte.nuovo(modello);
    if ("errore" in r) { avvisa(r.errore); return; }
    ricomincia(r.ok ?? progettoVuoto(), "Senza nome");
    if (r.ok) cambiaZoom(Math.min(1, (tavolo.clientWidth - 56) / pagina.larghezza)), tavolo.scrollTo(0, 0); // un sito già fatto si vuole vedere intero
  },
  apri: async (recente) => {
    if (!(await puoiLasciare())) return;
    const p = await window.ponte.apri(recente);
    if (p) ricomincia(p, p.nome);
    else await mostraRecenti(); // un recente sparito esce dall'elenco
  },
  chiudi: async () => { if (await puoiLasciare()) window.ponte.chiudi(); },
  aggiornaRecenti: mostraRecenti,
};

/** Un comando alla volta: mentre una finestra di dialogo è aperta, gli altri aspettano fuori. */
let occupato = false;
async function esegui(comando: string, dato?: string): Promise<void> {
  if (riquadro.attivo() && (comando === "annulla" || comando === "ripeti" || comando === "tutto")) { riquadro.comando(comando); return; }
  if (occupato) return;
  occupato = true;
  try { await COMANDI[comando]?.(dato); } finally { occupato = false; }
}
window.ponte.comando((n, dato) => void esegui(n, dato));
for (const id of ["nuovo", "apri", "salva", "salvaCome", "annulla", "ripeti", "anteprima"]) $(id).addEventListener("click", () => esegui(id));
for (const b of document.querySelectorAll<HTMLElement>("[data-comando]")) b.addEventListener("click", () => esegui(b.dataset.comando!));
preparaMenu((voci) => {
  const chi = scelti(), si: Record<string, boolean> = { 1: chi.length > 0, 2: chi.length > 1, gruppo: chi.some((e) => e.gruppo), link: chi.length === 1 && CON_LINK.has(chi[0].tipo), aspetto: aspetto !== null && chi.length > 0, guide: pagina.guide !== undefined, elementi: elementi().length > 0 };
  for (const b of voci) {
    if (b.dataset.servono) b.disabled = !si[b.dataset.servono];
    if (b.dataset.aiuto) b.setAttribute("aria-checked", String(aiuti[b.dataset.aiuto as "griglia"]));
  }
});

window.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && indicando) { indica(null); return; }
  if (menuAperto() || (ev.target as HTMLElement).closest("input, textarea, select, .cm-editor") || document.querySelector("dialog[open]")) return;
  const e = elementoScelto();
  if (tastiFormato(ev)) return;
  if (e && ev.key.toLowerCase() === "k" && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); void cambiaLink(); return; }
  if (!e || ev.metaKey || ev.ctrlKey) return;
  const passo = ev.shiftKey ? 10 : 1;
  const mosse: Record<string, [number, number]> = {
    ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo],
  };
  if (mosse[ev.key]) {
    ev.preventDefault();
    if (eFascia(e) && insieme.length === 1) { // una fascia cambia posto con la vicina
      if (mosse[ev.key][1] && !e.bloccato) spostaFascia(e, mosse[ev.key][1] > 0 ? 1 : -1);
      return;
    }
    for (const m of mobili().filter((x) => !eFascia(x))) { m.x += mosse[ev.key][0]; m.y += mosse[ev.key][1]; }
    registra();
  } else if (ev.key === "Delete" || ev.key === "Backspace") {
    ev.preventDefault();
    elimina();
  } else if (ev.key === "Escape") scegli(null);
});

// ---------- Finestre di Caratteri e Claude ----------

preparaCaratteri({
  famiglie: () => sito.font.map((f) => ({ famiglia: f, usi: tuttiGliElementi(sito).filter((e) => "carattere" in e && e.carattere === f.nome).length })),
  dati: (file) => font[file],
  aggiungi: aggiungiFont,
  importa: importaFont,
  avvisa,
  togli: (n) => { sito.font = sito.font.filter((f) => f.nome !== n); registra(); },
  usa: (id, n) => {
    const e = trova(id);
    if (e && "carattere" in e) { cambiaCarattere(e, n); registra(); }
  },
});
$("apri-caratteri").addEventListener("click", () => { concludi(); apriCaratteri(["testo", "pulsante", "tabella"].includes(elementoScelto()?.tipo ?? "") ? scelto : null); });
preparaClaude();
const stili = preparaStili({ sito: () => sito, mostra, registra, concludi, avvisa, pila: (n) => pilaFont(sito, n), pesi: NOMI_PESI });
$("apri-stili").addEventListener("click", () => {
  // I nomi degli stili si leggono con il loro carattere.
  $("stili-facce").textContent = sito.font.flatMap((f) => f.facce.map((x) => `@font-face { ${regoleFaccia(f, x, font[x.file]).join(" ")} }`)).join("\n");
  stili.apri();
});
preparaPubblica({ avvisa, salva: async () => (concludi(), !daSalvare() && nome !== "Senza nome" ? true : salva(false)), progetto });

/** Versione più leggera di un'immagine: al massimo 2000 px di larghezza, in WebP. */
async function alleggerisci(file: string): Promise<number> {
  const img = await misuraImmagine(immagini[file]), tela = document.createElement("canvas"), r = Math.min(1, 2000 / img.naturalWidth);
  tela.width = Math.round(img.naturalWidth * r);
  tela.height = Math.round(img.naturalHeight * r);
  tela.getContext("2d")!.drawImage(img, 0, 0, tela.width, tela.height);
  const dati = tela.toDataURL("image/webp", 0.85), risparmio = Math.round((immagini[file].length - dati.length) * 0.75);
  if (risparmio < immagini[file].length * 0.075) return 0;
  const nuovo = nomeLibero(`${file.split(".")[0]}.webp`, dati, immagini);
  immagini[nuovo] = dati;
  const cambia = <T extends object>(o: T, k: keyof T) => { if (o[k] === file) o[k] = nuovo as T[keyof T]; };
  for (const e of tuttiGliElementi(sito)) {
    if (e.tipo === "immagine" || e.tipo === "confronto") cambia(e, "file");
    if (e.tipo === "confronto") cambia(e, "file2");
    if (e.tipo === "galleria") for (const f of e.foto) cambia(f, "file");
    if (e.tipo === "fascia" && e.immagine) cambia(e.immagine, "file");
  }
  for (const r of sito.raccolte ?? []) for (const v of r.voci) for (const x of Object.values(v.valori)) for (const f of fotoDi(x)) if ("file" in f) cambia(f, "file");
  for (const p of sito.pagine) { cambia(p, "condivisione"); if (p.fondo?.immagine) cambia(p.fondo.immagine, "file"); }
  return risparmio;
}
async function preparaIcona(file: string): Promise<{ file: string; piccola: boolean }> {
  const img = await misuraImmagine(immagini[file]), tela = document.createElement("canvas"), lato = 512;
  const l = img.naturalWidth || lato, h = img.naturalHeight || lato, r = lato / Math.max(l, h);
  tela.width = tela.height = lato;
  tela.getContext("2d")!.drawImage(img, (lato - l * r) / 2, (lato - h * r) / 2, l * r, h * r);
  const dati = tela.toDataURL("image/png"), nuovo = nomeLibero("favicon.png", dati, immagini);
  immagini[nuovo] = dati;
  return { file: nuovo, piccola: !file.endsWith(".svg") && Math.max(l, h) < 192 };
}
const finestre = preparaFinestre({
  progetto, preparaIcona, avvisa, registra, caricaImmagine, alleggerisci,
  vai: (p, id) => { vaiAllaPagina(p); scegli(id ?? null); if (id) sopra.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: "center" }); },
});

$("apri-riservata").addEventListener("click", () => { concludi(); void chiediRiservata(() => sito, registra); });
$("apri-sito").addEventListener("click", () => { concludi(); finestre.impostazioni(); });

const SOLO_LETTURA = ["controlla_sito", "progetto", "leggi_pagina", "leggi_codice"];
const pausa = (ms: number) => new Promise((si) => setTimeout(si, ms));
window.ponte.strumento(async (quale, argomenti) => {
  const doc = cornice.contentDocument!;
  if (!SOLO_LETTURA.includes(quale)) {
    // Non si cambia la pagina sotto le mani di chi la sta usando.
    const occupata = () => trascina || scrittura !== null || occupato || (aMano !== null && riquadro.attivo());
    for (let i = 0; i < 40 && occupata(); i++) await pausa(200);
    if (occupata()) throw new Error("La persona sta usando l'editor in questo momento: riprova tra poco.");
    registra();
  }
  await doc.fonts.ready;
  const esito = await eseguiStrumento({
    progetto,
    nome: () => nome,
    scelto: () => scelto,
    daSalvare,
    vaiAllaPagina,
    eliminaPagina,
    cambia: async (s, p) => {
      sito = s;
      pagina = s.pagine.find((x) => x.id === p)!;
      registra();
      void doc.body.offsetHeight; // fa partire il caricamento dei font
      await doc.fonts.ready;
      mostraPrese();
    },
    misura: (id) => altezza(trova(id)!),
    annulla: () => { const prima = punto; vaiA(punto - 1); return punto !== prima; },
    aggiungiFont,
    mettiImmagine,
    mettiMedia,
    preparaIcona,
    salvato: (n) => { nome = n; salvato = JSON.stringify(sito); mostra(); void mostraRecenti(); },
    ricomincia,
  }, quale, argomenti as Record<string, unknown>);
  if (!SOLO_LETTURA.includes(quale)) avvisa(quale === "salva_progetto" ? "Claude ha salvato il progetto" : "Claude ha modificato il progetto");
  return esito;
});

cornice.addEventListener("load", () => {
  const doc = cornice.contentDocument!;
  doc.fonts.addEventListener("loadingdone", () => { rimisura(); mostraPrese(); }); // con il font giusto cambiano le altezze
  doc.addEventListener("selectionchange", mostraFormato);
  mostra();
  void mostraRecenti();
}, { once: true });
cornice.srcdoc = "<!DOCTYPE html><html lang=\"it\"><head><style id=\"font\"></style><style id=\"stile\"></style></head><body><main></main></body></html>";
