// SPDX-License-Identifier: GPL-3.0-only
// La finestra "Invia al server": dati del server, prova e invio.
import type { Progetto } from "./modello.js";
import type { DatiServer } from "./ponte.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const PORTE = { sftp: "22", ssh: "22", ftps: "21", ftp: "21" } as Record<string, string>;

export function preparaPubblica(c: { avvisa(testo: string): void; salva(): Promise<boolean>; progetto(): Progetto }): void {
  const finestra = $<HTMLDialogElement>("pubblica"), modulo = $<HTMLFormElement>("pubblica-modulo"), stato = $("pubblica-stato");
  const campo = (n: string) => modulo.elements.namedItem(n) as HTMLInputElement;
  const pulsanti = [$<HTMLButtonElement>("pubblica-prova"), $<HTMLButtonElement>("pubblica-vai")];
  let conPassword = "", alLavoro = false;

  const dati = (): DatiServer => ({
    protocollo: campo("protocollo").value, server: campo("server").value, porta: Number(campo("porta").value),
    utente: campo("utente").value, accesso: campo("accesso").value, chiave: campo("chiave").value, cartella: campo("cartella").value, indirizzo: campo("indirizzo").value,
  });
  const scrivi = (testo: string, errore = false) => { stato.textContent = testo; stato.className = errore ? "errore" : ""; };
  /** Mostra solo i campi che servono al collegamento scelto. */
  const adatta = () => {
    const tipo = campo("protocollo").value, ssh = tipo === "sftp" || tipo === "ssh", chiave = ssh && campo("accesso").value === "chiave";
    $("pubblica-nota-ftp").hidden = tipo !== "ftp";
    $("pubblica-nota-ssh").hidden = tipo !== "ssh";
    $("pubblica-accesso").hidden = !ssh;
    $("pubblica-chiave").hidden = !chiave;
    $("pubblica-segreto").textContent = chiave ? "Frase della chiave, se ce l'ha" : "Password";
    $("pubblica-ricorda").textContent = `Ricorda la ${chiave ? "frase" : "password"} nel portachiavi di questo computer`;
    campo("password").placeholder = conPassword === (chiave ? "chiave" : "password") ? "Quella ricordata" : "";
  };

  /** Un'operazione alla volta, con i pulsanti spenti finché dura. */
  async function fai(f: () => Promise<void>): Promise<void> {
    if (alLavoro) return;
    alLavoro = true;
    for (const b of pulsanti) b.disabled = true;
    $("pubblica-cartelle").replaceChildren();
    try { await f(); } catch (e) { scrivi((e as Error).message, true); } finally { alLavoro = false; for (const b of pulsanti) b.disabled = false; }
  }

  async function prova(): Promise<void> {
    const r = await window.ponte.provaServer(dati(), campo("password").value || null);
    if ("errore" in r) { scrivi(r.errore, true); return; }
    const { trovata, cartelle, file } = r.ok, qui = trovata ? campo("cartella").value.replace(/\/+$/, "") : "";
    scrivi(!trovata ? "Collegamento riuscito, ma questa cartella non c'è. Scegline una:"
      : `Collegamento riuscito. In questa cartella ci sono ${file.length} file${file.includes("index.html") ? ", compresa una pagina index.html" : ""}.`
        + (cartelle.length ? " Se il sito sta in una di queste cartelle, sceglila:" : ""), !trovata);
    $("pubblica-cartelle").replaceChildren(...cartelle.filter((n) => trovata ? !["immagini", "font", "media"].includes(n) && !n.startsWith("riservata-") : true).slice(0, 40).map((n) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = n;
      b.addEventListener("click", () => { campo("cartella").value = qui ? `${qui}/${n}` : campo("cartella").value.startsWith("/") ? `/${n}` : n; void fai(prova); });
      return b;
    }));
  }

  async function vai(): Promise<void> {
    if (!(await c.salva())) { scrivi("Prima salva il progetto.", true); return; }
    const r = await window.ponte.pubblica(c.progetto(), dati(), campo("password").value || null, campo("ricorda").checked);
    if ("errore" in r) { scrivi(r.errore, true); return; }
    if (!r.ok) { scrivi("Non ho mandato nulla."); return; }
    const { mandati, tolti, copie, avviso } = r.ok;
    scrivi([
      mandati ? `Inviato: ${mandati} file mandati.` : "Il sito sul server era già aggiornato.",
      tolti ? `Tolti ${tolti} file vecchi.` : "", copie ? `I file che c'erano prima sono in ${copie}.` : "", avviso ?? "",
    ].filter(Boolean).join(" "));
    $("pubblica-apri").hidden = !campo("indirizzo").value.trim();
  }

  $("apri-pubblica").addEventListener("click", async () => {
    finestra.showModal();
    if (alLavoro) return;
    scrivi("");
    $("pubblica-cartelle").replaceChildren();
    $("pubblica-apri").hidden = true;
    const r = await window.ponte.destinazione();
    if (r.dati) for (const [k, v] of Object.entries(r.dati)) campo(k).value = String(v);
    conPassword = r.conPassword ? r.dati?.accesso ?? "password" : "";
    if (!campo("chiave").value) campo("chiave").value = (await window.ponte.chiaviSsh())[0] ?? "";
    campo("password").value = "";
    campo("ricorda").checked = conPassword !== "";
    adatta();
  });
  campo("protocollo").addEventListener("change", () => { campo("porta").value = PORTE[campo("protocollo").value]; adatta(); });
  campo("accesso").addEventListener("change", adatta);
  $("pubblica-scegli-chiave").addEventListener("click", async () => { const f = await window.ponte.scegliChiave(); if (f) campo("chiave").value = f; });
  modulo.addEventListener("submit", (e) => { e.preventDefault(); void fai(vai); });
  $("pubblica-prova").addEventListener("click", () => { if (modulo.reportValidity()) void fai(prova); });
  $("pubblica-apri").addEventListener("click", () => window.ponte.apriSito(campo("indirizzo").value));
  finestra.querySelector("[data-chiudi]")!.addEventListener("click", () => finestra.close());
  window.ponte.avanzamento((testo) => scrivi(testo));
}
