// SPDX-License-Identifier: GPL-3.0-only
// La parte del pannello "Al clic": che cosa succede quando chi visita clicca un elemento.
import { paroleDi, raccoltaDi, vociCollegabili } from "./raccolte.js";
import { leggiLink } from "./modello.js";
import type { Azione, Elemento, Pagina, Sito } from "./modello.js";
import { descrivi } from "./controllo.js";

export interface ContestoClic {
  sito: Sito;
  pagina: Pagina;
  elementi: Elemento[];
  cambiato(): void; // dopo una modifica: la mette nella storia e ridisegna
  ridisegna(): void; // solo il pannello
  documenti: string[]; // i file del progetto che si possono scaricare
  caricaFile(): Promise<string | null>; // ne prende uno dal computer e dice il suo nome
  indica(fatto: (id: string) => void): void; // il prossimo clic sulla pagina sceglie l'elemento
}
type Cosa = "" | "link" | "scarica" | Azione["fa"];
const NOMI: Record<Cosa, string> = {
  "": "Niente", link: "Apri un link", scarica: "Scarica un file", vai: "Vai a un punto di questa pagina", mostra: "Mostra o nascondi un elemento", suona: "Fai partire o ferma un audio o un video",
};

// Ciò che si è scelto ma non ha ancora una destinazione: finché manca, nel progetto non c'è nulla.
let sospeso: { id: string; cosa: Cosa; altro: boolean } | null = null;

export const inSospeso = (id: string) => (sospeso?.id === id ? `${sospeso.cosa}${sospeso.altro}` : "");
const gruppoDi = (e: Elemento, tutti: Elemento[]) => (e.gruppo ? tutti.filter((x) => x.gruppo === e.gruppo) : [e]);

