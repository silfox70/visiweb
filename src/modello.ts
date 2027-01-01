// SPDX-License-Identifier: GPL-3.0-only
// Il cuore del programma: com'è fatta una pagina e come diventa HTML e CSS.
// Qui non c'è nulla di grafico, così si può provare e cambiare da solo.
import { regoleComuni } from "./dotazione.js";
import type { Parte } from "./dotazione.js";
import { cartellaRiservata, cartellaSulServer, piatto, SERVIZIO } from "./riservata.js";
import { DATI, detto, fileVoci, foto as fotoDi, gruppiDi, nomeVoce, pagineConNome, raccoltaDi, SENZA_FOTO, schedaDi, sembraBlog, sistemaRaccolte, TIPI_DATO, MASSIMO_DATI, MASSIMO_VOCI, voceDi } from "./raccolte.js";
import { CONTATORE } from "./contatore.js";
import { NOMI_RETI, RETI } from "./icone-social.js";
import { FORME, indirizzoSocial, segno, sopraMarca } from "./social.js";
import type { Profilo } from "./social.js";
import type { CampoRaccolta, Raccolta, Valore, Voce } from "./raccolte.js";
import { blocchi, dichiarazioni, inRighe } from "./leggicss.js";

/** `link` è "pagina:p2" per una pagina del sito, "pagina:p2-v3" per una voce di una raccolta, "voce:prima" e "voce:dopo" dentro a una scheda, "pagina:home" per quella di ingresso, qualunque sia, oppure un indirizzo https:, mailto: o tel:. */
export interface Base {
  id: string; x: number; y: number; larghezza: number; link?: string;
  css?: string; // dichiarazioni scritte a mano: vincono su quelle generate
  azione?: Azione; // al posto di `link`
  nuovaScheda?: true; // per i link ad altri siti
  nascosto?: true; // finché un'azione "mostra" non lo fa comparire
  attr?: Record<string, string>; // altri attributi HTML, class compresa
  gruppo?: string; // chi ha lo stesso gruppo si sceglie insieme
  bloccato?: true; // sulla pagina non si sceglie, solo dai livelli
  davanti?: true; // sopra a tutto il resto, anche se sta in tutte le pagine
  fermo?: true; // resta dov'è mentre la pagina scorre
  rotazione?: number; // gradi
  opacita?: number; // da 0 a 100
  ombra?: Ombra;
  entrata?: Entrata; // come arriva quando diventa visibile
  entrataDurata?: number; // secondi
  entrataRitardo?: number;
  sopra?: Sopra; // cosa fa quando ci passa il mouse
  parallasse?: number; // quanto resta indietro mentre si scorre: 0 niente, 100 fermo; sotto zero corre avanti
  usa?: Record<string, string>; // quali proprietà seguono un colore del sito: { colore: "c1" }
  campo?: string; // in una scheda: il campo della voce che mostra
  soloSe?: string; // in una scheda: c'è solo se la voce ha quel campo
  alta?: number; // quanto era alto quando la pagina è stata disegnata: se sul sito è diverso, ciò che sta sotto si sposta
  manca?: true; // solo nel sito generato: la voce non ha quel campo
}
/** Un colore condiviso: chi lo usa cambia con lui. */
export interface ColoreSito { id: string; nome: string; valore: string }
export interface StileTesto { id: string; nome: string; carattere: string; corpo: number; peso: number; corsivo: boolean; maiuscolo: boolean; interlinea: number; spaziatura: number; colore: string; usa?: Record<string, string> }
export const OMBRE = ["leggera", "media", "grande", "netta", "bagliore"] as const;
export const ENTRATE = ["dissolvenza", "dal-basso", "dall-alto", "da-sinistra", "da-destra", "zoom", "sfocatura", "capovolta", "acceso"] as const;
export const SOPRA = ["alza", "ingrandisci", "illumina", "inclina"] as const;
export const FILTRI = ["grigio", "seppia", "contrasto", "vivace", "sfocata", "fosfori", "ambra"] as const;
export const RIEMPIMENTI = ["lineare", "radiale", "righe", "griglia", "punti"] as const;
export const DISPOSIZIONI = ["griglia", "muratura", "scorrimento"] as const;
type Ombra = (typeof OMBRE)[number];
type Entrata = (typeof ENTRATE)[number];
type Sopra = (typeof SOPRA)[number];

/** Un pezzo di testo con lo stesso aspetto: serve per il grassetto su una sola parola. */
export interface Tratto { testo: string; grassetto?: true; corsivo?: true; sottolineato?: true; colore?: string; link?: string }

export interface Testo extends Base {
  tipo: "testo";
  tratti: Tratto[];
  ruolo: "h1" | "h2" | "p";
  carattere: string; // uno di CARATTERI, oppure una famiglia in sito.font
  corpo: number;
  peso: number; // da 100 (sottilissimo) a 900 (nerissimo)
  corsivo: boolean;
  sottolineato: boolean;
  maiuscolo: boolean;
  interlinea: number;
  spaziatura: number;
  allineamento: "left" | "center" | "right" | "justify";
  colore: string;
  stile?: string; // uno di sito.stili
}
export interface Immagine extends Base {
  tipo: "immagine";
  altezza: number;
  file: string;
  descrizione: string;
  angoli?: number;
  filtro?: (typeof FILTRI)[number];
  ingrandisci?: true; // un clic la mostra a tutto schermo
}
export interface Riquadro extends Base {
  tipo: "riquadro";
  altezza: number;
  colore: string;
  vuoto?: true; // trasparente al posto di `colore`
  riempimento?: (typeof RIEMPIMENTI)[number]; // sfumatura o trama, da `colore` a `colore2`
  colore2?: string;
  direzione?: number; // gradi, per la sfumatura lineare
  bordo: number;
  coloreBordo: string;
  angoli: number;
}
export interface Pulsante extends Base {
  tipo: "pulsante";
  altezza: number;
  testo: string;
  carattere: string;
  corpo: number;
  peso: number;
  colore: string; // del testo
  sfondo: string;
  sfondoSopra: string; // quando ci passa il mouse
  bordo: number;
  coloreBordo: string;
  angoli: number;
}
export interface Foto { file: string; didascalia: string }
export interface Galleria extends Base {
  tipo: "galleria";
  altezza: number; // la muratura la ignora: dipende dalle foto
  foto: Foto[];
  disposizione: (typeof DISPOSIZIONI)[number];
  colonne: number;
  spazio: number;
  angoli: number;
  didascalie: boolean;
  ingrandisci: boolean;
  secondi: number; // lo scorrimento va avanti da solo; 0 = no
  filtro?: (typeof FILTRI)[number];
}
/** Due immagini sovrapposte, con una linea da trascinare. */
export interface Confronto extends Base {
  tipo: "confronto";
  altezza: number;
  file: string;
  file2: string;
  descrizione: string;
  descrizione2: string;
  angoli: number;
}
/** Un video o un audio: un file del sito, oppure un indirizzo di YouTube o Vimeo. */
export interface Media extends Base {
  tipo: "media";
  altezza: number;
  file: string; // vuoto se si usa `esterno`
  esterno: string;
  descrizione: string;
  comandi: boolean;
  automatico: boolean; // parte da solo, senza audio
  ripeti: boolean;
  angoli: number;
}
export interface Codice extends Base { tipo: "codice"; altezza: number; html: string }
/** I link a tutte le pagine del sito: si aggiorna da solo quando le pagine cambiano. */
export interface MenuPagine extends Base {
  tipo: "menu";
  altezza: number;
  carattere: string;
  corpo: number;
  peso: number;
  colore: string;
  coloreQui: string; // della pagina che si sta guardando, e col mouse sopra
  spazio: number;
  verticale: boolean;
}
export const ASPETTI_CONTATORE = ["cifre", "testo"] as const;
/** Quante visite ha avuto il sito. Le conta il server (vedi contatore.ts): nell'editor si vede il numero di partenza. */
export interface Contatore extends Base {
  tipo: "contatore";
  etichetta: string; // davanti al numero, anche vuota
  aspetto: (typeof ASPETTI_CONTATORE)[number]; // ogni cifra nella sua casella, come nei siti di una volta, o un numero nel testo
  minimo: number; // quante cifre almeno: gli zeri davanti
  partenza: number;
  allineamento: "left" | "center" | "right";
  carattere: string;
  corpo: number;
  peso: number;
  colore: string;
  coloreCifre: string; // questi tre solo per le caselle
  sfondo: string;
  angoli: number;
}
/** Le icone dei social, ognuna con il suo link. */
export interface Social extends Base {
  tipo: "social";
  profili: Profilo[];
  forma: (typeof FORME)[number]; // solo il segno, o dentro a un tondo o a un quadro
  marca: boolean; // i colori di ogni social al posto dei tre qui sotto
  misura: number; // di ogni icona, con la sua forma
  spazio: number;
  verticale: boolean;
  allineamento: "left" | "center" | "right";
  colore: string;
  sfondo: string; // della forma
  coloreSopra: string; // col mouse: del segno, o della forma se c'è
}
export const AZIONI = ["vai", "mostra", "suona"] as const;
/** Che cosa fa un clic, se non apre un link: `chi` è l'id di un elemento della stessa pagina, o "cima" per "vai". */
export interface Azione { fa: (typeof AZIONI)[number]; chi: string }
export const TIPI_CAMPO = ["riga", "email", "telefono", "lungo", "scelta", "spunta"] as const;
export interface CampoModulo { nome: string; tipo: (typeof TIPI_CAMPO)[number]; obbligatorio: boolean; opzioni?: string[] }
/** Un modulo di contatto. L'altezza dipende dai campi. */
export interface Modulo extends Base {
  tipo: "modulo";
  campi: CampoModulo[];
  invia: string; // sul pulsante
  grazie: string; // dopo l'invio
  invio: "php" | "servizio"; // un'email spedita dal proprio server, oppure un servizio esterno
  destinatario: string; // email, resta nel file .php e chi visita non la vede
  mittente: string; // la casella da cui partono, se il server ne vuole una che esiste; anche questa resta nel file .php
  servizio: string; // https://...
  carattere: string;
  corpo: number;
  peso: number;
  colore: string;
  sfondo: string; // del pulsante
  angoli: number;
}
/** Il riquadro da cui si entra nell'area riservata, si caricano e si scaricano i file. Funziona se il servizio è acceso. */
export interface AreaRiservata extends Base {
  tipo: "riservata";
  altezza: number;
  titolo: string;
  carattere: string;
  corpo: number;
  peso: number;
  colore: string;
  sfondo: string; // dei pulsanti
  angoli: number;
}
/** Il servizio: uno per tutto il sito. Della password c'è solo l'impronta. */
export interface Riservata { attiva: boolean; utente: string; sale: string; giri: number; impronta: string; segreto: string; spazio: number; cartella?: string } // spazio in MB; cartella: una che c'è già sul server, da sfogliare
/** Una striscia che nel sito arriva ai bordi dello schermo. Sta sotto a tutto e porta con sé ciò che ha sopra (vedi fasce.ts). */
export const MODI_SFONDO = ["copri", "larga", "ripeti"] as const;
/** Un'immagine come sfondo: copre tutto, è larga quanto lo schermo e sta in cima, oppure si ripete. */
export interface FotoSfondo { file: string; modo: (typeof MODI_SFONDO)[number]; ferma?: true; velo?: number; parallasse?: number } // velo: quanto colore ci sta sopra, da 0 a 95
export interface Fondo { riempimento?: (typeof RIEMPIMENTI)[number]; colore2?: string; direzione?: number; immagine?: FotoSfondo }
export interface Fascia extends Base {
  tipo: "fascia";
  altezza: number;
  nome?: string; // per ritrovarla nei livelli e nei link
  colore: string;
  immagine?: FotoSfondo; // vince su sfumatura e trama
  vuoto?: true;
  riempimento?: (typeof RIEMPIMENTI)[number];
  colore2?: string;
  direzione?: number;
}
export interface RigaTabella { celle: string[]; link?: string } // con un link si clicca tutta la riga
export interface ColonnaTabella { larghezza: number; allineamento?: "center" | "right"; corpo?: number; peso?: number; colore?: string } // larghezza in parti
/** Una tabella, o un elenco a righe. L'altezza dipende dal testo. */
export interface Tabella extends Base {
  tipo: "tabella";
  righe: RigaTabella[];
  colonne: ColonnaTabella[];
  intestazione: boolean; // la prima riga fa da titolo
  carattere: string;
  corpo: number;
  peso: number;
  colore: string;
  coloreSopra: string; // delle righe con un link, col mouse sopra
  linea: number; // tra una riga e l'altra
  coloreLinea: string;
  spazio: number; // sopra e sotto al testo di ogni riga
}
/** Le voci di una raccolta: schede con la foto, o righe. Si aggiorna da solo. */
export interface VistaRaccolta extends Base {
  tipo: "raccolta";
  raccolta: string;
  disposizione: (typeof VISTE)[number];
  colonne: number;
  spazio: number;
  foto: string; // il campo con la foto; vuoto: senza
  altezzaFoto: number;
  intera: boolean; // la foto si vede tutta, senza tagli
  mostra: string[]; // i campi sotto al nome
  gruppi?: string; // il campo che divide in gruppi
  solo?: { campo: string; valore: string };
  massimo: number; // 0: tutte
  carattere: string;
  corpo: number;
  peso: number;
  colore: string;
  coloreSopra: string;
  sfondo: string;
  vuoto?: true;
  bordo: number;
  coloreBordo: string;
  angoli: number;
  margine: number; // intorno ai testi
}
export const VISTE = ["schede", "righe"] as const;
export const MASSIMO_COLONNE = 12, MASSIMO_RIGHE = 500;
export type Elemento = Contatore | Social | VistaRaccolta | AreaRiservata | Fascia | Tabella | Modulo | MenuPagine | Testo | Immagine | Riquadro | Pulsante | Galleria | Confronto | Media | Codice;
export const TIPI_ELEMENTO = ["testo", "immagine", "riquadro", "pulsante", "galleria", "confronto", "media", "codice", "menu", "modulo", "fascia", "tabella", "riservata", "raccolta", "social", "contatore"] as const;

