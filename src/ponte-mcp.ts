// SPDX-License-Identifier: GPL-3.0-only
// Il piccolo programma che Claude avvia: parla MCP con Claude e passa le richieste all'editor.
// Funziona anche a editor chiuso: in quel caso spiega a Claude come farlo aprire.
import { NOMI_RETI } from "./icone-social.js";
import { FORME } from "./social.js";
import { connect } from "node:net";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { AZIONI, DISPOSIZIONI, ENTRATE, FILTRI, OMBRE, RIEMPIMENTI, SOPRA, TIPI_CAMPO } from "./modello.js";
import { TIPI_DATO } from "./raccolte.js";
import { percorsoPresa } from "./presa.js";

type Contenuto = { type: "text"; text: string } | { type: "image"; mimeType: string; data: string };

function chiedi(strumento: string, argomenti: unknown): Promise<Contenuto[]> {
  return new Promise((si, no) => {
    let arrivato = "";
    const filo = connect(percorsoPresa(), () => filo.write(JSON.stringify({ strumento, argomenti }) + "\n"));
    filo.setEncoding("utf8");
    filo.setTimeout(120000, () => { filo.destroy(); no(new Error("L'editor non ha risposto in tempo.")); });
    filo.on("error", () => no(new Error(
      "VisiWeb non è raggiungibile. Chiedi alla persona di aprirlo e di attivare \"Permetti a Claude di usare l'editor\" dal pulsante Claude in alto.")));
    filo.on("data", (d: string) => { arrivato += d; });
    filo.on("end", () => {
      try {
        const r = JSON.parse(arrivato) as { contenuto: Contenuto[] } | { errore: string };
        if ("errore" in r) no(new Error(r.errore)); else si(r.contenuto);
      } catch { no(new Error("Risposta incompleta dall'editor.")); }
    });
  });
}

const server = new McpServer({ name: "editor-visivo", version: "1.8.0" }, {
  instructions:
    "VisiWeb disegna una pagina web a posizioni fisse, in pixel, con l'origine in alto a sinistra. " +
    "Il sito ha una o più pagine: gli strumenti lavorano su quella aperta, che cambi con vai_a_pagina. " +
    "Per intestazioni e menu ripetuti usa ovunque: true. I link tra pagine si scrivono \"pagina:ID\", o \"pagina:home\" per quella di ingresso. Il tipo menu elenca da solo tutte le pagine. " +
    "Per dividere la pagina usa le fasce: il loro colore arriva ai bordi dello schermo, e contengono ciò che ci sta sopra. Mettile una sotto l'altra dando y e altezza (x e larghezza non servono); se poi ne cambi y o altezza con modifica_elementi, il contenuto e ciò che sta sotto la seguono. " +
    "Per schede tecniche ed elenchi usa tabella, non tanti testi: una riga con link si clicca tutta. " +
    "Per cose che si ripetono con gli stessi campi (una collezione, un catalogo, articoli) usa una raccolta. Alla persona non dire mai \"raccolta\": per lei gli articoli sono il Blog, tutto il resto un Catalogo, e li trova nel menù Sito. La crei con modifica_raccolta e crea_scheda, disegni una sola pagina, la scheda, legando gli elementi ai campi con campo, e sul sito nasce una pagina per ogni voce. L'elemento di tipo raccolta ne fa l'elenco e si aggiorna da solo. " +
    "Per gallerie, confronti e video carica prima i file con carica_file. Prima di finire usa controlla_sito. " +
    "Per far scaricare un PDF o un altro file, caricalo con carica_file e usa il link \"file:nome.pdf\". " +
    "Il tipo riservata è il riquadro da cui la persona entra con la password, carica e scarica i suoi file: si può usare solo se ha attivato l'area riservata. " +
    "Il contatore di visite conta con PHP solo sul sito pubblicato, e solo le pagine in cui si trova; un visitatore vale una volta al giorno. " +
    "Non puoi pubblicare il sito: lo fa la persona dal pulsante Pubblica. " +
    "Comincia da leggi_pagina. Dopo le modifiche guarda il risultato con schermata e correggi sovrapposizioni e testi tagliati. " +
    "La persona vede ogni modifica dal vivo e può annullarla. Salva solo se te lo chiede.",
});

