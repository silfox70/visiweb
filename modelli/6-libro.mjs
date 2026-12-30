// SPDX-License-Identifier: GPL-3.0-only
// Presentazione di un libro: la copertina, un assaggio da leggere, l'estratto da scaricare.
import { attrezzi, sito } from "./comune.mjs";
const NOTTE = "#0d3742", CORALLO = "#ff7d5c", SCHIUMA = "#dcefe9", N = "#0b2a33";
const { testo: t, titolo: h, fascia, riquadro, immagine, pulsante, menu, tabella } = attrezzi({ titoli: "Gloock", testi: "Literata", inchiostro: N, accento: CORALLO, sopra: "#ff9a80", angoli: 0 });
const onde = (y, c) => `<path d="M0 ${y}${Array.from({ length: 6 }, () => "q25-26 50 0t50 0").join("")}V900H0z" fill="${c}"/>`;
const copertina = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900"><rect width="600" height="900" fill="#ff7d5c"/><circle cx="430" cy="330" r="96" fill="#ffd9a0"/><path d="M296 330L0 220v190z" fill="#ffe9c9" opacity=".75"/><path d="M262 380h76l34 350H228z" fill="#fbf7ee"/><path d="M256 440h88l7 70H249zM242 580h116l7 70H235z" fill="#0d3742"/><path d="M250 362h100v22H250z" fill="#0d3742"/><path d="M268 300h64v62h-64z" fill="#ffd9a0"/><path d="M258 300h84l-42-50z" fill="#0d3742"/><path d="M130 760c40-60 110-60 170-50s130-10 190 50z" fill="#0b2a33"/>${onde(750, "#17606b")}${onde(796, "#114c57")}${onde(842, "#0d3742")}<g font-family="Georgia, 'Times New Roman', serif" text-anchor="middle" fill="#0b2a33"><text x="300" y="116" font-size="76" font-weight="700">Il faro di sale</text><text x="300" y="172" font-size="30">Livia Morandi</text></g><text x="300" y="878" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="#dcefe9">romanzo</text></svg>`;
const autrice = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="420" viewBox="0 0 420 420"><rect width="420" height="420" fill="#17606b"/><circle cx="210" cy="400" r="150" fill="#ff7d5c"/><path d="M180 250h60v60c0 24-60 24-60 0z" fill="#8a5237"/><ellipse cx="210" cy="190" rx="70" ry="86" fill="#a9694a"/><path d="M128 210c-30-120 30-160 86-160s110 50 78 160c-4-50-24-76-44-86-40 14-70 12-96 8-14 20-22 46-24 78z" fill="#26161a"/><circle cx="214" cy="46" r="36" fill="#26161a"/><path d="M176 196q10-8 20 0M226 196q10-8 20 0" fill="none" stroke="#26161a" stroke-width="5" stroke-linecap="round"/><path d="M188 236q22 16 44 0" fill="none" stroke="#5d2a22" stroke-width="6" stroke-linecap="round"/></svg>`;
/** Un PDF piccolo ma vero, con il primo paragrafo: da sostituire con il proprio. */
function pdf(righe) {
  const testo = `BT /F1 22 Tf 72 740 Td (Il faro di sale) Tj /F1 12 Tf 0 -40 Td 18 TL ${righe.map((r) => `(${r.replace(/[()\\]/g, "\\$&")}) Tj T*`).join(" ")} ET`;
  const o = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>", `<</Length ${Buffer.byteLength(testo, "latin1")}>>stream\n${testo}\nendstream`, "<</Type/Font/Subtype/Type1/BaseFont/Times-Roman/Encoding/WinAnsiEncoding>>"];
  let s = "%PDF-1.4\n"; const dove = o.map((x, i) => { const d = s.length; s += `${i + 1} 0 obj${x}endobj\n`; return d; }), x = s.length;
  return Buffer.from(`${s}xref\n0 6\n0000000000 65535 f \n${dove.map((d) => `${String(d).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`, "latin1");
}
const INIZIO = "La notte in cui il faro si spense, Teresa stava contando le onde. Ne aveva contate quattrocentododici quando il buio le arrivò addosso tutto insieme, come una coperta bagnata.";
const piede = (y) => [fascia("Fondo", y, 130, N), t(0, y + 50, 560, 16, "Il faro di sale, romanzo di Livia Morandi", { colore: SCHIUMA }), t(560, y + 50, 560, 16, "stampa@esempio.it", { colore: SCHIUMA, allineamento: "right", link: "mailto:stampa@esempio.it" })];
export default {
  nome: "Libro o prodotto", descrizione: "Una cosa sola, presentata bene, con un estratto da scaricare.", font: ["Gloock", "Literata"],
  risorse: { "copertina.svg": copertina, "autrice.svg": autrice, "estratto.pdf": pdf(["La notte in cui il faro si spense, Teresa stava contando le onde.", "Ne aveva contate quattrocentododici quando il buio le arrivò addosso", "tutto insieme, come una coperta bagnata.", "", "Sostituisci questo file con il tuo estratto."]) },
  sito: sito({
    larghezza: 1120, sfondo: NOTTE, icona: "libro-icona.png",
    comuni: [h(0, 28, 400, 24, "Il faro di sale", { ruolo: "p", colore: "#ffffff", link: "pagina:home", davanti: true }), menu(520, 28, 600, { colore: "#ffffff", coloreQui: CORALLO, davanti: true })],
    pagine: [
      { nome: "Il libro", titolo: "Il faro di sale, romanzo", descrizione: "Un romanzo di Livia Morandi: un'isola, un faro spento e una lettera mai spedita.", condivisione: "copertina.svg", elementi: [
        fascia("Copertina", 0, 860, NOTTE), immagine(690, 130, 400, 600, "copertina.svg", "Copertina: un faro bianco e blu su un cielo arancione", { ombra: "grande", rotazione: 3, entrata: "dal-basso" }),
        h(0, 170, 640, 124, "Il faro\ndi sale", { ruolo: "h1", colore: "#ffffff", interlinea: 0.98, spaziatura: -1 }), t(0, 452, 520, 22, "Su un'isola di pescatori il faro si spegne senza motivo. Teresa ha sedici anni, una lettera mai spedita e una notte sola per riaccenderlo.", { colore: SCHIUMA }),
        pulsante(0, 640, 240, "Leggi le prime pagine", "pagina:p2", { colore: N }), pulsante(260, 640, 210, "Scarica l'estratto", "file:estratto.pdf", { sfondo: NOTTE, sfondoSopra: "#17606b", bordo: 1, coloreBordo: SCHIUMA }),
        fascia("Assaggio", 860, 520, CORALLO), h(100, 960, 920, 46, `«${INIZIO}»`, { interlinea: 1.3, allineamento: "center" }),
        fascia("La storia", 1380, 640, SCHIUMA), h(0, 1480, 420, 56, "La storia"), t(480, 1486, 640, 21, "Nel 1957 l'isola di Sant'Elmo vive di pesca e di sale. Il guardiano è sparito da tre giorni e nessuno ha il coraggio di dirlo ad alta voce.\n\nTeresa sale le duecento scale con una lampada e il cane. In cima trova la stanza in ordine, il letto rifatto e un quaderno pieno di nomi. L'ultimo è il suo.", { interlinea: 1.7 }), t(480, 1780, 400, 19, "Continua con le prime pagine →", { peso: 700, link: "pagina:p2", colore: "#0f5a66" }),
        fascia("Dettagli", 2020, 560, "#ffffff"), h(0, 2120, 420, 56, "L'edizione"), tabella(480, 2126, 640, [{ larghezza: 1 }, { larghezza: 1, peso: 700, allineamento: "right" }], [["Pagine", "312"], ["Formato", "14 × 21 cm"], ["Copertina", "Morbida, con alette"], ["Prezzo", "18,00 €"], ["In libreria", "da maggio"]], { corpo: 19, spazio: 16, coloreLinea: "#a9c8c4" }), ...piede(2580),
      ] },
      { nome: "Prime pagine", titolo: "Le prime pagine, Il faro di sale", descrizione: "L'inizio del romanzo.", elementi: [
        fascia("Titolo", 0, 420, NOTTE), h(210, 170, 700, 80, "Le prime pagine", { ruolo: "h1", colore: "#ffffff" }), t(210, 288, 700, 19, "Capitolo uno", { colore: CORALLO }),
        fascia("Lettura", 420, 930, "#ffffff"), t(210, 510, 700, 22, `${INIZIO}\n\nRimase ferma, con il dito ancora alzato. Il mare continuava a muoversi, lo sentiva, ma senza la luce sembrava più vicino.\n\n«Nonna», disse. «Il faro.»\n\nLa nonna non alzò gli occhi dalla rete. «Tornerà», rispose, come si dice di un gatto.\n\nMa la luce non tornò. Una dopo l'altra si accesero le finestre del paese, e gli uomini uscirono sulle porte a guardare in alto, verso il punto in cui per novant'anni c'era stato qualcosa.`, { interlinea: 1.75 }),
        pulsante(210, 1190, 260, "Scarica l'estratto in PDF", "file:estratto.pdf", { colore: N }), ...piede(1350),
      ] },
      { nome: "L'autrice", titolo: "Livia Morandi, l'autrice", descrizione: "Chi è l'autrice del romanzo.", elementi: [
        fascia("Autrice", 0, 880, NOTTE), immagine(0, 160, 420, 420, "autrice.svg", "Ritratto disegnato dell'autrice"), h(500, 150, 620, 80, "Livia Morandi", { ruolo: "h1", colore: "#ffffff" }), t(500, 276, 600, 21, "Livia Morandi è nata in una città di porto e ha lavorato come bibliotecaria, cuoca di bordo e insegnante. Scrive la mattina presto, a mano, su quaderni a quadretti.\n\nIl faro di sale è il suo secondo romanzo.", { colore: SCHIUMA, interlinea: 1.7 }),
        h(500, 580, 500, 34, "Incontri", { colore: "#ffffff" }), tabella(500, 640, 620, [{ larghezza: 1, peso: 700 }, { larghezza: 3 }], [["9 maggio", "Libreria del Porto, ore 18"], ["17 maggio", "Biblioteca comunale, ore 17"], ["6 giugno", "Festa del libro, piazza grande"]], { colore: SCHIUMA, coloreLinea: "#2b6470", spazio: 14 }), ...piede(880),
      ] },
    ],
  }),
};
