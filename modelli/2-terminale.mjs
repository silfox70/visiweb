// SPDX-License-Identifier: GPL-3.0-only
// Retro, in stile terminale: fosfori verdi, tutto testo, un velo di righe da monitor sopra alla pagina.
import { attrezzi, sito } from "./comune.mjs";
const NERO = "#06100a", V = "#5dff8f", SPENTO = "#3aa55e", AMBRA = "#ffc24b";
const { testo: t, titolo, fascia, riquadro, tabella, menu, pulsante, modulo } = attrezzi({ titoli: "VT323", testi: "IBM Plex Mono", inchiostro: V, accento: AMBRA });
const h = (x, y, l, c, s, o) => titolo(x, y, l, c, s, { interlinea: 1, ...o });
const comando = (y, scritto) => t(0, y, 1100, 19, [{ testo: "ospite@nodo-7:~$ ", colore: SPENTO }, { testo: scritto }]);
const finestra = (y, altezza, scritta, x = 0, l = 1100) => [riquadro(x, y, l, altezza, NERO, { vuoto: true, bordo: 1, coloreBordo: SPENTO }), riquadro(x + 20, y - 14, scritta.length * 12 + 24, 28, NERO), t(x + 32, y - 15, 600, 19, scritta, { colore: AMBRA })];
const piede = (y) => [fascia("Fondo", y, 150, NERO), t(0, y + 50, 1100, 16, "-- fine della trasmissione --", { colore: SPENTO, allineamento: "center" })];
export default {
  nome: "Terminale retro", descrizione: "Fosfori verdi e righe da monitor. Per diari, progetti e appassionati di computer.", font: ["VT323", "IBM Plex Mono"], risorse: {},
  sito: sito({
    larghezza: 1100, sfondo: NERO, icona: "terminale-icona.png",
    css: "::selection { background: #ffc24b; color: #06100a; }\n@keyframes cursore { 50% { opacity: 0; } }\n.modulo :is(input:not([type=checkbox]), textarea, select) { color: #5dff8f; background: #0b1c12; border: 1px solid #3aa55e; }\n.modulo button { color: #06100a; }\n.cursore { animation: cursore 1.1s steps(1) infinite; }\n@media (prefers-reduced-motion: reduce) { .cursore { animation: none; } }",
    comuni: [
      t(0, 28, 300, 19, "NODO-7", { peso: 600, colore: AMBRA, link: "pagina:home" }), menu(500, 28, 600, { colore: V, coloreQui: AMBRA, spazio: 30 }),
      riquadro(0, 0, 1100, 100, "#000000", { css: "left: 0;\nposition: fixed;\ninset: 0;\nwidth: auto;\nheight: auto;\npointer-events: none;\nbackground: repeating-linear-gradient(#0000 0 2px, #00000055 2px 4px);", davanti: true, bloccato: true }),
    ],
    pagine: [
      { nome: "Home", titolo: "NODO-7", descrizione: "Diario di bordo di un appassionato di computer.", elementi: [
        fascia("Avvio", 0, 760, NERO), comando(128, "accendi --modo testo"), h(0, 180, 1100, 230, "NODO-7", { ruolo: "h1", ombra: "bagliore", entrata: "acceso", entrataDurata: 0.9 }),
        t(0, 440, 680, 21, "Un angolo di rete senza pubblicità. Qui tengo appunti su vecchi computer, programmi scritti la sera e macchine riportate in vita."), comando(608, "elenca --recenti"), riquadro(385, 612, 12, 22, V, { attr: { class: "cursore" } }),
        fascia("Recenti", 760, 560, NERO), ...finestra(780, 400, "ULTIMI APPUNTI"),
        tabella(32, 812, 1036, [{ larghezza: 16, colore: SPENTO }, { larghezza: 64 }, { larghezza: 20, allineamento: "right", colore: SPENTO }],
          [["12.03", "Un alimentatore che fischiava", "4 min"], ["02.03", "Scrivere un gioco in 1024 byte", "9 min"], ["18.02", "Leggere cassette di quarant'anni fa", "7 min"], ["30.01", "La tastiera che scriveva da sola", "3 min"], ["11.01", "Perché il testo non passa di moda", "5 min"]].map((celle) => ({ celle, link: "pagina:p3" })), { corpo: 20, spazio: 17, linea: 0 }),
        fascia("Stato", 1320, 380, NERO), h(0, 1330, 600, 60, "Stato del laboratorio"),
        tabella(0, 1420, 500, [{ larghezza: 3 }, { larghezza: 2, allineamento: "right", colore: AMBRA }], [["Macchine accese", "7"], ["In riparazione", "2"], ["In attesa di pezzi", "4"], ["Programmi salvati", "318"]], { corpo: 19, coloreLinea: SPENTO }),
        t(600, 1426, 500, 19, "Aggiornato ogni domenica sera. Se hai una scheda, un manuale o solo una storia da raccontare, il canale è aperto.", {}), pulsante(600, 1570, 230, "Apri il canale", "pagina:p4", { colore: NERO, sfondoSopra: V }), ...piede(1700),
      ] },
      { nome: "Archivio", titolo: "Archivio, NODO-7", descrizione: "Tutti gli appunti, dal più recente.", elementi: [
        fascia("Archivio", 0, 1130, NERO), comando(128, "elenca --tutto"), h(0, 176, 900, 120, "Archivio", { ruolo: "h1", ombra: "bagliore" }),
        tabella(0, 340, 1100, [{ larghezza: 14 }, { larghezza: 58 }, { larghezza: 28 }], [["DATA", "TITOLO", "ARGOMENTO"], ...[["12.03", "Un alimentatore che fischiava", "riparazioni"], ["02.03", "Scrivere un gioco in 1024 byte", "programmi"], ["18.02", "Leggere cassette di quarant'anni fa", "recupero dati"], ["30.01", "La tastiera che scriveva da sola", "riparazioni"], ["11.01", "Perché il testo non passa di moda", "pensieri"], ["19.12", "Un monitor trovato in cantina", "ritrovamenti"], ["27.11", "Ordinare mille dischetti", "recupero dati"], ["08.11", "Il primo programma, trent'anni dopo", "programmi"], ["15.10", "Pulire i contatti senza far danni", "riparazioni"]].map((celle) => ({ celle, link: "pagina:p3" }))], { intestazione: true, corpo: 19, spazio: 17, coloreLinea: "#1f5a35" }), ...piede(1130),
      ] },
      { nome: "Appunto", titolo: "Un alimentatore che fischiava, NODO-7", descrizione: "Un appunto dal laboratorio.", fuoriMenu: true, elementi: [
        fascia("Appunto", 0, 1330, NERO), comando(128, "leggi 12.03"), h(0, 180, 1100, 84, "Un alimentatore che fischiava", { ruolo: "h1" }), t(0, 292, 600, 17, "12 marzo, 4 minuti, riparazioni", { colore: SPENTO }),
        t(0, 366, 740, 19, "Il computer partiva, mostrava la scritta di avvio e poi cominciava a fischiare. Un suono sottile, di quelli che si sentono più con i denti che con le orecchie.\n\nLa prima regola è non avere fretta. La seconda è staccare la spina e aspettare: dentro un alimentatore la corrente resta anche quando sembra tutto spento.", { interlinea: 1.7 }),
        ...finestra(740, 200, "MISURE", 0, 740), tabella(32, 768, 676, [{ larghezza: 2 }, { larghezza: 1, allineamento: "right" }, { larghezza: 1, allineamento: "right", colore: AMBRA }], [["Uscita a 5 volt", "4,61 V", "bassa"], ["Uscita a 12 volt", "12,08 V", "giusta"], ["Uscita a -12 volt", "-11,90 V", "giusta"]], { linea: 0, corpo: 19, spazio: 13 }),
        t(0, 990, 740, 19, "Il colpevole era un condensatore gonfio, grande come un ditale. Sostituito quello, silenzio. Il computer ora parte e resta acceso tutta la sera.", { interlinea: 1.7 }), t(0, 1190, 500, 19, "← torna all'archivio", { link: "pagina:p2", colore: AMBRA }), ...piede(1330),
      ] },
      { nome: "Canale", titolo: "Canale aperto, NODO-7", descrizione: "Scrivi un messaggio.", elementi: [
        fascia("Canale", 0, 1000, NERO), comando(128, "scrivi --a operatore"), h(0, 176, 900, 120, "Canale aperto", { ruolo: "h1", ombra: "bagliore" }), t(0, 330, 380, 19, "Rispondo la sera, con calma. Se si tratta di una riparazione, scrivi il modello e che cosa succede quando lo accendi."),
        modulo(480, 336, 620, { invia: "Trasmetti", grazie: "Ricevuto. Fine del messaggio.", colore: V, css: "accent-color: #ffc24b;", angoli: 0 }), ...piede(1000),
      ] },
    ],
  }),
};