const numero = z.number(), colore = z.string().describe("#rrggbb");
const tratto = z.object({
  testo: z.string(), grassetto: z.literal(true).optional(), corsivo: z.literal(true).optional(),
  sottolineato: z.literal(true).optional(), colore: colore.optional(), link: z.string().optional().describe("Come il link degli elementi, ma completo di https:, mailto: o tel:"),
});
const posto = {
  x: numero.optional(), y: numero.optional(), larghezza: numero.optional(),
  link: z.string().optional().describe("\"pagina:ID\", \"file:nome.pdf\" per scaricare un file caricato, un indirizzo web, un'email o un telefono. Vuoto per toglierlo"),
  ovunque: z.boolean().optional().describe("Presente in tutte le pagine, sotto agli altri elementi"),
};
const aspettoTesto = {
  testo: z.string().optional().describe("Testo semplice; \\n va a capo"),
  tratti: z.array(tratto).optional().describe("Al posto di testo, quando alcune parole hanno un aspetto diverso"),
  ruolo: z.enum(["h1", "h2", "p"]).optional(),
  carattere: z.string().optional().describe("Un font di sistema o del progetto, come elencati da leggi_pagina"),
  corpo: numero.optional().describe("Grandezza in px"),
  peso: numero.optional().describe("Da 100 a 900: 400 normale, 700 grassetto"),
  corsivo: z.boolean().optional(), sottolineato: z.boolean().optional(), maiuscolo: z.boolean().optional(),
  interlinea: numero.optional().describe("Moltiplicatore, per esempio 1.3"),
  spaziatura: numero.optional().describe("Spazio tra le lettere, in px"),
  allineamento: z.enum(["left", "center", "right", "justify"]).optional(),
};
const effetti = {
  rotazione: numero.nullish().describe("Gradi. Per tutti gli effetti, null li toglie"), opacita: numero.nullish().describe("Da 0 a 100"),
  ombra: z.enum(OMBRE).nullish(), entrata: z.enum(ENTRATE).nullish().describe("Animazione quando diventa visibile"),
  entrataDurata: numero.nullish().describe("Secondi"), entrataRitardo: numero.nullish().describe("Secondi"),
  campo: z.string().nullish().describe("In una scheda: id del campo della voce che l'elemento mostra (f2), o \"dati\" per una tabella con tutti i campi brevi. Per testo, immagine, galleria, pulsante e tabella"),
  soloSe: z.string().nullish().describe("In una scheda: c'è solo se la voce ha quel campo"),
  sopra: z.enum(SOPRA).nullish().describe("Cosa fa con il mouse sopra"),
  davanti: z.literal(true).nullish().describe("Sopra a tutto: utile per ciò che sta in tutte le pagine"),
  parallasse: numero.nullish().describe("Da -100 a 100: quanto resta indietro mentre la pagina scorre. 30 sembra lontano, -20 vicino. Per lo sfondo di una fascia sta in immagine"),
  usa: z.record(z.string(), z.string()).nullish().describe("Lega una proprietà a un colore del sito, per esempio { colore: \"c1\" }: il valore della proprietà deve essere uguale a quello del colore"),
  stile: z.string().nullish().describe("Testo: id di uno stile di testo del sito. Le proprietà vanno scritte lo stesso"),
  fermo: z.literal(true).nullish().describe("Resta alla stessa altezza mentre la pagina scorre"), bloccato: z.literal(true).nullish(),
  gruppo: z.string().nullish().describe("g1, g2...: chi ha lo stesso si sceglie insieme"),
  filtro: z.enum(FILTRI).nullish().describe("Per immagini e gallerie"),
};
const fotoSfondo = z.object({ file: z.string(), modo: z.enum(["copri", "larga", "ripeti"]).describe("copri: riempie, e per una pagina resta ferma sullo schermo. larga: tutta larghezza, in cima. ripeti: trama"), ferma: z.literal(true).optional().describe("Non scorre con la pagina"), parallasse: numero.optional().describe("Solo fasce, da 0 a 80: scorre più lenta"), velo: numero.optional().describe("Da 0 a 95: quanto colore di sfondo le sta sopra, perché i testi si leggano") });
const aspettoSpeciale = {
  immagine: fotoSfondo.nullish().describe("Fascia: immagine di sfondo, vince su riempimento"),
  vuoto: z.literal(true).nullish().describe("Riquadro trasparente"), riempimento: z.enum(RIEMPIMENTI).nullish().describe("Riquadro: sfumatura o trama da colore a colore2"),
  colore2: colore.nullish(), direzione: numero.nullish().describe("Gradi della sfumatura lineare"),
  foto: z.array(z.object({ file: z.string(), didascalia: z.string().optional() })).optional().describe("Galleria"),
  disposizione: z.enum(DISPOSIZIONI).optional().describe("Galleria: muratura mostra le foto intere"), spazio: numero.optional().describe("Tra le foto, tra le voci del menù, o sopra e sotto al testo nelle righe di una tabella"),
  colonne: z.union([numero, z.array(z.object({ larghezza: numero.describe("In parti: 1 e 3 vuol dire un quarto e tre quarti"), allineamento: z.enum(["center", "right"]).optional(), corpo: numero.optional(), peso: numero.optional(), colore: colore.optional() }))]).optional().describe("Galleria: quante. Tabella: l'elenco delle colonne con il loro aspetto"),
  didascalie: z.boolean().optional(), ingrandisci: z.boolean().optional().describe("Un clic apre la foto a tutto schermo"), secondi: numero.optional().describe("Galleria a scorrimento: avanza da sola"),
  file: z.string().optional().describe("Confronto: la prima immagine. Media: il file"), file2: z.string().optional().describe("Confronto: la seconda immagine"), descrizione2: z.string().optional(),
  esterno: z.string().optional().describe("Media: indirizzo di YouTube o Vimeo"), comandi: z.boolean().optional(), automatico: z.boolean().optional(), ripeti: z.boolean().optional(),
  coloreQui: colore.optional().describe("Menù: la pagina aperta"), verticale: z.boolean().optional().describe("Menù"),
  azione: z.object({ fa: z.enum(AZIONI), chi: z.string() }).nullish().describe("Al clic, al posto di link: vai a un punto della pagina, mostra o nascondi, suona o ferma un audio o video. chi è l'id di un elemento della stessa pagina, o cima. Per testo, immagine, riquadro, pulsante"),
  nuovaScheda: z.literal(true).nullish().describe("Il link a un altro sito, o a un file, si apre in una nuova scheda"), nascosto: z.literal(true).nullish().describe("Nascosto finché un'azione mostra non lo fa comparire"),
  css: z.string().nullish().describe("Dichiarazioni CSS in più, una per riga: vincono su quelle generate"), attr: z.record(z.string(), z.string()).nullish().describe("Altri attributi HTML, class compresa"),
  campi: z.array(z.object({ nome: z.string(), tipo: z.enum(TIPI_CAMPO), obbligatorio: z.boolean().optional(), opzioni: z.array(z.string()).optional() })).optional().describe("Modulo di contatto"),
  invio: z.enum(["php", "servizio"]).optional().describe("Modulo: email dal server con PHP, o servizio esterno"), destinatario: z.string().optional().describe("Modulo php: chiedi l'email alla persona"), mittente: z.string().optional().describe("Modulo php: la casella da cui partono i messaggi, che deve esistere sul dominio del sito; vuoto per sito@dominio. Chiedila alla persona"), servizio: z.string().optional(),
  grazie: z.string().optional(), invia: z.string().optional().describe("Modulo: testo del pulsante"),
  etichetta: z.string().optional().describe("Contatore di visite: la scritta davanti al numero"), aspetto: z.enum(["cifre", "testo"]).optional().describe("Contatore: ogni cifra in una casella come nei siti di una volta, o un numero semplice"), partenza: numero.optional().describe("Contatore: da che numero comincia; chiedilo alla persona"), minimo: numero.optional().describe("Contatore: quante cifre almeno"), coloreCifre: colore.optional().describe("Contatore a cifre; sfondo è il colore delle caselle"),
  profili: z.array(z.object({ rete: z.enum(NOMI_RETI as [string, ...string[]]), indirizzo: z.string().describe("Nome utente o indirizzo del profilo: chiedilo alla persona, non inventarlo") })).optional().describe("Social"),
  forma: z.enum(FORME).optional().describe("Social: solo il segno, in un tondo o in un quadro"), marca: z.boolean().optional().describe("Social: con i colori di ogni social"), misura: numero.optional().describe("Social: px di ogni icona"),
  titolo: z.string().optional().describe("Area riservata"),
  nome: z.string().nullish().describe("Fascia: per ritrovarla"),
  righe: z.array(z.object({ celle: z.array(z.string()), link: z.string().optional().describe("Completo di https:, mailto:, tel: o pagina:") })).optional().describe("Tabella"),
  intestazione: z.boolean().optional().describe("Tabella: la prima riga fa da titolo"), coloreSopra: colore.optional().describe("Tabella: righe con link, col mouse sopra"),
  linea: numero.optional().describe("Tabella: spessore della linea sopra ogni riga"), coloreLinea: colore.optional(),
  raccolta: z.string().optional().describe("Elenco di una raccolta: il suo id, r1"), altezzaFoto: numero.optional().describe("Elenco di una raccolta"), intera: z.boolean().optional().describe("Elenco di una raccolta: foto senza tagli"),
  mostra: z.array(z.string()).optional().describe("Elenco di una raccolta: id dei campi sotto al nome"), gruppi: z.string().nullish().describe("Elenco di una raccolta: id del campo che la divide, per esempio la marca"),
  solo: z.object({ campo: z.string(), valore: z.string() }).nullish().describe("Elenco di una raccolta: solo le voci con quel valore"), massimo: numero.optional().describe("Elenco di una raccolta: 0 tutte"), margine: numero.optional().describe("Elenco di una raccolta: intorno ai testi"),
  html: z.string().optional().describe("Elemento codice: HTML libero"),
};
const aspettoRiquadro = {
  sfondo: colore.optional().describe("Solo per i pulsanti"), sfondoSopra: colore.optional().describe("Solo per i pulsanti: sfondo quando ci passa il mouse"),
  altezza: numero.optional().describe("Non vale per i testi: la loro altezza dipende dal contenuto"),
  colore: colore.optional().describe("Colore del testo o del riquadro, #rrggbb"),
  bordo: numero.optional(), coloreBordo: colore.optional(), angoli: numero.optional().describe("Raggio degli angoli in px"),
};

