// SPDX-License-Identifier: GPL-3.0-only
// I pezzi di CSS e JavaScript che gallerie, confronti e animazioni portano con sé.
// Ogni pagina riceve solo quelli che usa, e senza JavaScript il contenuto si vede lo stesso.
import { ridisponi } from "./raccolte.js";
import type { Elemento, Modulo, Sito } from "./modello.js";

export type Parte = "altezze" | "entrata" | "foto" | "scorrimento" | "confronto" | "finestra" | "modulo" | "azioni" | "riservata" | "parallasse" | "contatore";
type Regole = [selettore: string, regole: string[]];

const ENTRATE: Record<string, string[]> = {
  "dissolvenza": ["from { opacity: 0; }"],
  "dal-basso": ["from { opacity: 0; translate: 0 50px; }"],
  "dall-alto": ["from { opacity: 0; translate: 0 -50px; }"],
  "da-sinistra": ["from { opacity: 0; translate: -70px 0; }"],
  "da-destra": ["from { opacity: 0; translate: 70px 0; }"],
  "zoom": ["from { opacity: 0; scale: 0.8; }"],
  "sfocatura": ["from { opacity: 0; filter: blur(14px); }"],
  "capovolta": ["from { opacity: 0; transform: perspective(900px) rotateY(80deg); }"],
  // Come un monitor a tubo che si accende: una riga, poi l'immagine che trema.
  "acceso": ["0% { opacity: 0; scale: 1 0.01; filter: brightness(4); }", "35% { opacity: 1; scale: 1 0.01; filter: brightness(4); }", "60% { scale: 1 1; filter: brightness(1.8); }", "75% { opacity: 0.6; }", "85% { opacity: 1; }"],
};

