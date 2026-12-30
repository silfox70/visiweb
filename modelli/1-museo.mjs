// SPDX-License-Identifier: GPL-3.0-only
// Museo o collezione: pareti chiare, cartellini, un elenco che si clicca riga per riga.
import { attrezzi, sito } from "./comune.mjs";
const PARETE = "#e8e8e5", N = "#141414", R = "#cf2e1c";
const { testo: t, titolo: h, fascia, riquadro, immagine, pulsante, tabella, menu } = attrezzi({ titoli: "Archivo", testi: "Archivo", inchiostro: N, accento: R, sopra: "#a82113" });
const svg = (w, a, dentro) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${a}" viewBox="0 0 ${w} ${a}">${dentro}</svg>`;
const righe = (x, y, w, a, passo, colore, s = 3) => Array.from({ length: Math.floor(a / passo) }, (_, i) => `<path d="M${x} ${y + i * passo + passo / 2}h${w}" stroke="${colore}" stroke-width="${s}"/>`).join("");
const manopola = (x, y, r, a, b) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/><circle cx="${x}" cy="${y}" r="${r * 0.72}" fill="${b}"/><path d="M${x} ${y}V${y - r * 0.62}" stroke="${a}" stroke-width="${r * 0.14}" stroke-linecap="round"/>`;
const scala = (x, y, w, colore, n = 21) => Array.from({ length: n }, (_, i) => `<path d="M${x + (w * i) / (n - 1)} ${y}v${i % 5 ? 10 : 20}" stroke="${colore}" stroke-width="2"/>`).join("");
const terra = (x, w, y) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="14" fill="#141414" opacity=".16"/>`;
// Sei radio inventate, disegnate su un quadro 800 × 600.
const radio = {
  "radio-cattedrale": terra(400, 210, 548) + `<path d="M210 540V250C210 130 300 60 400 60s190 70 190 190v290z" fill="#6d3b20"/><path d="M236 516V256c0-104 78-166 164-166s164 62 164 166v260z" fill="#8a4e2b"/><path d="M280 330v-60c0-74 54-120 120-120s120 46 120 120v60z" fill="#2c1a10"/>${[310, 350, 400, 450, 490].map((x) => `<path d="M${x} 330V${{ 310: 196, 350: 164, 400: 150, 450: 164, 490: 196 }[x]}" stroke="#a9693d" stroke-width="12"/>`).join("")}<rect x="320" y="360" width="160" height="62" rx="31" fill="#f0d28a"/>${scala(344, 378, 112, "#6d3b20", 11)}${manopola(300, 470, 24, "#2c1a10", "#6d3b20")}${manopola(400, 470, 24, "#2c1a10", "#6d3b20")}${manopola(500, 470, 24, "#2c1a10", "#6d3b20")}`,
  "radio-bachelite": terra(400, 260, 508) + `<rect x="150" y="170" width="500" height="336" rx="110" fill="#1c3b36"/><rect x="172" y="190" width="456" height="296" rx="92" fill="#24504a"/><circle cx="310" cy="338" r="112" fill="#142c28"/>${[-84, -56, -28, 0, 28, 56, 84].map((d) => `<path d="M${310 - Math.sqrt(9600 - d * d)} ${338 + d}H${310 + Math.sqrt(9600 - d * d)}" stroke="#d9c48f" stroke-width="7"/>`).join("")}<path d="M460 250a88 88 0 0 1 130 0v64H460z" fill="#f3e5bd"/>${scala(472, 288, 106, "#1c3b36", 11)}${manopola(486, 408, 32, "#d9c48f", "#142c28")}${manopola(570, 408, 32, "#d9c48f", "#142c28")}`,
  "radio-valigetta": terra(400, 270, 508) + `<path d="M280 180c0-70 240-70 240 0" fill="none" stroke="#3a3a3a" stroke-width="18"/><rect x="140" y="176" width="520" height="330" rx="26" fill="#d94a2b"/><rect x="140" y="336" width="520" height="170" rx="26" fill="#f2ead9"/><rect x="140" y="320" width="520" height="40" fill="#f2ead9"/>${righe(170, 366, 330, 112, 16, "#b9ae98", 6)}<rect x="176" y="210" width="340" height="74" rx="8" fill="#f2ead9"/>${scala(200, 230, 292, "#3a3a3a")}<path d="M330 214v66" stroke="#d94a2b" stroke-width="4"/>${manopola(588, 246, 38, "#f2ead9", "#d94a2b")}${manopola(580, 424, 46, "#3a3a3a", "#d94a2b")}`,
  "radio-tascabile": terra(400, 130, 548) + `<rect x="280" y="70" width="240" height="476" rx="26" fill="#e9b72f"/><rect x="298" y="88" width="204" height="150" rx="12" fill="#1e1e1e"/><circle cx="400" cy="163" r="56" fill="#f6f1e2"/><circle cx="400" cy="163" r="40" fill="#e9b72f"/><path d="M400 163l24-34" stroke="#1e1e1e" stroke-width="6" stroke-linecap="round"/>${Array.from({ length: 9 }, (_, r) => Array.from({ length: 7 }, (_, c) => `<circle cx="${319 + c * 27}" cy="${276 + r * 29}" r="8" fill="#1e1e1e"/>`).join("")).join("")}<path d="M500 78L604 8" stroke="#8d8d8d" stroke-width="6" stroke-linecap="round"/>`,
  "radio-mobile": terra(400, 350, 548) + `<path d="M110 470l-24 76M690 470l24 76" stroke="#2a1a10" stroke-width="18" stroke-linecap="round"/><rect x="50" y="190" width="700" height="290" rx="10" fill="#7a4524"/><rect x="66" y="206" width="668" height="258" rx="4" fill="#8f5530"/><rect x="82" y="222" width="200" height="226" fill="#d8c8a4"/><rect x="518" y="222" width="200" height="226" fill="#d8c8a4"/>${righe(82, 222, 200, 226, 9, "#bba97f", 2)}${righe(518, 222, 200, 226, 9, "#bba97f", 2)}<rect x="302" y="222" width="196" height="120" fill="#1d1d1b"/><rect x="314" y="240" width="172" height="44" fill="#f1dfae"/>${scala(324, 250, 152, "#1d1d1b", 16)}${[322, 352, 382, 412, 442, 468].map((x) => `<rect x="${x - 8}" y="300" width="20" height="26" rx="3" fill="#f1ede2"/>`).join("")}${manopola(348, 398, 30, "#1d1d1b", "#c9b27a")}${manopola(452, 398, 30, "#1d1d1b", "#c9b27a")}`,
  "radio-sveglia": terra(400, 290, 478) + `<path d="M130 470l26-220q4-26 30-26h428q26 0 30 26l26 220z" fill="#f4f3ef"/><path d="M130 470l4-34h532l4 34z" fill="#c9c8c2"/><rect x="190" y="262" width="270" height="130" rx="10" fill="#1a1a1a"/>${["0", "7", "3", "0"].map((c, i) => `<rect x="${204 + i * 62 + (i > 1 ? 8 : 0)}" y="280" width="54" height="94" rx="4" fill="#2b2b2b"/><text x="${231 + i * 62 + (i > 1 ? 8 : 0)}" y="350" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="66" fill="#f4f3ef">${c}</text><path d="M${204 + i * 62 + (i > 1 ? 8 : 0)} 327h54" stroke="#1a1a1a" stroke-width="3"/>`).join("")}${righe(490, 262, 130, 130, 14, "#9d9c96", 6)}<rect x="250" y="206" width="300" height="18" rx="9" fill="#cf2e1c"/>`,
};
const VOCI = [
  ["Radio a cattedrale", "Anni '30", "Legno di noce, cinque valvole", "radio-cattedrale"], ["Radio in bachelite", "Anni '40", "Bachelite verde, onde medie", "radio-bachelite"], ["Portatile a valigetta", "Anni '50", "Plastica e metallo, valvole a batteria", "radio-valigetta"],
  ["Tascabile a transistor", "Anni '60", "Sei transistor, antenna telescopica", "radio-tascabile"], ["Mobile stereo", "Anni '60", "Teak, radio e amplificatore", "radio-mobile"], ["Radiosveglia a palette", "Anni '70", "Orologio meccanico a palette", "radio-sveglia"],
];
const F = (v) => `${v[3]}.svg`;
const piede = (y) => [fascia("Fondo", y, 120, N), t(0, y + 46, 600, 17, "Museo della Radio, via dell'Antenna 12", { colore: "#ffffff" }), t(700, y + 46, 500, 17, "info@esempio.it", { colore: "#ffffff", allineamento: "right", link: "mailto:info@esempio.it" })];
export default {
  nome: "Museo o collezione", descrizione: "Pareti chiare, grandi titoli e cartellini. Per raccolte, musei e archivi.", font: ["Archivo"],
  risorse: { ...Object.fromEntries(Object.entries(radio).map(([k, v]) => [`${k}.svg`, svg(800, 600, v)])) },
  sito: sito({
    sfondo: PARETE, icona: "museo-icona.png",
    comuni: [t(0, 30, 400, 20, "Museo della Radio", { peso: 700, link: "pagina:home" }), menu(700, 30, 500)],
    pagine: [
      { nome: "Home", titolo: "Museo della Radio", descrizione: "Una collezione di apparecchi radio dagli anni '30 agli anni '70.", elementi: [
        fascia("Apertura", 0, 800, PARETE), h(0, 150, 700, 124, "Museo\ndella Radio", { ruolo: "h1", peso: 700, interlinea: 0.92, spaziatura: -4 }),
        t(0, 430, 440, 21, "Sessant'anni di voci, musica e notizie, raccontati dagli apparecchi che le hanno portate nelle case."), pulsante(0, 590, 250, "Guarda la collezione", "pagina:p2"),
        immagine(520, 150, 680, 510, F(VOCI[2]), "Radio portatile rossa e panna, con la maniglia", { link: "pagina:p3", entrata: "dissolvenza" }),
        riquadro(960, 632, 240, 108, "#ffffff"), t(978, 646, 210, 16, [{ testo: "Portatile a valigetta", grassetto: true }, { testo: "\nAnni '50\nPlastica e metallo" }], { interlinea: 1.5 }),
        fascia("Mostra", 800, 660, N), immagine(0, 890, 560, 420, F(VOCI[0]), "Radio di legno a forma di cattedrale", { sopra: "ingrandisci" }),
        h(660, 950, 540, 60, "La radio che riuniva la famiglia", { colore: "#ffffff", peso: 700, spaziatura: -1.5 }), t(660, 1106, 480, 19, "Prima del televisore c'era un mobile di legno al centro del salotto. La mostra ricostruisce le sere degli anni '30, con le registrazioni dell'epoca.", { colore: "#ffffff" }),
        pulsante(660, 1250, 200, "Leggi la scheda", "pagina:p3", { sfondo: "#ffffff", colore: N, sfondoSopra: "#d9d9d5" }),
        fascia("Elenco", 1460, 830, "#ffffff"), h(0, 1560, 900, 60, "La collezione per periodo", { peso: 700, spaziatura: -1.5 }),
        tabella(0, 1680, 1200, [{ larghezza: 26, corpo: 36, peso: 700 }, { larghezza: 66 }, { larghezza: 8, corpo: 26, peso: 700, colore: R, allineamento: "right" }],
          [["Anni '30", "Radio di legno, a cattedrale e da tavolo", "8"], ["Anni '40", "Bachelite e apparecchi popolari", "11"], ["Anni '50", "Le prime portatili, con la maniglia", "9"], ["Anni '60", "Transistor da taschino e mobili stereo", "14"], ["Anni '70", "Radiosveglie e plastica colorata", "6"]].map((celle) => ({ celle, link: "pagina:p2" })), { spazio: 20 }),
        fascia("Visita", 2290, 480, PARETE), h(0, 2390, 460, 60, "Vieni a trovarci", { peso: 700, spaziatura: -1.5 }), t(0, 2486, 420, 19, "L'ingresso è libero. Per i gruppi e le scuole è meglio scrivere qualche giorno prima."),
        tabella(620, 2394, 580, [{ larghezza: 1 }, { larghezza: 1, peso: 700, allineamento: "right" }], [["Da martedì a venerdì", "15 – 19"], ["Sabato e domenica", "10 – 19"], ["Lunedì", "Chiuso"], ["Telefono", "02 0000 0000"]], { spazio: 15, corpo: 19 }), ...piede(2770),
      ] },
      { nome: "Collezione", titolo: "La collezione, Museo della Radio", descrizione: "Gli apparecchi in mostra, dal legno degli anni '30 alla plastica degli anni '70.", elementi: [
        fascia("Titolo", 0, 380, PARETE), h(0, 150, 900, 96, "La collezione", { ruolo: "h1", peso: 700, spaziatura: -3 }), t(0, 280, 560, 20, "Clicca un apparecchio per leggere la sua scheda."),
        fascia("Apparecchi", 380, 1080, PARETE),
        ...VOCI.flatMap((v, i) => { const x = (i % 3) * 410, y = 380 + Math.floor(i / 3) * 510; return [riquadro(x, y, 380, 330, "#ffffff", { link: "pagina:p3" }), immagine(x + 20, y + 38, 340, 255, F(v), v[0], { link: "pagina:p3", sopra: "ingrandisci" }), t(x, y + 346, 380, 17, [{ testo: v[0], grassetto: true }, { testo: `\n${v[1]}\n${v[2]}` }])]; }),
        ...piede(1460),
      ] },
      { nome: "Scheda", titolo: "Portatile a valigetta, Museo della Radio", descrizione: "Scheda di una radio portatile degli anni '50.", fuoriMenu: true, elementi: [
        fascia("Scheda", 0, 1120, PARETE), t(0, 130, 400, 17, "← Tutta la collezione", { peso: 600, colore: R, link: "pagina:p2" }), h(0, 176, 1200, 84, "Portatile a valigetta", { ruolo: "h1", peso: 700, spaziatura: -2.6 }),
        riquadro(0, 320, 700, 560, "#ffffff"), immagine(40, 358, 620, 465, F(VOCI[2]), "Radio portatile rossa e panna, con la maniglia", { ingrandisci: true }),
        t(0, 904, 700, 16, "Duplica questa pagina per ogni oggetto, e cambia foto, tabella e testo.", { colore: "#5a5a56" }),
        tabella(760, 320, 440, [{ larghezza: 2 }, { larghezza: 3, peso: 700 }], [["Periodo", "Anni '50"], ["Tipo", "Portatile a valvole"], ["Materiali", "Plastica e metallo"], ["Alimentazione", "Batterie o rete"], ["Gamme", "Onde medie e lunghe"], ["Peso", "3,2 kg"], ["Stato", "Funzionante"]]),
        t(760, 700, 440, 18, "Si chiudeva come una borsa e si portava in spiaggia o in campagna. Le valvole consumavano molto: con una serie di batterie nuove si ascoltavano poche decine di ore.\n\nQuesto esemplare è stato restaurato sostituendo i condensatori e la tela dell'altoparlante."), ...piede(1120),
      ] },
    ],
  }),
};
