// SPDX-License-Identifier: GPL-3.0-only
// Le finestre piccole: foto di una galleria, video, impostazioni del sito, controllo.
import { NOMI_RETI, RETI } from "./icone-social.js";
import type { NomeRete, Rete } from "./icone-social.js";
import { indirizzoSocial, reteDi, segno } from "./social.js";
import type { Profilo } from "./social.js";
import { controlla, descrivi, grandezza, TROPPO } from "./controllo.js";
import { usaRiservata, fileProgetto, tuttiGliElementi, videoEsterno } from "./modello.js";
import "./ponte.js";
import { cartellaSulServer } from "./riservata.js";
import type { CampoModulo, Foto, Progetto, Riservata, Sito } from "./modello.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function bottone(testo: string, f: () => void, nome = testo): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = testo;
  b.setAttribute("aria-label", nome);
  b.addEventListener("click", f);
  return b;
}

/** Fa scegliere uno o più file. Se si rinuncia, l'elenco è vuoto. */
export function prendiFile(tipi: string, piu = false): Promise<File[]> {
  const i = $<HTMLInputElement>("scegli-file");
  i.accept = tipi;
  i.multiple = piu;
  i.value = "";
  return new Promise((si) => {
    i.onchange = () => si([...i.files ?? []]);
    i.oncancel = () => si([]);
    i.click();
  });
}
for (const d of document.querySelectorAll<HTMLDialogElement>("dialog.semplice")) d.querySelector("[data-chiudi]")!.addEventListener("click", () => d.close());

/** Mostra le foto di una galleria e ne fa cambiare ordine, didascalie e numero. */
export function apriFoto(iniziali: Foto[], immagini: Record<string, string>, aggiungi: () => Promise<Foto[]>, cambia: (f: Foto[]) => void): void {
  let foto = structuredClone(iniziali);
  const fatto = () => { cambia(structuredClone(foto)); mostra(); };
  const mostra = () => {
    $("elenco-foto").replaceChildren(...foto.map((f, i) => {
      const li = document.createElement("li"), img = document.createElement("img"), testo = document.createElement("input");
      img.src = immagini[f.file];
      img.alt = "";
      testo.value = f.didascalia;
      testo.placeholder = "Didascalia";
      testo.setAttribute("aria-label", `Didascalia della foto ${i + 1}`);
      testo.addEventListener("change", () => { f.didascalia = testo.value; cambia(structuredClone(foto)); });
      const sposta = (verso: number) => { [foto[i], foto[i + verso]] = [foto[i + verso], foto[i]]; fatto(); };
      const su = bottone("↑", () => sposta(-1), "Sposta prima"), giu = bottone("↓", () => sposta(1), "Sposta dopo");
      su.disabled = i === 0;
      giu.disabled = i === foto.length - 1;
      li.append(img, testo, su, giu, bottone("Togli", () => { foto.splice(i, 1); fatto(); }));
      return li;
    }));
    $("foto-vuota").hidden = foto.length > 0;
  };
  $("aggiungi-foto").onclick = async () => { foto = [...foto, ...(await aggiungi())]; fatto(); };
  mostra();
  $<HTMLDialogElement>("foto").showModal();
}

