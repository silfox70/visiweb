// SPDX-License-Identifier: GPL-3.0-only
// Pagina personale: si legge come una lettera, con una frase grande e i lavori in elenco.
import { attrezzi, sito } from "./comune.mjs";
const CIELO = "#dfe7ff", B = "#2036d6", N = "#11173a";
const { testo: t, titolo: h, fascia, immagine, pulsante, tabella, menu, modulo } = attrezzi({ titoli: "Newsreader", testi: "Instrument Sans", inchiostro: N, accento: B, sopra: N, angoli: 4 });
const ritratto = `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="560" viewBox="0 0 460 560"><rect width="460" height="560" fill="#2036d6"/><circle cx="350" cy="120" r="70" fill="#ffd9c2"/><path d="M60 560c0-120 70-170 170-170s170 50 170 170z" fill="#f4f6ff"/><path d="M190 340h80v70c0 30-80 30-80 0z" fill="#d99a78"/><ellipse cx="230" cy="260" rx="92" ry="112" fill="#efb796"/><path d="M130 280c-24-130 40-176 104-176 76 0 122 54 100 176-10-60-34-92-60-104-50 26-104 26-124 24-12 22-18 48-20 80z" fill="#11173a"/><path d="M118 250c-20 100-6 150 30 176-14-50-14-110-10-166zM344 250c20 100 4 150-32 176 14-50 16-110 10-166z" fill="#11173a"/><g fill="none" stroke="#11173a" stroke-width="6"><circle cx="192" cy="262" r="30"/><circle cx="268" cy="262" r="30"/><path d="M222 260q8-6 16 0"/></g><circle cx="192" cy="264" r="5" fill="#11173a"/><circle cx="268" cy="264" r="5" fill="#11173a"/><path d="M204 324q26 20 52 0" fill="none" stroke="#a14f3c" stroke-width="7" stroke-linecap="round"/><path d="M164 408l66 60 66-60 20 12-60 88-26-30-26 30-60-88z" fill="#ffffff" stroke="#c5cff7" stroke-width="3"/></svg>`;
const piede = (y) => [fascia("Fondo", y, 130, N), t(0, y + 52, 500, 16, "Anna Rinaldi", { colore: "#ffffff" }), t(500, y + 52, 580, 16, "anna@esempio.it", { colore: "#ffffff", allineamento: "right", link: "mailto:anna@esempio.it" })];
const col = [{ larghezza: 14, colore: B, peso: 600 }, { larghezza: 50, corpo: 26, peso: 500 }, { larghezza: 36 }];
export default {
  nome: "Pagina personale", descrizione: "Chi sei, che cosa fai e come trovarti. Per professionisti, curriculum e portfolio di testi.", font: ["Newsreader", "Instrument Sans"], risorse: { "ritratto.svg": ritratto },
  sito: sito({
    larghezza: 1080, sfondo: "#ffffff", icona: "personale-icona.png", comuni: [t(0, 30, 300, 18, "Anna Rinaldi", { peso: 700, link: "pagina:home" }), menu(480, 30, 600)],
    pagine: [
      { nome: "Chi sono", titolo: "Anna Rinaldi, traduttrice", descrizione: "Traduttrice di romanzi e saggi dall'inglese e dal francese.", elementi: [
        fascia("Presentazione", 0, 760, CIELO), h(0, 160, 580, 72, [{ testo: "Traduco romanzi e saggi, " }, { testo: "una parola alla volta.", corsivo: true, colore: B }], { ruolo: "h1", interlinea: 1.06, spaziatura: -1.4, peso: 500 }), t(0, 430, 500, 20, "Lavoro dall'inglese e dal francese per editori, riviste e musei. Vivo vicino al mare con due gatti e troppi dizionari."), pulsante(0, 562, 160, "Scrivimi", "pagina:p3"),
        immagine(620, 130, 460, 560, "ritratto.svg", "Ritratto disegnato di una donna con gli occhiali", { angoli: 4 }),
        fascia("Lavori scelti", 760, 680, "#ffffff"), h(0, 860, 700, 48, "Lavori scelti", { peso: 500 }), tabella(0, 950, 1080, col, [["2025", "L'isola senza orologi", "Romanzo, dall'inglese"], ["2024", "Breve storia del buio", "Saggio, dal francese"], ["2023", "Lettere da una stazione", "Epistolario, dall'inglese"], ["2022", "Il giardino in affitto", "Romanzo, dal francese"]], { spazio: 19, coloreLinea: "#b9c4ee" }), t(0, 1318, 300, 18, "Tutti i lavori →", { peso: 700, colore: B, link: "pagina:p2" }),
        fascia("Che cosa faccio", 1440, 470, B), h(0, 1540, 900, 48, "Che cosa posso fare per te", { colore: "#ffffff", peso: 500 }),
        ...[["Tradurre", "Libri, articoli e cataloghi, con un campione di prova gratuito."], ["Rivedere", "Traduzioni già fatte che hanno bisogno di suonare in italiano."], ["Insegnare", "Laboratori di traduzione per scuole e biblioteche."]].flatMap(([a, b], i) => [h(i * 370, 1670, 340, 30, a, { colore: "#ffffff", peso: 600 }), t(i * 370, 1722, 310, 18, b, { colore: "#ffffff" })]), ...piede(1910),
      ] },
      { nome: "Lavori", titolo: "Lavori, Anna Rinaldi", descrizione: "L'elenco completo delle traduzioni.", elementi: [
        fascia("Lavori", 0, 1120, "#ffffff"), h(0, 150, 900, 84, "Lavori", { ruolo: "h1", peso: 500, spaziatura: -1.6 }), t(0, 268, 560, 19, "Dal più recente. I titoli sono inventati: scrivi qui i tuoi."),
        tabella(0, 370, 1080, col, [["2025", "L'isola senza orologi", "Romanzo, dall'inglese"], ["2024", "Breve storia del buio", "Saggio, dal francese"], ["2023", "Lettere da una stazione", "Epistolario, dall'inglese"], ["2022", "Il giardino in affitto", "Romanzo, dal francese"], ["2021", "Mappe per distratti", "Racconti, dall'inglese"], ["2020", "La cucina delle erbe", "Manuale, dal francese"], ["2019", "Un inverno al faro", "Diario, dall'inglese"], ["2018", "Piccola guida ai temporali", "Per ragazzi, dal francese"]], { spazio: 19, coloreLinea: "#b9c4ee" }), ...piede(1120),
      ] },
      { nome: "Contatti", titolo: "Contatti, Anna Rinaldi", descrizione: "Come scrivere ad Anna Rinaldi.", elementi: [
        fascia("Contatti", 0, 800, CIELO), h(0, 150, 440, 84, "Scrivimi due righe", { ruolo: "h1", peso: 500, spaziatura: -1.6, interlinea: 1.02 }), t(0, 370, 380, 20, "Raccontami il testo, la lingua, quante pagine sono e per quando ti serve. Rispondo entro due giorni."), t(0, 520, 380, 20, "anna@esempio.it", { peso: 700, colore: B, link: "mailto:anna@esempio.it" }), modulo(520, 164, 560), ...piede(800),
      ] },
    ],
  }),
};