function strumento(nome: string, description: string, inputSchema: z.ZodRawShape, soloLettura = false) {
  server.registerTool(nome, {
    description, inputSchema,
    annotations: { readOnlyHint: soloLettura, destructiveHint: false, openWorldHint: nome === "aggiungi_font" },
  }, async (argomenti: Record<string, unknown>) => {
    try {
      return { content: await chiedi(nome, argomenti) };
    } catch (e) {
      return { isError: true, content: [{ type: "text" as const, text: (e as Error).message }] };
    }
  });
}

strumento("leggi_pagina", "Legge il progetto: elenco delle pagine, pagina aperta, elementi con posizione e misure (dal più in basso al più in alto), font, elemento scelto dalla persona, progetti recenti.", {}, true);
strumento("leggi_codice", "Legge l'HTML e il CSS della pagina aperta.", {}, true);
strumento("schermata", "Fotografa la pagina come la vedrà chi visita il sito.", {
  da_y: numero.optional().describe("Da che altezza partire, in px"), altezza: numero.optional().describe("Quanti px fotografare, al massimo 2400"),
}, true);
strumento("aggiungi_elementi", "Aggiunge testi, riquadri, pulsanti, fasce, tabelle, gallerie, confronti prima/dopo, video o audio (media) e codice HTML alla pagina aperta, sopra quelli esistenti. Restituisce gli id.", {
  elementi: z.array(z.object({ tipo: z.enum(["testo", "riquadro", "pulsante", "galleria", "confronto", "media", "codice", "menu", "modulo", "fascia", "tabella", "riservata", "raccolta", "social", "contatore"]), ...posto, ...aspettoTesto, ...aspettoRiquadro, ...effetti, ...aspettoSpeciale, descrizione: z.string().optional() })).min(1),
});
strumento("aggiungi_immagine", "Aggiunge un'immagine da un file sul computer, oppure dai suoi dati.", {
  percorso: z.string().optional().describe("Percorso completo del file"),
  dati_base64: z.string().optional(), nome: z.string().optional().describe("Nome del file con estensione, insieme a dati_base64"),
  ...posto, ...effetti, angoli: numero.optional(), ingrandisci: z.literal(true).optional().describe("Un clic la mostra a tutto schermo"),
  altezza: numero.optional().describe("Se manca, segue le proporzioni"),
  descrizione: z.string().optional().describe("Per chi non vede l'immagine"),
});
strumento("modifica_elementi", "Cambia le proprietà di uno o più elementi. Indica solo quelle da cambiare.", {
  modifiche: z.array(z.object({ id: z.string(), ...posto, ...aspettoTesto, ...aspettoRiquadro, ...effetti, ...aspettoSpeciale, descrizione: z.string().optional() })).min(1),
});
strumento("elimina_elementi", "Elimina elementi dalla pagina. Si può annullare.", { id: z.array(z.string()).min(1) });
strumento("sposta_livello", "Porta un elemento sopra o sotto gli altri.", { id: z.string(), livello: z.number().int().min(0).describe("0 è il più in basso") });
strumento("modifica_pagina", "Cambia nome, titolo, misure, sfondo o posizione della pagina aperta. La prima pagina è quella di ingresso.", {
  nome: z.string().optional().describe("Da qui viene il nome del file"), posizione: z.number().int().min(0).optional().describe("0 è la prima"),
  titolo: z.string().optional(), larghezza: numero.optional(), altezza: numero.optional(), sfondo: colore.optional(),
  fondo: z.object({ riempimento: z.enum(RIEMPIMENTI).optional(), colore2: colore.optional(), direzione: numero.optional(), immagine: fotoSfondo.optional() }).nullish().describe("Sfumatura, trama o immagine di sfondo, a partire dal colore sfondo. null la toglie"),
  descrizione: z.string().optional().describe("Per i motori di ricerca"), condivisione: z.string().optional().describe("File di un'immagine del progetto"), nascosta: z.boolean().optional(), riservata: z.literal(true).optional().describe("Si apre solo con la password"), fuoriMenu: z.boolean().optional(), voce: z.string().optional().describe("Solo in una scheda: la voce da mostrare mentre la si disegna"),
  finestra: z.boolean().optional().describe("I link a questa pagina la aprono come finestra sopra alle altre"), finestraDopo: numero.optional().describe("Si apre da sola sulla pagina di ingresso dopo questi secondi"),
  css: z.string().optional().describe("Regole CSS libere per questa pagina"), testa: z.string().optional().describe("HTML in più nella testata"),
});
strumento("leggi_raccolta", "Legge tutte le voci di una raccolta, con i valori dei campi.", { id: z.string() }, true);
strumento("modifica_raccolta", "Crea o cambia una raccolta: nome, campi, ordine e voci. Senza id ne crea una nuova. Le voci senza id si aggiungono, le altre cambiano solo nei valori indicati.", {
  id: z.string().optional(), nome: z.string().optional(), blog: z.boolean().optional().describe("Solo creando: true per gli articoli di un blog, con i campi già pronti; altrimenti è un catalogo"),
  campi: z.array(z.object({ id: z.string().optional(), nome: z.string(), tipo: z.enum(TIPI_DATO) })).optional().describe("Tutti i campi, nell'ordine: chi manca si toglie. Il primo è il nome della voce, di tipo riga. scelta è una categoria, come la marca"),
  ordine: z.string().optional().describe("Il campo che ordina le voci; vuoto per l'ordine in cui sono"), alContrario: z.boolean().optional(),
  voci: z.array(z.object({ id: z.string().optional(), bozza: z.boolean().optional(), valori: z.record(z.string(), z.unknown()).optional().describe("Nome del campo e valore: testo; data anno-mese-giorno; per foto e galleria i nomi di file caricati con carica_file, anche come { file, didascalia }") })).optional(),
  elimina_voci: z.array(z.string()).optional(), crea_scheda: z.boolean().optional().describe("Crea la pagina della scheda, già legata ai campi, da ridisegnare"),
});
strumento("carica_file", "Mette nel progetto un'immagine, un video, un audio o un documento da scaricare (PDF, zip, Word, Excel...) e ne dice il nome, da usare poi negli elementi.", {
  percorso: z.string().optional().describe("Percorso completo del file"), dati_base64: z.string().optional(), nome: z.string().optional().describe("Con estensione, insieme a dati_base64"),
});
strumento("modifica_sito", "Cambia lingua, indirizzo, icona, colori e stili di testo del sito. Un colore o uno stile con un id che c'è già cambia in tutto il sito; senza id se ne aggiunge uno.", {
  colori: z.array(z.object({ id: z.string().optional(), nome: z.string(), valore: colore })).optional(),
  stili: z.array(z.object({ id: z.string().optional(), nome: z.string(), carattere: z.string(), corpo: numero, peso: numero, corsivo: z.boolean(), maiuscolo: z.boolean(), interlinea: numero, spaziatura: numero, colore, usa: z.record(z.string(), z.string()).optional() })).optional(), css: z.string().optional().describe("Regole CSS libere per tutte le pagine"), lingua: z.string().optional(), indirizzo: z.string().optional().describe("https://..."), icona: z.string().optional().describe("File di un'immagine del progetto, meglio quadrata: diventa la favicon in tutte le misure. Vuoto per toglierla") });