/** Le proprietà che possono mancare, e per quali elementi. */
export const FACOLTATIVE: Record<Elemento["tipo"] | "tutti", string[]> = {
  tutti: ["css", "attr", "nascosto", "azione", "nuovaScheda", "gruppo", "bloccato", "davanti", "fermo", "rotazione", "opacita", "ombra", "entrata", "entrataDurata", "entrataRitardo", "sopra", "parallasse", "usa", "campo", "soloSe", "alta"],
  raccolta: ["gruppi", "solo", "vuoto"],
  immagine: ["angoli", "filtro", "ingrandisci"], riquadro: ["vuoto", "riempimento", "colore2", "direzione"], galleria: ["filtro"],
  fascia: ["nome", "vuoto", "riempimento", "colore2", "direzione", "immagine", "usa"], tabella: [], riservata: [],
  menu: [], modulo: [], testo: ["stile"], pulsante: [], confronto: [], media: [], codice: [], social: [], contatore: [],
};

/** Un file di font. Se i pesi sono diversi il font è variabile e li copre tutti. */
export interface Faccia { file: string; pesoMin: number; pesoMax: number; corsivo: boolean; intervallo?: string }
export interface Famiglia { nome: string; generico: string; facce: Faccia[] }

export interface Pagina {
  id: string; // p1, p2...: non cambia mai, così i link restano giusti anche se cambi nome alla pagina
  nome: string; // da qui viene il nome del file
  titolo: string; // quello che si legge nella scheda del browser
  larghezza: number;
  altezza: number;
  sfondo: string;
  usa?: Record<string, string>; // colori del sito per `sfondo` e `colore2`
  fondo?: Fondo; // sfumatura, trama o immagine, a partire dal colore di sfondo
  descrizione?: string; // per i motori di ricerca
  condivisione?: string; // immagine mostrata quando si condivide il link
  css?: string; // regole scritte a mano, solo per questa pagina
  testa?: string; // HTML aggiunto a mano nella testata
  finestra?: true; // i link la aprono sopra alla pagina, invece di andarci
  finestraDopo?: number; // si apre da sola sulla pagina di ingresso, dopo tanti secondi
  guide?: { x: number[]; y: number[] }; // linee per allineare, solo nell'editor
  fuoriMenu?: true; // il menù delle pagine la salta
  riservata?: true; // si apre solo con la password dell'area riservata
  raccolta?: string; // è la scheda di una raccolta: sul sito c'è una pagina per ogni voce
  voce?: string; // quella che si vede mentre si disegna
  nascosta?: true; // i motori di ricerca la ignorano
  elementi: Elemento[]; // il primo sta sotto, l'ultimo sopra
}

export interface Sito {
  versione: 4;
  lingua: string;
  indirizzo: string; // https://..., serve per la mappa del sito e le condivisioni
  css?: string; // regole scritte a mano, in tutte le pagine
  riservata?: Riservata; // l'area riservata, se è mai stata attivata
  icona?: string; // immagine nella scheda del browser
  font: Famiglia[]; // i font aggiunti al progetto
  colori?: ColoreSito[];
  stili?: StileTesto[];
  raccolte?: Raccolta[];
  comuni: Elemento[]; // presenti in tutte le pagine, sotto agli altri; non nelle finestre
  pagine: Pagina[]; // la prima è quella di ingresso, index.html
}

/** Una riga di codice; `id` dice a quale elemento appartiene. */
export interface Riga { testo: string; id?: string }

/** I file di un progetto (immagini e font): nome del file -> data URL. */
export type Risorse = Record<string, string>;
export interface Progetto { sito: Sito; immagini: Risorse; font: Risorse; media: Risorse; aperta?: string }

export const CARATTERI: Record<string, string> = {
  "Sistema": "system-ui, sans-serif",
  "Helvetica": "Helvetica, Arial, sans-serif",
  "Verdana": "Verdana, Geneva, sans-serif",
  "Georgia": "Georgia, serif",
  "Times": "\"Times New Roman\", Times, serif",
  "Trebuchet": "\"Trebuchet MS\", Helvetica, sans-serif",
  "Palatino": "Palatino, \"Palatino Linotype\", serif",
  "Courier": "\"Courier New\", Courier, monospace",
};