const TIPI: Record<CampoModulo["tipo"], string> = { riga: "Una riga", email: "Email", telefono: "Telefono", lungo: "Testo lungo", scelta: "Scelta da un elenco", spunta: "Casella da spuntare" };
/** I campi di un modulo: nome, tipo, se servono, ordine. */
export function apriCampi(iniziali: CampoModulo[], cambia: (c: CampoModulo[]) => void): void {
  const campi = structuredClone(iniziali), fatto = () => { cambia(structuredClone(campi)); mostra(); };
  const mostra = () => {
    $("elenco-campi").replaceChildren(...campi.map((c, i) => {
      const li = document.createElement("li"), testo = document.createElement("input"), tipo = document.createElement("select"), deve = document.createElement("label"), si = document.createElement("input");
      testo.value = c.nome;
      testo.setAttribute("aria-label", `Nome del campo ${i + 1}`);
      testo.addEventListener("change", () => { c.nome = testo.value.trim() || "Campo"; fatto(); });
      tipo.append(...Object.entries(TIPI).map(([k, t]) => new Option(t, k)));
      tipo.value = c.tipo;
      tipo.setAttribute("aria-label", `Tipo del campo ${i + 1}`);
      tipo.addEventListener("change", () => { c.tipo = tipo.value as CampoModulo["tipo"]; if (c.tipo === "scelta") c.opzioni ??= ["Prima", "Seconda"]; else delete c.opzioni; fatto(); });
      si.type = "checkbox";
      si.checked = c.obbligatorio;
      si.addEventListener("change", () => { c.obbligatorio = si.checked; fatto(); });
      deve.append(si, " Obbligatorio");
      const sposta = (verso: number) => { [campi[i], campi[i + verso]] = [campi[i + verso], campi[i]]; fatto(); };
      const su = bottone("↑", () => sposta(-1), "Sposta prima"), giu = bottone("↓", () => sposta(1), "Sposta dopo"), via = bottone("Togli", () => { campi.splice(i, 1); fatto(); });
      su.disabled = i === 0;
      giu.disabled = i === campi.length - 1;
      via.disabled = campi.length === 1;
      li.append(testo, tipo, deve, su, giu, via);
      if (c.tipo === "scelta") {
        const voci = document.createElement("input");
        voci.value = (c.opzioni ?? []).join(", ");
        voci.className = "voci";
        voci.setAttribute("aria-label", "Voci da scegliere, separate da virgole");
        voci.addEventListener("change", () => { c.opzioni = voci.value.split(",").map((v) => v.trim()).filter(Boolean); fatto(); });
        li.append(voci);
      }
      return li;
    }));
  };
  $("aggiungi-campo").onclick = () => { campi.push({ nome: "Nuovo campo", tipo: "riga", obbligatorio: false }); fatto(); };
  mostra();
  $<HTMLDialogElement>("campi").showModal();
}

/** I profili social: si scrive il nome, o si incolla l'indirizzo, e il link si forma da solo. */
export function apriSocial(iniziali: Profilo[], cambia: (p: Profilo[]) => void): void {
  const righe = iniziali.map((p) => ({ ...p, scritto: p.indirizzo.replace(/^(mailto|tel):/, "") })), fatto = () => { cambia(righe.map(({ rete, indirizzo }) => ({ rete, indirizzo }))); mostra(); };
  const mostra = () => {
    $("elenco-social").replaceChildren(...righe.map((r, i) => {
      const li = document.createElement("li"), rete = document.createElement("select"), testo = document.createElement("input"), detto = document.createElement("small");
      li.innerHTML = segno(r.rete);
      rete.append(...NOMI_RETI.map((k) => new Option(RETI[k].nome, k)));
      rete.value = r.rete;
      rete.setAttribute("aria-label", `Social ${i + 1}`);
      const leggi = () => { const x = indirizzoSocial(r.rete, r.scritto); r.indirizzo = x ?? ""; fatto(); };
      rete.addEventListener("change", () => { r.rete = rete.value as NomeRete; leggi(); });
      testo.value = r.scritto;
      testo.placeholder = r.rete === "email" ? "nome@esempio.it" : r.rete === "whatsapp" || r.rete === "telefono" ? "Il numero, con il prefisso" : r.rete === "mastodon" ? "@nome@server" : (RETI[r.rete] as Rete).base ? "Nome utente o indirizzo" : "Indirizzo";
      testo.setAttribute("aria-label", `Profilo ${RETI[r.rete].nome}`);
      testo.addEventListener("change", () => {
        r.scritto = testo.value.trim();
        const sua = /^(https?:|www\.)|\.\w+\//i.test(r.scritto) ? reteDi(/^https?:/i.test(r.scritto) ? r.scritto : `https://${r.scritto}`) : null;
        if (sua) r.rete = sua; // un indirizzo incollato dice da solo di chi è
        leggi();
      });
      const manca = r.scritto && !r.indirizzo;
      detto.textContent = manca ? `Non lo riconosco: copia l'indirizzo dalla pagina del tuo profilo.` : r.indirizzo && r.indirizzo !== r.scritto ? `Porta a ${r.indirizzo.replace(/^(mailto|tel):/, "")}` : "";
      detto.classList.toggle("sbaglio", Boolean(manca));
      const sposta = (verso: number) => { [righe[i], righe[i + verso]] = [righe[i + verso], righe[i]]; fatto(); };
      const su = bottone("↑", () => sposta(-1), "Sposta prima"), giu = bottone("↓", () => sposta(1), "Sposta dopo");
      su.disabled = i === 0; giu.disabled = i === righe.length - 1;
      li.append(rete, testo, su, giu, bottone("Togli", () => { righe.splice(i, 1); fatto(); }), ...(detto.textContent ? [detto] : []));
      return li;
    }));
  };
  $("aggiungi-social").onclick = () => { righe.push({ rete: NOMI_RETI.find((k) => !righe.some((r) => r.rete === k)) ?? "sito", indirizzo: "", scritto: "" }); fatto(); $("elenco-social").querySelector<HTMLElement>("li:last-child input")?.focus(); };
  mostra();
  $<HTMLDialogElement>("social").showModal();
  $("elenco-social").querySelector<HTMLElement>("input")?.focus();
}

