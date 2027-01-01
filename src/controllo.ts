// SPDX-License-Identifier: GPL-3.0-only
// Il controllo prima di pubblicare: cerca le cose dimenticate e dice dove sono.
import { contrasto } from "./disposizione.js";
import { NOME_DOCUMENTO, protetta, usaRiservata, nascosti, siClicca, CON_LINK, paginaDelLink, pagineMenu, tuttiGliElementi, elementiDi, fileProgetto, generaHtml, inTesto, testoPiano } from "./modello.js";
import { paroleDi, raccoltaDi, schedaDi, senzaNome } from "./raccolte.js";
import type { Elemento, Progetto, Sito } from "./modello.js";

export interface Avviso { peso: "da sistemare" | "consiglio"; testo: string; pagina: string; id?: string }
export const TROPPO = 700_000;
export const grandezza = (dati: string) => Math.round((dati.length - dati.indexOf(",") - 1) * 0.75);

/** Il nome con cui un elemento compare nei livelli e negli avvisi. */
export function descrivi(e: Elemento, sito?: Sito): string {
  const corto = (s: string) => (s.length > 32 ? `${s.slice(0, 30)}…` : s).replace(/\s+/g, " ").trim();
  switch (e.tipo) {
    case "testo": return corto(testoPiano(e.tratti)) || "Testo vuoto";
    case "pulsante": return `Pulsante: ${corto(e.testo)}`;
    case "immagine": return `Immagine: ${corto(e.descrizione || e.file)}`;
    case "modulo": return "Modulo di contatto";
    case "riservata": return `Area riservata: ${corto(e.titolo)}`;
    case "fascia": return `Fascia${e.nome ? `: ${corto(e.nome)}` : ` ${e.id.split("-")[1]}`}`;
    case "tabella": return `Tabella: ${corto(e.righe.find((r) => r.celle[0].trim())?.celle[0] ?? "vuota")}`;
    case "menu": return "Menù delle pagine";
    case "raccolta": return `${sito ? paroleDi(raccoltaDi(sito, e)).elenco : "Elenco"} ${e.id.split("-")[1]}`;
    case "social": return "Collegamenti ai social";
    case "contatore": return "Contatore di visite";
    case "riquadro": return `Riquadro ${e.id.split("-")[1]}`;
    case "galleria": return `Galleria (${e.foto.length} foto)`;
    case "confronto": return "Prima e dopo";
    case "media": return `Video o audio: ${corto(e.descrizione || e.file || e.esterno)}`;
    case "codice": return `Codice HTML ${e.id.split("-")[1]}`;
  }
}