export function regoleComuni(elementi: Elemento[], parti: Set<Parte>, nascosti: Elemento[]): Regole[] {
  const r: Regole[] = [];
  if (parti.has("azioni")) r.push([".chiuso", ["display: none !important;"]]);
  // Senza JavaScript nessuno potrebbe farli comparire: allora si vedono subito.
  if (nascosti.length) r.push(["@media (scripting: enabled)", nascosti.map((e) => `#${e.id}:not(.aperto) { display: none; }`)]);
  if (parti.has("finestra")) {
    r.push([".finestra", ["padding: 0;", "border: 0;", "border-radius: 10px;", "overflow: hidden;", "max-width: 94vw;", "max-height: 90vh;", "box-shadow: 0 20px 60px rgb(0 0 0 / 0.4);"]]);
    r.push([".finestra::backdrop", ["background: rgb(0 0 0 / 0.6);"]]);
    r.push([".finestra iframe", ["display: block;", "width: 100%;", "height: 100%;", "border: 0;"]]);
    r.push([".finestra button", ["position: absolute;", "top: 8px;", "right: 8px;", "width: 36px;", "height: 36px;", "border: 0;", "border-radius: 50%;", "font: 22px/1 system-ui, sans-serif;", "color: #fff;", "background: rgb(0 0 0 / 0.6);", "cursor: pointer;"]]);
  }
  if (elementi.some((e) => e.tipo === "riservata")) {
    r.push([".riservata", ["display: flex;", "flex-direction: column;", "gap: 14px;"]]);
    r.push([".riservata :is(h2, p, ul, fieldset)", ["margin: 0;", "padding: 0;", "border: 0;", "min-width: 0;"]]);
    r.push([".riservata h2", ["font-size: 1.5em;", "line-height: 1.2;"]]);
    r.push([".riservata fieldset", ["display: grid;", "gap: 14px;", "max-width: 360px;"]]);
    r.push([".riservata label", ["display: grid;", "gap: 4px;"]]);
    r.push([".riservata input", ["box-sizing: border-box;", "width: 100%;", "padding: 9px 11px;", "border: 1px solid #8a9596;", "font: inherit;", "color: #222222;", "background: #ffffff;"]]);
    r.push([".riservata button", ["justify-self: start;", "padding: 11px 26px;", "border: 0;", "font: inherit;", "font-weight: 700;", "color: #ffffff;", "cursor: pointer;"]]);
    r.push([".riservata button:disabled", ["cursor: default;"]]);
    r.push([".riservata .piano", ["padding: 4px 8px;", "font-weight: 400;", "text-decoration: underline;"]]);
    r.push([".riservata :is(.testa, .comandi, li)", ["display: flex;", "align-items: center;", "gap: 14px;"]]);
    r.push([".riservata .testa h2, .riservata li a", ["flex: 1;", "min-width: 0;", "overflow-wrap: anywhere;"]]);
    r.push([".riservata :is(.viste, .strada)", ["display: flex;", "flex-wrap: wrap;", "align-items: center;", "gap: 8px;"]]);
    r.push([".riservata .strada strong", ["outline: none;", "overflow-wrap: anywhere;"]]);
    r.push([".riservata .cartella", ["flex: 1;", "min-width: 0;", "padding: 0;", "font-weight: 700;", "text-align: left;", "text-decoration: none;", "overflow-wrap: anywhere;"]]);
    r.push([".riservata ul", ["flex: 1;", "overflow-y: auto;", "list-style: none;"]]);
    r.push([".riservata li", ["padding: 8px 0;", "border-bottom: 1px solid rgb(128 128 128 / 0.4);", "border-radius: 0 !important;"]]);
    r.push([".riservata li a", ["color: inherit;", "font-weight: 700;"]]);
    r.push([".riservata small", ["font-size: 0.85em;", "white-space: nowrap;"]]);
    r.push([".riservata .barra", ["height: 10px;", "overflow: hidden;", "background: rgb(128 128 128 / 0.3);"]]);
    r.push([".riservata .barra span", ["display: block;", "width: 0;", "height: 100%;"]]);
    r.push([".riservata.sopra", ["outline: 3px dashed currentColor;", "outline-offset: 8px;"]]);
  }
  if (elementi.some((e) => e.tipo === "contatore")) {
    r.push([".contatore b", ["display: inline-flex;", "font-weight: inherit;", "font-variant-numeric: tabular-nums;"]]);
    r.push([".contatore i", ["font-style: normal;"]]);
  }
  if (elementi.some((e) => e.tipo === "contatore" && e.aspetto === "cifre")) {
    r.push([".contatore.cifre b", ["gap: 2px;", "padding: 3px;", "background: #1a1a1a;", "border-radius: 3px;"]]);
    r.push([".contatore.cifre i", ["min-width: 1.05em;", "padding: 0.12em 0;", "font-weight: 700;", "text-align: center;", "background-image: linear-gradient(rgb(255 255 255 / 0.22), rgb(255 255 255 / 0.04) 48%, rgb(0 0 0 / 0.55) 50%, rgb(0 0 0 / 0) 54%);", "box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.14);"]]);
  }
  if (elementi.some((e) => e.tipo === "modulo")) {
    r.push([".modulo label", ["display: grid;", "gap: 4px;"]]);
    r.push([".modulo .spunta", ["display: flex;", "align-items: baseline;", "gap: 8px;"]]);
    r.push([".modulo :is(input:not([type=checkbox]), textarea, select)", ["box-sizing: border-box;", "width: 100%;", "padding: 9px 11px;", "border: 1px solid #8a9596;", "font: inherit;", "color: #222222;", "background: #ffffff;"]]);
    r.push([".modulo button", ["justify-self: start;", "padding: 11px 26px;", "border: 0;", "font: inherit;", "font-weight: 700;", "color: #ffffff;", "cursor: pointer;"]]);
    r.push([".modulo p", ["margin: 0;"]]);
    r.push([".modulo .esca", ["position: absolute;", "left: -9999px;"]]);
  }
  // Larga quanto la finestra, anche se la pagina è più stretta. Sta sotto a tutto, in qualunque ordine sia scritta.
  if (elementi.some((e) => e.tipo === "fascia"))
    r.push([".fascia", ["left: 50%;", "z-index: -1;", "width: max(100vw, 100%);", "margin-left: calc(max(100vw, 100%) / -2);"]]);
  if (elementi.some((e) => e.tipo === "tabella")) {
    r.push([".tabella, .tabella :is(thead, tbody)", ["display: block;"]]);
    r.push([".tabella tr", ["display: grid;", "column-gap: 24px;", "align-items: baseline;", "position: relative;"]]);
    r.push([".tabella :is(td, th)", ["padding: 0;", "overflow-wrap: anywhere;"]]);
    r.push([".tabella th", ["font-weight: 700;", "text-align: left;"]]);
    if (elementi.some((e) => e.tipo === "tabella" && e.righe.some((x) => x.link))) {
      r.push([".tabella a", ["color: inherit;", "text-decoration: none;"]]);
      r.push([".tabella a::after", ["content: \"\";", "position: absolute;", "inset: 0;"]]); // si clicca tutta la riga
    }
  }
  if (elementi.some((e) => e.tipo === "raccolta")) {
    r.push([".raccolta ul", ["display: grid;", "margin: 0;", "padding: 0;", "list-style: none;"]]);
    r.push([".raccolta h2", ["margin: 0 0 14px;", "font-size: 1.35em;", "font-weight: 700;"]]);
    r.push([".raccolta li > *", ["display: flex;", "flex-direction: column;", "box-sizing: border-box;", "height: 100%;", "overflow: hidden;", "color: inherit;", "text-decoration: none;"]]);
    r.push([".raccolta :is(img, i)", ["display: block;", "flex: none;", "width: 100%;"]]);
    r.push([".raccolta i", ["background: rgb(128 128 128 / 0.18);"]]);
    r.push([".raccolta .testi", ["display: grid;", "gap: 4px;", "align-content: start;", "overflow-wrap: anywhere;"]]);
    r.push([".raccolta .testi > :not(.nome)", ["font-size: 0.8em;", "font-weight: 400;", "opacity: 0.75;"]]);
    if (elementi.some((e) => e.tipo === "raccolta" && e.disposizione === "righe")) r.push([".righe li > *", ["flex-direction: row;", "align-items: center;"]]);
  }
  if (elementi.some((e) => e.fermo)) {
    r.push([".corsia", ["position: absolute;", "inset: 0;", "z-index: 10;", "pointer-events: none;"]]);
    r.push([".corsia > *", ["position: sticky;", "box-sizing: border-box;", "margin: 0;", "pointer-events: auto;"]]);
  }
  const entrate = new Set(elementi.flatMap((e) => (e.entrata ? [e.entrata as string] : [])));
  if (entrate.size) {
    r.push(["body", ["overflow-x: clip;"]]);
    for (const e of entrate) r.push([`@keyframes ${e}`, ENTRATE[e]]);
    const chi = elementi.filter((e) => e.entrata).map((e) => `#${e.id}`);
    // Aspettano di essere visibili (ci pensa sito.js) e stanno fermi per chi non vuole movimento.
    r.push(["@media (scripting: enabled)", [`:is(${chi.join(", ")}):not(.visto) { animation-play-state: paused; }`]]);
    r.push(["@media (prefers-reduced-motion: reduce)", [`${chi.join(", ")} { animation: none; }`]]);
  }
  const gallerie = elementi.filter((e) => e.tipo === "galleria");
  if (gallerie.length) {
    r.push([".galleria figure", ["position: relative;", "margin: 0;", "min-width: 0;", "min-height: 0;"]]);
    r.push([".galleria a", ["display: block;", "height: 100%;"]]);
    r.push([".galleria img", ["display: block;", "width: 100%;", "height: 100%;", "object-fit: cover;"]]);
    r.push([".galleria figcaption", ["position: absolute;", "inset: auto 0 0;", "padding: 18px 10px 8px;", "font: 14px/1.3 system-ui, sans-serif;", "color: #fff;", "background: linear-gradient(transparent, rgb(0 0 0 / 0.7));", "pointer-events: none;"]]);
  }
  const ha = (d: string) => gallerie.some((g) => g.disposizione === d);
  if (ha("griglia")) r.push([".griglia", ["display: grid;", "grid-auto-rows: minmax(0, 1fr);"]]);
  if (ha("muratura")) { r.push([".muratura figure", ["break-inside: avoid;"]]); r.push([".muratura img", ["height: auto;"]]); }
  if (ha("scorrimento")) {
    r.push([".scorrimento", ["display: grid;", "grid-auto-flow: column;", "grid-template-rows: minmax(0, 1fr);", "overflow-x: auto;", "scroll-snap-type: x mandatory;", "scrollbar-width: none;"]]);
    r.push([".scorrimento figure", ["scroll-snap-align: start;"]]);
    r.push([".freccia", ["position: absolute;", "z-index: 1;", "width: 44px;", "height: 44px;", "border: 0;", "border-radius: 50%;", "font: 24px/1 system-ui, sans-serif;", "color: #fff;", "background: rgb(0 0 0 / 0.55);", "cursor: pointer;"]]);
  }
  if (elementi.some((e) => e.tipo === "confronto")) {
    r.push([".confronto", ["--taglio: 50%;", "overflow: hidden;"]]);
    r.push([".confronto img", ["position: absolute;", "inset: 0;", "width: 100%;", "height: 100%;", "object-fit: cover;"]]);
    r.push([".confronto img + img", ["clip-path: inset(0 0 0 var(--taglio));"]]);
    r.push([".confronto::after", ["content: \"\";", "position: absolute;", "inset: 0 auto 0 calc(var(--taglio) - 2px);", "width: 4px;", "background: #fff;", "box-shadow: 0 0 6px rgb(0 0 0 / 0.5);", "pointer-events: none;"]]);
    r.push([".confronto input", ["position: absolute;", "inset: 0;", "width: 100%;", "height: 100%;", "margin: 0;", "opacity: 0;", "cursor: ew-resize;"]]);
    r.push([".confronto:focus-within", ["outline: 3px solid #4c9ffe;"]]);
  }
  if (elementi.some((e) => (e.tipo === "galleria" || e.tipo === "immagine") && e.ingrandisci)) {
    r.push([".ingrandita", ["width: 100vw;", "height: 100vh;", "max-width: none;", "max-height: none;", "margin: 0;", "padding: 0;", "border: 0;", "color: #fff;", "background: rgb(0 0 0 / 0.92);"]]);
    r.push([".ingrandita img", ["position: absolute;", "inset: 5vh 70px 10vh;", "width: calc(100% - 140px);", "height: 85vh;", "object-fit: contain;"]]);
    r.push([".ingrandita p", ["position: absolute;", "inset: auto 70px 3vh;", "margin: 0;", "text-align: center;", "font: 16px/1.4 system-ui, sans-serif;"]]);
    r.push([".ingrandita button", ["position: absolute;", "width: 52px;", "height: 52px;", "border: 0;", "font: 32px/1 system-ui, sans-serif;", "color: #fff;", "background: none;", "cursor: pointer;"]]);
  }
  return r;
}

