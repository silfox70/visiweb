// SPDX-License-Identifier: GPL-3.0-only
// La finestra di "Blog" e "Catalogo", che dentro sono la stessa cosa, una raccolta: le voci da riempire, i loro campi, l'ordine. Ogni cambio si vede subito nella scheda e negli elenchi.
import { apriFoto } from "./finestre.js";
import { nomeLink } from "./modello.js";
import type { Foto, Sito, Tratto } from "./modello.js";
import { daFoglio, foto, leggiValore, MASSIMO_DATI, MASSIMO_VOCI, nomeVoce, nuovaRaccolta, ordinate, paroleDi, nuovoNumero, pieno, detto, schedaDi } from "./raccolte.js";
import type { CampoRaccolta, Raccolta, TipoDato, Valore, Voce } from "./raccolte.js";
import { leggiFoglio } from "./tabella.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export interface ContestoRaccolte {
  sito: () => Sito; immagini: () => Record<string, string>; concludi: () => void; avvisa: (t: string) => void;
  cambiate: () => void; // i valori sono cambiati: si riempiono le schede e si scrive nella storia
  scegliFoto: () => Promise<Foto[]>; link: (ora: string | undefined) => Promise<string | null | undefined>;
  creaScheda: (raccolta: string) => void; creaBlog: () => string; vaiAllaScheda: (raccolta: string, voce: string) => void;
}
const NOMI: Record<TipoDato, string> = { riga: "Testo breve", lungo: "Testo lungo", scelta: "Categoria (marca, tipo…)", numero: "Numero o anno", data: "Data", foto: "Una foto", galleria: "Tante foto", link: "Link o file" };

const crea = <K extends keyof HTMLElementTagNameMap>(tipo: K, testo = "", classe = "") => { const n = document.createElement(tipo); n.textContent = testo; n.className = classe; return n; };
function bottone(testo: string, f: () => void, nome = testo): HTMLButtonElement {
  const b = crea("button", testo);
  b.type = "button"; b.setAttribute("aria-label", nome); if (nome !== testo) b.title = nome;
  b.addEventListener("click", f);
  return b;
}