export function controlla({ sito, immagini, media }: Progetto): Avviso[] {
  const avvisi: Avviso[] = [];
  const raggiunte = new Set([sito.pagine[0], ...tuttiGliElementi(sito).flatMap((e) => [
    paginaDelLink(sito, e.link), ...(e.tipo === "tabella" ? e.righe.map((r) => paginaDelLink(sito, r.link)) : []), ...(e.tipo === "testo" ? e.tratti.map((t) => paginaDelLink(sito, t.link)) : []), ...(e.tipo === "menu" ? pagineMenu(sito) : []), ...(e.tipo === "raccolta" ? sito.pagine.filter((p) => p.raccolta === e.raccolta) : []),
  ])]);
  const titoli = new Map<string, string>();
  for (const p of sito.pagine) {
    const di = (peso: Avviso["peso"], testo: string, id?: string) => avvisi.push({ peso, testo, pagina: p.id, id });
    const elementi = elementiDi(sito, p);
    if (!p.titolo.trim()) di("da sistemare", "La pagina non ha un titolo.");
    else if (titoli.has(p.titolo)) di("consiglio", `Ha lo stesso titolo della pagina "${titoli.get(p.titolo)}".`);
    titoli.set(p.titolo, p.nome);
    if (!p.descrizione && !p.nascosta && !p.finestra && !p.raccolta && !protetta(sito, p)) di("consiglio", "Manca la descrizione che i motori di ricerca mostrano sotto il titolo.");
    if (!raggiunte.has(p) && !(p.finestra && p.finestraDopo)) di("consiglio", p.raccolta ? `Nessun elenco porta a questa pagina: mettine uno da Inserisci, ${paroleDi(raccoltaDi(sito, p)).elenco}.` : "Nessun link porta a questa pagina: aggiungine uno, o metti il menù delle pagine.");
    if (!p.elementi.length) di("da sistemare", "La pagina è vuota.");
    const principali = elementi.filter((e) => e.tipo === "testo" && e.ruolo === "h1").length;
    if (elementi.length && principali !== 1) di("consiglio", principali ? `Ci sono ${principali} testi di tipo "Titolo": meglio uno solo.` : "Nessun testo è di tipo \"Titolo\": sceglilo per quello principale.");

    // Il codice libero può essere scritto male e trascinarsi dietro gli elementi vicini.
    const doc = new DOMParser().parseFromString(inTesto(generaHtml(sito, p)), "text/html");
    for (const e of elementi) {
      const padre = doc.getElementById(e.id)?.parentElement;
      if (!padre || !(padre.matches("body > main") || padre.matches("body > main > .corsia"))) { di("da sistemare", "Un \"Codice HTML\" prima di questo ha un tag non chiuso, e lo fa finire fuori posto.", e.id); break; }
    }

    // Gli elementi comuni si controllano una volta sola, con la prima pagina.
    for (const e of p === sito.pagine[0] ? elementi : p.elementi) {
      if (e.tipo === "fascia") {
        if (e.y >= p.altezza || e.y + e.altezza > p.altezza + 2) di("consiglio", "La fascia esce in fondo alla pagina.", e.id);
        continue;
      }
      if (e.tipo === "riservata" && !sito.riservata?.attiva) di("da sistemare", "L'area riservata è spenta: attivala dal menù Sito, o togli questo riquadro.", e.id);
      if (e.tipo === "tabella" && e.righe.every((r) => r.celle.every((c) => !c.trim()))) di("da sistemare", "La tabella è vuota.", e.id);
      if (e.tipo === "tabella" && e.righe.some((r) => r.link && !r.celle[0].trim())) di("da sistemare", "Una riga con un link ha la prima cella vuota: scrivici dove porta.", e.id);
      if (e.tipo === "tabella" && e.righe.some((r) => r.link?.startsWith("http:"))) di("consiglio", "Un link della tabella usa http: prova con https, che è protetto.", e.id);
      if (e.x >= p.larghezza || e.x + e.larghezza <= 0 || e.y >= p.altezza) di("da sistemare", "Sta fuori dalla pagina: non si vede.", e.id);
      else if (e.x + e.larghezza > p.larghezza + 2 || e.x < -2) di("consiglio", "Esce dal bordo della pagina.", e.id);
      else if ("altezza" in e && e.y + e.altezza > p.altezza + 2) di("consiglio", "Esce in fondo alla pagina.", e.id);
      if ((e.tipo === "immagine" && !e.descrizione.trim()) || (e.tipo === "confronto" && !(e.descrizione.trim() && e.descrizione2.trim()))) di("consiglio", "Manca la descrizione per chi non vede l'immagine.", e.id);
      if (e.tipo === "social" && !e.profili.some((x) => x.indirizzo)) di("da sistemare", "Ai collegamenti ai social mancano i tuoi profili.", e.id);
      if (e.tipo === "galleria" && !e.foto.length && !e.campo) di("da sistemare", "La galleria non ha foto.", e.id);
      if (e.tipo === "galleria" && e.foto.some((f) => !f.didascalia.trim())) di("consiglio", "Alcune foto non hanno una didascalia.", e.id);
      if (e.tipo === "pulsante" && !e.campo && !siClicca(sito, p, e)) di("da sistemare", "Il pulsante non porta da nessuna parte: scegli cosa fa in \"Al clic\".", e.id);
      if (e.nascosto && !nascosti(sito, p).includes(e)) di("consiglio", "Doveva essere nascosto all'inizio, ma nessun clic lo mostra: per ora si vede sempre.", e.id);
      if (e.tipo === "pulsante" && contrasto(e.colore, e.sfondo) < 3) di("consiglio", "Il testo si legge male sul colore del pulsante.", e.id);
      if (e.tipo === "testo" && e.corpo < 12) di("consiglio", "Il testo è molto piccolo.", e.id);
      if (e.tipo === "contatore") di("consiglio", "Il contatore conta con PHP, solo sul sito pubblicato e solo le pagine in cui si trova: controlla che il tuo hosting offra PHP, e fai una prova dopo la pubblicazione.", e.id);
      if (e.tipo === "modulo") {
        if (e.invio === "php" ? !e.destinatario : !e.servizio) di("da sistemare", "Il modulo non sa dove mandare i messaggi: scrivi l'email o l'indirizzo del servizio.", e.id);
        else if (e.invio === "php") di("consiglio", "Il modulo spedisce con PHP: controlla che il tuo hosting lo offra, e fai una prova dopo la pubblicazione.", e.id);
        const casa = URL.canParse(sito.indirizzo) ? new URL(sito.indirizzo).hostname.replace(/^www\./, "") : "", da = e.mittente.split("@")[1]?.toLowerCase();
        if (e.invio === "php" && da && casa && da !== casa && !casa.endsWith(`.${da}`)) di("consiglio", `I messaggi partono da una casella di ${da}, ma il sito è su ${casa}: di solito il server spedisce solo con le caselle del suo dominio.`, e.id);
        if (!e.campi.some((c) => c.tipo === "email" || c.tipo === "telefono")) di("consiglio", "Il modulo non chiede un'email o un telefono: non potrai rispondere.", e.id);
      }
      if (e.link?.startsWith("http:") && CON_LINK.has(e.tipo)) di("consiglio", "Il link usa http: prova con https, che è protetto.", e.id);
      if (e.tipo === "media" && e.automatico && !e.comandi) di("consiglio", "Il video parte da solo e non si può fermare: attiva i comandi.", e.id);
    }
  }
  for (const r of sito.raccolte ?? []) {
    const p = schedaDi(sito, r)?.id ?? sito.pagine[0].id, d = paroleDi(r), qui = `${d.nel}${r.nome === d.cosa ? "" : ` "${r.nome}"`}`, bozze = r.voci.filter((v) => v.bozza).length, n = senzaNome(r);
    if (!r.voci.length) avvisi.push({ peso: "da sistemare", testo: `${qui} non ci sono ${d.voci}.`, pagina: p });
    if (n) avvisi.push({ peso: "da sistemare", testo: `${qui} ${n === 1 ? `c'è un nome che manca` : `mancano ${n} nomi`}: ogni ${d.voce} deve averne uno.`, pagina: p });
    if (bozze) avvisi.push({ peso: "consiglio", testo: `${qui} ${bozze === 1 ? "c'è una bozza: non va" : `ci sono ${bozze} bozze: non vanno`} sul sito.`, pagina: p });
  }
  const prima = sito.pagine[0].id, usati = fileProgetto(sito);
  const mb = (n: number) => `${(n / 1_000_000).toFixed(1).replace(".", ",")} MB`;
  for (const f of usati.immagini) if (grandezza(immagini[f] ?? ",") > TROPPO && !/\.(gif|svg)$/.test(f)) avvisi.push({ peso: "consiglio", testo: `L'immagine ${f} pesa ${mb(grandezza(immagini[f]))}: rallenta la pagina.`, pagina: prima });
  for (const f of usati.media) if (!NOME_DOCUMENTO.test(f) && grandezza(media[f] ?? ",") > 15_000_000) avvisi.push({ peso: "consiglio", testo: `Il file ${f} pesa ${mb(grandezza(media[f]))}: valuta di metterlo su YouTube o Vimeo.`, pagina: prima });
  if (sito.riservata?.attiva) {
    if (!usaRiservata(sito).length) avvisi.push({ peso: "consiglio", testo: "L'area riservata è attiva ma non si usa: metti il riquadro in una pagina, o spegnila.", pagina: prima });
    if (sito.indirizzo.startsWith("http:")) avvisi.push({ peso: "da sistemare", testo: "L'area riservata funziona solo con https: attivalo dal pannello dell'hosting e scrivi https nell'indirizzo del sito.", pagina: prima });
    if (protetta(sito, sito.pagine[0])) avvisi.push({ peso: "consiglio", testo: "La pagina di ingresso è riservata: chi arriva sul sito vede solo la richiesta della password.", pagina: prima });
  }
  if (!sito.icona) avvisi.push({ peso: "consiglio", testo: "Il sito non ha una favicon, l'icona nella scheda del browser: scegline una dal menù Sito.", pagina: prima });
  if (!sito.indirizzo) avvisi.push({ peso: "consiglio", testo: "Nelle impostazioni manca l'indirizzo del sito: serve per la mappa del sito e per le condivisioni.", pagina: prima });
  return avvisi.sort((a, b) => Number(b.peso === "da sistemare") - Number(a.peso === "da sistemare"));
}