const SCRIPT: Record<Parte, string> = {
  altezze: `// I testi possono essere più lunghi di quelli del disegno: ciò che sta sotto si sposta di quanto serve.
{
  const ridisponi = ${ridisponi.toString()};
  const main = document.querySelector("main"), pezzi = [...main.children].filter((e) => e.id && e.offsetParent === main);
  const sistema = () => {
    main.style.height = "";
    for (const e of pezzi) { e.style.top = ""; if (/^(fascia|riquadro)-/.test(e.id)) e.style.height = ""; }
    const misure = pezzi.map((e) => ({
      x: e.offsetLeft, y: e.offsetTop, l: e.offsetWidth, h: Number(e.dataset.alto ?? e.offsetHeight), ora: e.offsetHeight,
      fascia: e.id.startsWith("fascia-"), cassa: /^(fascia|riquadro)-/.test(e.id), manca: "manca" in e.dataset,
    }));
    const r = ridisponi(misure, main.offsetHeight);
    pezzi.forEach((e, i) => {
      if (r.y[i] !== misure[i].y) e.style.top = r.y[i] + "px";
      if (misure[i].cassa && r.h[i] !== misure[i].h) e.style.height = r.h[i] + "px";
    });
    main.style.height = r.altezza + "px";
  };
  sistema();
  document.fonts.ready.then(() => { sistema(); dispatchEvent(new Event("resize")); });
  addEventListener("load", sistema);
}
`,
  entrata: `// Le animazioni di entrata partono quando l'elemento diventa visibile.
{
  const occhio = new IntersectionObserver((viste) => {
    for (const v of viste) if (v.isIntersecting) { v.target.classList.add("visto"); occhio.unobserve(v.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  for (const e of document.querySelectorAll("main [id]")) if (getComputedStyle(e).animationName !== "none") occhio.observe(e);
  // In fondo alla pagina non deve restare nulla di nascosto.
  const inFondo = () => {
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) document.querySelectorAll("main [id]").forEach((e) => e.classList.add("visto"));
  };
  addEventListener("scroll", inFondo, { passive: true });
  addEventListener("load", inFondo);
}
`,
  foto: `// Un clic su una foto la apre a tutto schermo. Frecce per scorrere, Esc per chiudere.
{
  const finestra = document.createElement("dialog");
  finestra.className = "ingrandita";
  finestra.setAttribute("aria-label", "Foto ingrandita");
  const img = document.createElement("img"), testo = document.createElement("p");
  const bottone = (segno, nome, posto, fai) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = segno; b.setAttribute("aria-label", nome); b.style.cssText = posto;
    b.addEventListener("click", fai);
    return b;
  };
  let foto = [], quale = 0;
  const mostra = (n) => {
    quale = (n + foto.length) % foto.length;
    const piccola = foto[quale].querySelector("img");
    img.src = foto[quale].href; img.alt = piccola.alt; testo.textContent = piccola.alt;
  };
  const prima = bottone("\\u2039", "Foto precedente", "left: 8px; top: calc(50% - 26px)", () => mostra(quale - 1));
  const dopo = bottone("\\u203a", "Foto successiva", "right: 8px; top: calc(50% - 26px)", () => mostra(quale + 1));
  finestra.append(img, testo, prima, dopo, bottone("\\u00d7", "Chiudi", "right: 8px; top: 8px", () => finestra.close()));
  finestra.addEventListener("click", (e) => { if (e.target === finestra) finestra.close(); });
  finestra.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") mostra(quale - 1); if (e.key === "ArrowRight") mostra(quale + 1); });
  document.body.append(finestra);
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-foto]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    foto = [...(a.closest(".galleria")?.querySelectorAll("a[data-foto]") ?? [a])];
    prima.hidden = dopo.hidden = foto.length < 2;
    mostra(foto.indexOf(a));
    finestra.showModal();
  });
}
`,
  scorrimento: `// Frecce e avanzamento automatico per le gallerie a scorrimento.
for (const g of document.querySelectorAll(".scorrimento")) {
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vai = (verso) => {
    const passo = g.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(g).columnGap || 0), fine = g.scrollWidth - g.clientWidth;
    const meta = verso > 0 && g.scrollLeft > fine - 5 ? 0 : verso < 0 && g.scrollLeft < 5 ? fine : g.scrollLeft + verso * passo;
    g.scrollTo({ left: meta, behavior: calmo ? "auto" : "smooth" });
  };
  if (!g.firstElementChild) continue;
  const frecce = [[-1, "\\u2039", "Indietro"], [1, "\\u203a", "Avanti"]].map(([verso, segno, nome]) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "freccia"; b.textContent = segno; b.setAttribute("aria-label", nome);
    b.addEventListener("click", () => vai(verso));
    g.after(b);
    return b;
  });
  // Una galleria nascosta non ha misure: le frecce si sistemano quando compare.
  new ResizeObserver(() => frecce.forEach((b, i) => {
    b.hidden = g.scrollWidth <= g.clientWidth + 1;
    b.style.left = (i ? g.offsetLeft + g.offsetWidth - 56 : g.offsetLeft + 12) + "px";
    b.style.top = g.offsetTop + g.offsetHeight / 2 - 22 + "px";
  })).observe(g);
  const secondi = Number(g.dataset.secondi);
  if (secondi && !calmo) setInterval(() => { if (!document.hidden && ![g, ...frecce].some((e) => e.matches(":hover, :focus-within"))) vai(1); }, secondi * 1000);
}
`,
  parallasse: `// Quello che sta "lontano" scorre più piano. Chi preferisce poco movimento lo vede fermo al suo posto.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let voci = [], atteso = false;
  const muovi = () => {
    atteso = false;
    for (const v of voci) {
      const p = Math.round((scrollY - v.centro) * v.quanto * 10) / 10 + "px";
      if (v.e.matches(".fascia")) v.e.style.setProperty("--p", p); else v.e.style.transform = "translateY(" + p + ")";
    }
  };
  // Ognuno è al posto disegnato quando sta in mezzo allo schermo; quelli in cima, quando la pagina si apre.
  const misura = () => {
    for (const v of voci) v.e.style.transform = "";
    const fine = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    voci = [...document.querySelectorAll("[data-parallasse]")].map((e) => {
      const r = e.getBoundingClientRect();
      return { e, quanto: e.dataset.parallasse / 100, centro: Math.min(fine, Math.max(0, r.top + scrollY + r.height / 2 - innerHeight / 2)) };
    });
    muovi();
  };
  addEventListener("scroll", () => { if (!atteso) { atteso = true; requestAnimationFrame(muovi); } }, { passive: true });
  addEventListener("resize", misura);
  addEventListener("load", misura);
  misura();
}
`,
  confronto: `// Prima e dopo: la linea segue il cursore.
for (const c of document.querySelectorAll(".confronto")) {
  const linea = c.querySelector("input");
  linea.addEventListener("input", () => c.style.setProperty("--taglio", linea.value + "%"));
}
`,
  finestra: `// I link a una "finestra" la aprono sopra alla pagina; senza JavaScript si va alla sua pagina.
{
  const apri = (indirizzo, misure) => {
    const [l, a] = misure.split("x"), d = document.createElement("dialog"), f = document.createElement("iframe"), b = document.createElement("button");
    d.className = "finestra";
    d.style.width = l + "px"; d.style.height = a + "px";
    f.src = indirizzo; f.title = "Finestra";
    b.type = "button"; b.textContent = "\\u00d7"; b.setAttribute("aria-label", "Chiudi");
    b.addEventListener("click", () => d.close());
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    d.addEventListener("close", () => d.remove());
    d.append(f, b);
    document.body.append(d);
    d.showModal();
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-finestra]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    apri(a.href, a.dataset.finestra);
  });
  // Quella che si apre da sola lo fa una volta per visita.
  const { apri: quale, misure, dopo } = document.body.dataset;
  let vista = false;
  try { vista = sessionStorage.getItem("finestra") === quale; } catch { /* memoria spenta */ }
  if (quale && !vista) setTimeout(() => {
    if (document.querySelector("dialog[open]")) return;
    try { sessionStorage.setItem("finestra", quale); } catch { /* memoria spenta */ }
    apri(quale, misure);
  }, dopo * 1000);
}
`,
  azioni: `// I clic che mostrano, nascondono, avviano o fermano qualcosa.
{
  const chi = (b, quale) => b.dataset[quale].split(" ").map((id) => document.getElementById(id)).filter(Boolean);
  const siVede = (e) => getComputedStyle(e).display !== "none";
  const mostra = document.querySelectorAll("[data-mostra]"), suona = document.querySelectorAll("[data-suona]");
  const segna = () => { for (const b of mostra) b.setAttribute("aria-expanded", chi(b, "mostra").some(siVede)); };
  segna();
  for (const b of mostra) b.addEventListener("click", (e) => {
    e.preventDefault();
    const tutti = chi(b, "mostra"), chiudi = tutti.some(siVede);
    for (const x of tutti) {
      x.classList.toggle("chiuso", chiudi);
      x.classList.toggle("aperto", !chiudi);
      if (chiudi && x.pause) x.pause();
    }
    segna();
  });
  for (const b of suona) b.addEventListener("click", (e) => {
    e.preventDefault();
    const [m] = chi(b, "suona");
    if (!m.paused) { m.pause(); return; }
    for (const x of document.querySelectorAll("audio, video")) if (x !== m) x.pause();
    m.muted = false;
    m.play().catch(() => {});
  });
  // Un pulsante risponde anche alla barra spaziatrice.
  for (const b of [...mostra, ...suona]) b.addEventListener("keydown", (e) => { if (e.key === " ") { e.preventDefault(); b.click(); } });
}
`,
  riservata: `// L'area riservata: si entra, si caricano file, si scaricano da un altro computer.
for (const area of document.querySelectorAll(".riservata")) {
  const servizio = area.dataset.servizio, titolo = area.querySelector("h2"), modulo = area.querySelector("form"), campi = area.querySelector("fieldset"), esito = area.querySelector("[role=status]");
  let gettone = "", grandezzaPezzo = 0, alLavoro = false;
  const fai = (nome, corpo, altro = "") => fetch(servizio + "?fai=" + nome + altro, { method: corpo === undefined ? "GET" : "POST", body: corpo, headers: gettone ? { "X-Gettone": gettone } : {}, credentials: "same-origin" });
  const chiedi = async (nome, dati, altro) => {
    let r;
    try { r = await fai(nome, dati && new URLSearchParams(dati), altro); } catch { throw new Error("Il sito non risponde: controlla il collegamento."); }
    const v = await r.json().catch(() => null);
    if (r.status === 401) fuori();
    if (!r.ok || !v) throw new Error(v?.errore || "Il server non risponde come dovrebbe: controlla che l'hosting abbia PHP 7.3 o più recente.");
    return v;
  };
  const nodo = (tipo, testo = "", classe = "") => { const n = document.createElement(tipo); n.textContent = testo; n.className = classe; return n; };
  const pulsante = (testo, f, classe) => { const b = nodo("button", testo, classe); b.type = "button"; b.addEventListener("click", f); return b; };
  const misura = (n) => (n < 1e3 ? n + " byte" : n < 1e6 ? Math.round(n / 1e3) + " KB" : n < 1e9 ? (n / 1e6).toFixed(1).replace(".", ",") + " MB" : (n / 1e9).toFixed(2).replace(".", ",") + " GB");
  const prova = async (f) => { try { await f(); } catch (e) { esito.textContent = e.message; } };

  function fuori() {
    gettone = "";
    area.replaceChildren(titolo, modulo, esito);
    campi.disabled = false;
  }
  const data = (secondi) => { const d = new Date(secondi * 1000), qui = document.documentElement.lang; return d.toLocaleDateString(qui) + " " + d.toLocaleTimeString(qui, { hour: "2-digit", minute: "2-digit" }); };
  const daScaricare = (f, indirizzo) => { const a = nodo("a", f.nome); a.href = servizio + indirizzo + f.id; a.download = f.nome; return a; };

  // Due viste: i file caricati da qui, e la cartella che c'era già sul server.
  function viste(nome, quale) {
    const scelta = (testo, ora, f) => { const b = pulsante(testo, f, ora ? "" : "piano"); b.setAttribute("aria-pressed", ora); return b; };
    const n = nodo("div", "", "viste");
    n.append(scelta("File caricati", quale === 0, () => prova(async () => { dentro(await chiedi("stato")); esito.textContent = ""; })), scelta(nome, quale === 1, () => prova(() => vai(""))));
    return n;
  }
  // Nella cartella del server si guarda e si scarica, e basta.
  let giro = 0, sfoglia = "";
  async function vai(id) {
    if (alLavoro) return;
    const mio = ++giro;
    esito.textContent = "Apro la cartella…";
    const s = await chiedi("cartella", undefined, "&dove=" + encodeURIComponent(id));
    if (mio !== giro) return;
    const strada = nodo("div", "", "strada"), lista = nodo("ul"), altre = pulsante("", () => riempi());
    s.percorso.forEach((p, i) => {
      if (i) strada.append(nodo("span", "/"));
      const qui = i === s.percorso.length - 1, b = qui ? nodo("strong", p.nome) : pulsante(p.nome, () => prova(() => vai(p.id)), "piano");
      if (qui) b.tabIndex = -1;
      strada.append(b);
    });
    let messe = 0;
    // Le cartelle con migliaia di file si mostrano un po' alla volta.
    const riempi = () => {
      const fin = Math.min(s.voci.length, messe + 300);
      for (; messe < fin; messe++) {
        const v = s.voci[messe], li = nodo("li");
        if (v.cartella) li.append(pulsante(v.nome + " /", () => prova(() => vai(v.id)), "piano cartella"));
        else li.append(daScaricare(v, "?prendi="), nodo("small", misura(v.grandezza)));
        li.append(nodo("small", data(v.quando)));
        lista.append(li);
      }
      altre.textContent = "Mostra altri (" + (s.voci.length - messe) + ")";
      altre.hidden = messe === s.voci.length;
    };
    riempi();
    if (!s.voci.length) lista.append(nodo("li", "Questa cartella è vuota."));
    const cartelle = s.voci.filter((v) => v.cartella).length, file = s.voci.length - cartelle;
    area.replaceChildren(area.querySelector(".testa"), viste(sfoglia, 1), strada, esito, lista, altre);
    esito.textContent = cartelle + (cartelle === 1 ? " cartella, " : " cartelle, ") + file + " file";
    strada.lastChild.focus({ preventScroll: true });
  }

  function dentro(s) {
    giro++;
    gettone = s.gettone;
    sfoglia = s.sfoglia || "";
    grandezzaPezzo ||= s.pezzo;
    modulo.reset();
    const testa = nodo("div", "", "testa"), comandi = nodo("div", "", "comandi"), lista = nodo("ul"), scelta = nodo("input");
    scelta.type = "file";
    scelta.multiple = true;
    scelta.hidden = true;
    scelta.addEventListener("change", () => carica([...scelta.files]));
    testa.append(titolo, pulsante("Esci", () => prova(async () => { await chiedi("esci", {}); fuori(); esito.textContent = "Sei uscito."; }), "piano"));
    comandi.append(pulsante("Carica un file", () => scelta.click()), scelta, nodo("small", misura(s.occupato) + " di " + misura(s.spazio)));
    lista.append(...s.file.map((f) => {
      const li = nodo("li");
      const via = pulsante("Elimina", () => { if (confirm("Eliminare " + f.nome + " dal server?")) prova(async () => { dentro(await chiedi("elimina", { id: f.id })); esito.textContent = f.nome + " eliminato."; }); }, "piano");
      via.setAttribute("aria-label", "Elimina " + f.nome);
      li.append(daScaricare(f, "?scarica="), nodo("small", misura(f.grandezza)), nodo("small", data(f.quando)), via);
      return li;
    }));
    if (!s.file.length) lista.append(nodo("li", "Ancora nessun file. Puoi anche trascinarli qui."));
    area.replaceChildren(testa, ...(sfoglia ? [viste(sfoglia, 0)] : []), comandi, esito, lista);
  }

  // A pezzi: così passano anche i file più grandi di quanto il server accetta in una volta sola.
  async function carica(file) {
    if (!file.length || alLavoro) return;
    alLavoro = true;
    const barra = nodo("div", "", "barra"), piena = nodo("span"), bottone = area.querySelector(".comandi button");
    barra.append(piena);
    area.querySelector(".comandi").after(barra);
    bottone.disabled = true;
    const lascia = (e) => e.preventDefault();
    addEventListener("beforeunload", lascia);
    try {
      for (const f of file) {
        const { id } = await chiedi("inizio", { nome: f.name, grandezza: f.size });
        for (let qui = 0, guai = 0; id && qui < f.size;) {
          esito.textContent = f.name + ": " + Math.floor(qui / f.size * 100) + "%";
          piena.style.width = qui / f.size * 100 + "%";
          let r, v;
          try { r = await fai("pezzo", f.slice(qui, qui + grandezzaPezzo), "&id=" + id + "&da=" + qui); v = await r.json().catch(() => null); } catch { r = null; }
          if (r?.ok && v) { qui = v.qui; guai = 0; continue; }
          if (r?.status === 409 && v) { qui = v.qui; if (++guai < 6) continue; }
          if (r?.status === 413 && grandezzaPezzo > 65536) { grandezzaPezzo = Math.floor(grandezzaPezzo / 2); continue; }
          if (r?.status === 401) { fuori(); throw new Error(v?.errore); }
          if (r && v || ++guai >= 6) { chiedi("elimina", { id }).catch(() => {}); throw new Error(v?.errore || "Il collegamento si è interrotto: " + f.name + " non è arrivato."); }
          await new Promise((si) => setTimeout(si, 1000 * guai));
        }
      }
      dentro(await chiedi("stato"));
      esito.textContent = file.length === 1 ? file[0].name + " è sul server." : file.length + " file sono sul server.";
    } catch (e) {
      const testo = e.message;
      if (gettone) await prova(async () => dentro(await chiedi("stato")));
      esito.textContent = testo;
    }
    removeEventListener("beforeunload", lascia);
    alLavoro = false;
  }
  const porta = (e) => gettone && area.querySelector(".comandi") && e.dataTransfer?.types.includes("Files");
  area.addEventListener("dragover", (e) => { if (porta(e)) { e.preventDefault(); area.classList.add("sopra"); } });
  area.addEventListener("dragleave", (e) => { if (!area.contains(e.relatedTarget)) area.classList.remove("sopra"); });
  area.addEventListener("drop", (e) => { area.classList.remove("sopra"); if (porta(e)) { e.preventDefault(); carica([...e.dataTransfer.files]); } });

  modulo.addEventListener("submit", (e) => {
    e.preventDefault();
    const dati = Object.fromEntries(new FormData(modulo));
    esito.textContent = "";
    campi.disabled = true;
    prova(async () => dentro(await chiedi("entra", dati))).then(() => { campi.disabled = false; });
  });
  if (location.protocol === "file:") esito.textContent = "L'area riservata funziona solo sul sito pubblicato.";
  else prova(async () => { const s = await chiedi("stato"); if (s.fuori) fuori(); else dentro(s); });
}
`,
  contatore: `// Il contatore: la visita la conta il server, che risponde con il numero. Nessun cookie.
{
  const contatori = [...document.querySelectorAll(".contatore")];
  const conta = async () => {
    try {
      const r = await fetch(contatori[0].dataset.servizio, { method: "POST", body: new URLSearchParams({ conta: navigator.webdriver ? "" : "1" }), credentials: "omit" }), v = await r.json();
      if (!r.ok) throw new Error(v.errore);
      for (const c of contatori) {
        const n = v.numeri[c.id], cifre = c.querySelector("b");
        if (n === undefined) continue;
        cifre.replaceChildren(...[...String(n).padStart(Number(cifre.dataset.cifre), "0")].map((x) => { const i = document.createElement("i"); i.textContent = x; return i; }));
        cifre.setAttribute("aria-label", n);
        c.classList.add("pronto");
      }
    } catch (e) { console.warn("Il contatore resta nascosto: " + e.message); }
  };
  if (!contatori.length) ;
  else if (!location.protocol.startsWith("http")) for (const c of contatori) c.classList.add("pronto"); // sul proprio computer non si conta: resta il numero di partenza
  else if (document.prerendering) document.addEventListener("prerenderingchange", conta, { once: true });
  else conta();
}
`,
  modulo: `// I moduli partono senza lasciare la pagina.
for (const m of document.querySelectorAll(".modulo")) {
  const esito = m.querySelector("[role=status]"), invia = m.querySelector("button");
  m.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (location.protocol === "file:") { esito.textContent = "Il modulo funziona solo sul sito pubblicato."; return; }
    invia.disabled = true;
    esito.textContent = "Invio in corso\\u2026";
    try {
      const r = await fetch(m.action, { method: "POST", body: new FormData(m), headers: { Accept: "application/json" } });
      const dati = await r.json().catch(() => null);
      if (!r.ok || !dati) throw new Error(dati?.errore);
      m.reset();
      esito.textContent = m.dataset.grazie;
    } catch (x) {
      esito.textContent = (x instanceof TypeError || !x.message) ? "Invio non riuscito: riprova tra poco." : x.message;
    }
    invia.disabled = false;
  });
}
`,
};

