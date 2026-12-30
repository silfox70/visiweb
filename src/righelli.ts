// SPDX-License-Identifier: GPL-3.0-only
// Gli aiuti per disegnare: righelli, griglia, colonne. Stanno solo nell'editor, mai nel sito.
// Come sono messi lo ricorda questo computer; le guide invece stanno nel progetto, una lista per pagina.

export interface Aiuti {
  nero: boolean; miniature: boolean; righelli: boolean; griglia: boolean; colonne: boolean; guide: boolean; aggancia: boolean;
  passo: number; // della griglia
  quante: number; margine: number; spazio: number; // delle colonne
}
export type Verso = "x" | "y"; // "x" misura da sinistra, "y" dall'alto

const DI_SERIE: Aiuti = { nero: false, miniature: false, righelli: true, griglia: false, colonne: false, guide: true, aggancia: true, passo: 20, quante: 12, margine: 40, spazio: 20 };
export const LIMITI = { passo: [2, 500], quante: [1, 24], margine: [0, 1000], spazio: [0, 200] } as const;
const MISURE = Object.keys(LIMITI) as (keyof typeof LIMITI)[];

export function leggiAiuti(testo: string | null): Aiuti {
  const a = { ...DI_SERIE };
  let v: Record<string, unknown> = {};
  try { v = Object(JSON.parse(testo ?? "{}")); } catch { /* rovinate: si riparte da quelle di serie */ }
  for (const k of ["nero", "miniature", "righelli", "griglia", "colonne", "guide", "aggancia"] as const) if (typeof v[k] === "boolean") a[k] = v[k];
  for (const k of MISURE) if (valida(k, v[k])) a[k] = v[k] as number;
  return a;
}
export const valida = (k: keyof typeof LIMITI, v: unknown): boolean => Number.isInteger(v) && (v as number) >= LIMITI[k][0] && (v as number) <= LIMITI[k][1];

/** Inizio e fine di ogni colonna. Se non ci stanno, nessuna. */
export function colonne(a: Aiuti, larghezza: number): [number, number][] {
  const l = (larghezza - 2 * a.margine - (a.quante - 1) * a.spazio) / a.quante;
  return l < 1 ? [] : Array.from({ length: a.quante }, (_, i) => { const x = a.margine + i * (l + a.spazio); return [Math.round(x), Math.round(x + l)]; });
}

/** Lo sfondo CSS che disegna griglia e colonne, con linee sottili a ogni zoom. */
export function sfondoGriglia(a: Aiuti, larghezza: number, zoom: number): string {
  const linea = 1 / zoom, strati: string[] = [];
  const righe = (passo: number, colore: string) => {
    for (const verso of ["to right", "to bottom"]) strati.push(`repeating-linear-gradient(${verso}, ${colore} 0 ${linea}px, transparent ${linea}px ${passo}px)`);
  };
  if (a.griglia) {
    let fitto = a.passo;
    while (fitto * zoom < 6) fitto *= 5; // da lontano le linee troppo vicine sarebbero una macchia
    righe(fitto * 5, "#4a4a4a");
    righe(fitto, "#2a2a2a");
  }
  if (a.colonne) {
    const c = colonne(a, larghezza).flatMap(([da, fino]) => [`transparent ${da}px`, `#161616 ${da}px ${fino}px`, `transparent ${fino}px`]);
    if (c.length) strati.push(`linear-gradient(to right, ${c.join(", ")})`);
  }
  return strati.join(", ") || "none";
}

/** Ogni quanti pixel della pagina va un numero, e ogni quanti una tacca. */
export function tacche(zoom: number): { numero: number; tacca: number } {
  const numero = [1, 2, 5].flatMap((n) => [n, n * 10, n * 100, n * 1000]).sort((x, y) => x - y).find((n) => n * zoom >= 60) ?? 5000;
  const tacca = [10, 5, 2].map((n) => numero / n).find((t) => Number.isInteger(t) && t * zoom >= 5) ?? numero;
  return { numero, tacca };
}

export interface Vista {
  zero: number; // dove comincia la pagina, dall'inizio del righello
  zoom: number;
  lunga: number; // quanto misura la pagina
  scelti: [number, number] | null; // quanto occupano gli elementi scelti
  mouse: number | null; // sulla pagina
}

export function disegnaRighello(tela: HTMLCanvasElement, verso: Verso, v: Vista): void {
  const l = tela.clientWidth, h = tela.clientHeight, fitto = devicePixelRatio, lungo = verso === "x" ? l : h, largo = verso === "x" ? h : l;
  if (!l || !h) return;
  const fisici = [Math.round(l * fitto), Math.round(h * fitto)];
  if (tela.width !== fisici[0]) tela.width = fisici[0];
  if (tela.height !== fisici[1]) tela.height = fisici[1];
  const c = tela.getContext("2d")!;
  // Si disegna sempre come se fosse quello in alto; quello a sinistra è lo stesso, girato.
  if (verso === "x") c.setTransform(fitto, 0, 0, fitto, 0, 0); else c.setTransform(0, fitto, fitto, 0, 0, 0);
  const stile = getComputedStyle(document.documentElement), colore = (nome: string) => stile.getPropertyValue(`--${nome}`);
  const su = (n: number) => v.zero + n * v.zoom;
  c.fillStyle = colore("righello"); c.fillRect(0, 0, lungo, largo);
  c.fillStyle = colore("pagina"); c.fillRect(su(0), 0, v.lunga * v.zoom, largo);
  if (v.scelti) { c.fillStyle = colore("occupato"); c.fillRect(su(v.scelti[0]), 0, Math.max(1, (v.scelti[1] - v.scelti[0]) * v.zoom), largo); }
  const { numero, tacca } = tacche(v.zoom);
  c.font = "10px system-ui, sans-serif";
  c.textBaseline = "alphabetic";
  for (let n = Math.floor(-v.zero / v.zoom / numero) * numero; su(n) < lungo; n += tacca) {
    const x = Math.round(su(n)), intera = n % numero === 0;
    c.fillStyle = colore("tacca");
    const alta = intera ? largo : n % (numero / 2) === 0 ? 7 : 4;
    c.fillRect(x, largo - alta, 1, alta);
    if (!intera) continue;
    c.fillStyle = colore("numeri");
    if (verso === "x") c.fillText(String(n), x + 3, 10);
    else { c.save(); c.transform(0, 1, 1, 0, 0, 0); c.translate(10, x + 3); c.rotate(-Math.PI / 2); c.textAlign = "right"; c.fillText(String(n), 0, 0); c.restore(); }
  }
  c.fillStyle = colore("linea"); c.fillRect(0, largo - 1, lungo, 1);
  if (v.mouse !== null) { c.fillStyle = colore("guida"); c.fillRect(Math.round(su(v.mouse)), 0, 1, largo); }
}
