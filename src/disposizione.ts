// SPDX-License-Identifier: GPL-3.0-only
// Conti su posizioni e misure: allineare, distribuire, ruotare. Nessuna grafica.
export interface Rettangolo { x: number; y: number; larghezza: number; altezza: number }
export type Allinea = "sinistra" | "centro" | "destra" | "alto" | "mezzo" | "basso";

export function contorno(r: Rettangolo[]): Rettangolo {
  const x = Math.min(...r.map((a) => a.x)), y = Math.min(...r.map((a) => a.y));
  return { x, y, larghezza: Math.max(...r.map((a) => a.x + a.larghezza)) - x, altezza: Math.max(...r.map((a) => a.y + a.altezza)) - y };
}

/** La nuova posizione di ogni rettangolo, allineato dentro `dentro`. */
export function allinea(r: Rettangolo[], come: Allinea, dentro: Rettangolo): { x: number; y: number }[] {
  return r.map((a) => {
    const spazioX = dentro.larghezza - a.larghezza, spazioY = dentro.altezza - a.altezza;
    switch (come) {
      case "sinistra": return { x: dentro.x, y: a.y };
      case "centro": return { x: Math.round(dentro.x + spazioX / 2), y: a.y };
      case "destra": return { x: dentro.x + spazioX, y: a.y };
      case "alto": return { x: a.x, y: dentro.y };
      case "mezzo": return { x: a.x, y: Math.round(dentro.y + spazioY / 2) };
      case "basso": return { x: a.x, y: dentro.y + spazioY };
    }
  });
}

/** Lo stesso spazio tra uno e l'altro; il primo e l'ultimo restano dove sono. */
export function distribuisci(r: Rettangolo[], verso: "x" | "y"): { x: number; y: number }[] {
  const misura = verso === "x" ? "larghezza" : "altezza", ordine = r.map((_, i) => i).sort((a, b) => r[a][verso] - r[b][verso]);
  const tutto = contorno(r)[misura], vuoto = (tutto - r.reduce((s, a) => s + a[misura], 0)) / (r.length - 1);
  const nuovi = r.map((a) => ({ x: a.x, y: a.y }));
  let qui = r[ordine[0]][verso];
  for (const i of ordine) { nuovi[i][verso] = Math.round(qui); qui += r[i][misura] + vuoto; }
  return nuovi;
}

export function ruota(x: number, y: number, gradi: number): { x: number; y: number } {
  const a = (gradi * Math.PI) / 180;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
}

/** Cambia misura a un rettangolo ruotato tenendo fermo sullo schermo il suo angolo in alto a sinistra. */
export function ridimensiona(r: Rettangolo, larghezza: number, altezza: number, gradi: number): { x: number; y: number } {
  if (!gradi) return { x: r.x, y: r.y };
  const prima = ruota(r.larghezza / 2, r.altezza / 2, gradi), dopo = ruota(larghezza / 2, altezza / 2, gradi);
  return {
    x: Math.round(r.x + r.larghezza / 2 - prima.x + dopo.x - larghezza / 2),
    y: Math.round(r.y + r.altezza / 2 - prima.y + dopo.y - altezza / 2),
  };
}

/** Quanto si distinguono due colori: 1 per niente, 21 bianco su nero. */
export function contrasto(a: string, b: string): number {
  const luce = (c: string) => {
    const [r, g, l] = [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * l;
  };
  const [chiaro, scuro] = [luce(a), luce(b)].sort((x, y) => y - x);
  return (chiaro + 0.05) / (scuro + 0.05);
}