const php = (s: string) => `'${s.replace(/[\\']/g, "\\$&").replace(/[\r\n]+/g, " ")}'`;

/** Il programma che sul server spedisce i moduli per email. Null se nessuno ne ha bisogno. */
export function generaPhp(s: Sito, tutti: Elemento[]): string | null {
  const moduli = tutti.filter((e): e is Modulo => e.tipo === "modulo" && e.invio === "php");
  if (!moduli.length) return null;
  const voci = moduli.map((m) => `    ${php(m.id)} => ['a' => ${php(m.destinatario)}, 'da' => ${php(m.mittente)}, 'grazie' => ${php(m.grazie)}, 'campi' => [${
    m.campi.map((c) => `[${php(c.nome)}, ${php(c.tipo)}, ${c.obbligatorio}]`).join(", ")}]],`);
  const casa = /^https?:\/\/(?:www\.)?([a-z0-9.-]+)/i.exec(s.indirizzo)?.[1] ?? "";
  return `<?php
// Riceve i moduli del sito e li spedisce per email. Creato da VisiWeb.
$moduli = [
${voci.join("\n")}
];
$casa = ${php(casa)} ?: preg_replace('/^www\\.|[^a-z0-9.-]/i', '', $_SERVER['SERVER_NAME'] ?? 'localhost');

function rispondi(int $codice, string $testo): void {
    http_response_code($codice);
    if (strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($codice < 400 ? ['ok' => true] : ['errore' => $testo]);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        echo '<!DOCTYPE html><meta charset="utf-8"><p>' . htmlspecialchars($testo) . '</p><p><a href="index.html">Torna al sito</a></p>';
    }
    exit;
}
function campo(string $nome): string {
    $v = $_POST[$nome] ?? '';
    return is_string($v) ? trim(substr($v, 0, 10000)) : '';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') rispondi(405, 'Questa pagina riceve solo i moduli del sito.');
$m = $moduli[campo('modulo')] ?? null;
if (!$m) rispondi(400, 'Modulo sconosciuto.');
if (campo('_gotcha') !== '') rispondi(200, $m['grazie']); // un programma, non una persona

$righe = [];
$risposta = '';
foreach ($m['campi'] as $i => [$nome, $tipo, $deve]) {
    $v = campo("campo$i");
    if ($deve && $v === '') rispondi(422, "Manca: $nome");
    if ($tipo === 'email' && $v !== '') {
        // Niente a capo: non si devono poter aggiungere altri destinatari.
        if (!filter_var($v, FILTER_VALIDATE_EMAIL)) rispondi(422, "Questa email non va bene: $nome");
        $risposta = $risposta ?: $v;
    }
    $righe[] = "$nome:" . ($tipo === 'lungo' ? "\n" : ' ') . $v;
}
$da = $m['da'] ?: "sito@$casa";
$testa = "From: $da\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: 8bit";
if ($risposta) $testa .= "\r\nReply-To: $risposta";
$oggetto = '=?UTF-8?B?' . base64_encode("Messaggio dal sito $casa") . '?=';
$testo = implode("\n\n", $righe);
// Con una casella scelta è sua anche la busta: su molti hosting senza questo il messaggio non arriva. Dove non è permesso, si spedisce senza.
$partita = ($m['da'] !== '' && @mail($m['a'], $oggetto, $testo, $testa, '-f' . $m['da'])) || mail($m['a'], $oggetto, $testo, $testa);
if (!$partita) rispondi(500, 'Il server non riesce a spedire: riprova tra poco.');
rispondi(200, $m['grazie']);
`;
}

export function generaScript(parti: Set<Parte>): string {
  return (Object.keys(SCRIPT) as Parte[]).filter((p) => parti.has(p)).map((p) => SCRIPT[p]).join("\n");
}
