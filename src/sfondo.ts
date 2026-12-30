// SPDX-License-Identifier: GPL-3.0-only
// La finestra "Sfondo": tinta, sfumatura, trama o immagine, per una pagina o per una fascia. Il disegno la segue dal vivo.
import type { Fondo, FotoSfondo, Risorse } from "./modello.js";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export type Aspetto = Fondo & { colore: string };
export interface ContestoSfondo {
  titolo: string;
  /** Di una pagina: lì un'immagine a tutto schermo resta per forza ferma. */
  pagina: boolean;
  piuPagine: boolean;
  ora: Aspetto;
  immagini: () => Risorse;
  carica: () => Promise<{ file: string; piccola: boolean } | null>;
  /** Mentre si prova, senza scrivere nella storia. */
  prova: (a: Aspetto) => void;
  fine: (come: "annulla" | "fatto" | "tutte") => void;
}

const GENERI = ["tinta", "sfumatura", "trama", "immagine"] as const;
type Genere = (typeof GENERI)[number];
const genereDi = (a: Fondo): Genere => a.immagine ? "immagine" : !a.riempimento ? "tinta" : a.riempimento === "lineare" || a.riempimento === "radiale" ? "sfumatura" : "trama";

/** Lo stesso colore, un po' più scuro se è chiaro e viceversa: un secondo colore che sta sempre bene. */
export function vicino(colore: string, quanto: number): string {
  const c = [1, 3, 5].map((i) => parseInt(colore.slice(i, i + 2), 16)), meta = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 128 ? 0 : 255;
  return `#${c.map((x) => Math.round(x + (meta - x) * quanto).toString(16).padStart(2, "0")).join("")}`;
}

export function apriSfondo(c: ContestoSfondo): void {
  const dialogo = $<HTMLDialogElement>("sfondo"), form = $<HTMLFormElement>("sfondo-modulo"), campo = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
  let genere = genereDi(c.ora), foto: FotoSfondo | undefined = c.ora.immagine, secondoScelto = c.ora.colore2 !== undefined, come: "annulla" | "fatto" | "tutte" = "annulla", chiusa = false;

  const secondo = () => { if (!secondoScelto) campo("colore2").value = vicino(campo("colore").value, genere === "trama" ? 0.14 : 0.4); };
  const aspetto = (): Aspetto => {
    const colore = campo("colore").value, colore2 = campo("colore2").value;
    switch (genere) {
      case "tinta": return { colore };
      case "sfumatura": return campo("forma").value === "radiale" ? { colore, colore2, riempimento: "radiale" } : { colore, colore2, riempimento: "lineare", direzione: Number(campo("direzione").value) };
      case "trama": return { colore, colore2, riempimento: campo("trama").value as Fondo["riempimento"] };
      case "immagine": {
        if (!foto) return { colore };
        const velo = Number(campo("velo").value), moto = campo("moto").value;
        return { colore, immagine: { file: foto.file, modo: campo("modo").value as FotoSfondo["modo"], ...(moto === "ferma" && !campo("moto").disabled ? { ferma: true as const } : {}), ...(Number(moto) && !c.pagina ? { parallasse: Number(moto) } : {}), ...(velo ? { velo } : {}) } };
      }
    }
  };
  function mostra(): void {
    for (const b of form.querySelectorAll<HTMLButtonElement>("[data-genere]")) b.setAttribute("aria-pressed", String(b.dataset.genere === genere));
    for (const x of form.querySelectorAll<HTMLElement>("[data-per]")) x.hidden = !x.dataset.per!.split(" ").includes(genere);
    $("sfondo-direzione").hidden = genere !== "sfumatura" || campo("forma").value === "radiale";
    $("sfondo-gradi").textContent = `${campo("direzione").value}°`;
    $("sfondo-velo").textContent = `${campo("velo").value}%`;
    $("sfondo-colore").textContent = genere === "immagine" ? "Colore sotto, e del velo" : genere === "tinta" ? "Colore" : "Primo colore";
    const img = $<HTMLImageElement>("sfondo-foto");
    img.hidden = !foto;
    if (foto) img.src = c.immagini()[foto.file] ?? "";
    $("sfondo-scegli").textContent = foto ? "Cambia immagine…" : "Scegli un'immagine…";
    for (const x of form.querySelectorAll<HTMLElement>("[data-con-foto]")) x.hidden = genere !== "immagine" || !foto;
    // Su una pagina "a tutto schermo" vuol dire che l'immagine resta lì e il contenuto le scorre sopra.
    const perForza = c.pagina && campo("modo").value === "copri";
    if (perForza) campo("moto").value = "ferma";
    campo("moto").disabled = perForza;
  }
  const cambia = () => { secondo(); mostra(); c.prova(aspetto()); };

  $("titolo-sfondo").textContent = c.titolo;
  $("sfondo-tutte").hidden = !c.piuPagine;
  campo("colore").value = c.ora.colore;
  campo("colore2").value = c.ora.colore2 ?? "#000000";
  campo("forma").value = c.ora.riempimento === "radiale" ? "radiale" : "lineare";
  campo("direzione").value = String((((c.ora.direzione ?? 180) % 360) + 360) % 360);
  campo("trama").value = genere === "trama" ? c.ora.riempimento! : "punti";
  (campo("modo") as unknown as HTMLSelectElement).options[0].text = c.pagina ? "A tutto schermo" : "Copre tutta la fascia";
  campo("modo").value = foto?.modo ?? "copri";
  const moto = campo("moto") as unknown as HTMLSelectElement;
  for (const o of moto.options) o.hidden = o.disabled = c.pagina && Number(o.value) > 0;
  moto.value = foto?.ferma ? "ferma" : !foto?.parallasse ? "" : foto.parallasse < 35 ? "25" : foto.parallasse < 60 ? "45" : "70";
  campo("velo").value = String(foto?.velo ?? 0);
  secondo();
  mostra();
  form.oninput = (ev) => { if ((ev.target as HTMLInputElement).name === "colore2") secondoScelto = true; cambia(); };
  form.onsubmit = (ev) => { ev.preventDefault(); come = "fatto"; dialogo.close(); };
  for (const b of form.querySelectorAll<HTMLButtonElement>("[data-genere]")) b.onclick = () => { genere = b.dataset.genere as Genere; cambia(); };
  $("sfondo-scegli").onclick = async () => {
    const f = await c.carica();
    if (!f || chiusa) return;
    if (!foto) { campo("modo").value = f.piccola ? "ripeti" : "copri"; if (f.piccola) campo("moto").value = ""; }
    foto = { file: f.file, modo: "copri" };
    cambia();
  };
  $("sfondo-tutte").onclick = () => { come = "tutte"; dialogo.close(); };
  dialogo.onclose = () => { chiusa = true; c.fine(come); };
  dialogo.showModal();
}
