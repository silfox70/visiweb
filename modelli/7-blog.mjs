// SPDX-License-Identifier: GPL-3.0-only
// Un blog: gli ultimi articoli in home, l'archivio per categoria e la pagina dell'articolo, disegnata una volta sola.
import { attrezzi, sito } from "./comune.mjs";
const BOSCO = "#14362e", CIELO = "#cfe3ea", ACCENTO = "#a83a12", TENUE = "#4d6660", BIANCO = "#ffffff";
const { testo: t, titolo: h, fascia, riquadro, immagine, pulsante, menu, elenco } = attrezzi({ titoli: "Bricolage Grotesque", testi: "Source Serif 4", inchiostro: BOSCO, accento: ACCENTO, sopra: BOSCO });
const icona = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${BOSCO}"/><path d="M8 48l16-26 9 14 6-9 17 21z" fill="${CIELO}"/></svg>`;
const articolo = (n, titolo, data, categoria, riassunto, file, didascalia, testo) => ({ id: `v${n}`, valori: { f1: titolo, f2: data, f3: categoria, f4: riassunto, f5: [{ file, didascalia }], f6: [{ testo }] } });
const VOCI = [
  articolo(1, "La prima neve non fa rumore", "2026-01-18", "Montagna", "Tre ore di salita nella nebbia, per vedere le cime dieci minuti.", "foto-nebbia.jpg", "Creste di montagna nella nebbia",
    "Siamo partiti alle sei, con le torce e un termos di tè troppo zuccherato. La nebbia era così fitta che il sentiero finiva sempre tre passi più avanti.\n\nSopra i duemila metri ha cominciato a nevicare. Non c'era vento e nessuno parlava: si sentivano solo gli scarponi, e poi nemmeno quelli.\n\nIn cima abbiamo aspettato un'ora. Le nuvole si sono aperte per dieci minuti, il tempo di contare le creste una dietro l'altra. Poi si sono richiuse, e siamo scesi contenti."),
  articolo(2, "Il mare quando non c'è nessuno", "2026-02-22", "Mare", "La spiaggia d'inverno è un altro posto, e ci si arriva in treno.", "foto-inverno.jpg", "Il mare grigio d'inverno con un sole pallido",
    "Il treno delle otto e dieci era mezzo vuoto. Alla stazione siamo scesi in due, io e un signore con una canna da pesca.\n\nD'inverno la spiaggia non ha ombrelloni, musica o indicazioni. Si cammina sulla sabbia dura, vicino all'acqua, finché ne hai voglia. Io ne ho avuta per undici chilometri.\n\nUn consiglio: portate un secondo paio di calze."),
  articolo(3, "Dormire tra le dune", "2026-04-05", "Viaggi", "Una notte nel deserto con poca acqua, molte stelle e un tè alla menta.", "foto-dune.jpg", "Dune arancioni sotto un cielo azzurro",
    "Nel deserto si cammina presto e tardi. In mezzo ci si siede all'ombra e si aspetta, che è una cosa che non sapevo più fare.\n\nLa sabbia cambia colore ogni mezz'ora. All'inizio volevo fotografare tutto, poi ho messo via il telefono.\n\nLa notte fa freddo davvero. Il tè alla menta si beve in tre bicchieri: il primo è forte, il secondo dolce, il terzo non finisce mai."),
  articolo(4, "Alba dal rifugio", "2026-05-17", "Montagna", "Mettere la sveglia alle quattro, almeno una volta all'anno.", "foto-alba.jpg", "Montagne rosa all'alba",
    "Il gestore del rifugio ci aveva avvisati: se volete vederla, dovete essere fuori prima che vi sembri sensato.\n\nAlle quattro e mezza le montagne erano sagome viola. Alle cinque avevano i bordi rosa. Alle cinque e un quarto era giorno e qualcuno, dentro, stava già facendo il caffè.\n\nLa salita è facile e adatta a tutti: due ore dal parcheggio, su una strada forestale."),
  articolo(5, "Di notte, in città, a piedi", "2026-07-03", "Città", "Quattordici chilometri da un capolinea all'altro, dopo l'ultimo tram.", "foto-citta.jpg", "Palazzi di notte con le finestre accese",
    "L'idea era semplice: prendere l'ultimo tram fino al capolinea e tornare a casa a piedi.\n\nDopo mezzanotte la città è più piccola. I semafori lampeggiano, i forni sono accesi e dalle finestre aperte esce la stessa partita.\n\nSono arrivato alle tre e venti, con un cornetto caldo in mano. Quattordici chilometri, nessuna salita."),
  articolo(6, "L'ultimo bagno di settembre", "2026-09-27", "Mare", "Il sole scende presto, l'acqua è ancora calda e il chiosco sta chiudendo.", "foto-mare.jpg", "Tramonto rosa sul mare",
    "Ogni anno provo a indovinare quale sarà l'ultimo bagno. Di solito me ne accorgo dopo, a ottobre.\n\nQuesta volta lo sapevo. L'acqua era più calda dell'aria e il chiosco stava impilando le sedie. Ho nuotato fino alla boa e sono tornato piano.\n\nPoi mi sono seduto a guardare il sole che scendeva, con l'asciugamano sulle spalle."),
];
const FATTO = { colore: BOSCO, foto: "f5", mostra: ["f2", "f4"] };
/** Il titolo con il carattere dei titoli, il resto con quello dei testi. */
const STILE = ".raccolta .testi { gap: 6px; font-family: \"Source Serif 4\", serif; line-height: 1.45; }\n.raccolta .nome { font-family: \"Bricolage Grotesque\", sans-serif; line-height: 1.15; }\n.raccolta.schede ul { row-gap: 56px; }\n.raccolta.schede .testi { padding-top: 16px; }";
const piede = (y) => [fascia("Fondo", y, 150, BOSCO), t(0, y + 60, 540, 17, "Passo lento, il blog di Marta Riva", { colore: CIELO }), t(560, y + 60, 540, 17, "marta@esempio.it", { colore: CIELO, allineamento: "right", link: "mailto:marta@esempio.it" })];
export default {
  nome: "Blog", descrizione: "Gli ultimi articoli in home, l'archivio per categoria. Scrivi, e le pagine si fanno da sole.", font: ["Bricolage Grotesque", "Source Serif 4"], risorse: { "blog-icona.svg": icona },
  sito: sito({
    larghezza: 1100, sfondo: BIANCO, icona: "blog-icona.svg",
    css: STILE, raccolte: [{ id: "r1", nome: "Blog", blog: true, ordine: "f2", alContrario: true, voci: VOCI, campi: [["Titolo", "riga"], ["Data", "data"], ["Categoria", "scelta"], ["Riassunto", "riga"], ["Foto", "foto"], ["Testo", "lungo"], ["Altre foto", "galleria"]].map(([nome, tipo], i) => ({ id: `f${i + 1}`, nome, tipo })) }],
    comuni: [h(0, 30, 300, 26, "Passo lento", { ruolo: "p", peso: 800, link: "pagina:home", davanti: true }), menu(500, 30, 600, { corpo: 18, coloreQui: ACCENTO, davanti: true })],
    pagine: [
      { nome: "Home", titolo: "Passo lento, un blog di cammini", descrizione: "Camminate in montagna, al mare e in città, raccontate senza fretta.", condivisione: "foto-alba.jpg", elementi: [
        fascia("Testata", 0, 520, CIELO), h(0, 168, 1000, 104, "Si va a piedi,\npoi si racconta.", { ruolo: "h1", peso: 800, interlinea: 0.98, spaziatura: -2 }), t(0, 408, 640, 22, "Camminate in montagna, al mare e in città. Un articolo ogni tanto, quando c'è qualcosa da dire."),
        fascia("Articoli", 520, 1100, BIANCO), h(0, 600, 700, 44, "Ultimi articoli", { peso: 800 }), t(700, 616, 400, 18, "Tutto l'archivio", { allineamento: "right", colore: ACCENTO, link: "pagina:p2", peso: 600 }),
        elenco(0, 690, 1100, "r1", { ...FATTO, alta: 830, massimo: 6, spazio: 36, altezzaFoto: 230 }), ...piede(1620),
      ] },
      { nome: "Archivio", titolo: "Archivio, Passo lento", descrizione: "Tutti gli articoli del blog, divisi per categoria.", elementi: [
        fascia("Testata", 0, 320, CIELO), h(0, 170, 900, 72, "Archivio", { ruolo: "h1", peso: 800, spaziatura: -1 }),
        fascia("Articoli", 320, 1460, BIANCO), elenco(0, 400, 1100, "r1", { ...FATTO, alta: 1300, disposizione: "righe", gruppi: "f3", colonne: 1, spazio: 24, altezzaFoto: 120, margine: 22, corpo: 26 }), ...piede(1780),
      ] },
      { nome: "Articolo", titolo: "{Titolo}, Passo lento", descrizione: "{Riassunto}", raccolta: "r1", voce: "v6", elementi: [
        fascia("Testata", 0, 420, CIELO), t(150, 150, 400, 18, "Categoria", { campo: "f3", alta: 27, peso: 600, colore: ACCENTO }), h(150, 186, 800, 60, "Titolo", { ruolo: "h1", peso: 800, campo: "f1", alta: 63, interlinea: 1.05, spaziatura: -1 }), t(150, 267, 800, 22, "Riassunto", { campo: "f4", alta: 33 }), t(150, 320, 400, 17, "Data", { campo: "f2", alta: 26, colore: TENUE }),
        fascia("Lettura", 420, 1420, BIANCO), immagine(0, 480, 1100, 620, "foto-mare.jpg", "", { campo: "f5", ingrandisci: true }), t(200, 1150, 700, 21, "Testo", { campo: "f6", alta: 286, interlinea: 1.7 }),
        { tipo: "galleria", x: 200, y: 1480, larghezza: 700, altezza: 180, foto: [], disposizione: "griglia", colonne: 3, spazio: 12, angoli: 0, didascalie: false, ingrandisci: true, secondi: 0, campo: "f7" },
        pulsante(200, 1700, 220, "‹ Più recente", "voce:prima"), pulsante(680, 1700, 220, "Più vecchio ›", "voce:dopo"), ...piede(1840),
      ] },
      { nome: "Chi sono", titolo: "Chi sono, Passo lento", descrizione: "Marta Riva cammina e scrive.", elementi: [
        fascia("Presentazione", 0, 860, CIELO), immagine(0, 160, 440, 600, "foto-valle.jpg", "Una valle verde con le montagne una dietro l'altra"), h(520, 150, 580, 72, "Chi sono", { ruolo: "h1", peso: 800, spaziatura: -1 }),
        t(520, 264, 560, 21, "Mi chiamo Marta Riva. Di mestiere riparo biciclette, ma nel tempo libero preferisco andare a piedi.\n\nHo aperto questo blog per ricordarmi le strade fatte e per farmi consigliare le prossime. Le distanze sono vere, i tempi un po' meno: mi fermo spesso.\n\nSe conosci un sentiero che vale la pena, scrivimi.", { interlinea: 1.65 }), pulsante(520, 640, 200, "Scrivimi", "mailto:marta@esempio.it"), ...piede(860),
      ] },
    ],
  }),
};
