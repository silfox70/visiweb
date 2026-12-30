// SPDX-License-Identifier: GPL-3.0-only
// Attività locale: un forno. Si vede subito che cosa fa, quando è aperto e dove sta.
import { attrezzi, sito } from "./comune.mjs";
const VERDE = "#1d4a3a", BURRO = "#f7cb4d", CHIARO = "#eaf1e6", N = "#17261f", CROSTA = "#c67a35";
const { testo: t, titolo: h, fascia, riquadro, immagine, pulsante, tabella, menu, modulo } = attrezzi({ titoli: "Young Serif", testi: "Figtree", inchiostro: N, accento: VERDE, sopra: "#12332a", angoli: 26 });
const svg = (d, w = 600, a = 440) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${a}" viewBox="0 0 ${w} ${a}">${d}</svg>`;
const tagli = (n, x, y, dx, col = "#f3d9a8") => Array.from({ length: n }, (_, i) => `<path d="M${x + i * dx} ${y}q26-34 62-46" fill="none" stroke="${col}" stroke-width="13" stroke-linecap="round"/>`).join("");
const semi = (p) => p.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="4.5" transform="rotate(${r} ${x} ${y})" fill="#f3d9a8"/>`).join("");
const croissant = (x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-170 60C-190-60-90-130 0-130S190-60 170 60c-6 26-44 20-54-4C92-4 50-28 0-28S-92-4-116 56c-10 24-48 30-54 4z" fill="#d48a3f"/><path d="M-62-119q-6 52 22 94M62-119q6 52-22 94M-128-76q14 44 40 62M128-76q-14 44-40 62" fill="none" stroke="#a65f22" stroke-width="9" stroke-linecap="round"/><path d="M-20-112q20-6 40 0M-104-84q12-12 26-18" fill="none" stroke="#f0bb73" stroke-width="10" stroke-linecap="round"/></g>`;
const pagnotta = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="200" ry="142" fill="#a65f22"/><ellipse cx="0" cy="-10" rx="194" ry="132" fill="${CROSTA}"/><path d="M-96 40C-70-60 30-104 112-88M-30 78C-10-10 70-50 140-34" fill="none" stroke="#f3d9a8" stroke-width="15" stroke-linecap="round"/><path d="M-140-30q24-50 72-72" fill="none" stroke="#dd9a58" stroke-width="12" stroke-linecap="round"/></g>`;
const baguette = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-240" y="-44" width="480" height="88" rx="44" fill="#b56a2a"/><rect x="-236" y="-42" width="472" height="74" rx="37" fill="${CROSTA}"/>${tagli(5, -190, 20, 80)}</g>`;
const spiga = (x, y, r, s = 1, col = BURRO) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" fill="${col}"><path d="M-3 0h6v220h-6z"/>${[0, 30, 60, 90, 120].map((d) => `<ellipse cx="-17" cy="${d}" rx="10" ry="21" transform="rotate(-28 -17 ${d})"/><ellipse cx="17" cy="${d}" rx="10" ry="21" transform="rotate(28 17 ${d})"/>`).join("")}<ellipse cx="0" cy="-26" rx="10" ry="23"/></g>`;
const LISTINO = [["Pane di grano duro", "Lievito madre, crosta spessa", "5,20 € al kg"], ["Pane ai cereali", "Con semi di lino, girasole e zucca", "6,50 € al kg"], ["Filone croccante", "Buono fino a sera", "1,80 €"], ["Focaccia all'olio", "Alta, con il sale grosso", "13,00 € al kg"]];
const DOLCI = [["Cornetto al burro", "Sfogliato a mano, dalle 7", "1,60 €"], ["Crostata di albicocche", "Intera, da otto porzioni", "18,00 €"], ["Biscotti alle nocciole", "In sacchetto da 250 grammi", "6,00 €"], ["Torta di mele", "Solo il sabato", "20,00 €"]];
const piede = (y) => [fascia("Fondo", y, 200, VERDE), h(0, y + 60, 400, 32, "Forno Aurora", { ruolo: "p", colore: "#ffffff" }), t(0, y + 108, 500, 17, "Via del Mulino 8, telefono 02 0000 0000", { colore: "#ffffff" }), t(700, y + 72, 500, 17, "Aperto da martedì a domenica\nChiuso il lunedì", { colore: "#ffffff", allineamento: "right", interlinea: 1.7 })];
const col = [{ larghezza: 40, peso: 700 }, { larghezza: 40 }, { larghezza: 20, allineamento: "right", peso: 700 }], tab = { corpo: 19, spazio: 18, coloreLinea: "#a9bfae" };
export default {
  nome: "Attività locale", descrizione: "Orari, listino e contatti in evidenza. Per negozi, botteghe e studi.", font: ["Young Serif", "Figtree"],
  risorse: {
    "forno-banco.svg": svg(`<circle cx="330" cy="300" r="270" fill="${BURRO}"/>${spiga(82, 190, -16, 1.1, VERDE)}${spiga(590, 170, 18, 1.1, VERDE)}${baguette(330, 160, 0.98, -13)}${pagnotta(255, 360, 0.92)}${croissant(478, 420, 0.72, 8)}`, 660, 580),
    "forno-pane.svg": svg(`<rect width="600" height="440" fill="${BURRO}"/>${pagnotta(300, 226, 1.02)}`), "forno-dolci.svg": svg(`<rect width="600" height="440" fill="#f3b7a0"/>${croissant(300, 262, 1.22, 0)}`),
    "forno-focaccia.svg": svg(`<rect width="600" height="440" fill="#a9cdb4"/><rect x="100" y="106" width="400" height="230" rx="46" fill="#a65f22"/><rect x="100" y="98" width="400" height="220" rx="46" fill="#e0a552"/>${[170, 250, 330, 410].flatMap((x) => [150, 208, 266].map((y) => `<ellipse cx="${x + (y === 208 ? 26 : 0)}" cy="${y}" rx="17" ry="12" fill="#c67a35"/>`)).join("")}${semi([[210, 178, 20], [300, 132, -30], [370, 238, 40], [290, 288, 10], [440, 180, -20], [150, 236, 60]])}`),
  },
  sito: sito({
    sfondo: "#ffffff", icona: "attivita-icona.png",
    comuni: [h(0, 26, 400, 28, "Forno Aurora", { ruolo: "p", colore: VERDE, link: "pagina:home" }), menu(620, 28, 580, { peso: 600 })],
    pagine: [
      { nome: "Home", titolo: "Forno Aurora, pane e dolci", descrizione: "Pane a lievito madre, focaccia e dolci ogni mattina.", elementi: [
        fascia("Apertura", 0, 740, CHIARO), h(0, 160, 580, 88, "Il pane buono, ogni mattina", { ruolo: "h1", colore: VERDE, spaziatura: -1.5, interlinea: 1.04 }), t(0, 466, 460, 21, "Impastiamo la sera, inforniamo all'alba. Alle sette il banco è pieno."), pulsante(0, 580, 200, "Guarda il listino", "pagina:p2"), pulsante(220, 580, 160, "Dove siamo", "pagina:p3", { sfondo: CHIARO, colore: VERDE, sfondoSopra: "#ffffff", bordo: 2, coloreBordo: VERDE }),
        immagine(540, 96, 660, 580, "forno-banco.svg", "Pagnotta, filone e cornetto davanti a un cerchio giallo", { entrata: "zoom" }),
        fascia("Cosa facciamo", 740, 760, "#ffffff"), h(0, 830, 900, 52, "Che cosa trovi al banco", { colore: VERDE }),
        ...[["forno-pane.svg", "Pane", "Grano duro, cereali e filoni croccanti, con lievito madre."], ["forno-focaccia.svg", "Focaccia", "Alta e morbida, con olio e sale grosso. Esce alle dieci."], ["forno-dolci.svg", "Dolci", "Cornetti sfogliati a mano, crostate e biscotti."]].flatMap(([f, n, s], i) => [immagine(i * 410, 950, 380, 279, f, n, { angoli: 18, link: "pagina:p2", sopra: "alza" }), h(i * 410, 1252, 380, 30, n, {}), t(i * 410, 1304, 350, 18, s)]),
        fascia("Orari", 1500, 600, BURRO), h(0, 1600, 460, 60, "Siamo aperti dal martedì alla domenica", {}), t(0, 1850, 420, 19, "Per pane e torte su ordinazione chiama entro le 18 del giorno prima."), pulsante(0, 1950, 210, "Chiama il forno", "tel:0200000000"),
        tabella(620, 1604, 580, [{ larghezza: 1 }, { larghezza: 1, peso: 700, allineamento: "right" }], [["Lunedì", "Chiuso"], ["Da martedì a venerdì", "7 – 13, 16 – 19"], ["Sabato", "7 – 19"], ["Domenica", "8 – 12:30"]], { corpo: 21, spazio: 21 }), ...piede(2100),
      ] },
      { nome: "Listino", titolo: "Listino, Forno Aurora", descrizione: "I prezzi di pane, focaccia e dolci.", elementi: [
        fascia("Listino", 0, 1250, "#ffffff"), h(0, 150, 900, 84, "Listino", { ruolo: "h1", colore: VERDE }), h(0, 310, 400, 40, "Pane e focaccia"), tabella(0, 380, 1200, col, LISTINO, tab), h(0, 730, 400, 40, "Dolci"), tabella(0, 800, 1200, col, DOLCI, tab),
        t(0, 1120, 900, 17, "Gli ingredienti che possono dare allergia sono elencati al banco: chiedi pure.", { colore: "#4d6156" }), ...piede(1250),
      ] },
      { nome: "Contatti", titolo: "Contatti, Forno Aurora", descrizione: "Indirizzo, telefono e ordinazioni.", elementi: [
        fascia("Contatti", 0, 1040, CHIARO), h(0, 150, 900, 84, "Vieni a trovarci", { ruolo: "h1", colore: VERDE }), t(0, 310, 440, 21, [{ testo: "Forno Aurora", grassetto: true }, { testo: "\nVia del Mulino 8\nParcheggio nella piazza accanto" }], { interlinea: 1.6 }),
        t(0, 460, 300, 21, "02 0000 0000", { peso: 700, colore: VERDE, link: "tel:0200000000" }), t(0, 500, 300, 21, "forno@esempio.it", { peso: 700, colore: VERDE, link: "mailto:forno@esempio.it" }),
        riquadro(560, 290, 640, 600, "#ffffff", { angoli: 24 }), h(600, 326, 560, 34, "Ordina per domani"), modulo(600, 396, 560, { invia: "Invia l'ordine", grazie: "Ricevuto! Ti richiamiamo per confermare.", campi: [{ nome: "Nome", tipo: "riga", obbligatorio: true }, { nome: "Telefono", tipo: "telefono", obbligatorio: true }, { nome: "Quando passi", tipo: "scelta", obbligatorio: true, opzioni: ["La mattina", "Il pomeriggio"] }, { nome: "Che cosa ti prepariamo", tipo: "lungo", obbligatorio: true }], angoli: 10 }), ...piede(1040),
      ] },
    ],
  }),
};