export const NOME_IMMAGINE = /^[a-z0-9][a-z0-9-]*\.(png|jpg|gif|webp|svg)$/;
export const NOME_MEDIA = /^[a-z0-9][a-z0-9-]*\.(mp4|webm|mov|mp3|m4a|ogg|wav)$/;
/** I file da scaricare stanno in media/ insieme a video e audio. */
export const NOME_DOCUMENTO = /^[a-z0-9][a-z0-9-]*\.(pdf|zip|txt|csv|epub|rtf|docx?|xlsx?|pptx?|odt|ods|odp|pages|numbers|key|dmg|iso|img|tap|tzx|p|d64|adf|rom|bin)$/;
export const NOME_FONT = /^[a-z0-9][a-z0-9-]*\.(woff2|woff|ttf|otf)$/;
export const NOME_FAMIGLIA = /^[\p{L}\p{N}][\p{L}\p{N} ._+&'-]{0,79}$/u;
export const GENERICI = ["sans-serif", "serif", "monospace", "cursive"] as const;
const FORMATI: Record<string, string> = { woff2: "woff2", woff: "woff", ttf: "truetype", otf: "opentype" };

/** Da un nome qualsiasi a uno buono per un file: "Però! Foto" -> "pero-foto". */
export function nomeFile(nome: string, riserva: string): string {
  const n = nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || riserva;
  return /^(con|prn|aux|nul|com\d|lpt\d)$/.test(n) ? `${n}-1` : n; // nomi che Windows tiene per sé
}

export function sitoVuoto(): Sito {
  return {
    versione: 4, lingua: "it", indirizzo: "", font: [], comuni: [],
    pagine: [{ id: "p1", nome: "Home", titolo: "La mia pagina", larghezza: 960, altezza: 1200, sfondo: "#ffffff", elementi: [] }],
  };
}

/** Una finestra a comparsa sta sopra a un'altra pagina: il menù e gli altri elementi comuni ci sono già lì sotto. */
export const elementiDi = (s: Sito, p: Pagina): Elemento[] => (p.finestra ? p.elementi : [...s.comuni, ...p.elementi]);
export const tuttiGliElementi = (s: Sito): Elemento[] => [...s.comuni, ...s.pagine.flatMap((p) => p.elementi)];

/** Gli id sono diversi in tutto il sito, così un elemento può passare in tutte le pagine senza scontri. */
export function nuovoId(s: Sito, tipo: Elemento["tipo"]): string {
  const usati = tuttiGliElementi(s).filter((e) => e.tipo === tipo).map((e) => Number(e.id.split("-")[1]));
  return `${tipo}-${Math.max(0, ...usati) + 1}`;
}

export const nuovaPaginaId = (s: Sito) => `p${Math.max(...s.pagine.map((p) => Number(p.id.slice(1)))) + 1}`;

/** Il nome del file di ogni pagina, senza estensione. La prima è sempre index. */
export function nomiFile(s: Sito): Map<string, string> {
  const nomi = new Map<string, string>(), presi = new Set(["index", "stile", "servizio-riservata", "servizio-contatore", "servizio-contatore-dati"]);
  pagineConNome(s).forEach((p, i) => {
    const base = nomeFile(p.nome, "pagina");
    let nome = base;
    for (let n = 2; presi.has(nome); n++) nome = `${base}-${n}`;
    if (i === 0) nome = "index"; else presi.add(nome);
    nomi.set(p.id, nome);
  });
  for (const p of s.pagine) { // la scheda, nell'editor, è la voce che mostra
    const r = raccoltaDi(s, p), v = r && voceDi(r, p);
    if (r) nomi.set(p.id, (v && nomi.get(`${p.id}-${v.id}`)) ?? nomeFile(p.nome, "scheda"));
  }
  return nomi;
}
/** Vero se la pagina chiede la password. */
export const protetta = (s: Sito, p: Pagina) => p.riservata === true && s.riservata?.attiva === true;
/** Il file di una pagina: quelle riservate le apre il server, dopo la password. */
export const filePagina = (s: Sito, p: Pagina) => `${nomiFile(s).get(p.id)}.${protetta(s, p) ? "php" : "html"}`;
/** L'immagine scelta diventa sempre un PNG, da cui nascono tutte le misure. Nei progetti di prima può essere altro: resta com'era. */
export const conFavicon = (s: Sito) => s.icona?.endsWith(".png") === true;
export const FAVICON = ["favicon.ico", "favicon-192.png", "apple-touch-icon.png"];
export const fileCss = (nome: string) => (nome === "index" ? "stile.css" : `${nome}.css`);

// ---------- Link ----------

/** Più stretta di EMAIL: il mittente finisce anche nel comando che spedisce la posta. */
export const MITTENTE = /^[a-z0-9_][a-z0-9._+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
export const EMAIL = /^[^\s"<>@:/,;\\]+@[^\s"<>@:/,;\\]+\.[^\s"<>@:/,;\\]+$/;
const LINK = /^(pagina:p[1-9]\d{0,5}(?:-v[1-9]\d{0,5})?|voce:(?:prima|dopo)|pagina:home|https?:\/\/[^\s"<>]+|mailto:[^\s"<>]+@[^\s"<>]+|tel:[+\d][\d ().-]*|file:[a-z0-9][a-z0-9-]*\.[a-z0-9]{1,8})$/i;

const ID_CAMPO = /^f[1-9]\d{0,4}$/;

/** Da quello che si scrive a mano a un link vero: "esempio.it" -> "https://esempio.it". */
export function leggiLink(scritto: string): string | null {
  const s = scritto.trim();
  if (LINK.test(s)) return s;
  if (/^[^\s"<>@:/]+@[^\s"<>@:/]+\.[^\s"<>@:/]+$/.test(s)) return `mailto:${s}`;
  if (/^\+?[\d ().-]{6,}$/.test(s)) return `tel:${s.replace(/[^\d+]/g, "")}`;
  if (/^[\p{L}\d-]+(\.[\p{L}\d-]+)+(:\d+)?([/?#][^\s"<>]*)?$/u.test(s)) return `https://${s}`;
  return null;
}

/** La pagina a cui porta un link, se porta a una pagina del sito. */
export const paginaDelLink = (s: Sito, link: string | undefined): Pagina | undefined =>
  link === "pagina:home" ? s.pagine[0] : link?.startsWith("pagina:") ? trovaPagina(s, link.slice(7)) : undefined;
function trovaPagina(s: Sito, id: string): Pagina | undefined {
  const p = s.pagine.find((x) => x.id === id), [scheda, voce] = id.split("-");
  if (p) return p;
  if (!voce) return s.pagine.find((x) => x.id.startsWith(`${id}-`)); // un link alla scheda porta alla prima voce
  const q = s.pagine.find((x) => x.id === scheda), r = q && raccoltaDi(s, q), v = r?.voci.find((x) => x.id === voce);
  return q && r && v ? { ...q, id, nome: nomeVoce(r, v), raccolta: undefined } : undefined;
}

function indirizzo(s: Sito, link: string): string {
  const p = paginaDelLink(s, link);
  return p ? filePagina(s, p) : link.startsWith("file:") ? `media/${link.slice(5)}` : /^(pagina|voce):/.test(link) ? "#" : link;
}
const href = (s: Sito, link: string | undefined, scarica = true) => {
  const p = paginaDelLink(s, link);
  return link ? ` href="${sicuro(indirizzo(s, link))}"${p?.finestra ? ` data-finestra="${p.larghezza}x${p.altezza}"` : ""}${scarica && link.startsWith("file:") ? " download" : ""}` : "";
};

function sicuro(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export const testoPiano = (tratti: Tratto[]) => tratti.map((t) => t.testo).join("");

/** Senza `sito` prepara il testo da scrivere sulla pagina: tiene tutto il formato, e i link non portano da nessuna parte. */
export function htmlTratti(e: Testo, sito: Sito | null): string {
  return e.tratti.map((t) => {
    let h = sicuro(t.testo).replace(/\n/g, sito ? "<br>" : "\n");
    if (t.colore) h = `<span style="color: ${t.colore}">${h}</span>`;
    if (t.sottolineato) h = `<u>${h}</u>`;
    if (t.corsivo) h = `<em>${h}</em>`;
    if (t.grassetto && (!sito || e.peso < 700)) h = `<strong>${h}</strong>`;
    if (t.link) h = sito ? `<a${href(sito, t.link)}>${h}</a>` : `<a data-link="${sicuro(t.link)}">${h}</a>`;
    return h;
  }).join("");
}

// ---------- Font ----------

/** Vero se il file di font contiene almeno uno dei caratteri scritti. */
function copre(intervallo: string | undefined, testo: string): boolean {
  if (!intervallo) return true;
  const pezzi = intervallo.split(",").map((p) => {
    const [da, a = da] = p.trim().slice(2).split("-");
    return [parseInt(da.replace(/\?/g, "0"), 16), parseInt(a.replace(/\?/g, "F"), 16)];
  });
  return [...testo].some((c) => { const n = c.codePointAt(0)!; return pezzi.some(([da, a]) => n >= da && n <= a); });
}

export const IMMAGINE_CSS = /url\(\s*["']?immagini\/([a-z0-9-]+\.(?:png|jpg|gif|webp|svg))["']?\s*\)/g;

/** Tutti i file di immagini e di video citati dal sito. */
export function fileUsati(s: Sito): { immagini: Set<string>; media: Set<string> } {
  const immagini = new Set<string>(), media = new Set<string>();
  for (const e of tuttiGliElementi(s)) {
    if (e.manca) continue;
    if (e.tipo === "raccolta" && e.foto) for (const g of gruppiDi(s, e)) for (const v of g.voci) { const f = fotoDi(v.valori[e.foto])[0]; if (f) immagini.add(f.file); }
    if (e.tipo === "immagine") immagini.add(e.file);
    if (e.tipo === "galleria") for (const f of e.foto) immagini.add(f.file);
    if (e.tipo === "fascia" && e.immagine) immagini.add(e.immagine.file);
    if (e.tipo === "confronto") immagini.add(e.file).add(e.file2);
    if (e.tipo === "media" && e.file) media.add(e.file);
    for (const l of [e.link, ...(e.tipo === "testo" ? e.tratti.map((t) => t.link) : e.tipo === "tabella" ? e.righe.map((r) => r.link) : [])]) if (l?.startsWith("file:")) media.add(l.slice(5));
  }
  for (const css of [s.css, ...s.pagine.map((p) => p.css), ...tuttiGliElementi(s).map((e) => e.css)])
    for (const [, f] of (css ?? "").matchAll(IMMAGINE_CSS)) immagini.add(f);
  if (s.icona) immagini.add(s.icona);
  for (const p of s.pagine) { if (p.condivisione) immagini.add(p.condivisione); if (p.fondo?.immagine) immagini.add(p.fondo.immagine.file); }
  return { immagini, media };
}

/** Anche quelli delle voci che per ora non si vedono: servono a riaprire il progetto. */
export function fileProgetto(s: Sito): { immagini: Set<string>; media: Set<string> } {
  const u = fileUsati(s), v = fileVoci(s);
  return { immagini: new Set([...u.immagini, ...v.immagini]), media: new Set([...u.media, ...v.media]) };
}

/** I file che servono solo alle pagine riservate: non devono avere un indirizzo pubblico. */
export function fileProtetti(s: Sito): Set<string> {
  const insieme = (x: Sito) => { const u = fileUsati(x); return [...[...u.immagini].map((f) => `immagini/${f}`), ...[...u.media].map((f) => `media/${f}`)]; };
  const pubbliche = s.pagine.filter((p) => !protetta(s, p));
  if (pubbliche.length === s.pagine.length) return new Set();
  const visti = new Set(pubbliche.length ? insieme({ ...s, pagine: pubbliche }) : []);
  return new Set(insieme(s).filter((f) => !visti.has(f)));
}
/** Nel codice di una pagina riservata quei file si chiedono al servizio, che controlla la password. */
export function dalServizio(testo: string, protetti: Set<string>): string {
  return testo.replace(/(["'(,\s=])((?:immagini|media)\/[a-z0-9-]+\.[a-z0-9]+)/g, (t, prima: string, f: string) => (protetti.has(f) ? `${prima}${SERVIZIO}?f=${piatto(f)}` : t));
}
/** Il sito come se l'area riservata non ci fosse: per guardarlo sul proprio computer, dove PHP non c'è. */
export function senzaRiservata(s: Sito): Sito {
  const { riservata: _, ...resto } = s;
  return { ...resto, pagine: s.pagine.map(({ riservata: _r, ...p }) => p) };
}
/** Le sottocartelle del sito. */
export const sottocartelle = (s: Sito) => ["immagini", "font", "media", ...(s.riservata ? [cartellaRiservata(s.riservata)] : [])];

/** Chi usa il servizio: finché ce n'è uno non si può spegnere. */
export const usaRiservata = (s: Sito) => [...s.pagine.filter((p) => p.riservata).map((p) => `la pagina "${p.nome}"`), ...tuttiGliElementi(s).filter((e) => e.tipo === "riservata").map(() => "un riquadro \"Area riservata\"")];

/** I testi di una tabella con il peso di ognuno: ogni colonna può avere il suo. */
const pezziTabella = (e: Tabella) => e.righe.flatMap((r, i) => r.celle.map((testo, n) => ({ testo, peso: e.intestazione && i === 0 ? Math.max(700, e.peso) : e.colonne[n].peso ?? e.peso })));

/** I testi di un elenco: il nome di ogni voce, i campi sotto, i titoli dei gruppi. */
const pezziVista = (s: Sito, e: VistaRaccolta) => {
  const r = raccoltaDi(s, e);
  return !r ? [] : gruppiDi(s, e).flatMap((g) => [{ testo: g.nome, peso: Math.max(700, e.peso) }, ...g.voci.flatMap((v) => [{ testo: nomeVoce(r, v), peso: e.peso }, { testo: sotto(s, e, r, v).join(" "), peso: 400 }])]);
};
const sotto = (s: Sito, e: VistaRaccolta, r: Raccolta, v: Voce) => e.mostra.filter((id) => id !== e.gruppi).flatMap((id) => { const c = r.campi.find((x) => x.id === id), t = c && detto(s, c, v.valori[id]).trim(); return t ? [c!.tipo === "lungo" && t.length > 140 ? `${t.slice(0, 139).replace(/\s+\S*$/, "")}…` : t] : []; });

/** I soli file di font che servono ai testi della pagina: gli altri non finiscono nel CSS. */
export function facceUsate(s: Sito, p: Pagina): Set<Faccia> {
  const usate = new Set<Faccia>();
  for (const e of elementiDi(s, p)) {
    if (!("carattere" in e) || e.manca) continue;
    const famiglia = s.font.find((f) => f.nome === e.carattere);
    if (!famiglia) continue;
    const testo = e.tipo === "testo" ? e : e.tipo === "raccolta" ? { tratti: pezziVista(s, e), corsivo: false, maiuscolo: false } : e.tipo === "tabella" ? { tratti: pezziTabella(e), corsivo: false, maiuscolo: false } : { tratti: [{ testo: e.tipo === "menu" ? pagineMenu(s).map((x) => x.nome).join(" ") : e.tipo === "modulo" ? [e.invia, e.grazie, ...e.campi.flatMap((x) => [x.nome, ...(x.opzioni ?? [])])].join(" ") : e.tipo === "riservata" ? `${e.titolo} Nome utente Password Entra Esci Carica un file Scarica Elimina 0123456789` : e.tipo === "contatore" ? `${e.etichetta} 0123456789` : e.testo }] as Tratto[], corsivo: false, maiuscolo: false };
    for (const t of testo.tratti as (Tratto & { peso?: number })[]) {
      const corsivo = testo.corsivo || t.corsivo === true, peso = t.peso ?? (t.grassetto ? Math.max(700, e.peso) : e.peso);
      const giuste = famiglia.facce.filter((f) => f.corsivo === corsivo);
      const scelte = giuste.length ? giuste : famiglia.facce;
      const distanza = (f: Faccia) => Math.max(f.pesoMin - peso, peso - f.pesoMax, 0);
      const vicina = scelte.reduce((a, b) => (distanza(b) < distanza(a) ? b : a));
      const lettere = testo.maiuscolo ? t.testo + t.testo.toUpperCase() : t.testo;
      for (const f of scelte)
        if (f.pesoMin === vicina.pesoMin && f.pesoMax === vicina.pesoMax && f.corsivo === vicina.corsivo && copre(f.intervallo, lettere)) usate.add(f);
    }
  }
  return usate;
}

/** I pesi che una famiglia offre davvero. */
export function pesiDi(s: Sito, carattere: string): number[] {
  const famiglia = s.font.find((f) => f.nome === carattere);
  if (!famiglia) return [400, 700];
  const pesi = new Set<number>();
  for (const f of famiglia.facce) {
    if (f.pesoMin === f.pesoMax) pesi.add(f.pesoMin);
    else for (let w = Math.ceil(f.pesoMin / 100) * 100; w <= f.pesoMax; w += 100) pesi.add(w);
  }
  return [...pesi].sort((a, b) => a - b);
}

export const pesoVicino = (pesi: number[], peso: number) =>
  pesi.reduce((a, b) => (Math.abs(b - peso) < Math.abs(a - peso) ? b : a));

export function pilaFont(s: Sito, carattere: string): string {
  const f = s.font.find((x) => x.nome === carattere);
  return f ? `"${f.nome}", ${f.generico}` : CARATTERI[carattere];
}

/** Gli altri contengono già cose su cui cliccare. */
export const CON_LINK = new Set<Elemento["tipo"]>(["testo", "immagine", "riquadro", "pulsante"]);

/** Gli elementi che un'azione tocca in questa pagina, gruppo compreso. Vuoto se non ce n'è: allora il clic non fa nulla. */
export function toccati(s: Sito, p: Pagina, e: Elemento): Elemento[] {
  const a = CON_LINK.has(e.tipo) ? e.azione : undefined, tutti = elementiDi(s, p), chi = a && tutti.find((x) => x.id === a.chi && x !== e);
  if (!a || !chi || (a.fa === "suona" && !(chi.tipo === "media" && chi.file))) return [];
  return a.fa === "mostra" && chi.gruppo ? tutti.filter((x) => x.gruppo === chi.gruppo && x !== e) : [chi];
}
const inCima = (e: Elemento) => e.azione?.fa === "vai" && e.azione.chi === "cima";
/** Vero se in questa pagina un clic sull'elemento fa qualcosa. */
export const siClicca = (s: Sito, p: Pagina, e: Elemento) => CON_LINK.has(e.tipo) && (e.link !== undefined || inCima(e) || toccati(s, p, e).length > 0);
/** Chi è nascosto all'inizio: solo se un clic può farlo comparire, o non si vedrebbe mai. */
export function nascosti(s: Sito, p: Pagina): Elemento[] {
  const si = new Set(elementiDi(s, p).flatMap((e) => (!e.link && e.azione?.fa === "mostra" ? toccati(s, p, e) : [])));
  return [...si].filter((e) => e.nascosto);
}
/** Gli attributi che rendono cliccabile un elemento. Il link a un punto della pagina funziona anche senza JavaScript. */
function clic(s: Sito, p: Pagina, e: Elemento): string {
  if (!siClicca(s, p, e)) return "";
  if (e.link) return href(s, e.link, !e.nuovaScheda) + (e.nuovaScheda && /^(https?|file):/i.test(e.link) ? " target=\"_blank\" rel=\"noopener\"" : "");
  const chi = toccati(s, p, e), a = e.azione!;
  if (a.fa === "vai") return ` href="#${inCima(e) ? "" : a.chi}"${p.finestra ? " target=\"_self\"" : ""}`;
  return ` href="#${a.chi}" role="button" data-${a.fa}="${chi.map((x) => x.id).join(" ")}"`;
}
const NOMI_AZIONI = { vai: "Vai al punto della pagina", mostra: "Mostra o nascondi", suona: "Avvia o ferma" };

export const pagineMenu = (s: Sito) => s.pagine.filter((p) => !p.fuoriMenu && !p.finestra && !p.raccolta);

function tagElemento(s: Sito, e: Elemento, p: Pagina): string {
  if (e.manca) return `<div id="${e.id}" data-manca style="height: 0; border: 0; visibility: hidden"></div>`;
  const vai = clic(s, p, e);
  switch (e.tipo) {
    case "testo":
      return `<${e.ruolo} id="${e.id}">${vai ? `<a${vai}>${htmlTratti({ ...e, tratti: e.tratti.map(({ link: _, ...t }) => t) }, s)}</a>` : htmlTratti(e, s)}</${e.ruolo}>`;
    case "immagine":
      return vai
        ? `<a id="${e.id}"${vai}><img src="immagini/${e.file}" alt="${sicuro(e.descrizione)}"></a>`
        : e.ingrandisci
        ? `<a id="${e.id}" href="immagini/${e.file}" data-foto><img src="immagini/${e.file}" alt="${sicuro(e.descrizione)}"></a>`
        : `<img id="${e.id}" src="immagini/${e.file}" alt="${sicuro(e.descrizione)}">`;
    case "riquadro":
      return vai ? `<a id="${e.id}"${vai} aria-label="${sicuro(e.link ? nomeLink(s, e.link) : NOMI_AZIONI[e.azione!.fa])}"></a>` : `<div id="${e.id}"></div>`;
    case "pulsante":
      return `<a id="${e.id}"${vai}>${sicuro(e.testo)}</a>`;
    case "menu":
      return [
        `<nav id="${e.id}" aria-label="Pagine">`,
        ...pagineMenu(s).map((x) => `  <a${href(s, `pagina:${x.id}`)}${x === p || x.id === p.id ? " aria-current=\"page\"" : ""}>${sicuro(x.nome)}</a>`), "</nav>",
      ].join("\n");
    case "social":
      return [
        `<div id="${e.id}" class="social">`,
        ...e.profili.filter((x) => x.indirizzo).map((x) => `  <a href="${sicuro(x.indirizzo)}"${/^https:/.test(x.indirizzo) ? " target=\"_blank\" rel=\"me noopener\"" : ""} aria-label="${sicuro(RETI[x.rete].nome)}" title="${sicuro(RETI[x.rete].nome)}">${segno(x.rete)}</a>`), "</div>",
      ].join("\n");
    case "modulo":
      return [
        `<form id="${e.id}" class="modulo" method="post" action="${e.invio === "php" ? "modulo.php" : sicuro(e.servizio)}" data-grazie="${sicuro(e.grazie)}">`,
        ...(e.invio === "php" ? [`  <input type="hidden" name="modulo" value="${e.id}">`] : []),
        // Una trappola per i programmi che riempiono i moduli a caso: chi visita non la vede.
        "  <input class=\"esca\" name=\"_gotcha\" tabindex=\"-1\" autocomplete=\"off\" aria-hidden=\"true\">",
        ...e.campi.map((c, i) => `  ${campoHtml(c, e.invio === "php" ? `campo${i}` : sicuro(c.nome))}`),
        `  <button>${sicuro(e.invia)}</button>`, "  <p role=\"status\"></p>", "</form>",
      ].join("\n");
    case "galleria":
      return [
        `<div id="${e.id}" class="galleria ${e.disposizione}"${e.disposizione === "scorrimento" ? ` tabindex="0"${e.secondi ? ` data-secondi="${e.secondi}"` : ""}` : ""}>`,
        ...e.foto.map((f) => {
          const img = `<img src="immagini/${f.file}" alt="${sicuro(f.didascalia)}" loading="lazy">`;
          return `  <figure>${e.ingrandisci ? `<a href="immagini/${f.file}" data-foto>${img}</a>` : img}${e.didascalie && f.didascalia ? `<figcaption>${sicuro(f.didascalia)}</figcaption>` : ""}</figure>`;
        }),
        "</div>",
      ].join("\n");
    case "confronto":
      return [
        `<div id="${e.id}" class="confronto">`, `  <img src="immagini/${e.file}" alt="${sicuro(e.descrizione)}">`, `  <img src="immagini/${e.file2}" alt="${sicuro(e.descrizione2)}">`,
        "  <input type=\"range\" min=\"0\" max=\"100\" value=\"50\" aria-label=\"Sposta la linea tra le due immagini\">", "</div>",
      ].join("\n");
    case "media": {
      const titolo = e.descrizione ? ` title="${sicuro(e.descrizione)}"` : "";
      if (!e.file) return `<iframe id="${e.id}" src="${sicuro(videoEsterno(e.esterno) ?? "about:blank")}"${titolo} loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen; picture-in-picture; encrypted-media"></iframe>`;
      const opzioni = `${e.comandi ? " controls" : ""}${e.ripeti ? " loop" : ""}`;
      return eAudio(e.file)
        ? `<audio id="${e.id}" src="media/${e.file}"${titolo} controls${e.ripeti ? " loop" : ""} preload="metadata"></audio>`
        : `<video id="${e.id}" src="media/${e.file}"${titolo}${opzioni}${e.automatico ? " autoplay muted" : ""} playsinline preload="metadata"></video>`;
    }
    case "riservata": // si riempie da sé dopo l'accesso; senza JavaScript i campi restano spenti, e la password non parte
      return [
        `<section id="${e.id}" class="riservata" data-servizio="${SERVIZIO}">`, `  <h2>${sicuro(e.titolo)}</h2>`, "  <form method=\"post\">", "    <fieldset disabled>",
        "      <label>Nome utente <input name=\"utente\" autocomplete=\"username\" autocapitalize=\"none\" required></label>",
        "      <label>Password <input name=\"password\" type=\"password\" autocomplete=\"current-password\" required></label>",
        "      <button>Entra</button>", "    </fieldset>", "  </form>", "  <p role=\"status\"></p>", "</section>",
      ].join("\n");
    case "contatore": // il numero vero lo mette sito.js, chiedendolo al server
      return `<p id="${e.id}" class="contatore ${e.aspetto}" data-servizio="${CONTATORE}">${e.etichetta ? `<span>${sicuro(e.etichetta)}</span> ` : ""}<b role="img" aria-label="${e.partenza}" data-cifre="${e.minimo}">${
        [...String(e.partenza).padStart(e.minimo, "0")].map((c) => `<i>${c}</i>`).join("")}</b></p>`;
    case "fascia":
      return `<div id="${e.id}" class="fascia"></div>`;
    case "tabella": {
      const riga = (r: RigaTabella, titolo: boolean) => `<tr>${r.celle.map((c, i) => {
        const testo = sicuro(c).replace(/\n/g, "<br>");
        return titolo ? `<th scope="col">${testo}</th>` : `<td>${i === 0 && r.link ? `<a${href(s, r.link)}>${testo}</a>` : testo}</td>`;
      }).join("")}</tr>`;
      const testa = e.intestazione ? e.righe.slice(0, 1) : [], resto = e.righe.slice(testa.length);
      return [
        `<table id="${e.id}" class="tabella">`, ...testa.map((r) => `  <thead>${riga(r, true)}</thead>`),
        "  <tbody>", ...resto.map((r) => `    ${riga(r, false)}`), "  </tbody>", "</table>",
      ].join("\n");
    }
    case "raccolta": {
      const r = raccoltaDi(s, e), scheda = r && (r.scheda ?? schedaDi(s, r)?.id);
      if (!r) return `<div id="${e.id}"></div>`;
      const scritta = (v: Voce) => {
        const f = e.foto ? fotoDi(v.valori[e.foto])[0] : undefined, n = sicuro(nomeVoce(r, v)), tag = scheda ? "a" : "div";
        return `<li><${tag}${scheda ? href(s, `pagina:${scheda}-${v.id}`) : ""}>${e.foto ? (f ? `<img src="immagini/${f.file}" alt="" loading="lazy">` : "<i></i>") : ""}<span class="testi"><span class="nome">${n}</span>${sotto(s, e, r, v).map((t) => `<span>${sicuro(t).replace(/\n+/g, "<br>")}</span>`).join("")}</span></${tag}></li>`;
      };
      return [`<div id="${e.id}" class="raccolta ${e.disposizione}">`, ...gruppiDi(s, e).flatMap((g) => [...(g.nome ? [`  <h2>${sicuro(g.nome)}</h2>`] : []), "  <ul>", ...g.voci.map((v) => `    ${scritta(v)}`), "  </ul>"]), "</div>"].join("\n");
    }
    case "codice":
      return `<div id="${e.id}">\n${e.html}\n</div>`;
  }
}

/** Un link detto a parole. */
export const nomeLink = (s: Sito, link: string) =>
  link === "voce:prima" ? "Voce precedente" : link === "voce:dopo" ? "Voce successiva" : link.startsWith("pagina:") ? paginaDelLink(s, link)?.nome ?? "Pagina" : link.replace(/^(https?:\/\/|mailto:|tel:|file:)/i, "");

/** L'indirizzo da incorporare per un video di YouTube o Vimeo, o null se non lo è. */
export function videoEsterno(link: string): string | null {
  const yt = /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#/].*)?$/i.exec(link.trim());
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = /^(?:https?:\/\/)?(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d{5,12})(?:[?#/].*)?$/i.exec(link.trim());
  return vm ? `https://player.vimeo.com/video/${vm[1]}?dnt=1` : null;
}
export const eAudio = (file: string) => /\.(mp3|m4a|ogg|wav)$/.test(file);
const LATI = { left: "flex-start", center: "center", right: "flex-end" };
/** Vero se l'altezza la decide il contenuto. */
export const altezzaLibera = (e: Elemento) => e.tipo === "testo" || e.tipo === "modulo" || e.tipo === "tabella" || e.tipo === "raccolta" || e.tipo === "social" || e.tipo === "contatore" || (e.tipo === "galleria" && e.disposizione === "muratura");

/** Le parti di sito.js che servono a una pagina. */
/** In parallasse c'è lo sfondo, per una fascia; tutto l'elemento, per gli altri. */
export const siMuove = (e: Elemento): number => (e.tipo === "fascia" ? e.immagine?.parallasse : e.fermo ? 0 : e.parallasse) ?? 0;
export function partiScript(s: Sito, p: Pagina): Set<Parte> {
  const parti = new Set<Parte>();
  const apre = (link?: string) => paginaDelLink(s, link)?.finestra === true;
  if ((p === s.pagine[0] || p.id === s.pagine[0].id) && s.pagine.some((x) => x.finestra && x.finestraDopo)) parti.add("finestra");
  for (const e of elementiDi(s, p)) {
    if (e.manca || e.alta !== undefined) parti.add("altezze");
    if (e.manca) continue;
    if (e.tipo === "raccolta" && !p.finestra) { const r = raccoltaDi(s, e), q = r && (r.scheda ?? schedaDi(s, r)?.id); if (q && apre(`pagina:${q}`)) parti.add("finestra"); }
    if (!p.finestra && (apre(e.link) || (e.tipo === "testo" && e.tratti.some((t) => apre(t.link))) || (e.tipo === "tabella" && e.righe.some((x) => apre(x.link))))) parti.add("finestra");
    if (e.tipo === "modulo") parti.add("modulo");
    if (e.tipo === "riservata") parti.add("riservata");
    if (e.tipo === "contatore") parti.add("contatore");
    if (e.entrata) parti.add("entrata");
    if (siMuove(e)) parti.add("parallasse");
    if ((e.tipo === "galleria" || e.tipo === "immagine") && e.ingrandisci && !siClicca(s, p, e)) parti.add("foto");
    if (!e.link && e.azione && e.azione.fa !== "vai" && toccati(s, p, e).length) parti.add("azioni");
    if (e.tipo === "galleria" && e.disposizione === "scorrimento") parti.add("scorrimento");
    if (e.tipo === "confronto") parti.add("confronto");
  }
  return parti;
}

function testata(s: Sito, p: Pagina): Riga[] {
  const nome = nomiFile(s).get(p.id)!, righe: string[] = [], base = s.indirizzo.replace(/\/+$/, "");
  if (p.descrizione) righe.push(`<meta name="description" content="${sicuro(p.descrizione)}">`);
  if (p.nascosta || protetta(s, p)) righe.push("<meta name=\"robots\" content=\"noindex\">");
  if (base && !protetta(s, p)) righe.push(`<link rel="canonical" href="${sicuro(base)}/${nome === "index" ? "" : `${nome}.html`}">`);
  if ((p.descrizione || p.condivisione) && !protetta(s, p)) {
    righe.push(`<meta property="og:title" content="${sicuro(p.titolo)}">`);
    if (p.descrizione) righe.push(`<meta property="og:description" content="${sicuro(p.descrizione)}">`);
    if (p.condivisione) righe.push(`<meta property="og:image" content="${base ? `${sicuro(base)}/` : ""}immagini/${p.condivisione}">`);
  }
  if (conFavicon(s)) righe.push('<link rel="icon" href="favicon.ico" sizes="16x16 32x32 48x48">', '<link rel="icon" type="image/png" href="favicon-192.png" sizes="192x192">', '<link rel="apple-touch-icon" href="apple-touch-icon.png">');
  else if (s.icona) righe.push(`<link rel="icon" href="immagini/${s.icona}">`);
  righe.push(`<link rel="stylesheet" href="${protetta(s, p) ? `${SERVIZIO}?f=` : ""}${fileCss(nome)}">`);
  if (partiScript(s, p).size) righe.push("<script src=\"sito.js\" defer></script>");
  if (p.finestra) righe.push("<base target=\"_top\">"); // un link qui dentro cambia la pagina, non la finestra

  return [...righe.map((testo) => ({ testo: "  " + testo })), ...(p.testa ? p.testa.split("\n").map((testo) => ({ testo })) : [])];
}

/** L'elenco delle pagine per i motori di ricerca. Serve l'indirizzo del sito. */
export function generaMappa(s: Sito): string | null {
  if (!s.indirizzo) return null;
  const base = sicuro(s.indirizzo.replace(/\/+$/, "")), nomi = nomiFile(s);
  const voci = s.pagine.filter((p) => !p.nascosta && !p.finestra && !protetta(s, p)).map((p) => { const n = nomi.get(p.id)!; return `  <url><loc>${base}/${n === "index" ? "" : `${n}.html`}</loc></url>`; });
  return ["<?xml version=\"1.0\" encoding=\"UTF-8\"?>", "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">", ...voci, "</urlset>", ""].join("\n");
}

/** Le finestre che si aprono da sole sono scritte nel body della pagina di ingresso. */
function daSola(s: Sito, p: Pagina): string {
  const f = p.id === s.pagine[0].id ? s.pagine.find((x) => x.finestra && x.finestraDopo) : undefined;
  return f ? ` data-apri="${filePagina(s, f)}" data-misure="${f.larghezza}x${f.altezza}" data-dopo="${f.finestraDopo}"` : "";
}

function campoHtml(c: CampoModulo, nome: string): string {
  const deve = c.obbligatorio ? " required" : "", n = ` name="${nome}"`, testo = sicuro(c.nome);
  switch (c.tipo) {
    case "lungo": return `<label>${testo} <textarea${n} rows="5"${deve}></textarea></label>`;
    case "scelta": return `<label>${testo} <select${n}${deve}><option value="">Scegli…</option>${(c.opzioni ?? []).map((o) => `<option>${sicuro(o)}</option>`).join("")}</select></label>`;
    case "spunta": return `<label class="spunta"><input type="checkbox"${n} value="sì"${deve}> ${testo}</label>`;
    case "riga": return `<label>${testo} <input${n}${deve}></label>`;
    case "email": return `<label>${testo} <input type="email"${n} autocomplete="email"${deve}></label>`;
    case "telefono": return `<label>${testo} <input type="tel"${n} autocomplete="tel"${deve}></label>`;
  }
}

/** Aggiunge al primo tag gli attributi scritti a mano. */
function conAttributi(html: string, attr: Record<string, string> | undefined): string {
  if (!attr) return html;
  const { class: classi, ...altri } = attr;
  if (classi) html = /^<[^>]* class="/.test(html) ? html.replace(/ class="([^"]*)"/, (_t, c: string) => ` class="${c} ${sicuro(classi)}"`) : html.replace(/^(<[^>]*?)(\/?>)/, (_t, a: string, b: string) => `${a} class="${sicuro(classi)}"${b}`);
  const testo = Object.entries(altri).map(([k, v]) => ` ${k}="${sicuro(v)}"`).join("");
  return html.replace(/^(<[^>]*?)(\/?>)/, (_t, a: string, b: string) => a + testo + b);
}

export function generaHtml(s: Sito, p: Pagina): Riga[] {
  return [
    { testo: "<!DOCTYPE html>" },
    { testo: `<html lang="${s.lingua}">` },
    { testo: "<head>" },
    { testo: "  <meta charset=\"utf-8\">" },
    { testo: `  <meta name="viewport" content="width=${p.larghezza}">` },
    { testo: `  <title>${sicuro(p.titolo)}</title>` },
    ...testata(s, p),
    { testo: "</head>" },
    { testo: `<body${daSola(s, p)}>` },
    { testo: "  <main>" },
    ...elementiDi(s, p).flatMap((e) => {
      const alto = e.manca ? ("altezza" in e && !altezzaLibera(e) ? e.altezza : e.alta ?? 0) : e.alta;
      const dati = `${siMuove(e) && !e.manca ? ` data-parallasse="${siMuove(e)}"` : ""}${alto === undefined ? "" : ` data-alto="${alto}"`}`;
      const righe = conAttributi(tagElemento(s, e, p).replace(/^<[a-z0-9]+/, (t) => t + dati), e.attr).split("\n");
      if (e.fermo) { righe[0] = `<div class="corsia">${righe[0]}`; righe[righe.length - 1] += "</div>"; }
      // Il codice libero resta com'è: in un <pre> gli spazi contano.
      return righe.map((testo, i) => ({ testo: (e.tipo === "codice" && i > 0 && i < righe.length - 1 ? "" : "    ") + testo, id: e.id }));
    }),
    { testo: "  </main>" },
    { testo: "</body>" },
    { testo: "</html>" },
  ];
}

const OMBRE_CSS = {
  leggera: "0 1px 4px rgb(0 0 0 / 0.25)", media: "0 6px 18px rgb(0 0 0 / 0.25)", grande: "0 18px 48px rgb(0 0 0 / 0.35)",
  netta: "8px 8px 0 rgb(0 0 0 / 0.85)", bagliore: "0 0 28px currentColor",
};
const OMBRE_TESTO = {
  leggera: "0 1px 2px rgb(0 0 0 / 0.3)", media: "0 2px 6px rgb(0 0 0 / 0.35)", grande: "0 6px 18px rgb(0 0 0 / 0.45)",
  netta: "3px 3px 0 rgb(0 0 0 / 0.85)", bagliore: "0 0 14px currentColor",
};
const CSS_FILTRI = {
  grigio: "grayscale(1)", seppia: "sepia(0.9)", contrasto: "contrast(1.35)", vivace: "saturate(1.6)", sfocata: "blur(4px)",
  fosfori: "grayscale(1) sepia(1) hue-rotate(70deg) saturate(4) brightness(0.9)", ambra: "grayscale(1) sepia(1) hue-rotate(-12deg) saturate(4) brightness(0.95)",
};
const CSS_SOPRA = {
  alza: ["translate: 0 -8px;"], ingrandisci: ["scale: 1.05;"], illumina: ["filter: brightness(1.2);"], inclina: ["scale: 1.03;", "rotate: -2deg;"],
};

const MODI_CSS = { copri: "center / cover no-repeat", larga: "center top / 100% auto no-repeat", ripeti: "center top / auto repeat" };
function sfondoFoto(f: FotoSfondo, colore: string, ferma: boolean): string {
  const v = f.velo ? colore + Math.round(f.velo * 2.55).toString(16).padStart(2, "0") : "";
  return `background: ${v ? `linear-gradient(${v}, ${v}), ` : ""}url("immagini/${f.file}") ${MODI_CSS[f.modo]}${ferma ? " fixed" : ""} ${colore};`;
}
/** Per la pagina "copri" vuol dire lo schermo: su tutta la pagina, che è lunga, la foto diventerebbe enorme. */
export const sfondoPagina = (p: Pagina): string => p.fondo?.immagine
  ? sfondoFoto(p.fondo.immagine, p.sfondo, p.fondo.immagine.ferma === true || p.fondo.immagine.modo === "copri")
  : sfondoRiquadro({ ...p.fondo, colore: p.sfondo })[0];
/** Nell'editor e nelle miniature il foglio è lungo quanto la pagina: ciò che sullo schermo sta fermo va messo dove si guarda. */
export function senzaFermi(css: string, p: Pagina): string {
  const suo = sfondoPagina(p), mosso = css.replace(/^( {2}background: .*url\("immagini\/[^"]+"\) .*) fixed (#\w+;)$/gm, "$1 $2");
  if (!suo.includes(") ") || !suo.includes(" fixed ")) return mosso;
  const libero = suo.replace(" fixed ", " ");
  return mosso.replace(`  ${libero}\n}`, () => `  background: ${p.sfondo};\n}\nbody::before {\n  content: "";\n  position: absolute;\n  z-index: -1;\n  inset: var(--su, 0) 0 auto;\n  height: var(--schermo, 100%);\n  ${libero}\n}`);
}

function sfondoRiquadro(e: Pick<Fascia, "colore" | "vuoto" | "riempimento" | "colore2" | "direzione" | "immagine">): string[] {
  const a = e.vuoto ? "transparent" : e.colore, b = e.colore2 ?? "#000000";
  if (e.immagine?.parallasse) return ["overflow: hidden;", `background: ${a};`]; // la foto sta in ::before, che può muoversi
  if (e.immagine) return [sfondoFoto(e.immagine, e.colore, e.immagine.ferma === true)];
  switch (e.riempimento) {
    case undefined: return [`background: ${a};`];
    case "lineare": return [`background: linear-gradient(${e.direzione ?? 180}deg, ${a}, ${b});`];
    case "radiale": return [`background: radial-gradient(${a}, ${b});`];
    case "righe": return [`background: repeating-linear-gradient(${a} 0 2px, ${b} 2px 4px);`];
    case "griglia": return [`background: linear-gradient(${b} 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, ${b} 1px, ${a} 1px) 0 0 / 24px 24px;`];
    case "punti": return [`background: radial-gradient(${b} 2px, ${a} 2.5px) 0 0 / 18px 18px;`];
  }
}

const font = (s: Sito, e: Testo | Pulsante | MenuPagine | Modulo | Tabella | AreaRiservata | VistaRaccolta | Contatore, interlinea: number) =>
  `${e.peso === 700 ? "bold " : e.peso === 400 ? "" : `${e.peso} `}${e.corpo}px/${interlinea} ${pilaFont(s, e.carattere)};`;

function regoleElemento(s: Sito, e: Elemento): string[] {
  if (e.tipo === "fascia") return [`top: ${e.y}px;`, `height: ${e.altezza}px;`, ...sfondoRiquadro(e)]; // il resto è uguale per tutte
  const r = e.fermo
    ? [`margin: ${e.y}px 0 0 ${e.x}px;`, `top: ${e.y}px;`, `width: ${e.larghezza}px;`]
    : [`left: ${e.x}px;`, `top: ${e.y}px;`, `width: ${e.larghezza}px;`];
  switch (e.tipo) {
    case "testo":
      r.push(`font: ${e.corsivo ? "italic " : ""}${font(s, e, e.interlinea)}`);
      if (e.spaziatura) r.push(`letter-spacing: ${e.spaziatura}px;`);
      if (e.maiuscolo) r.push("text-transform: uppercase;");
      if (e.sottolineato) r.push("text-decoration: underline;");
      if (e.allineamento !== "left") r.push(`text-align: ${e.allineamento};`);
      r.push(`color: ${e.colore};`);
      break;
    case "immagine":
      r.push(`height: ${e.altezza}px;`, "object-fit: cover;");
      if (e.filtro) r.push(`filter: ${CSS_FILTRI[e.filtro]};`);
      break;
    case "galleria":
      if (e.disposizione === "muratura") r.push(`columns: ${e.colonne};`, `column-gap: ${e.spazio}px;`);
      else r.push(`height: ${e.altezza}px;`, `gap: ${e.spazio}px;`);
      if (e.disposizione === "griglia") r.push(`grid-template-columns: repeat(${e.colonne}, 1fr);`);
      if (e.disposizione === "scorrimento") r.push(`grid-auto-columns: calc((100% - ${(e.colonne - 1) * e.spazio}px) / ${e.colonne});`);
      break;
    case "confronto":
      r.push(`height: ${e.altezza}px;`);
      break;
    case "media":
      r.push(`height: ${e.altezza}px;`, "border: 0;");
      if (!(e.file && eAudio(e.file))) r.push("background: #000;");
      break;
    case "modulo":
      r.push("display: grid;", "gap: 14px;", `font: ${font(s, e, 1.3)}`, `color: ${e.colore};`);
      break;
    case "riservata":
      r.push(`height: ${e.altezza}px;`, `font: ${font(s, e, 1.4)}`, `color: ${e.colore};`);
      break;
    case "tabella": case "raccolta":
      r.push(`font: ${font(s, e, e.tipo === "tabella" ? 1.4 : 1.25)}`, `color: ${e.colore};`);
      break;
    case "menu":
      r.push(
        `height: ${e.altezza}px;`, "display: flex;", "flex-wrap: wrap;", ...(e.verticale ? ["flex-direction: column;"] : ["align-items: center;"]),
        `gap: ${e.spazio}px;`, `font: ${font(s, e, 1.2)}`, `color: ${e.colore};`,
      );
      break;
    case "social":
      r.push("display: flex;", "flex-wrap: wrap;", ...(e.verticale ? ["flex-direction: column;", `align-items: ${LATI[e.allineamento]};`] : [`justify-content: ${LATI[e.allineamento]};`]), `gap: ${e.spazio}px;`, `color: ${e.colore};`);
      break;
    case "contatore":
      r.push("display: flex;", "flex-wrap: wrap;", "align-items: center;", `justify-content: ${LATI[e.allineamento]};`, "gap: 0.5em;", `font: ${font(s, e, 1.2)}`, `color: ${e.colore};`);
      break;
    case "codice":
      r.push(`height: ${e.altezza}px;`);
      break;
    case "pulsante":
      r.push(
        `height: ${e.altezza}px;`, "display: flex;", "align-items: center;", "justify-content: center;",
        `font: ${font(s, e, 1.2)}`, "text-align: center;", "text-decoration: none;", `color: ${e.colore};`, `background: ${e.sfondo};`,
      );
      break;
    case "riquadro":
      r.push(`height: ${e.altezza}px;`, ...sfondoRiquadro(e));
      break;
  }
  if ("bordo" in e && e.bordo && e.tipo !== "raccolta") r.push(`border: ${e.bordo}px solid ${e.coloreBordo};`);
  if ("angoli" in e && e.angoli && e.tipo !== "galleria" && e.tipo !== "modulo" && e.tipo !== "riservata" && e.tipo !== "raccolta" && e.tipo !== "contatore") r.push(`border-radius: ${e.angoli}px;`);
  if (e.opacita !== undefined) r.push(`opacity: ${e.opacita / 100};`);
  if (e.davanti) r.push("z-index: 5;");
  if (e.rotazione) r.push(`rotate: ${e.rotazione}deg;`);
  if (e.ombra && e.tipo !== "raccolta") r.push(e.tipo === "testo" ? `text-shadow: ${OMBRE_TESTO[e.ombra]};` : `box-shadow: ${OMBRE_CSS[e.ombra].replace("currentColor", e.tipo === "riquadro" ? e.colore : e.tipo === "pulsante" ? e.sfondo : "#ffffff")};`);
  if (e.sopra) r.push("transition: translate 0.25s, scale 0.25s, rotate 0.25s, filter 0.25s, box-shadow 0.25s;");
  if (e.entrata) r.push(`animation: ${e.entrata} ${e.entrataDurata ?? 0.8}s ${e.entrata === "acceso" ? "linear" : "cubic-bezier(0.2, 0.7, 0.3, 1)"} ${e.entrataRitardo ?? 0}s backwards;`);
  return r;
}

/** Dividono ciò che si scrive a mano dal CSS del disegno. */
export const IN_TUTTE = "/* A mano, in tutte le pagine */", SOLO_QUI = "/* A mano, solo in questa pagina */";

/** `conFont` è falso solo nell'editor, che i file di font li carica a parte. */
export function generaCss(s: Sito, p: Pagina, conFont = true): Riga[] {
  const righe: Riga[] = [];
  const blocco = (selettore: string, regole: string[], id?: string) => {
    if (righe.length) righe.push({ testo: "" });
    righe.push({ testo: `${selettore} {`, id });
    for (const r of regole) righe.push({ testo: "  " + r, id });
    righe.push({ testo: "}", id });
  };
  if (conFont) {
    const usate = facceUsate(s, p);
    for (const f of s.font) for (const x of f.facce) if (usate.has(x)) blocco("@font-face", regoleFaccia(f, x, `font/${x.file}`));
  }
  if (p.fondo) blocco("html", ["min-height: 100%;"]); // anche se la pagina è più corta dello schermo
  blocco("body", ["margin: 0;", sfondoPagina(p)]);
  blocco("main", ["position: relative;", `width: ${p.larghezza}px;`, `height: ${p.altezza}px;`, "margin: 0 auto;", ...(elementiDi(s, p).some((e) => e.tipo === "fascia") ? ["isolation: isolate;"] : [])]);
  blocco("main > *", ["position: absolute;", "box-sizing: border-box;", "margin: 0;"]);
  const elementi = elementiDi(s, p);
  // Su uno schermo più stretto della pagina invece deve potersi scorrere anche di lato.
  if (elementi.some((e) => e.tipo === "fascia")) blocco(`@media (min-width: ${p.larghezza}px)`, ["html { overflow-x: hidden; }", "body { overflow-x: clip; }"]);
  if (elementi.some((e) => !e.link && e.azione?.fa === "vai" && siClicca(s, p, e)))
    blocco("@media (prefers-reduced-motion: no-preference)", ["html { scroll-behavior: smooth; }"]);
  if (elementi.some((e) => siClicca(s, p, e) || (e.tipo === "testo" && e.tratti.some((t) => t.link))))
    blocco("a", ["color: inherit;", "text-decoration: none;"]);
  if (elementi.some((e) => e.tipo === "immagine" && (siClicca(s, p, e) || e.ingrandisci)))
    blocco("main > a > img, .corsia > a > img", ["display: block;", "width: 100%;", "height: 100%;", "object-fit: cover;", "border-radius: inherit;"]);
  for (const [selettore, regole] of regoleComuni(elementi, partiScript(s, p), nascosti(s, p))) blocco(selettore, regole);
  if (elementi.some((e) => e.tipo === "testo" && e.peso < 700 && e.tratti.some((t) => t.grassetto)))
    blocco("strong", ["font-weight: 700;"]);
  for (const e of elementi) {
    const mie = e.css ? dichiarazioni(e.css) : [];
    blocco(`#${e.id}`, [...regoleElemento(s, e).filter((r) => !mie.some((m) => r.startsWith(`${m.prop}:`))), ...inRighe(mie).split("\n").filter(Boolean)], e.id);
    if (e.tipo === "modulo") {
      blocco(`#${e.id} :is(input, textarea, select, button)`, [`border-radius: ${e.angoli}px;`], e.id);
      blocco(`#${e.id} button`, [`background: ${e.sfondo};`], e.id);
    }
    if (e.tipo === "riservata") {
      blocco(`#${e.id} :is(input, button, li, .barra)`, [`border-radius: ${e.angoli}px;`], e.id);
      blocco(`#${e.id} button`, [`background: ${e.sfondo};`], e.id);
      blocco(`#${e.id} .barra span`, [`background: ${e.sfondo};`], e.id);
      blocco(`#${e.id} .piano`, [`color: ${e.sfondo};`, "background: none;"], e.id);
    }
    if (e.tipo === "raccolta") {
      const righe = e.disposizione === "righe";
      blocco(`#${e.id} ul`, [`grid-template-columns: repeat(${e.colonne}, minmax(0, 1fr));`, `gap: ${e.spazio}px;`], e.id);
      blocco(`#${e.id} ul + h2`, [`margin-top: ${Math.max(28, e.spazio * 2)}px;`], e.id);
      blocco(`#${e.id} li > *`, [`background: ${e.vuoto ? "none" : e.sfondo};`, ...(e.bordo ? [`border: ${e.bordo}px solid ${e.coloreBordo};`] : []), ...(e.angoli ? [`border-radius: ${e.angoli}px;`] : []), ...(e.ombra ? [`box-shadow: ${OMBRE_CSS[e.ombra].replace("currentColor", e.colore)};`] : [])], e.id);
      if (e.foto) blocco(`#${e.id} :is(img, i)`, [`height: ${e.altezzaFoto}px;`, ...(righe ? [`width: ${Math.round(e.altezzaFoto * 4 / 3)}px;`] : []), `object-fit: ${e.intera ? "contain" : "cover"};`], e.id);
      if (e.margine) blocco(`#${e.id} .testi`, [`padding: ${e.margine}px;`], e.id);
      blocco(`#${e.id} a:hover`, [`color: ${e.coloreSopra};`], e.id);
    }
    if (e.tipo === "tabella") {
      blocco(`#${e.id} tr`, [
        `grid-template-columns: ${e.colonne.map((c) => `minmax(0, ${c.larghezza}fr)`).join(" ")};`, `padding: ${e.spazio}px 0;`,
        ...(e.linea ? [`border-top: ${e.linea}px solid ${e.coloreLinea};`] : []),
      ], e.id);
      e.colonne.forEach((c, i) => {
        const regole = [
          ...(c.allineamento ? [`text-align: ${c.allineamento};`] : []), ...(c.corpo ? [`font-size: ${c.corpo}px;`, "line-height: 1.2;"] : []),
          ...(c.peso ? [`font-weight: ${c.peso};`] : []), ...(c.colore ? [`color: ${c.colore};`] : []),
        ];
        if (regole.length) blocco(`#${e.id} td:nth-child(${i + 1})`, regole, e.id);
        if (e.intestazione && c.allineamento) blocco(`#${e.id} th:nth-child(${i + 1})`, [`text-align: ${c.allineamento};`], e.id);
      });
      if (e.righe.some((x) => x.link)) blocco(`#${e.id} tr:has(a):hover td`, [`color: ${e.coloreSopra};`], e.id);
    }
    if (e.tipo === "fascia" && e.immagine?.parallasse) { // più alta della fascia di quanto si muove, così non resta mai scoperta
      const f = e.immagine, q = f.parallasse! / 200;
      blocco(`#${e.id}::before`, ["content: \"\";", "position: absolute;", `inset: calc((100vh + 100%) * -${q}) 0;`, sfondoFoto(f, e.colore, false), "transform: translateY(var(--p, 0));"], e.id);
    }
    if (e.tipo === "pulsante" && e.sfondoSopra !== e.sfondo) blocco(`#${e.id}:hover`, [`background: ${e.sfondoSopra};`], e.id);
    if (e.tipo === "menu") {
      blocco(`#${e.id} a`, ["color: inherit;", "text-decoration: none;"], e.id);
      blocco(`#${e.id} a:hover, #${e.id} a[aria-current]`, [`color: ${e.coloreQui};`, "text-decoration: underline;", "text-underline-offset: 0.35em;"], e.id);
    }
    if (e.tipo === "contatore") {
      if (e.aspetto === "cifre") blocco(`#${e.id} i`, [`color: ${e.coloreCifre};`, `background-color: ${e.sfondo};`, ...(e.angoli ? [`border-radius: ${e.angoli}px;`] : [])], e.id);
      if (conFont) blocco(`#${e.id}:not(.pronto)`, ["visibility: hidden;"], e.id); // finché il server non risponde; nell'editor si vede sempre
    }
    if (e.tipo === "social") {
      const piena = e.forma !== "semplice";
      blocco(`#${e.id} a`, ["display: grid;", "place-items: center;", `width: ${e.misura}px;`, `height: ${e.misura}px;`, "color: inherit;", ...(piena ? [`background: ${e.sfondo};`, `border-radius: ${e.forma === "tondo" ? "50%" : `${Math.round(e.misura * 0.18)}px`};`] : []), "transition: color 0.2s, background 0.2s, opacity 0.2s;"], e.id);
      blocco(`#${e.id} svg`, [`width: ${piena ? 52 : 100}%;`, `height: ${piena ? 52 : 100}%;`, "fill: currentColor;"], e.id);
      if (e.marca) e.profili.filter((x) => x.indirizzo).forEach((x, i) => { const c = RETI[x.rete].colore; blocco(`#${e.id} a:nth-child(${i + 1})`, piena ? [`background: ${c};`, `color: ${sopraMarca(c)};`] : [`color: ${c};`], e.id); });
      blocco(`#${e.id} a:hover`, [e.marca ? "opacity: 0.75;" : piena ? `background: ${e.coloreSopra};` : `color: ${e.coloreSopra};`], e.id);
    }
    if (e.sopra) blocco(`#${e.id}:hover`, CSS_SOPRA[e.sopra], e.id);
    if (e.tipo === "galleria" && e.filtro) blocco(`#${e.id} img`, [`filter: ${CSS_FILTRI[e.filtro]};`], e.id);
    if (e.tipo === "galleria" && e.angoli) blocco(`#${e.id} figure`, [`border-radius: ${e.angoli}px;`, "overflow: hidden;"], e.id);
    if (e.tipo === "galleria" && e.disposizione === "muratura") blocco(`#${e.id} figure`, [`margin-bottom: ${e.spazio}px;`], e.id);
  }
  for (const [titolo, css] of [[IN_TUTTE, s.css], [SOLO_QUI, p.css]])
    if (css) righe.push({ testo: "" }, { testo: titolo! }, ...css.split("\n").map((testo) => ({ testo })));
  return righe;
}

export function regoleFaccia(f: Famiglia, x: Faccia, indirizzo: string): string[] {
  const r = [
    `font-family: "${f.nome}";`, `src: url("${indirizzo}") format("${FORMATI[x.file.split(".").pop()!]}");`,
    `font-weight: ${x.pesoMin === x.pesoMax ? x.pesoMin : `${x.pesoMin} ${x.pesoMax}`};`,
    `font-style: ${x.corsivo ? "italic" : "normal"};`, "font-display: swap;",
  ];
  if (x.intervallo) r.push(`unicode-range: ${x.intervallo};`);
  return r;
}

export function inTesto(righe: Riga[]): string {
  return righe.map((r) => r.testo).join("\n") + "\n";
}

/**
 * Controlla un progetto letto dal disco. Un file può arrivare da chiunque,
 * quindi ogni valore che finisce nel codice viene verificato.
 */
export function leggiSito(dato: unknown): Sito {
  const errore = (cosa: string): never => { throw new Error(`Progetto non valido: ${cosa}`); };
  const ogg = (v: unknown, cosa: string) =>
    (typeof v === "object" && v !== null ? v : errore(cosa)) as Record<string, unknown>;
  const num = (v: unknown, cosa: string, min = -20000) =>
    typeof v === "number" && Number.isFinite(v) && v >= min && v <= 20000 ? v : errore(cosa);
  const str = (v: unknown, cosa: string) => (typeof v === "string" ? v : errore(cosa));
  const col = (v: unknown, cosa: string) =>
    typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : errore(cosa);
  const uno = <T extends string>(v: unknown, valori: readonly T[], cosa: string): T =>
    valori.includes(v as T) ? (v as T) : errore(cosa);

  let s = ogg(dato, "manca il sito");
  if (s.versione === 1 || s.versione === 2) // i primi progetti avevano una pagina sola
    s = { versione: 3, font: s.font ?? [], comuni: [], pagine: [{ ...s, id: "p1", nome: "Home" }] };
  if (s.versione === 3) s = { ...s, versione: 4, lingua: "it", indirizzo: "" };
  if (s.versione !== 4) errore("versione sconosciuta, forse serve un programma più recente");
  const lista = (v: unknown, cosa: string) => (Array.isArray(v) ? v as unknown[] : errore(cosa));

  const font = lista(s.font, "font").map((v): Famiglia => {
    const f = ogg(v, "font"), nome = str(f.nome, "nome del font");
    if (!NOME_FAMIGLIA.test(nome)) errore("nome del font");
    const facce = lista(f.facce, "file del font").map((w): Faccia => {
      const x = ogg(w, "file del font"), file = str(x.file, "file del font");
      if (!NOME_FONT.test(file)) errore("file del font");
      const pesoMin = num(x.pesoMin, "peso", 1), pesoMax = num(x.pesoMax, "peso", pesoMin);
      const faccia: Faccia = { file, pesoMin, pesoMax, corsivo: x.corsivo === true };
      if (x.intervallo !== undefined) {
        faccia.intervallo = str(x.intervallo, "intervallo");
        if (!/^U\+[0-9A-F?]+(-[0-9A-F]+)?(, ?U\+[0-9A-F?]+(-[0-9A-F]+)?)*$/i.test(faccia.intervallo)) errore("intervallo");
      }
      return faccia;
    });
    if (!facce.length) errore("font senza file");
    return { nome, generico: uno(f.generico, GENERICI, "tipo di font"), facce };
  });
  if (new Set(font.map((f) => f.nome)).size !== font.length) errore("font doppio");
  const caratteri = [...Object.keys(CARATTERI), ...font.map((f) => f.nome)];

  const pagineGrezze = lista(s.pagine, "pagine").map((v) => ogg(v, "pagina"));
  const idPagine = pagineGrezze.map((p) => str(p.id, "id della pagina"));
  if (!idPagine.length || new Set(idPagine).size !== idPagine.length || !idPagine.every((x) => /^p[1-9]\d{0,5}$/.test(x))) errore("id delle pagine");
  const lnk = (v: unknown): { link?: string } => {
    if (v === undefined) return {};
    if (typeof v !== "string" || !LINK.test(v)) errore(`link "${String(v)}"`);
    if (/^pagina:/i.test(v as string) && v !== "pagina:home" && !idPagine.includes((v as string).slice(7).split("-")[0])) errore(`il link porta a una pagina che non c'è (${String(v)})`);
    return { link: v as string };
  };

  // La versione 1 aveva un testo semplice, senza parole formattate.
  const leggiTratti = (e: Record<string, unknown>): Tratto[] =>
    e.tratti === undefined
      ? [{ testo: str(e.testo, "testo") }]
      : lista(e.tratti, "tratti").map((v) => {
          const t = ogg(v, "tratto"), r: Tratto = { testo: str(t.testo, "testo") };
          if (t.grassetto === true) r.grassetto = true;
          if (t.corsivo === true) r.corsivo = true;
          if (t.sottolineato === true) r.sottolineato = true;
          if (t.colore !== undefined) r.colore = col(t.colore, "colore");
          Object.assign(r, lnk(t.link));
          return r;
        });

  const visti = new Set<string>();
  // Le proprietà facoltative: se ci sono devono essere giuste, se non servono non si scrivono.
  type Regola = (v: unknown, cosa: string) => unknown;
  const vero: Regola = (v) => (v === true ? true : undefined);
  const tra = (min: number, max: number): Regola => (v, cosa) => Math.min(max, num(v, cosa, min));
  const scelta = (valori: readonly string[]): Regola => (v, cosa) => uno(v, valori, cosa);
  const REGOLE: Record<string, Regola> = {
    immagine: (v) => {
      const f = ogg(v, "immagine di sfondo"), velo = f.velo ? Math.min(95, num(f.velo, "velo", 0)) : 0;
      const par = f.parallasse ? Math.min(80, num(f.parallasse, "parallasse", 0)) : 0;
      return { ...(par ? { parallasse: par } : {}), file: img(f.file), modo: uno(f.modo ?? "copri", MODI_SFONDO, "modo dell'immagine di sfondo"), ...(f.ferma === true ? { ferma: true } : {}), ...(velo ? { velo } : {}) };
    },
    campo: (v) => (v === DATI || (typeof v === "string" && ID_CAMPO.test(v)) ? v : errore("campo della raccolta")), soloSe: (v) => (typeof v === "string" && ID_CAMPO.test(v) ? v : errore("campo della raccolta")),
    gruppi: (v) => (v === "" ? undefined : typeof v === "string" && ID_CAMPO.test(v) ? v : errore("campo dei gruppi")), alta: tra(0, 20000),
    solo: (v) => { const f = ogg(v, "filtro"); return f.campo ? { campo: str(f.campo, "campo del filtro"), valore: str(f.valore, "valore del filtro") } : undefined; },
    parallasse: (v, cosa) => tra(-100, 100)(v, cosa) || undefined, stile: (v) => (s.stili as { id?: unknown }[] | undefined)?.some((x) => x.id === v) ? v : undefined, usa: (v) => legami(v).usa,
    nome: (v) => str(v, "nome").trim().slice(0, 80) || undefined,
    gruppo: (v) => (typeof v === "string" && /^g[1-9]\d{0,8}$/.test(v) ? v : errore("gruppo")), bloccato: vero, fermo: vero, css: (v) => { const t = str(v, "CSS dell'elemento"); try { dichiarazioni(t); } catch (e) { errore((e as Error).message); } return t || undefined; },
    attr: (v) => { const a = ogg(v, "attributi"), nomi = Object.keys(a); for (const k of nomi) if (!/^[a-z][a-z0-9:_-]*$/i.test(k) || /^(id|href|src)$/i.test(k)) errore(`attributo ${k}`); return nomi.length ? Object.fromEntries(nomi.map((k) => [k, str(a[k], "attributi")])) : undefined; },
    azione: (v) => { const a = ogg(v, "azione"), chi = str(a.chi, "azione"); return { fa: uno(a.fa, AZIONI, "azione"), chi: /^([a-z]+-[1-9]\d{0,8}|cima)$/.test(chi) ? chi : errore("azione") }; },
    nuovaScheda: vero, nascosto: vero, davanti: vero, vuoto: vero,
    rotazione: tra(-360, 360), opacita: tra(0, 100), ombra: scelta(OMBRE), entrata: scelta(ENTRATE), entrataDurata: tra(0.05, 20), entrataRitardo: tra(0, 20),
    sopra: scelta(SOPRA), filtro: scelta(FILTRI), riempimento: scelta(RIEMPIMENTI), colore2: col, direzione: tra(-360, 360), angoli: tra(0, 20000), ingrandisci: vero,
  };
  const facoltative = (e: Record<string, unknown>, quali: string[]) =>
    Object.fromEntries(quali.flatMap((k) => { const v = e[k] === undefined || e[k] === null ? undefined : REGOLE[k](e[k], k); return v === undefined ? [] : [[k, v]]; }));
  const img = (v: unknown) => { const f = str(v, "file"); return NOME_IMMAGINE.test(f) ? f : errore("nome immagine"); };

  const fondo = (v: unknown): { fondo?: Fondo } => {
    if (v === undefined || v === null) return {};
    const f = facoltative(ogg(v, "sfondo"), ["riempimento", "colore2", "direzione", "immagine"]) as Fondo;
    return f.riempimento || f.immagine ? { fondo: f } : {};
  };
  const guide = (v: unknown) => {
    if (v === undefined) return {};
    const g = ogg(v, "guide"), x = lista(g.x, "guide").map((n) => num(n, "guida")), y = lista(g.y, "guide").map((n) => num(n, "guida"));
    return x.length + y.length ? { guide: { x, y } } : {};
  };
  const colori = s.colori === undefined ? [] : lista(s.colori, "colori del sito").map((v): ColoreSito => {
    const x = ogg(v, "colore del sito");
    return { id: /^c[1-9]\d{0,4}$/.test(str(x.id, "id")) ? x.id as string : errore("id del colore"), nome: str(x.nome, "nome del colore").trim().slice(0, 40) || "Colore", valore: col(x.valore, "colore") };
  });
  function legami(v: unknown): { usa?: Record<string, string> } {
    if (v === undefined || v === null) return {};
    const buoni = Object.entries(ogg(v, "colori usati")).filter(([k, x]) => /^[a-zA-Z0-9]{1,20}$/.test(k) && colori.some((y) => y.id === x)) as [string, string][];
    return buoni.length ? { usa: Object.fromEntries(buoni) } : {};
  }
  const stili = s.stili === undefined ? [] : lista(s.stili, "stili di testo").map((v): StileTesto => {
    const x = ogg(v, "stile di testo");
    return {
      id: /^s[1-9]\d{0,4}$/.test(str(x.id, "id")) ? x.id as string : errore("id dello stile"), nome: str(x.nome, "nome dello stile").trim().slice(0, 40) || "Stile",
      carattere: uno(x.carattere, caratteri, `carattere "${String(x.carattere)}" non presente nel progetto`), corpo: num(x.corpo, "corpo", 1), peso: Math.min(1000, num(x.peso, "peso", 1)),
      corsivo: x.corsivo === true, maiuscolo: x.maiuscolo === true, interlinea: num(x.interlinea, "interlinea", 0), spaziatura: num(x.spaziatura, "spaziatura"), colore: col(x.colore, "colore"), ...legami(x.usa),
    };
  });
  if (new Set([...colori, ...stili].map((x) => x.id)).size !== colori.length + stili.length) errore("due colori o due stili con lo stesso id");
  const leggiFoto = (v: unknown): Foto[] => lista(v, "foto").map((x) => { const f = ogg(x, "foto"); return { file: img(f.file), didascalia: str(f.didascalia ?? "", "didascalia") }; });
  const raccolte = s.raccolte === undefined ? [] : lista(s.raccolte, "raccolte").map((v): Raccolta => {
    const x = ogg(v, "raccolta"), id = str(x.id, "id"), diversi = (l: { id: string }[], cosa: string) => { if (new Set(l.map((y) => y.id)).size !== l.length) errore(`${cosa} con lo stesso id`); };
    if (!/^r[1-9]\d{0,4}$/.test(id)) errore("id della raccolta");
    const campi = lista(x.campi, "campi della raccolta").map((w): CampoRaccolta => {
      const c = ogg(w, "campo della raccolta");
      return { id: ID_CAMPO.test(str(c.id, "id")) ? c.id as string : errore("id del campo"), nome: str(c.nome, "nome del campo").trim().slice(0, 60) || "Campo", tipo: uno(c.tipo, TIPI_DATO, "tipo del campo") };
    });
    if (!campi.length || campi.length > MASSIMO_DATI || campi[0].tipo !== "riga") errore("campi della raccolta: il primo è il nome, una riga di testo");
    diversi(campi, "campi");
    const voci = lista(x.voci, "voci").map((w): Voce => {
      const y = ogg(w, "voce"), grezzi = ogg(y.valori, "valori della voce"), valori: Record<string, Valore> = {};
      for (const c of campi) {
        const z = grezzi[c.id];
        if (z === undefined || z === null || z === "") continue;
        if (c.tipo === "foto" || c.tipo === "galleria") { const f = leggiFoto(z).filter((q) => q.file !== SENZA_FOTO); if (f.length) valori[c.id] = c.tipo === "foto" ? f.slice(0, 1) : f; }
        else if (c.tipo === "lungo") valori[c.id] = leggiTratti(typeof z === "string" ? { testo: z } : { tratti: z });
        else if (c.tipo === "data") valori[c.id] = /^\d{4}-\d\d-\d\d$/.test(str(z, c.nome)) ? z as string : errore(`data "${String(z)}": serve anno-mese-giorno`);
        else if (c.tipo === "link") valori[c.id] = lnk(z).link!;
        else valori[c.id] = str(z, c.nome).slice(0, 2000);
      }
      return { id: /^v[1-9]\d{0,5}$/.test(str(y.id, "id")) ? y.id as string : errore("id della voce"), valori, ...(y.bozza === true ? { bozza: true as const } : {}) };
    });
    if (voci.length > MASSIMO_VOCI) errore("troppe voci");
    diversi(voci, "voci");
    return { id, nome: str(x.nome, "nome della raccolta").trim().slice(0, 60) || "Catalogo", campi, voci, blog: typeof x.blog === "boolean" ? x.blog : sembraBlog(campi), ...(typeof x.ordine === "string" && x.ordine ? { ordine: x.ordine } : {}), ...(x.alContrario === true ? { alContrario: true as const } : {}) };
  });
  if (new Set(raccolte.map((r) => r.id)).size !== raccolte.length) errore("raccolte con lo stesso id");
  const FASCIA = ["css", "attr", "bloccato", ...FACOLTATIVE.fascia]; // girata, sfumata o ferma non avrebbe senso
  const regole = (v: unknown) => { const t = str(v ?? "", "CSS"); try { blocchi(t); } catch (e) { errore((e as Error).message); } return t.trim() ? { css: t } : {}; };

  const leggiElementi = (grezzi: unknown) => lista(grezzi, "mancano gli elementi").map((v): Elemento => {
    const e = ogg(v, "elemento");
    const tipo = uno(e.tipo, TIPI_ELEMENTO, "tipo");
    const id = str(e.id, "id");
    if (!new RegExp(`^${tipo}-[1-9][0-9]{0,8}$`).test(id) || visti.has(id)) errore("id");
    visti.add(id);
    if (tipo === "fascia") // va sempre da un bordo all'altro: qui la larghezza vale 100%
      return { id, tipo, x: 0, y: num(e.y, "y"), larghezza: 100, altezza: num(e.altezza, "altezza", 1), colore: col(e.colore, "colore"), ...facoltative(e, FASCIA) };
    const base = { id, x: num(e.x, "x"), y: num(e.y, "y"), larghezza: num(e.larghezza, "larghezza", 1), ...lnk(e.link), ...facoltative(e, FACOLTATIVE.tutti), ...facoltative(e, FACOLTATIVE[tipo]) };
    switch (tipo) {
      case "testo":
        return {
          ...base, tipo, tratti: leggiTratti(e),
          ruolo: uno(e.ruolo, ["h1", "h2", "p"] as const, "ruolo"),
          carattere: uno(e.carattere, caratteri, `carattere "${String(e.carattere)}" non presente nel progetto`),
          corpo: num(e.corpo, "corpo", 1),
          peso: e.peso === undefined ? (e.grassetto === true ? 700 : 400) : Math.min(1000, num(e.peso, "peso", 1)),
          corsivo: e.corsivo === true, sottolineato: e.sottolineato === true, maiuscolo: e.maiuscolo === true,
          interlinea: num(e.interlinea ?? 1.3, "interlinea", 0), spaziatura: num(e.spaziatura ?? 0, "spaziatura"),
          allineamento: uno(e.allineamento, ["left", "center", "right", "justify"] as const, "allineamento"),
          colore: col(e.colore, "colore"),
        };
      case "immagine":
        return { ...base, tipo, file: img(e.file), altezza: num(e.altezza, "altezza", 1), descrizione: str(e.descrizione, "descrizione") };
      case "galleria":
        return {
          ...base, tipo, altezza: num(e.altezza, "altezza", 1),
          foto: leggiFoto(e.foto),
          disposizione: uno(e.disposizione, DISPOSIZIONI, "disposizione"), colonne: Math.min(20, Math.round(num(e.colonne, "colonne", 1))),
          spazio: num(e.spazio, "spazio", 0), angoli: num(e.angoli, "angoli", 0), didascalie: e.didascalie === true, ingrandisci: e.ingrandisci === true,
          secondi: num(e.secondi ?? 0, "secondi", 0),
        };
      case "confronto":
        return {
          ...base, tipo, altezza: num(e.altezza, "altezza", 1), file: img(e.file), file2: img(e.file2),
          descrizione: str(e.descrizione, "descrizione"), descrizione2: str(e.descrizione2, "descrizione"), angoli: num(e.angoli, "angoli", 0),
        };
      case "media": {
        const file = str(e.file, "file"), esterno = str(e.esterno, "indirizzo del video");
        if (file ? !NOME_MEDIA.test(file) : !videoEsterno(esterno)) errore("video: serve un file, o un indirizzo di YouTube o Vimeo");
        return {
          ...base, tipo, altezza: num(e.altezza, "altezza", 1), file, esterno: file ? "" : esterno, descrizione: str(e.descrizione, "descrizione"),
          comandi: e.comandi === true, automatico: e.automatico === true, ripeti: e.ripeti === true, angoli: num(e.angoli, "angoli", 0),
        };
      }
      case "modulo": {
        const destinatario = str(e.destinatario ?? "", "destinatario"), servizio = str(e.servizio ?? "", "servizio");
        if (destinatario && !EMAIL.test(destinatario)) errore("email del modulo");
        const mittente = str(e.mittente ?? "", "mittente");
        if (mittente && (mittente.length > 200 || !MITTENTE.test(mittente))) errore("casella da cui partono i messaggi del modulo");
        if (servizio && !/^https:\/\/[^\s"<>]+$/i.test(servizio)) errore("indirizzo del servizio per il modulo, che deve cominciare con https://");
        return {
          ...base, tipo, invia: str(e.invia, "testo del pulsante"), grazie: str(e.grazie, "ringraziamento"), invio: uno(e.invio, ["php", "servizio"] as const, "invio"), destinatario, mittente, servizio,
          campi: lista(e.campi, "campi").map((v): CampoModulo => {
            const c = ogg(v, "campo"), opzioni = c.opzioni === undefined ? [] : lista(c.opzioni, "opzioni").map((o) => str(o, "opzione"));
            return { nome: str(c.nome, "nome del campo"), tipo: uno(c.tipo, TIPI_CAMPO, "tipo di campo"), obbligatorio: c.obbligatorio === true, ...(c.tipo === "scelta" ? { opzioni } : {}) };
          }),
          carattere: uno(e.carattere, caratteri, `carattere "${String(e.carattere)}" non presente nel progetto`), corpo: num(e.corpo, "corpo", 1), peso: Math.min(1000, num(e.peso, "peso", 1)),
          colore: col(e.colore, "colore"), sfondo: col(e.sfondo, "sfondo"), angoli: num(e.angoli, "angoli", 0),
        };
      }
      case "tabella": {
        const colonne = lista(e.colonne, "colonne").map((v): ColonnaTabella => {
          const c = ogg(v, "colonna");
          return {
            larghezza: num(c.larghezza ?? 1, "larghezza della colonna", 0.1), ...(c.allineamento === "center" || c.allineamento === "right" ? { allineamento: c.allineamento } : {}),
            ...(c.corpo ? { corpo: num(c.corpo, "corpo", 1) } : {}), ...(c.peso ? { peso: Math.min(1000, num(c.peso, "peso", 1)) } : {}), ...(c.colore ? { colore: col(c.colore, "colore") } : {}),
          };
        });
        const righe = lista(e.righe, "righe").map((v): RigaTabella => {
          const r = ogg(v, "riga"), celle = lista(r.celle, "celle").map((c) => str(c, "cella"));
          if (celle.length > colonne.length) errore("una riga ha più celle delle colonne");
          return { celle: colonne.map((_, i) => celle[i] ?? ""), ...lnk(r.link) };
        });
        if (!colonne.length || colonne.length > MASSIMO_COLONNE || !righe.length || righe.length > MASSIMO_RIGHE) errore("righe o colonne della tabella");
        return {
          ...base, tipo, righe, colonne, intestazione: e.intestazione === true,
          carattere: uno(e.carattere, caratteri, `carattere "${String(e.carattere)}" non presente nel progetto`), corpo: num(e.corpo, "corpo", 1), peso: Math.min(1000, num(e.peso, "peso", 1)),
          colore: col(e.colore, "colore"), coloreSopra: col(e.coloreSopra, "colore col mouse sopra"), linea: num(e.linea, "linea", 0), coloreLinea: col(e.coloreLinea, "colore della linea"), spazio: num(e.spazio, "spazio", 0),
        };
      }
      case "riservata":
        return {
          ...base, tipo, altezza: num(e.altezza, "altezza", 1), titolo: str(e.titolo, "titolo"),
          carattere: uno(e.carattere, caratteri, `carattere "${String(e.carattere)}" non presente nel progetto`), corpo: num(e.corpo, "corpo", 1), peso: Math.min(1000, num(e.peso, "peso", 1)),
          colore: col(e.colore, "colore"), sfondo: col(e.sfondo, "sfondo"), angoli: num(e.angoli, "angoli", 0),
        };
      case "raccolta":
        return {
          ...base, tipo, raccolta: str(e.raccolta, "raccolta"), disposizione: uno(e.disposizione, VISTE, "disposizione"), colonne: Math.min(20, Math.round(num(e.colonne, "colonne", 1))), spazio: num(e.spazio, "spazio", 0),
          foto: str(e.foto ?? "", "campo della foto"), altezzaFoto: num(e.altezzaFoto, "altezza della foto", 1), intera: e.intera === true, mostra: lista(e.mostra, "campi da mostrare").map((x) => str(x, "campo")), massimo: Math.round(num(e.massimo ?? 0, "massimo", 0)),
          carattere: uno(e.carattere, caratteri, `carattere "${String(e.carattere)}" non presente nel progetto`), corpo: num(e.corpo, "corpo", 1), peso: Math.min(1000, num(e.peso, "peso", 1)),
          colore: col(e.colore, "colore"), coloreSopra: col(e.coloreSopra, "colore col mouse sopra"), sfondo: col(e.sfondo, "sfondo"), bordo: num(e.bordo, "bordo", 0), coloreBordo: col(e.coloreBordo, "colore bordo"), angoli: num(e.angoli, "angoli", 0), margine: num(e.margine, "margine", 0),
        };
      case "menu":
        return {
          ...base, tipo, altezza: num(e.altezza, "altezza", 1), carattere: uno(e.carattere, caratteri, `carattere "${String(e.carattere)}" non presente nel progetto`),
          corpo: num(e.corpo, "corpo", 1), peso: Math.min(1000, num(e.peso, "peso", 1)), colore: col(e.colore, "colore"), coloreQui: col(e.coloreQui, "colore della pagina aperta"),
          spazio: num(e.spazio, "spazio", 0), verticale: e.verticale === true,
        };
      case "contatore": {
        const cifra = (v: unknown, cosa: string, da: number, a: number) => (Number.isInteger(v) && (v as number) >= da && (v as number) <= a ? (v as number) : errore(cosa));
        return {
          ...base, tipo, etichetta: str(e.etichetta ?? "", "etichetta"), aspetto: uno(e.aspetto, ASPETTI_CONTATORE, "aspetto del contatore"),
          minimo: cifra(e.minimo, "numero di cifre, da 1 a 9", 1, 9), partenza: cifra(e.partenza, "numero di partenza", 0, 999_999_999), allineamento: uno(e.allineamento, ["left", "center", "right"] as const, "allineamento"),
          carattere: uno(e.carattere, caratteri, `carattere "${String(e.carattere)}" non presente nel progetto`), corpo: num(e.corpo, "corpo", 1), peso: Math.min(1000, num(e.peso, "peso", 1)),
          colore: col(e.colore, "colore"), coloreCifre: col(e.coloreCifre, "colore delle cifre"), sfondo: col(e.sfondo, "sfondo"), angoli: num(e.angoli, "angoli", 0),
        };
      }
      case "social":
        return {
          ...base, tipo, profili: lista(e.profili, "profili").slice(0, 40).map((x): Profilo => {
            const p = ogg(x, "profilo"), rete = uno(p.rete, NOMI_RETI, `social "${String(p.rete)}"`), indirizzo = indirizzoSocial(rete, str(p.indirizzo ?? "", "indirizzo"));
            return { rete, indirizzo: indirizzo ?? errore(`l'indirizzo di ${RETI[rete].nome}, "${String(p.indirizzo)}"`) };
          }),
          forma: uno(e.forma, FORME, "forma"), marca: e.marca === true, misura: num(e.misura, "misura", 4), spazio: num(e.spazio, "spazio", 0), verticale: e.verticale === true,
          allineamento: uno(e.allineamento, ["left", "center", "right"] as const, "allineamento"), colore: col(e.colore, "colore"), sfondo: col(e.sfondo, "sfondo"), coloreSopra: col(e.coloreSopra, "colore col mouse sopra"),
        };
      case "codice":
        return { ...base, tipo, altezza: num(e.altezza, "altezza", 1), html: str(e.html, "codice") };
      case "pulsante":
        return {
          ...base, tipo, altezza: num(e.altezza, "altezza", 1), testo: str(e.testo, "testo"),
          carattere: uno(e.carattere, caratteri, `carattere "${String(e.carattere)}" non presente nel progetto`),
          corpo: num(e.corpo, "corpo", 1), peso: Math.min(1000, num(e.peso, "peso", 1)), colore: col(e.colore, "colore"),
          sfondo: col(e.sfondo, "sfondo"), sfondoSopra: col(e.sfondoSopra, "sfondo col mouse sopra"),
          bordo: num(e.bordo, "bordo", 0), coloreBordo: col(e.coloreBordo, "colore bordo"), angoli: num(e.angoli, "angoli", 0),
        };
      case "riquadro":
        return {
          ...base, tipo, altezza: num(e.altezza, "altezza", 1), colore: col(e.colore, "colore"),
          bordo: num(e.bordo, "bordo", 0), coloreBordo: col(e.coloreBordo, "colore bordo"), angoli: num(e.angoli, "angoli", 0),
        };
    }
  });
  const intero = (v: unknown, cosa: string, da: number, a: number) => (Number.isInteger(v) && (v as number) >= da && (v as number) <= a ? (v as number) : errore(cosa));
  const riservata = (v: unknown): { riservata?: Riservata } => {
    if (v === undefined) return {};
    const a = ogg(v, "area riservata"), utente = str(a.utente, "nome utente");
    if (!utente || utente.length > 100 || /[\0-\x1f]/.test(utente)) errore("nome utente dell'area riservata");
    for (const [k, regola] of [["sale", /^[0-9a-f]{32}$/], ["impronta", /^[0-9a-f]{128}$/], ["segreto", /^[0-9a-f]{32}$/]] as const) if (!regola.test(str(a[k], k))) errore(`area riservata (${k})`);
    return { riservata: { attiva: a.attiva === true, utente, sale: a.sale as string, giri: intero(a.giri, "giri", 100_000, 5_000_000), impronta: a.impronta as string, segreto: a.segreto as string, spazio: intero(a.spazio, "spazio", 1, 100_000),
      ...(a.cartella === undefined ? {} : { cartella: cartellaSulServer(str(a.cartella, "cartella dell'area riservata"), "") || errore("cartella dell'area riservata") }) } };
  };
  const area = riservata(s.riservata);
  if (!area.riservata?.attiva && pagineGrezze.some((p) => p.riservata === true)) errore("una pagina è riservata, ma l'area riservata è spenta. L'accende la persona dal menù Sito");
  const letto: Sito = {
    versione: 4, ...area, lingua: /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i.test(str(s.lingua, "lingua")) ? s.lingua as string : errore("lingua"),
    indirizzo: s.indirizzo === "" || (typeof s.indirizzo === "string" && /^https?:\/\/[^\s"<>]+$/i.test(s.indirizzo)) ? s.indirizzo as string : errore("indirizzo del sito"),
    ...(s.icona === undefined ? {} : { icona: img(s.icona) }), ...regole(s.css), ...(colori.length ? { colori } : {}), ...(stili.length ? { stili } : {}), ...(raccolte.length ? { raccolte } : {}), font, comuni: leggiElementi(s.comuni),
    pagine: pagineGrezze.map((p) => ({
      id: p.id as string, nome: str(p.nome, "nome della pagina"), titolo: str(p.titolo, "titolo"), larghezza: num(p.larghezza, "larghezza", 100),
      altezza: num(p.altezza, "altezza", 100), sfondo: col(p.sfondo, "sfondo"), ...legami(p.usa), ...fondo(p.fondo),
      ...(p.descrizione ? { descrizione: str(p.descrizione, "descrizione") } : {}), ...(p.condivisione ? { condivisione: img(p.condivisione) } : {}),
      ...regole(p.css), ...(p.testa ? { testa: str(p.testa, "testata") } : {}), ...(p.finestra === true ? { finestra: true as const } : {}), ...(p.finestraDopo ? { finestraDopo: num(p.finestraDopo, "secondi", 0) } : {}),
      ...(p.fuoriMenu === true ? { fuoriMenu: true as const } : {}), ...(p.nascosta === true ? { nascosta: true as const } : {}), ...(p.riservata === true ? { riservata: true as const } : {}), ...(typeof p.raccolta === "string" ? { raccolta: p.raccolta } : {}), ...(typeof p.voce === "string" ? { voce: p.voce } : {}), ...guide(p.guide), elementi: leggiElementi(p.elementi),
    })),
  };
  sistemaRaccolte(letto);
  return letto;
}
