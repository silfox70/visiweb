// SPDX-License-Identifier: GPL-3.0-only
// Dal codice scritto a mano al disegno. Si parte sempre dal sito com'era quando si è cominciato a scrivere,
// si confronta il codice generato con quello scritto, e si riportano le differenze.
import { NOMI_RETI, RETI } from "./icone-social.js";
import { indirizzoSocial, reteDi } from "./social.js";
import { blocchi, dichiarazioni, inRighe, stretto } from "./leggicss.js";
import type { Dichiarazione } from "./leggicss.js";
import {
  filePagina, protetta, altezzaLibera, toccati, elementiDi, generaCss, generaHtml, IN_TUTTE, inTesto, leggiLink, nuovoId, pilaFont, SOLO_QUI, CARATTERI, videoEsterno,
} from "./modello.js";
import type { Elemento, Pagina, Sito, Testo } from "./modello.js";
import { codiceNuovo, testoNuovo } from "./strumenti.js";
import { leggiNodo } from "./testi.js";

/** `guai` sono le parti che non si sono potute tenere: il resto vale. */
export interface Esito { sito: Sito; guai: string[] }

const px = (v: string) => { const m = /^(-?\d+(?:\.\d+)?)(px)?$/.exec(v); return m && (m[2] || Number(m[1]) === 0) ? Number(m[1]) : null; };
const tela = document.createElement("canvas").getContext("2d")!;
/** Un colore pieno, scritto in qualunque modo, diventa #rrggbb. */
function colore(v: string): string | null {
  if (!CSS.supports("color", v) || /var\(|currentcolor|inherit|initial|unset|revert/i.test(v)) return null;
  tela.fillStyle = "#000000";
  tela.fillStyle = v;
  return /^#[0-9a-f]{6}$/.test(tela.fillStyle) ? tela.fillStyle : null;
}

// ---------- CSS ----------

/** Riporta una dichiarazione su una proprietà dell'elemento. Falso se nessuna le corrisponde. */
function riporta(s: Sito, e: Elemento, { prop, valore }: Dichiarazione): boolean {
  const o = e as unknown as Record<string, unknown>, n = px(valore), c = colore(valore);
  const metti = (chiave: string, v: unknown, minimo = -Infinity) => {
    if (!(chiave in e) || v === null || v === undefined || (typeof v === "number" && v < minimo)) return false;
    o[chiave] = v;
    return true;
  };
  const carattere = (pila: string) => [...Object.keys(CARATTERI), ...s.font.map((f) => f.nome)].find((k) => {
    const pulita = (t: string) => t.replace(/["']/g, "").replace(/\s+/g, " ").toLowerCase();
    return pulita(pilaFont(s, k)) === pulita(pila) || pulita(k) === pulita(pila);
  });
  switch (prop) {
    case "left": return !e.fermo && e.tipo !== "fascia" && metti("x", n);
    case "top": return !e.fermo && metti("y", n);
    case "width": return e.tipo !== "fascia" && metti("larghezza", n, 1);
    case "height": return !altezzaLibera(e) && metti("altezza", n, 1);
    case "color": return metti("colore", e.tipo === "riquadro" || e.tipo === "fascia" ? null : c);
    case "background": case "background-color":
      if (e.tipo === "pulsante" || e.tipo === "modulo" || e.tipo === "riservata") return e.tipo === "pulsante" && metti("sfondo", c);
      if ((e.tipo !== "riquadro" && e.tipo !== "fascia") || (prop === "background-color" && (e.riempimento || (e.tipo === "fascia" && e.immagine)))) return false;
      if (valore === "transparent" || valore === "none") { e.vuoto = true; delete e.riempimento; if (e.tipo === "fascia") delete e.immagine; return true; }
      if (!c) return false;
      e.colore = c;
      delete e.vuoto;
      delete e.riempimento;
      if (e.tipo === "fascia") delete e.immagine;
      return true;
    case "font": {
      const m = /^(italic )?(?:(bold|normal|\d{1,4}) )?(\d+(?:\.\d+)?)px(?: ?\/ ?(\d+(?:\.\d+)?))? (.+)$/i.exec(valore), k = m && carattere(m[5]);
      if (!m || !k || !("carattere" in e) || (e.tipo !== "testo" && m[1])) return false;
      e.carattere = k;
      e.corpo = Number(m[3]);
      e.peso = m[2] === "bold" ? 700 : Number(m[2]) || 400;
      if (e.tipo === "testo") { e.corsivo = Boolean(m[1]); if (m[4]) e.interlinea = Number(m[4]); }
      return true;
    }
    case "font-size": return metti("corpo", n, 1);
    case "font-family": return metti("carattere", carattere(valore));
    case "font-weight": return metti("peso", valore === "bold" ? 700 : valore === "normal" ? 400 : /^\d{2,3}$/.test(valore) ? Number(valore) : null, 1);
    case "font-style": return metti("corsivo", valore === "italic" ? true : valore === "normal" ? false : null);
    case "line-height": return e.tipo === "testo" && metti("interlinea", /^\d+(\.\d+)?$/.test(valore) ? Number(valore) : null);
    case "letter-spacing": return metti("spaziatura", valore === "normal" ? 0 : n);
    case "text-transform": return metti("maiuscolo", valore === "uppercase" ? true : valore === "none" ? false : null);
    case "text-decoration": return metti("sottolineato", valore === "underline" ? true : valore === "none" ? false : null);
    case "text-align": return metti("allineamento", ["left", "center", "right", "justify"].includes(valore) ? valore : null);
    case "border": {
      if (!("bordo" in e)) return false;
      if (valore === "none" || valore === "0") { e.bordo = 0; return true; }
      const m = /^(\d+(?:\.\d+)?)px solid (.+)$/.exec(valore), cb = m && colore(m[2]);
      if (!m || !cb) return false;
      e.bordo = Number(m[1]);
      e.coloreBordo = cb;
      return true;
    }
    case "border-radius":
      if (e.tipo === "immagine" && n !== null && n >= 0) { if (n) e.angoli = n; else delete e.angoli; return true; }
      return e.tipo !== "galleria" && e.tipo !== "modulo" && e.tipo !== "riservata" && e.tipo !== "contatore" && metti("angoli", n, 0);
    case "gap": return e.tipo === "menu" && metti("spazio", n, 0);
    case "opacity": {
      const v = Number(valore);
      if (!(v >= 0 && v <= 1)) return false;
      if (v === 1) delete e.opacita; else e.opacita = Math.round(v * 100);
      return true;
    }
    case "rotate": {
      const m = /^(-?\d+(?:\.\d+)?)deg$/.exec(valore), g = m && Number(m[1]);
      if (g === null || Math.abs(g) > 360) return false;
      if (g) e.rotazione = g; else delete e.rotazione;
      return true;
    }
    default: return false;
  }
}

/** Una riga generata che è stata cancellata: si spegne ciò che la produceva. */
function spegni(e: Elemento, prop: string): void {
  switch (prop) {
    case "border": if ("bordo" in e) e.bordo = 0; break;
    case "border-radius": if (e.tipo === "immagine") delete e.angoli; else if ("angoli" in e) e.angoli = 0; break;
    case "opacity": delete e.opacita; break;
    case "rotate": delete e.rotazione; break;
    case "z-index": delete e.davanti; break;
    case "box-shadow": case "text-shadow": delete e.ombra; break;
    case "transition": delete e.sopra; break;
    case "animation": delete e.entrata; break;
    case "filter": if (e.tipo === "immagine") delete e.filtro; break;
    case "background": if (e.tipo === "riquadro" || e.tipo === "fascia") { e.vuoto = true; delete e.riempimento; if (e.tipo === "fascia") delete e.immagine; } break;
    case "letter-spacing": if (e.tipo === "testo") e.spaziatura = 0; break;
    case "text-transform": if (e.tipo === "testo") e.maiuscolo = false; break;
    case "text-decoration": if (e.tipo === "testo") e.sottolineato = false; break;
    case "text-align": if (e.tipo === "testo") e.allineamento = "left"; break;
  }
}

const uguali = (a: Dichiarazione, b: Dichiarazione) => a.prop === b.prop && a.valore === b.valore;

export function daCss(partenza: Sito, idPagina: string, scritto: string): Esito {
  const sito = structuredClone(partenza), pagina = sito.pagine.find((p) => p.id === idPagina)!, guai: string[] = [];
  const generati = blocchi(inTesto(generaCss({ ...sito, css: undefined, pagine: sito.pagine.map((p) => ({ ...p, css: undefined })) }, { ...pagina, css: undefined })));

  // Sotto i due titoli il CSS è libero: resta com'è scritto.
  let resto = scritto, qui = "", ovunque = "";
  const taglia = (titolo: string) => { const i = resto.indexOf(titolo); if (i < 0) return ""; const fine = resto.slice(i + titolo.length); resto = resto.slice(0, i); return fine; };
  if (resto.indexOf(SOLO_QUI) >= 0 && resto.indexOf(SOLO_QUI) < resto.indexOf(IN_TUTTE)) { ovunque = taglia(IN_TUTTE); qui = taglia(SOLO_QUI); }
  else { qui = taglia(SOLO_QUI); ovunque = taglia(IN_TUTTE); }
  blocchi(qui);
  blocchi(ovunque);
  const libere: string[] = [], libereOvunque: string[] = [];

  const usati = new Set<number>(), valide = (d: Dichiarazione[]) => d.filter((x) => {
    if (x.valore && CSS.supports(x.prop, x.valore.replace(/\s*!important$/i, ""))) return true;
    guai.push(`Non riconosco "${x.prop}: ${x.valore}".`);
    return false;
  });
  for (const b of blocchi(resto)) {
    const i = generati.findIndex((g, n) => !usati.has(n) && g.selettore === b.selettore && (b.corpo === null || !b.selettore.startsWith("@") || stretto(g.corpo ?? "") === stretto(b.corpo)));
    if (i >= 0) usati.add(i);
    const g = generati[i], e = elementiDi(sito, pagina).find((x) => b.selettore === `#${x.id}`);
    const comune = sito.comuni.some((x) => new RegExp(`#${x.id}\\b(?!-)`).test(b.selettore));
    if (!g || b.corpo === null || b.selettore.startsWith("@")) { if (!g) (comune ? libereOvunque : libere).push(b.testo); continue; }
    const erano = dichiarazioni(g.corpo!), scritte = dichiarazioni(b.corpo), nuove = valide(scritte.filter((d) => !erano.some((x) => uguali(x, d))));
    if (e) {
      const vecchie = e.css ? dichiarazioni(e.css) : [], extra = vecchie.filter((d) => scritte.some((x) => uguali(x, d)));
      for (const d of erano) if (!scritte.some((x) => x.prop === d.prop) && !vecchie.some((x) => uguali(x, d))) spegni(e, d.prop);
      for (const d of nuove) if (!riporta(sito, e, d)) extra.push(d);
      if (extra.length) e.css = inRighe(extra); else delete e.css;
      continue;
    }
    if (b.selettore === "body" && !scritte.some((d) => d.prop === "background")) delete pagina.fondo; // riga cancellata: resta la tinta
    const tenute = nuove.filter((d) => {
      const n = px(d.valore), c = colore(d.valore);
      if (b.selettore === "body" && /^background(-color)?$/.test(d.prop) && c && !(d.prop === "background-color" && pagina.fondo)) { pagina.sfondo = c; delete pagina.fondo; return false; }
      if (b.selettore === "main" && d.prop === "width" && n !== null && n >= 100) { pagina.larghezza = n; return false; }
      if (b.selettore === "main" && d.prop === "height" && n !== null && n >= 100) { pagina.altezza = n; return false; }
      return true;
    });
    if (tenute.length) (comune ? libereOvunque : libere).push(`${b.selettore} {\n${inRighe(tenute).replace(/^/gm, "  ")}\n}`);
  }
  const unisci = (a: string, b: string[]) => [a.trim(), ...b].filter(Boolean).join("\n\n");
  const mette = (o: Sito | Pagina, css: string) => { if (css) o.css = css; else delete o.css; };
  mette(pagina, unisci(qui, libere));
  mette(sito, unisci(ovunque, libereOvunque));
  return { sito, guai };
}

// ---------- HTML ----------

const VUOTI = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
/** Controlla che ogni tag sia chiuso: il browser lo aggiusterebbe da solo, ma forse non come si voleva. */
export function tagAperti(t: string): string | null {
  const aperti: { nome: string; riga: number }[] = [];
  const re = /<!--[^]*?(-->|$)|<!doctype[^>]*>|<(\/?)([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)(>|$)/gi;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    const riga = t.slice(0, m.index).split("\n").length;
    if (m[0].startsWith("<!--")) { if (!m[1]) return `Riga ${riga}: il commento non è chiuso, manca -->`; continue; }
    if (!m[3]) continue;
    const nome = m[3].toLowerCase();
    if (!m[5]) return `Riga ${riga}: il tag <${nome} non è finito, manca >`;
    if (m[2]) {
      const ultimo = aperti.pop();
      if (ultimo?.nome !== nome) return ultimo ? `Riga ${riga}: c'è </${nome}>, ma prima va chiuso <${ultimo.nome}> della riga ${ultimo.riga}.` : `Riga ${riga}: </${nome}> chiude un tag mai aperto.`;
    } else if (!VUOTI.has(nome) && !/\/$/.test(m[4])) {
      if (/^(script|style|textarea|title)$/.test(nome)) {
        const fine = new RegExp(`</${nome}\\s*>`, "ig");
        fine.lastIndex = re.lastIndex;
        if (!fine.exec(t)) return `Riga ${riga}: <${nome}> non è chiuso.`;
        re.lastIndex = fine.lastIndex;
      } else aperti.push({ nome, riga });
    }
  }
  const u = aperti.pop();
  return u ? `Riga ${u.riga}: <${u.nome}> non è chiuso.` : null;
}

/** Gli attributi che scrive l'editor: gli altri si conservano così come sono. */
const NOSTRI = /^(id|href|src|alt|class|data-foto|data-finestra|data-mostra|data-suona|data-secondi|data-parallasse|data-alto|data-grazie|controls|loop|autoplay|muted|playsinline|preload|loading|referrerpolicy|allow|method|action|download|data-servizio)$/;
const CLASSI = new Set(["galleria", "griglia", "muratura", "scorrimento", "confronto", "modulo", "fascia", "tabella", "riservata", "raccolta", "schede", "righe", "social", "contatore", "cifre", "testo"]);

/** Un documento uguale per il browser ma senza gli spazi che non contano, per confrontarli. */
function pulito(d: ParentNode & Node): string {
  const c = d.cloneNode(true) as ParentNode & Node, cammino = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
  const testi: Node[] = [];
  while (cammino.nextNode()) testi.push(cammino.currentNode);
  for (const n of testi) { n.nodeValue = n.nodeValue!.replace(/\s+/g, " "); if (!n.nodeValue!.trim()) n.parentNode!.removeChild(n); }
  for (const e of (c as unknown as Element).querySelectorAll<HTMLElement>("[style]")) e.setAttribute("style", e.style.cssText);
  return (c as unknown as Element).innerHTML.replace(/<(\/?)b>/g, "<$1strong>").replace(/<(\/?)i>/g, "<$1em>");
}

export function daHtml(partenza: Sito, idPagina: string, scritto: string, risorse: { immagini: Set<string>; media: Set<string> }, fondo: number): Esito {
  const sito = structuredClone(partenza), pagina = sito.pagine.find((p) => p.id === idPagina)!, guai: string[] = [];
  const originale = inTesto(generaHtml(sito, pagina)), sbaglio = tagAperti(originale) === null ? tagAperti(scritto) : null;
  if (sbaglio) throw new Error(sbaglio);
  const leggi = (t: string) => new DOMParser().parseFromString(t, "text/html");
  const T = leggi(scritto), G = leggi(originale), main = T.querySelector("body > main");
  if (!main) throw new Error("Manca <main>: è il foglio su cui stanno gli elementi.");

  // Testata
  const meta = (d: Document, n: string) => d.querySelector<HTMLMetaElement>(`meta[name="${n}"]`)?.content ?? "";
  if (T.title !== G.title) pagina.titolo = T.title;
  if (T.documentElement.lang) sito.lingua = T.documentElement.lang;
  if (meta(T, "description")) pagina.descrizione = meta(T, "description"); else delete pagina.descrizione;
  if (protetta(sito, pagina)) { /* lo mette la password, non la persona */ } else if (/noindex/i.test(meta(T, "robots"))) pagina.nascosta = true; else delete pagina.nascosta;
  const nostra = leggi(inTesto(generaHtml(sito, { ...pagina, testa: undefined }))).head, noti = [...nostra.childNodes, ...G.head.querySelectorAll("title, meta[name=description], meta[name=robots]")];
  const libera = [...T.head.childNodes].filter((n) => (n.nodeType !== Node.TEXT_NODE || n.nodeValue!.trim()) && !(n as Element).matches?.("title, meta[name=description], meta[name=robots], meta[property^='og:'], link[rel=canonical]") && !noti.some((x) => x.isEqualNode(n)));
  const testa = libera.map((n) => (n.nodeType === Node.COMMENT_NODE ? `<!--${n.nodeValue}-->` : (n as Element).outerHTML)).join("\n");
  if (testa) pagina.testa = testa; else delete pagina.testa;

  const pagine = new Map(sito.pagine.map((p) => [filePagina(sito, p), `pagina:${p.id}`]));
  const link = (a: Element, ora?: string): string | undefined => {
    const h = a.getAttribute("href") ?? "";
    if (!h) return undefined;
    if (pagine.has(h)) return ora === "pagina:home" && h === filePagina(sito, sito.pagine[0]) ? ora : pagine.get(h);
    if (h.startsWith("media/") && risorse.media.has(h.slice(6))) return `file:${h.slice(6)}`;
    const v = /^[a-z]+:/i.test(h) ? leggiLink(h) : null;
    if (!v) guai.push(`Il link "${h}" non porta a una pagina del sito né a un indirizzo completo.`);
    return v ?? ora;
  };
  const collega = (e: Elemento, a: Element | null) => {
    const h = a?.getAttribute("href") ?? "", chi = h.slice(1) || "cima";
    if (h.startsWith("#")) { // un punto della pagina, o un'azione
      const fa = a!.hasAttribute("data-mostra") ? "mostra" : a!.hasAttribute("data-suona") ? "suona" : "vai";
      const uguale = fa === "mostra" && e.azione?.fa === fa && toccati(sito, pagina, e).map((x) => x.id).join(" ") === a!.getAttribute("data-mostra");
      if (!uguale) {
        const quale = fa === "mostra" ? a!.getAttribute("data-mostra")!.split(" ")[0] || chi : chi;
        if (!(quale === "cima" && fa === "vai") && !elementiDi(sito, pagina).some((x) => x.id === quale)) { guai.push(`Nella pagina non c'è nessun elemento "${quale}".`); return; }
        e.azione = { fa, chi: quale };
      }
      delete e.link;
      return;
    }
    delete e.azione;
    if (a?.getAttribute("target") === "_blank") e.nuovaScheda = true; else delete e.nuovaScheda;
    const l = a ? link(a, e.link) : undefined; if (l) e.link = l; else delete e.link;
  };
  const risorsa = (n: Element | null, dove: "immagini" | "media", ora: string) => {
    const f = n?.getAttribute("src")?.replace(`${dove}/`, "") ?? "";
    if (risorse[dove].has(f)) return f;
    if (f !== ora) guai.push(`"${n?.getAttribute("src") ?? ""}" non è tra i file del progetto: aggiungilo prima dal menù Inserisci.`);
    return ora;
  };
  const tratti = (n: Element) => {
    const c = n.cloneNode(true) as HTMLElement;
    for (const a of c.querySelectorAll<HTMLElement>("a")) { const l = link(a); if (l) a.dataset.link = l; }
    // A capo e rientri del codice non sono a capo del testo: quelli sono <br>.
    const cammino = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
    while (cammino.nextNode()) cammino.currentNode.nodeValue = cammino.currentNode.nodeValue!.replace(/\s*\n\s*/g, " ");
    const t = leggiNodo(c);
    if (t.length) { t[0].testo = t[0].testo.replace(/^ /, ""); t.at(-1)!.testo = t.at(-1)!.testo.replace(/ $/, ""); }
    return t.filter((x) => x.testo);
  };

  function cambia(e: Elemento, n: Element): void {
    const attr = Object.fromEntries([...n.attributes].filter((a) => !NOSTRI.test(a.name) && !(a.name === "role" && a.value === "button" && n.matches("[data-mostra], [data-suona]")) && !(n.matches("a") && ((a.name === "target" && /^_(blank|self)$/.test(a.value)) || (a.name === "rel" && a.value === "noopener"))) && !(a.name === "tabindex" && e.tipo === "galleria") && !(a.name === "title" && e.tipo === "media") && !(a.name === "aria-label" && (e.tipo === "menu" || (e.tipo === "riquadro" && (e.link || e.azione))))).map((a) => [a.name, a.value]));
    const classi = [...n.classList].filter((c) => !CLASSI.has(c)).join(" ");
    if (classi) attr.class = classi;
    if (Object.keys(attr).length) e.attr = attr; else delete e.attr;
    const a = n.matches("a") ? n : null, img = n.matches("img") ? n : n.querySelector("img");
    switch (e.tipo) {
      case "testo": {
        const ruolo = n.localName;
        if (ruolo === "h1" || ruolo === "h2" || ruolo === "p") e.ruolo = ruolo;
        const solo = n.childNodes.length === 1 && n.firstElementChild?.matches("a") ? n.firstElementChild : null;
        collega(e, solo);
        e.tratti = tratti(solo ?? n);
        break;
      }
      case "pulsante": collega(e, a); e.testo = n.textContent!.replace(/\s+/g, " ").trim(); break;
      case "riquadro": collega(e, a); break;
      case "immagine":
        e.file = risorsa(img, "immagini", e.file);
        e.descrizione = img?.getAttribute("alt") ?? "";
        if (a?.hasAttribute("data-foto")) { e.ingrandisci = true; delete e.link; } else { if (!a) delete e.ingrandisci; collega(e, a); }
        break;
      case "galleria": {
        const figure = [...n.querySelectorAll("figure")];
        e.foto = figure.flatMap((f) => { const i = f.querySelector("img"), file = risorsa(i, "immagini", ""); return file ? [{ file, didascalia: i!.getAttribute("alt") || (f.querySelector("figcaption")?.textContent ?? "") }] : []; });
        if (figure.length) e.ingrandisci = figure.some((f) => f.querySelector("a[data-foto]"));
        for (const d of ["griglia", "muratura", "scorrimento"] as const) if (n.classList.contains(d)) e.disposizione = d;
        e.secondi = Number(n.getAttribute("data-secondi")) || 0;
        break;
      }
      case "confronto": {
        const due = n.querySelectorAll("img");
        e.file = risorsa(due[0], "immagini", e.file);
        e.file2 = risorsa(due[1], "immagini", e.file2);
        e.descrizione = due[0]?.getAttribute("alt") ?? "";
        e.descrizione2 = due[1]?.getAttribute("alt") ?? "";
        break;
      }
      case "media":
        e.descrizione = n.getAttribute("title") ?? "";
        if (n.matches("iframe")) {
          const src = n.getAttribute("src") ?? "";
          if (src !== videoEsterno(e.esterno) && videoEsterno(src)) e.esterno = src;
        } else {
          e.file = risorsa(n, "media", e.file);
          e.comandi = n.hasAttribute("controls");
          e.ripeti = n.hasAttribute("loop");
          e.automatico = n.hasAttribute("autoplay");
        }
        break;
      case "tabella": {
        const file = [...n.querySelectorAll("tr")];
        if (!file.length) { guai.push("La tabella non ha più righe: per toglierla cancella tutto <table>."); break; }
        const righe = file.map((r) => {
          const celle = [...r.children].map((c) => tratti(c).map((t) => t.testo).join("")), a = r.querySelector("a");
          const ora = e.righe.find((x) => x.celle[0] === celle[0])?.link, l = a ? link(a, ora) : undefined;
          return { celle, ...(l ? { link: l } : {}) };
        });
        const quante = Math.max(1, ...righe.map((r) => r.celle.length));
        e.colonne = Array.from({ length: quante }, (_, i) => e.colonne[i] ?? { larghezza: 1 });
        e.righe = righe.map((r) => ({ ...r, celle: e.colonne.map((_, i) => r.celle[i] ?? "") }));
        e.intestazione = n.querySelector("th") !== null;
        break;
      }
      case "social": // si possono cambiare gli indirizzi, l'ordine e quanti sono
        e.profili = [...n.querySelectorAll("a")].flatMap((a) => {
          const h = a.getAttribute("href") ?? "", nome = a.getAttribute("aria-label"), rete = NOMI_RETI.find((r) => RETI[r].nome === nome) ?? reteDi(h) ?? "sito", i = indirizzoSocial(rete, h);
          if (i === null) guai.push(`Il link "${h}" non va bene per ${RETI[rete].nome}.`);
          return i ? [{ rete, indirizzo: i }] : [];
        });
        break;
      case "contatore": { // si cambiano la scritta e il numero di partenza
        const cifre = n.querySelector("b")?.textContent?.replace(/\s+/g, "") ?? "";
        if (/^\d{1,9}$/.test(cifre)) e.partenza = Number(cifre); else guai.push("Nel contatore manca il numero di partenza, da 0 a 999999999.");
        e.etichetta = n.querySelector("span")?.textContent?.replace(/\s+/g, " ").trim() ?? "";
        break;
      }
      case "riservata": e.titolo = n.querySelector("h2")?.textContent?.replace(/\s+/g, " ").trim() ?? ""; break;
      case "codice": e.html = n.innerHTML.replace(/^\n/, "").replace(/\n\s*$/, ""); break;
      case "modulo": {
        e.grazie = n.getAttribute("data-grazie") ?? "";
        e.invia = n.querySelector("button")?.textContent?.trim() ?? "";
        const etichette = [...n.querySelectorAll("label")];
        if (etichette.length === e.campi.length) e.campi.forEach((c, i) => {
          const l = etichette[i].cloneNode(true) as Element, d = l.querySelector("input, textarea, select");
          c.obbligatorio = d?.hasAttribute("required") ?? false;
          if (c.tipo === "scelta") c.opzioni = [...l.querySelectorAll("option")].slice(1).map((o) => o.textContent!);
          d?.remove();
          c.nome = l.textContent!.replace(/\s+/g, " ").trim();
        });
        break;
      }
    }
  }

  // Elementi: quelli rimasti, nel nuovo ordine, più quelli nuovi.
  const vecchi = new Map(elementiDi(sito, pagina).map((e) => [e.id, e])), comuni: Elemento[] = [], miei: Elemento[] = [];
  let y = fondo, nuovi = 0;
  const nodi = [...T.body.childNodes].flatMap((n) => (n === main ? [...main.childNodes] : [n]))
    .flatMap((n) => (!(n as Element).matches?.(".corsia") ? [n] : [...n.childNodes]));
  for (const n of nodi) {
    const el = n.nodeType === Node.ELEMENT_NODE ? (n as Element) : null;
    if (!el && (n.nodeType !== Node.TEXT_NODE || !n.nodeValue!.trim())) continue;
    const vecchio = el && vecchi.get(el.id);
    if (el && vecchio) {
      vecchi.delete(el.id);
      const prima = G.getElementById(el.id);
      if (!prima?.isEqualNode(el)) cambia(vecchio, el);
      (sito.comuni.includes(vecchio) ? comuni : miei).push(vecchio);
      continue;
    }
    // Un elemento nuovo: un testo semplice diventa un testo, il resto codice libero.
    nuovi++;
    const finto = { ...sito, pagine: [...sito.pagine.map((p) => (p === pagina ? { ...p, elementi: [...p.elementi, ...miei] } : p))] };
    const dove = { x: 40, y, larghezza: 400 };
    if (!el || (/^(p|h1|h2)$/.test(el.localName) && [...el.attributes].every((a) => a.name === "id") && (!el.id || /^testo-\d+$/.test(el.id)))) {
      const id = el?.id && ![...finto.pagine.flatMap((p) => p.elementi), ...sito.comuni].some((e) => e.id === el.id) ? el.id : nuovoId(finto, "testo");
      const ruolo = (el?.localName ?? "p") as Testo["ruolo"], base = testoNuovo();
      miei.push({ ...base, id, ...dove, ruolo, corpo: { h1: 44, h2: 30, p: 18 }[ruolo], peso: ruolo === "p" ? 400 : 700, tratti: el ? tratti(el) : [{ testo: n.nodeValue!.replace(/\s+/g, " ").trim() }] });
      y += 70;
    } else {
      miei.push({ ...codiceNuovo(), id: nuovoId(finto, "codice"), ...dove, html: el.outerHTML });
      y += 220;
    }
  }
  if (!pagina.finestra) sito.comuni = comuni;
  pagina.elementi = miei;

  // Se rigenerando non torna ciò che si è scritto, qualcosa non trova posto nel disegno: meglio dirlo.
  if (!nuovi && !guai.length && pulito(leggi(inTesto(generaHtml(sito, pagina))).body) !== pulito(T.body))
    guai.push("Una parte non si può tenere qui. Per HTML tutto tuo usa Inserisci, Codice HTML.");
  return { sito, guai };
}
