// SPDX-License-Identifier: GPL-3.0-only
// La colonna a sinistra con tutte le pagine in piccolo. Si apre e si chiude, e si può trascinare per cambiare l'ordine.
import { senzaFermi, elementiDi, facceUsate, generaCss, generaHtml, IMMAGINE_CSS, inTesto, regoleFaccia } from "./modello.js";
import type { Pagina, Risorse, Sito } from "./modello.js";

export interface ContestoMiniature {
  stato(): { sito: Sito; pagina: Pagina; immagini: Risorse; font: Risorse };
  apri(id: string): void;
  sposta(id: string, dove: number): void;
}
const LARGA = 148, ALTA = 210; // la miniatura più grande possibile

// Le foto vere sono pesanti: qui bastano piccole, e si preparano una volta sola.
const piccole = new Map<string, Promise<string>>();
function piccola(dati: string): Promise<string> {
  let p = piccole.get(dati);
  if (!p) {
    p = (async () => {
      const img = new Image();
      img.src = dati;
      try { await img.decode(); } catch { return ""; }
      const r = Math.min(1, 320 / (img.naturalWidth || 320)), tela = document.createElement("canvas");
      tela.width = Math.max(1, Math.round((img.naturalWidth || 320) * r));
      tela.height = Math.max(1, Math.round((img.naturalHeight || 200) * r));
      tela.getContext("2d")!.drawImage(img, 0, 0, tela.width, tela.height);
      return tela.toDataURL("image/webp", 0.8);
    })();
    piccole.set(dati, p);
  }
  return p;
}

async function documento(s: Sito, p: Pagina, immagini: Risorse, font: Risorse): Promise<string> {
  const usate = facceUsate(s, p);
  const facce = s.font.flatMap((f) => f.facce.filter((x) => usate.has(x)).map((x) => `@font-face { ${regoleFaccia(f, x, font[x.file]).join(" ")} }`)).join("\n");
  const css = senzaFermi(inTesto(generaCss(s, p, false)), p), html = inTesto(generaHtml(s, p).filter((r) => r.id));
  const nomi = [...new Set([...`${html}${css}`.matchAll(/immagini\/([\w.-]+)/g)].map((m) => m[1]))].filter((f) => immagini[f]);
  const mie = new Map(await Promise.all(nomi.map(async (f) => [f, await piccola(immagini[f])] as const)));
  const corpo = html.replace(/ src="immagini\/([\w.-]+)"/g, (_t, f: string) => ` src="${mie.get(f) ?? ""}"`).replace(/ loading="lazy"/g, "")
    .replace(/(<(?:video|audio|iframe)[^>]*) src="[^"]*"/g, "$1");
  const stile = css.replace(IMMAGINE_CSS, (_t, f: string) => `url("${mie.get(f) ?? ""}")`).replace(/<\/style/gi, "");
  return `<!DOCTYPE html><meta charset="utf-8"><style>${facce}\n${stile}\nhtml { overflow: hidden; } * { animation: none !important; } video, iframe { background: #222; }</style><main>${corpo}</main>`;
}