strumento("controlla_sito", "Cerca le cose dimenticate: descrizioni, pulsanti senza link, elementi fuori pagina, immagini pesanti.", {}, true);
strumento("vai_a_pagina", "Apre un'altra pagina del sito.", { id: z.string().describe("Per esempio p2") });
strumento("aggiungi_pagina", "Aggiunge una pagina e la apre.", {
  nome: z.string(), titolo: z.string().optional(), copia_di: z.string().optional().describe("Id di una pagina da cui copiare gli elementi"),
});
strumento("elimina_pagina", "Elimina una pagina e i link che ci portano. Si può annullare.", { id: z.string() });
strumento("cerca_font", "Cerca nel catalogo di Google Fonts.", {
  testo: z.string().optional().describe("Parte del nome"), categoria: z.enum(["sans-serif", "serif", "titoli", "a mano", "monospace"]).optional(),
}, true);
strumento("aggiungi_font", "Aggiunge un font al progetto, dal catalogo (nome) o da un file sul computer (percorso). Poi si usa con `carattere`.", {
  nome: z.string().optional(), percorso: z.string().optional(),
});
strumento("annulla", "Annulla l'ultima modifica.", {});
strumento("salva_progetto", "Salva il progetto. La prima volta serve un nome: crea una cartella nuova in Documenti.", { nome: z.string().optional() });
strumento("nuovo_progetto", "Comincia una pagina vuota, oppure un sito già fatto da modificare. Rifiuta se ci sono modifiche da salvare.", {
  modello: z.enum(["1-museo", "2-terminale", "3-portfolio", "4-attivita", "5-personale", "6-libro"]).optional().describe("Senza modello la pagina è vuota"),
});
strumento("apri_progetto", "Apre uno dei progetti recenti. Rifiuta se ci sono modifiche da salvare.", { cartella: z.string() });

void server.connect(new StdioServerTransport());