/** Un video o un audio: un file scelto, o un indirizzo. */
export function chiediMedia(ora = ""): Promise<{ file: File } | { esterno: string } | null> {
  const finestra = $<HTMLDialogElement>("video"), testo = $<HTMLInputElement>("video-indirizzo");
  testo.value = ora;
  $("video-errore").textContent = "";
  return new Promise((si) => {
    let scelta: { file: File } | { esterno: string } | null = null;
    $("video-modulo").onsubmit = (e) => {
      e.preventDefault();
      if (videoEsterno(testo.value)) { scelta = { esterno: testo.value.trim() }; finestra.close(); }
      else $("video-errore").textContent = "Non riconosco questo indirizzo: copialo dalla pagina del video su YouTube o Vimeo.";
    };
    $("video-file").onclick = async () => {
      const [file] = await prendiFile(".mp4,.webm,.mov,.mp3,.m4a,.ogg,.wav");
      if (file) { scelta = { file }; finestra.close(); }
    };
    finestra.onclose = () => si(scelta);
    finestra.showModal();
  });
}

/** Accende, spegne e regola il servizio. Vero se alla fine è attivo. */
export function chiediRiservata(sito: () => Sito, registra: () => void, accendi = false): Promise<boolean> {
  const finestra = $<HTMLDialogElement>("riservata"), modulo = $<HTMLFormElement>("riservata-modulo"), campo = (n: string) => modulo.elements.namedItem(n) as HTMLInputElement;
  const r = sito().riservata, errore = (t: string) => { $("riservata-errore").textContent = t; };
  campo("attiva").checked = accendi || r?.attiva === true;
  campo("utente").value = r?.utente ?? "";
  campo("password").value = "";
  campo("mostra").checked = false;
  campo("spazio").value = String(r?.spazio ?? 1000);
  campo("cartella").value = r?.cartella ?? "";
  $("riservata-password").textContent = r ? "Password nuova, vuoto per tenere quella che c'è" : "Password, almeno 10 caratteri";
  errore("");
  const adatta = () => {
    for (const n of ["utente", "password", "mostra", "spazio", "cartella"]) campo(n).disabled = !campo("attiva").checked;
    campo("password").type = campo("mostra").checked ? "text" : "password";
  };
  campo("attiva").onchange = campo("mostra").onchange = adatta;
  adatta();
  return new Promise((si) => {
    let alLavoro = false;
    modulo.onsubmit = async (e) => {
      e.preventDefault();
      if (alLavoro) return;
      const s = sito(), attiva = campo("attiva").checked, utente = campo("utente").value.trim(), password = campo("password").value, spazio = Number(campo("spazio").value);
      if (!attiva) {
        const chi = usaRiservata(s);
        if (chi.length) { errore(`Non posso spegnerla: la usa ${[...new Set(chi)].join(", ")}. Prima togli il riquadro, e la password dalle pagine.`); return; }
        if (s.riservata) { s.riservata.attiva = false; registra(); }
        finestra.close();
        return;
      }
      if (!utente) { errore("Scrivi un nome utente."); return; }
      if (!s.riservata && !password) { errore("Scrivi una password di almeno 10 caratteri."); return; }
      if (password.trim() !== password) { errore("La password comincia o finisce con uno spazio: toglilo."); return; }
      if (!Number.isInteger(spazio) || spazio < 1 || spazio > 100_000) { errore("Lo spazio va da 1 a 100000 MB."); return; }
      const scritta = campo("cartella").value.trim(), cartella = scritta ? cartellaSulServer(scritta, s.indirizzo) : undefined;
      if (cartella === null) { errore("La cartella sul server si scrive come nell'indirizzo del sito, per esempio /ARCHIVIO. Non può essere il sito intero."); return; }
      let nuova = {};
      if (password) {
        alLavoro = true;
        const i = await window.ponte.impronta(password);
        alLavoro = false;
        if ("errore" in i) { errore(i.errore); return; }
        nuova = i.ok;
      }
      // Il segreto è il nome della cartella con i file: resta lo stesso, altrimenti sembrerebbero spariti.
      const era = s.riservata;
      s.riservata = { ...era, ...nuova, ...(era ? { segreto: era.segreto } : {}), attiva, utente, spazio } as Riservata;
      if (cartella) s.riservata.cartella = cartella; else delete s.riservata.cartella;
      registra();
      finestra.close();
    };
    finestra.onclose = () => { campo("password").value = ""; si(sito().riservata?.attiva === true); };
    finestra.showModal();
    if (campo("attiva").checked) campo("utente").focus();
  });
}