export function creaMiniature(lista: HTMLElement, c: ContestoMiniature): { aggiorna(): void } {
  interface Voce { li: HTMLLIElement; bottone: HTMLButtonElement; foglio: HTMLElement; nome: HTMLElement; fatta: string; siVede: boolean }
  const voci = new Map<string, Voce>();
  const occhio = new IntersectionObserver((viste) => {
    for (const v of viste) { const x = voci.get((v.target as HTMLElement).dataset.pagina!); if (x) x.siVede = v.isIntersecting; }
    presto();
  }, { root: lista, rootMargin: "300px" });

  function nuova(id: string): Voce {
    const li = document.createElement("li"), bottone = document.createElement("button"), foglio = document.createElement("div"), nome = document.createElement("span");
    li.dataset.pagina = id;
    li.draggable = true;
    foglio.className = "foglietto";
    bottone.append(foglio, nome);
    bottone.addEventListener("click", () => c.apri(id));
    li.append(bottone);
    li.addEventListener("dragstart", (ev) => ev.dataTransfer!.setData("text/x-pagina", id));
    occhio.observe(li);
    return { li, bottone, foglio, nome, fatta: "", siVede: false };
  }

  // Si può lasciare anche tra una pagina e l'altra: conta quella più vicina.
  let qui: { li: HTMLElement; dopo: boolean } | null = null;
  const segna = (x: typeof qui) => { if (qui) delete qui.li.dataset.qui; qui = x; if (x) x.li.dataset.qui = x.dopo ? "dopo" : "prima"; };
  lista.addEventListener("dragover", (ev) => {
    if (!ev.dataTransfer!.types.includes("text/x-pagina")) return;
    ev.preventDefault();
    const tutti = [...lista.children] as HTMLElement[], mezzo = (l: HTMLElement) => { const r = l.getBoundingClientRect(); return r.top + r.height / 2; };
    const sotto = tutti.find((l) => mezzo(l) > ev.clientY);
    segna(sotto ? { li: sotto, dopo: false } : { li: tutti.at(-1)!, dopo: true });
  });
  lista.addEventListener("dragleave", (ev) => { if (!lista.contains(ev.relatedTarget as Node | null)) segna(null); });
  lista.addEventListener("dragend", () => segna(null));
  lista.addEventListener("drop", (ev) => {
    const chi = ev.dataTransfer!.getData("text/x-pagina"), dove = qui;
    segna(null);
    if (!chi || !dove) return;
    ev.preventDefault();
    const ordine = c.stato().sito.pagine.map((p) => p.id), da = ordine.indexOf(chi);
    let a = ordine.indexOf(dove.li.dataset.pagina!) + (dove.dopo ? 1 : 0);
    if (a > da) a--; // togliendola da prima, le altre salgono di un posto
    if (a !== da) c.sposta(chi, a);
  });

  let attesa = 0;
  const presto = () => { clearTimeout(attesa); attesa = window.setTimeout(disegna, 300); };

  /** Rifà solo le miniature che si vedono e che sono cambiate. */
  async function disegna(): Promise<void> {
    const { sito, immagini, font } = c.stato();
    for (const p of [...sito.pagine]) {
      const v = voci.get(p.id);
      if (!v?.siVede) continue;
      const come = JSON.stringify([{ ...p, guide: 0 }, elementiDi(sito, p), sito.css, sito.font.map((f) => f.nome), sito.pagine.map((x) => [x.nome, x.fuoriMenu, x.finestra]), elementiDi(sito, p).some((e) => e.tipo === "raccolta") && sito.raccolte]);
      if (come === v.fatta) continue;
      v.fatta = come;
      const scala = LARGA / p.larghezza, alto = Math.min(ALTA, p.altezza * scala), f = document.createElement("iframe");
      f.setAttribute("sandbox", "");
      f.tabIndex = -1;
      f.title = `Miniatura di ${p.nome}`;
      f.style.cssText = `width: ${p.larghezza}px; height: ${Math.ceil(alto / scala)}px; scale: ${scala};`;
      f.srcdoc = await documento(sito, p, immagini, font);
      if (v.fatta !== come) continue; // nel frattempo è cambiata ancora
      // La vecchia resta finché la nuova non è pronta, così non lampeggia.
      const vecchie = [...v.foglio.children];
      f.addEventListener("load", () => vecchie.forEach((x) => x.remove()), { once: true });
      v.foglio.style.height = `${Math.round(alto)}px`;
      v.foglio.append(f);
    }
  }

  return {
    aggiorna() {
      const { sito, pagina } = c.stato();
      for (const [id, v] of voci) if (!sito.pagine.some((p) => p.id === id)) { occhio.unobserve(v.li); v.li.remove(); voci.delete(id); }
      sito.pagine.forEach((p, i) => {
        let v = voci.get(p.id);
        if (!v) voci.set(p.id, v = nuova(p.id));
        if (lista.children[i] !== v.li) lista.insertBefore(v.li, lista.children[i] ?? null);
        const aperta = p === pagina;
        if (aperta && v.bottone.getAttribute("aria-current") !== "page") requestAnimationFrame(() => v.li.scrollIntoView({ block: "nearest" }));
        if (aperta) v.bottone.setAttribute("aria-current", "page"); else v.bottone.removeAttribute("aria-current");
        v.li.classList.toggle("finestra", p.finestra === true);
        v.nome.textContent = p.nome || "Senza nome";
        v.li.title = i === 0 ? "La pagina di ingresso" : p.finestra ? "Finestra a comparsa" : p.raccolta ? "Disegnata una volta: sul sito c'è una pagina per ogni voce" : "";
      });
      presto();
    },
  };
}
