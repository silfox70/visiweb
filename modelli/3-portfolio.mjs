// SPDX-License-Identifier: GPL-3.0-only
// Portfolio fotografico: fondo scuro, le immagini grandi e pochissime parole.
import { attrezzi, sito } from "./comune.mjs";
const BUIO = "#15171a", C = "#eef0f1", GRIGIO = "#a3a9ae";
const { testo: t, titolo: h, fascia, immagine, menu, galleria, modulo, tabella } = attrezzi({ titoli: "Syne", testi: "Hanken Grotesk", inchiostro: C, accento: "#ffffff" });
const FOTO = [["foto-alba.jpg", "Alba, primo giorno"], ["foto-valle.jpg", "La valle chiusa"], ["foto-dune.jpg", "Dune al tramonto"], ["foto-notte.jpg", "Cielo di agosto"], ["foto-mare.jpg", "Ultima luce"], ["foto-sabbia.jpg", "Sabbia"], ["foto-citta.jpg", "Finestre accese"], ["foto-blu.jpg", "Luna piena"], ["foto-inverno.jpg", "Mare d'inverno"], ["foto-nebbia.jpg", "Nebbia di marzo"]];
const piede = (y) => [fascia("Fondo", y, 130, BUIO), t(0, y + 50, 600, 16, "© Elio Vanni", { colore: GRIGIO }), t(600, y + 50, 600, 16, "elio@esempio.it", { colore: GRIGIO, allineamento: "right", link: "mailto:elio@esempio.it" })];
const serie = (y, nome, anno, testo, a, b, giro) => [
  immagine(giro ? 440 : 0, y, 760, 507, ...a, { link: "pagina:p2", sopra: "illumina", entrata: "dissolvenza" }), immagine(giro ? 0 : 800, y + 130, 400, 520, ...b, { link: "pagina:p2", sopra: "illumina", entrata: "dissolvenza", entrataRitardo: 0.15 }),
  h(giro ? 440 : 0, y + 530, 620, 44, nome, { peso: 700 }), t(giro ? 440 : 0, y + 594, 620, 18, `${anno}. ${testo}`, { colore: GRIGIO }),
];
export default {
  nome: "Portfolio fotografico", descrizione: "Fondo scuro e immagini grandi. Per fotografi, illustratori e artisti.", font: ["Syne", "Hanken Grotesk"], risorse: {},
  sito: sito({
    sfondo: BUIO, icona: "portfolio-icona.png",
    comuni: [h(0, 28, 400, 24, "Elio Vanni", { ruolo: "p", peso: 700, link: "pagina:home", davanti: true }), menu(600, 28, 600, { coloreQui: "#ffffff", davanti: true })],
    pagine: [
      { nome: "Home", titolo: "Elio Vanni, fotografo", descrizione: "Fotografie di paesaggio di Elio Vanni.", condivisione: "foto-nebbia.jpg", elementi: [
        fascia("Copertina", 0, 900, BUIO, { css: 'background: linear-gradient(#15171a88, #15171a00 30%, #15171a00 55%, #15171a) , url("immagini/foto-nebbia.jpg") center / cover;' }), immagine(0, 0, 10, 10, "foto-nebbia.jpg", "Montagne nella nebbia", { opacita: 0, bloccato: true }),
        h(0, 470, 1200, 118, "Paesaggi\nin attesa", { interlinea: 1, ruolo: "h1", peso: 800, spaziatura: -3 }), t(0, 730, 560, 21, "Fotografo luoghi vuoti, di solito prima che arrivi qualcuno."),
        fascia("Serie", 900, 1640, BUIO), ...serie(1000, "Terra ferma", "2024", "Dune e colline, tre settimane a piedi.", ["foto-dune.jpg", "Dune illuminate dal tramonto"], ["foto-valle.jpg", "Colline verdi una dietro l'altra"], false), ...serie(1790, "Acqua", "2023", "Lo stesso punto della costa, in ogni stagione.", ["foto-mare.jpg", "Tramonto sul mare"], ["foto-notte.jpg", "Cielo stellato sopra le montagne"], true),
        fascia("Chi sono", 2540, 520, "#eef0f1"), h(0, 2640, 480, 60, "Chi sono", { peso: 700, colore: BUIO }), t(520, 2644, 680, 24, "Lavoro con poche cose: una macchina, un treppiede, un termos. Le mie fotografie sono state esposte in piccole gallerie e stampate in tre libri. Accetto lavori su commissione e vendo stampe numerate.", { colore: BUIO, interlinea: 1.55 }), t(520, 2880, 300, 19, "Scrivimi", { colore: BUIO, peso: 700, sottolineato: true, link: "pagina:p3" }), ...piede(3060),
      ] },
      { nome: "Fotografie", titolo: "Fotografie, Elio Vanni", descrizione: "Tutte le fotografie.", elementi: [
        fascia("Fotografie", 0, 1810, BUIO), h(0, 150, 900, 88, "Fotografie", { ruolo: "h1", peso: 800, spaziatura: -2 }), t(0, 268, 600, 18, "Clicca una fotografia per vederla a tutto schermo.", { colore: GRIGIO }),
        galleria(0, 350, 1200, 1350, FOTO, { disposizione: "muratura", colonne: 3, spazio: 20 }), ...piede(1810),
      ] },
      { nome: "Contatti", titolo: "Contatti, Elio Vanni", descrizione: "Lavori su commissione e stampe.", elementi: [
        fascia("Contatti", 0, 860, BUIO), h(0, 150, 900, 88, "Contatti", { ruolo: "h1", peso: 800, spaziatura: -2 }), t(0, 320, 440, 20, "Per una stampa scrivi quale fotografia ti interessa e la misura. Per un lavoro su commissione racconta il luogo."),
        tabella(0, 470, 440, [{ larghezza: 2 }, { larghezza: 1, allineamento: "right", peso: 700 }], [["Stampa 30 × 45 cm", "90 €"], ["Stampa 50 × 75 cm", "180 €"], ["Stampa 80 × 120 cm", "340 €"]], { coloreLinea: "#4a4f55", spazio: 15 }),
        modulo(620, 326, 580, { css: "--campo: #22262b;" }), ...piede(860),
      ] },
    ],
    css: ".modulo :is(input:not([type=checkbox]), textarea, select) { color: #eef0f1; background: #22262b; border: 1px solid #4a4f55; }\n.modulo button { color: #15171a; }\nfigcaption { color: #a3a9ae; }",
  }),
};