export function preparaRaccolte(c: ContestoRaccolte): { apri: (quale: string | boolean, voce?: string) => void; primo: (r: Raccolta) => Voce; aggiorna: () => void } {
  const finestra = $<HTMLDialogElement>("raccolte"), corpo = $("raccolte-corpo");
  let blog = true, quale = "", scelta = "", parte: "voci" | "campi" | "nuova" | "incolla" = "voci";
  const raccolta = (): Raccolta | undefined => c.sito().raccolte?.find((r) => r.id === quale);
  const voce = (r = raccolta()): Voce | undefined => r?.voci.find((v) => v.id === scelta);
  const mie = () => (c.sito().raccolte ?? []).filter((r) => (r.blog === true) === blog);
  /** Gli articoli in ordine di data; le voci di un catalogo come sono state messe, e si spostano a mano. */
  const inFila = (r: Raccolta) => (r.blog ? ordinate(c.sito(), r, true) : r.voci);
  const oggi = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-"); };
  /** Una voce appena nata: un articolo ha già la data di oggi. */
  function primo(r: Raccolta): Voce {
    const v: Voce = { id: nuovoNumero(r.voci, "v"), valori: { [r.campi[0].id]: r.voci.length ? `${paroleDi(r).nuova} ${r.voci.length + 1}` : paroleDi(r).nuova } }, d = r.blog && r.campi.find((x) => x.tipo === "data");
    if (d) v.valori[d.id] = oggi();
    r.voci.push(v);
    return v;
  }
  const fatto = () => { c.cambiate(); mostra(); };
  /** Scrive in una voce senza rifare la finestra: chi passa da un campo all'altro non perde il posto. */
  function scrivi(id: string, x: Valore, rifai = false): void {
    const v = voce();
    if (!v) return;
    if (pieno(x)) v.valori[id] = x; else delete v.valori[id];
    c.cambiate();
    if (rifai) mostra(); else mostraElenco();
  }

  function campo(r: Raccolta, v: Voce, d: CampoRaccolta): HTMLElement {
    const ora = v.valori[d.id], l = crea(d.tipo === "foto" || d.tipo === "galleria" || d.tipo === "link" ? "div" : "label", "", "campo"), nome = crea("span", d.nome);
    l.append(nome);
    if (d.tipo === "foto" || d.tipo === "galleria") {
      const riga = crea("div", "", "foto"), lista = foto(ora);
      for (const f of lista.slice(0, 6)) { const img = crea("img"); img.src = c.immagini()[f.file] ?? ""; img.alt = f.didascalia; riga.append(img); }
      if (lista.length > 6) riga.append(crea("small", `e altre ${lista.length - 6}`));
      if (d.tipo === "galleria") riga.append(bottone(lista.length ? `Foto (${lista.length})…` : "Aggiungi foto…", () => apriFoto(foto(voce()?.valori[d.id]), c.immagini(), c.scegliFoto, (f) => scrivi(d.id, f, true)), `${d.nome}: scegli le foto`));
      else {
        riga.append(bottone(lista.length ? "Cambia…" : "Scegli…", () => void c.scegliFoto().then((f) => { if (f[0]) scrivi(d.id, [f[0]], true); }), `${d.nome}: scegli`));
        if (lista[0]) {
          const alt = crea("input");
          alt.value = lista[0].didascalia; alt.placeholder = "Che cosa si vede"; alt.setAttribute("aria-label", `${d.nome}: descrizione`);
          alt.addEventListener("change", () => scrivi(d.id, [{ file: lista[0].file, didascalia: alt.value.trim() }]));
          riga.append(alt, bottone("Togli", () => scrivi(d.id, [], true), `${d.nome}: togli`));
        }
      }
      l.append(riga);
      return l;
    }
    if (d.tipo === "link") {
      const riga = crea("div", "", "foto");
      if (typeof ora === "string" && ora) riga.append(crea("small", nomeLink(c.sito(), ora)));
      riga.append(bottone(ora ? "Cambia…" : "Scegli…", () => void c.link(typeof ora === "string" ? ora : undefined).then((x) => { if (x !== undefined) scrivi(d.id, x ?? "", true); }), `${d.nome}: scegli`));
      l.append(riga);
      return l;
    }
    const i = crea(d.tipo === "lungo" ? "textarea" : "input") as HTMLInputElement | HTMLTextAreaElement;
    i.name = d.id;
    i.value = d.tipo === "data" ? String(ora ?? "") : detto(c.sito(), d, ora);
    if (i instanceof HTMLTextAreaElement) i.rows = 7;
    else if (d.tipo === "data") i.type = "date";
    else if (d.tipo === "scelta") {
      const voci = crea("datalist");
      voci.id = `voci-${d.id}`;
      voci.append(...[...new Set(r.voci.map((x) => String(x.valori[d.id] ?? "").trim()).filter(Boolean))].sort().map((t) => new Option(t, t)));
      i.setAttribute("list", voci.id);
      l.append(voci);
    }
    i.addEventListener("change", () => scrivi(d.id, leggiValore(d, i.value, voce()?.valori[d.id] as Tratto[] | undefined)));
    l.append(i);
    return l;
  }

  function mostraElenco(): void {
    const r = raccolta(), ul = document.getElementById("raccolte-voci");
    if (!r || !ul) return;
    const f = r.campi.find((x) => x.tipo === "foto");
    ul.replaceChildren(...inFila(r).map((v) => {
      const li = crea("li"), b = bottone("", () => { scelta = v.id; mostra(); }, nomeVoce(r, v)), img = f && foto(v.valori[f.id])[0];
      if (f) { const i = crea(img ? "img" : "i"); if (img) (i as HTMLImageElement).src = c.immagini()[img.file] ?? ""; b.append(i); }
      b.append(crea("span", nomeVoce(r, v)));
      if (v.bozza) b.append(crea("small", "bozza"));
      b.setAttribute("aria-pressed", String(v.id === scelta));
      li.append(b);
      return li;
    }));
  }
  function nuova(copia?: Voce): void {
    const r = raccolta();
    if (!r || r.voci.length >= MASSIMO_VOCI) return;
    const v = primo(r);
    if (copia) v.valori = { ...structuredClone(copia.valori), [r.campi[0].id]: `${nomeVoce(r, copia)} (copia)` };
    scelta = v.id;
    fatto();
    corpo.querySelector<HTMLInputElement>(`[name=${r.campi[0].id}]`)?.select();
  }

  function parteVoci(r: Raccolta): HTMLElement[] {
    const lato = crea("div", "", "lato"), ul = crea("ul"), modulo = crea("div", "", "scheda"), v = voce(r), i = r.voci.findIndex((x) => x.id === scelta);
    ul.id = "raccolte-voci";
    const piu = crea("div", "", "azioni");
    piu.append(bottone(paroleDi(r).piu, () => nuova()), bottone("Incolla da un foglio…", () => { parte = "incolla"; mostra(); }));
    lato.append(ul, piu);
    if (!v) modulo.append(crea("p", r.blog ? "Ancora nessun articolo: aggiungine uno." : "Ancora nessuna voce: aggiungine una, o incolla le righe da un foglio di calcolo.", "nota"));
    else {
      modulo.append(...r.campi.map((d) => campo(r, v, d)));
      const bozza = crea("label", "", "spunta"), si = crea("input"), azioni = crea("div", "", "azioni");
      si.type = "checkbox"; si.name = "bozza"; si.checked = v.bozza === true;
      si.addEventListener("change", () => { const x = voce(); if (x) { if (si.checked) x.bozza = true; else delete x.bozza; fatto(); } });
      bozza.append(si, r.blog ? " Bozza: non esce ancora sul sito" : " Bozza: non va ancora sul sito");
      const sposta = (d: number) => { const l = raccolta()!.voci; [l[i], l[i + d]] = [l[i + d], l[i]]; fatto(); };
      const su = bottone("↑", () => sposta(-1), "Sposta prima"), giu = bottone("↓", () => sposta(1), "Sposta dopo");
      su.disabled = i === 0; giu.disabled = i === r.voci.length - 1;
      azioni.append(...(schedaDi(c.sito(), r) ? [bottone(r.blog ? "Guarda la pagina" : "Guarda la scheda", () => { finestra.close(); c.vaiAllaScheda(r.id, v.id); })] : []), ...(r.blog && r.ordine ? [] : [su, giu]), bottone("Duplica", () => nuova(voce())),
        bottone("Elimina", () => { const l = raccolta()!.voci; l.splice(i, 1); scelta = (l[i] ?? l[i - 1])?.id ?? ""; fatto(); c.avvisa(`${r.blog ? "Articolo eliminato" : "Voce eliminata"}: torna con Annulla.`); }, `Elimina ${r.blog ? "questo articolo" : "questa voce"}`));
      modulo.append(bozza, azioni);
    }
    return [lato, modulo];
  }

  function parteCampi(r: Raccolta): HTMLElement[] {
    const div = crea("div", "", "scheda larga"), ul = crea("ul", "", "campi"), piu = crea("div", "", "azioni");
    const viva = (f: (r: Raccolta) => void) => () => { const x = raccolta(); if (x) { f(x); fatto(); } };
    const titolo = crea("label", r.blog ? "Nome del blog" : "Nome del catalogo", "campo"), nome = crea("input");
    nome.name = "nome-raccolta"; nome.value = r.nome; nome.maxLength = 60;
    nome.addEventListener("change", viva((x) => { x.nome = nome.value.trim() || x.nome; }));
    titolo.append(nome);
    ul.append(...r.campi.map((d, i) => {
      const li = crea("li"), n = crea("input"), t = crea("select"), sposta = (v: number) => viva((x) => { [x.campi[i], x.campi[i + v]] = [x.campi[i + v], x.campi[i]]; });
      n.value = d.nome; n.maxLength = 60; n.setAttribute("aria-label", `Nome del campo ${i + 1}`);
      n.addEventListener("change", viva((x) => { x.campi[i].nome = n.value.trim() || d.nome; }));
      t.append(...Object.entries(NOMI).map(([k, x]) => new Option(x, k)));
      t.value = d.tipo; t.setAttribute("aria-label", `Tipo di ${d.nome}`); t.disabled = i === 0;
      t.addEventListener("change", viva((x) => {
        const a = x.campi[i], prima = { ...a };
        a.tipo = t.value as TipoDato;
        const figure = (k: TipoDato) => k === "foto" || k === "galleria";
        for (const v of x.voci) { // si tiene tutto quello che si può
          const ora = v.valori[a.id];
          if (ora === undefined) continue;
          const nuovo = figure(prima.tipo) && figure(a.tipo) ? (a.tipo === "foto" ? foto(ora).slice(0, 1) : ora) : figure(prima.tipo) || figure(a.tipo) || a.tipo === "link" ? "" : leggiValore(a, prima.tipo === "data" ? String(ora) : detto(c.sito(), prima, ora));
          if (pieno(nuovo)) v.valori[a.id] = nuovo; else delete v.valori[a.id];
        }
      }));
      const su = bottone("↑", sposta(-1), `${d.nome}: sposta prima`), giu = bottone("↓", sposta(1), `${d.nome}: sposta dopo`), via = bottone("Togli", viva((x) => { x.campi.splice(i, 1); for (const v of x.voci) delete v.valori[d.id]; }), `Togli ${d.nome}`);
      su.disabled = i < 2; giu.disabled = i === 0 || i === r.campi.length - 1; via.disabled = i === 0;
      li.append(n, t, su, giu, via);
      return li;
    }));
    const altro = bottone("+ Campo", () => { viva((x) => { x.campi.push({ id: nuovoNumero(x.campi, "f"), nome: `Campo ${x.campi.length + 1}`, tipo: "riga" }); })(); corpo.querySelector<HTMLInputElement>(".campi li:last-child input")?.select(); });
    altro.disabled = r.campi.length >= MASSIMO_DATI;
    piu.append(altro);
    const ordine = crea("label", "In che ordine", "campo"), o = crea("select"), verso = crea("label", "", "spunta"), si = crea("input");
    o.name = "ordine";
    o.append(new Option(r.blog ? "Come sono stati scritti" : "Come nell'elenco delle voci", ""), ...r.campi.filter((x) => !["foto", "galleria", "lungo", "link"].includes(x.tipo)).map((x) => new Option(`Per ${x.nome}`, x.id)));
    o.value = r.ordine ?? "";
    o.addEventListener("change", viva((x) => { if (o.value) x.ordine = o.value; else delete x.ordine; }));
    ordine.append(o);
    si.type = "checkbox"; si.checked = r.alContrario === true;
    si.addEventListener("change", viva((x) => { if (si.checked) x.alContrario = true; else delete x.alContrario; }));
    verso.append(si, r.blog ? " Prima gli ultimi" : " Al contrario (prima i più recenti, o i più grandi)");
    const fine = crea("div", "", "azioni");
    if (!schedaDi(c.sito(), r)) fine.append(bottone(r.blog ? "Crea la pagina dell'articolo" : "Crea la pagina della scheda", () => { c.creaScheda(r.id); mostra(); }));
    fine.append(bottone(`Elimina ${paroleDi(r).il}`, () => {
      const s = c.sito();
      s.raccolte = s.raccolte!.filter((x) => x.id !== r.id);
      quale = ""; scelta = ""; parte = "voci";
      fatto();
      c.avvisa(`${paroleDi(r).cosa} eliminato, con i suoi elenchi. Torna con Annulla.`);
    }));
    div.append(titolo, crea("h3", "Campi"), crea("p", r.blog ? "Il primo è il titolo: compare negli elenchi e nell'indirizzo della pagina." : "Il primo è il nome: compare negli elenchi e nell'indirizzo della pagina.", "nota"), ul, piu, crea("h3", "Ordine"), ordine, verso, fine);
    return [div];
  }

  function parteNuova(): HTMLElement[] {
    const div = crea("div", "", "scheda larga"), scelte = crea("div", "", "scelte");
    if (blog) {
      const metti = bottone("Aggiungi il blog", () => { quale = c.creaBlog(); parte = "voci"; scelta = "v1"; mostra(); corpo.querySelector<HTMLInputElement>("[name=f1]")?.select(); }), azioni = crea("div", "", "azioni");
      metti.className = "forte";
      azioni.append(metti);
      div.append(crea("p", "In questo sito non c'è ancora un blog. Aggiungendolo nascono una pagina \"Blog\", con l'elenco degli articoli, e la pagina dell'articolo, da disegnare una volta sola. Poi scrivi, e il resto si aggiorna."),
        crea("p", "Se vuoi un sito che nasce come blog, scegli il modello Blog da File, Nuovo.", "nota"), azioni);
      return [div];
    }
    const fai = (inizio: string) => () => {
      const r = nuovaRaccolta(c.sito(), inizio);
      quale = r.id; parte = "voci"; scelta = primo(r).id;
      c.creaScheda(r.id);
      mostra();
      corpo.querySelector<HTMLInputElement>(`[name=${r.campi[0].id}]`)?.select();
    };
    for (const [k, t, n] of [["oggetti", "Oggetti", "Nome, marca, anno, foto e storia: per una collezione, dei prodotti, dei lavori"], ["vuota", "Da zero", "Nome, foto e testo: il resto lo decidi tu"]] as const) {
      const b = bottone("", fai(k), t);
      b.append(crea("b", t), crea("small", n));
      scelte.append(b);
    }
    div.append(crea("p", "Disegni una scheda sola e riempi le voci. Le pagine e gli elenchi si creano da soli, e se cambi la scheda cambiano tutte. I campi si possono aggiungere e togliere dopo."), scelte);
    return [div];
  }

  function parteIncolla(r: Raccolta): HTMLElement[] {
    const div = crea("div", "", "scheda larga"), t = crea("textarea"), azioni = crea("div", "", "azioni");
    t.rows = 14; t.name = "foglio"; t.setAttribute("aria-label", "Righe copiate dal foglio di calcolo");
    t.placeholder = r.campi.filter((x) => x.tipo !== "foto" && x.tipo !== "galleria").map((x) => x.nome).join("\t");
    const metti = bottone(`Aggiungi ${r.blog ? "gli articoli" : "le voci"}`, () => {
      const x = raccolta();
      if (!x) return;
      const { nuove, cambiate } = daFoglio(x, leggiFoglio(t.value));
      if (!nuove && !cambiate) { c.avvisa("Qui non ho trovato voci: ogni riga deve avere il nome."); return; }
      parte = "voci"; scelta = x.voci.at(-1)!.id;
      fatto();
      c.avvisa(`${nuove === 1 ? "1 voce nuova" : `${nuove} voci nuove`}${cambiate ? `, ${cambiate} aggiornate` : ""}. Le foto si aggiungono da ogni voce.`);
    });
    metti.className = "forte";
    azioni.append(bottone("Indietro", () => { parte = "voci"; mostra(); }), metti);
    div.append(crea("p", "Copia le righe da Numbers, Excel o Google Fogli e incollale qui. Se la prima riga ha i nomi dei campi le colonne si riconoscono da sole, altrimenti vanno nell'ordine dei campi. Una voce con lo stesso nome si aggiorna."), t, azioni);
    return [div];
  }

  function mostra(): void {
    if (!finestra.open) return;
    const lista = mie(), s = $<HTMLSelectElement>("raccolte-quale");
    if (!lista.some((r) => r.id === quale)) quale = lista[0]?.id ?? "";
    if (!lista.length) parte = "nuova";
    const r = raccolta();
    if (r && !voce(r)) scelta = inFila(r)[0]?.id ?? "";
    s.replaceChildren(...lista.map((x) => new Option(`${x.nome} (${x.voci.length})`, x.id)));
    s.value = quale;
    s.hidden = lista.length < 2;
    $("titolo-raccolte").textContent = lista.length === 1 && lista[0].nome !== paroleDi({ blog }).cosa ? `${paroleDi({ blog }).cosa}: ${lista[0].nome}` : paroleDi({ blog }).cosa;
    for (const b of finestra.querySelectorAll<HTMLElement>("[data-parte]")) { b.hidden = !lista.length || (blog && b.dataset.parte === "nuova"); if (b.dataset.parte === "voci") b.textContent = paroleDi({ blog }).Voci; b.setAttribute("aria-pressed", String(b.dataset.parte === parte)); }
    const su = corpo.querySelector("ul")?.scrollTop ?? 0;
    corpo.replaceChildren(...(parte === "nuova" || !r ? parteNuova() : parte === "campi" ? parteCampi(r) : parte === "incolla" ? parteIncolla(r) : parteVoci(r)));
    mostraElenco();
    corpo.querySelector("ul")?.scrollTo(0, su);
  }
  $("raccolte-quale").addEventListener("change", () => { quale = $<HTMLSelectElement>("raccolte-quale").value; scelta = ""; if (parte !== "campi") parte = "voci"; mostra(); });
  for (const b of finestra.querySelectorAll<HTMLElement>("[data-parte]")) b.addEventListener("click", () => { parte = b.dataset.parte as typeof parte; mostra(); });
  return {
    primo,
    apri(r, v) {
      c.concludi();
      if (typeof r === "boolean") { if (blog !== r) quale = ""; blog = r; } else { quale = r; blog = c.sito().raccolte?.find((x) => x.id === r)?.blog === true; } if (v) scelta = v;
      parte = "voci";
      if (!finestra.open) finestra.showModal();
      mostra();
    },
    aggiorna: mostra,
  };
}