export function alClic(e: Elemento, c: ContestoClic): HTMLElement {
  if (sospeso?.id !== e.id) sospeso = null;
  const vera: Cosa = e.azione ? e.azione.fa : e.link?.startsWith("file:") ? "scarica" : e.link || e.tipo === "pulsante" ? "link" : "", cosa = sospeso?.cosa ?? vera;
  const div = document.createElement("div");
  div.className = "al-clic";
  const campo = <T extends HTMLInputElement | HTMLSelectElement>(testo: string, nodo: T, nome: string): T => {
    const l = document.createElement("label"), s = document.createElement("span");
    s.textContent = testo;
    nodo.name = nome;
    l.append(s, nodo);
    div.append(l);
    return nodo;
  };
  const scelta = (testo: string, nome: string, voci: [string, string][], ora: string, fai: (v: string) => void) => {
    const n = campo(testo, document.createElement("select"), nome);
    for (const [v, t] of voci) n.append(new Option(t, v));
    n.value = ora;
    n.addEventListener("change", () => fai(n.value));
    return n;
  };
  const spunta = (testo: string, nome: string, ora: boolean, fai: (si: boolean) => void) => {
    const n = campo(testo, document.createElement("input"), nome);
    n.type = "checkbox";
    n.checked = ora;
    n.parentElement!.className = "spunta";
    n.parentElement!.prepend(n);
    n.addEventListener("change", () => fai(n.checked));
  };
  const togli = () => { delete e.link; delete e.azione; delete e.nuovaScheda; };

  const quali = (Object.keys(NOMI) as Cosa[]).filter((k) => k !== "" || e.tipo !== "pulsante");
  scelta("Al clic", "alClic", quali.map((k) => [k, NOMI[k]]), cosa, (v) => {
    sospeso = null;
    if (v !== vera) { togli(); if (v) sospeso = { id: e.id, cosa: v as Cosa, altro: false }; }
    c.cambiato();
    c.ridisegna();
  });

  if (cosa === "link") {
    const pagina = /^(pagina|voce):/.test(e.link ?? ""), altro = sospeso?.altro || (e.link !== undefined && !pagina);
    scelta("Porta a", "clicDove", [
      ["", e.link ? "Togli il link" : "Scegli dove…"], ["altro", "Un altro sito, un'email o un telefono"], ["pagina:home", "Home, la pagina di ingresso"],
      ...c.sito.pagine.map((p): [string, string] => [`pagina:${p.id}`, `${p.finestra ? "Finestra" : "Pagina"}: ${p.nome}${p === c.pagina ? " (questa)" : ""}`]),
      ...(c.pagina.raccolta ? [["voce:prima", paroleDi(raccoltaDi(c.sito, c.pagina)).prima], ["voce:dopo", paroleDi(raccoltaDi(c.sito, c.pagina)).dopo]] as [string, string][] : []), ...vociCollegabili(c.sito),
    ], altro ? "altro" : e.link ?? "", (v) => {
      togli();
      sospeso = { id: e.id, cosa: "link", altro: v === "altro" };
      if (v && v !== "altro") { e.link = v; sospeso = null; }
      c.cambiato();
      c.ridisegna();
      if (v === "altro") document.querySelector<HTMLElement>("[name=clicIndirizzo]")?.focus();
    });
    if (altro) {
      const t = campo("Indirizzo", document.createElement("input"), "clicIndirizzo"), guaio = document.createElement("p");
      t.value = e.link && !pagina ? e.link.replace(/^(mailto|tel):/, "") : "";
      t.placeholder = "www.esempio.it, nome@esempio.it, 02 1234567";
      t.spellcheck = false;
      guaio.className = "errore";
      guaio.setAttribute("role", "alert");
      div.append(guaio);
      const metti = () => {
        const v = leggiLink(t.value);
        if (t.value.trim() && !v) { guaio.textContent = "Scrivi un indirizzo come www.esempio.it, un'email o un numero di telefono."; return; }
        guaio.textContent = "";
        if (v === (e.link ?? null)) return;
        if (v) { e.link = v; if (!/^https?:/i.test(v)) delete e.nuovaScheda; } else togli();
        sospeso = v ? null : { id: e.id, cosa: "link", altro: true };
        c.cambiato();
      };
      t.addEventListener("change", metti);
    }
    if (e.link && /^https?:/i.test(e.link)) spunta("In una nuova scheda", "nuovaScheda", e.nuovaScheda === true, (si) => { if (si) e.nuovaScheda = true; else delete e.nuovaScheda; c.cambiato(); });
  } else if (cosa === "scarica") {
    const ora = e.link?.slice(5) ?? "";
    const metti = (f: string) => {
      const vivo = c.elementi.find((x) => x.id === e.id) ?? e;
      delete vivo.azione;
      if (f) { vivo.link = `file:${f}`; sospeso = null; } else { delete vivo.link; delete vivo.nuovaScheda; sospeso = { id: e.id, cosa, altro: false }; }
      c.cambiato();
      c.ridisegna();
    };
    scelta("Quale file", "clicFile", [["", c.documenti.length ? "Scegli quale…" : "Scegline uno dal computer"], ...c.documenti.map((f): [string, string] => [f, f])], ora, metti);
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "Scegli un file dal computer…";
    b.addEventListener("click", async () => { const f = await c.caricaFile(); if (f) metti(f); });
    div.append(b);
    if (/\.(pdf|txt|mp3|m4a|ogg|wav|mp4|webm)$/.test(ora)) spunta("Aprilo nel browser, invece di scaricarlo", "nuovaScheda", e.nuovaScheda === true, (si) => { if (si) e.nuovaScheda = true; else delete e.nuovaScheda; c.cambiato(); });
  } else if (cosa) {
    const miei = gruppoDi(e, c.elementi);
    const adatti = c.elementi.filter((x) => (cosa === "suona" ? x.tipo === "media" && x.file : cosa === "mostra" ? !miei.includes(x) && x.tipo !== "fascia" : x !== e));
    const ora = e.azione && (e.azione.chi === "cima" || adatti.some((x) => x.id === e.azione!.chi)) ? e.azione.chi : "";
    const metti = (id: string) => {
      const vivo = c.elementi.find((x) => x.id === e.id) ?? e;
      if (id) { vivo.azione = { fa: cosa, chi: id }; delete vivo.link; delete vivo.nuovaScheda; sospeso = null; }
      else { togli(); sospeso = { id: e.id, cosa, altro: false }; }
      c.cambiato();
      c.ridisegna();
    };
    scelta("Quale", "clicChi", [
      ["", adatti.length || cosa === "vai" ? "Scegli quale…" : cosa === "suona" ? "Prima aggiungi un file audio o video" : "Prima aggiungi un altro elemento"],
      ...(cosa === "vai" ? [["cima", "Inizio della pagina"] as [string, string]] : []),
      ...adatti.map((x): [string, string] => [x.id, `${descrivi(x, c.sito)}${cosa === "mostra" && x.gruppo ? " (con il suo gruppo)" : ""}`]),
    ], ora, metti);
    if (adatti.length) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = "Indicalo sulla pagina";
      b.addEventListener("click", () => c.indica((id) => { if (adatti.some((x) => x.id === id)) metti(id); }));
      div.append(b);
    }
    const chi = c.elementi.find((x) => x.id === ora);
    if (cosa === "mostra" && chi) {
      const tutti = gruppoDi(chi, c.elementi);
      spunta("Quando si apre la pagina è nascosto", "nascosto", tutti.every((x) => x.nascosto), (si) => { for (const x of tutti) if (si) x.nascosto = true; else delete x.nascosto; c.cambiato(); });
    }
  }
  return div;
}