interface Contesto {
  progetto(): Progetto;
  avvisa(testo: string): void;
  registra(): void;
  vai(pagina: string, id?: string): void;
  caricaImmagine(f: File): Promise<string | null>;
  /** Da un'immagine del progetto fa il PNG quadrato da cui nascono tutte le misure della favicon. */
  preparaIcona(file: string): Promise<{ file: string; piccola: boolean }>;
  /** Mette nel sito una versione più leggera di un'immagine; dice quanti byte si risparmiano. */
  alleggerisci(file: string): Promise<number>;
}

export function preparaFinestre(c: Contesto): { impostazioni(): void } {
  const sito = $<HTMLDialogElement>("sito"), campo = (n: string) => $<HTMLFormElement>("sito-modulo").elements.namedItem(n) as HTMLInputElement;
  const mostraIcona = (nota = "") => {
    const { sito: s, immagini } = c.progetto(), prova = $("favicon-prova");
    prova.hidden = $("sito-icona-via").hidden = !s.icona;
    $("favicon-stato").textContent = nota || (s.icona ? "" : "Il sito non ha ancora una favicon.");
    for (const i of prova.querySelectorAll("img")) if (s.icona) i.src = immagini[s.icona];
    for (const x of prova.querySelectorAll("span")) x.textContent = s.pagine[0].titolo;
  };
  function impostazioni(): void {
    const { sito: s } = c.progetto();
    campo("lingua").value = s.lingua;
    campo("indirizzo").value = s.indirizzo;
    $("sito-errore").textContent = "";
    sito.showModal();
  }
  $("sito-icona-scegli").onclick = async () => {
    const [f] = await prendiFile("image/png,image/svg+xml,image/jpeg,image/webp"), nome = f && (await c.caricaImmagine(f));
    if (!nome) return;
    try {
      const { file, piccola } = await c.preparaIcona(nome);
      c.progetto().sito.icona = file;
      c.registra();
      mostraIcona(piccola ? "L'immagine è piccola: in alcune misure sembrerà sfocata." : "");
    } catch (e) { c.avvisa((e as Error).message); }
  };
  $("apri-favicon").addEventListener("click", () => { mostraIcona(); $<HTMLDialogElement>("favicon").showModal(); });
  $("sito-icona-via").onclick = () => { delete c.progetto().sito.icona; c.registra(); mostraIcona(); };
  $("sito-modulo").onsubmit = (e) => {
    e.preventDefault();
    let indirizzo = campo("indirizzo").value.trim().replace(/\/+$/, "");
    if (indirizzo && !/^https?:\/\//i.test(indirizzo)) indirizzo = `https://${indirizzo}`;
    if (indirizzo && !/^https?:\/\/[^\s"<>]+\.[^\s"<>]+$/i.test(indirizzo)) { $("sito-errore").textContent = "L'indirizzo non va bene: scrivilo come www.esempio.it."; return; }
    Object.assign(c.progetto().sito, { lingua: campo("lingua").value, indirizzo });
    c.registra();
    sito.close();
  };

  $("apri-informazioni").addEventListener("click", async () => {
    const i = await window.ponte.informazioni();
    $("info-versione").textContent = i.versione;
    $("info-autore").textContent = `Ideato da ${i.autore.name}, realizzato in collaborazione con Claude.`;
    $("info-sito").textContent = new URL(i.autore.url).hostname.replace("www.", "");
    $("info-sito").onclick = () => window.ponte.apriSito(i.autore.url);
    $("info-componenti").replaceChildren(...i.componenti.map((x) => {
      const li = document.createElement("li"), nome = document.createElement("span"), altro = document.createElement("small");
      nome.textContent = x.nome;
      altro.textContent = `${x.versione}, ${x.licenza}`;
      li.append(nome, altro);
      return li;
    }));
    $<HTMLDialogElement>("informazioni").showModal();
  });
  for (const b of document.querySelectorAll<HTMLElement>("[data-licenze]")) b.addEventListener("click", () => window.ponte.apriLicenze(b.dataset.licenze!));

  const finestra = $<HTMLDialogElement>("controllo");
  function mostraControllo(): void {
    const p = c.progetto(), avvisi = controlla(p), nomi = new Map(p.sito.pagine.map((x) => [x.id, x.nome])), elementi = tuttiGliElementi(p.sito);
    $("controllo-esito").textContent = !avvisi.length ? "Tutto a posto: non ho trovato nulla da sistemare."
      : `${avvisi.filter((a) => a.peso === "da sistemare").length} cose da sistemare, ${avvisi.filter((a) => a.peso === "consiglio").length} consigli. Clicca una riga per andarci.`;
    $("elenco-avvisi").replaceChildren(...avvisi.map((a) => {
      const li = document.createElement("li"), e = elementi.find((x) => x.id === a.id);
      const b = bottone("", () => { finestra.close(); c.vai(a.pagina, a.id); });
      const dove = document.createElement("small"), testo = document.createElement("span");
      b.removeAttribute("aria-label");
      dove.textContent = `${nomi.get(a.pagina)}${e ? `, ${descrivi(e, p.sito)}` : ""}`;
      testo.textContent = a.testo;
      b.append(testo, dove);
      li.className = a.peso === "consiglio" ? "" : "grave";
      li.append(b);
      return li;
    }));
    const pesanti = [...fileProgetto(p.sito).immagini].filter((f) => grandezza(p.immagini[f]) > TROPPO && !/\.(gif|svg)$/.test(f));
    $("alleggerisci").hidden = !pesanti.length;
    $("alleggerisci").textContent = pesanti.length === 1 ? "Alleggerisci l'immagine pesante" : `Alleggerisci le ${pesanti.length} immagini pesanti`;
    $("alleggerisci").onclick = async () => {
      let tolti = 0;
      for (const f of pesanti) tolti += await c.alleggerisci(f);
      c.registra();
      c.avvisa(tolti ? `Tolti ${(tolti / 1_000_000).toFixed(1).replace(".", ",")} MB. Puoi annullare.` : "Queste immagini sono già il più leggere possibile.");
      mostraControllo();
    };
  }
  $("apri-controllo").addEventListener("click", () => { mostraControllo(); finestra.showModal(); });
  return { impostazioni };
}
