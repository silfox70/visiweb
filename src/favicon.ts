// SPDX-License-Identifier: GPL-3.0-only
// Dall'immagine scelta a tutte le icone che servono: la scheda del browser, i preferiti, i dispositivi Apple.
import { nativeImage } from "electron";
import type { NativeImage } from "electron";

/** Centra l'immagine in un quadrato; se c'è uno sfondo ce la appoggia sopra, altrimenti intorno resta trasparente. */
function quadrata(img: NativeImage, bianco: boolean): NativeImage {
  const { width: l, height: h } = img.getSize(), lato = Math.max(l, h);
  if (l === h && !bianco) return img;
  const da = img.toBitmap(), a = Buffer.alloc(lato * lato * 4, bianco ? 255 : 0), x = (lato - l) >> 1, y = (lato - h) >> 1;
  for (let r = 0; r < h; r++) for (let c = 0; c < l; c++) {
    const i = (r * l + c) * 4, j = ((r + y) * lato + c + x) * 4, resto = bianco ? 255 - da[i + 3] : 0; // i colori sono già moltiplicati per l'opacità
    for (let k = 0; k < 4; k++) a[j + k] = Math.min(255, da[i + k] + resto);
  }
  return nativeImage.createFromBitmap(a, { width: lato, height: lato });
}
const png = (img: NativeImage, lato: number) => img.resize({ width: lato, height: lato, quality: "best" }).toPNG();

/** Un file .ico è un piccolo indice con dentro le immagini, una per misura. */
function ico(misure: [number, Buffer][]): Buffer {
  const testa = Buffer.alloc(6 + 16 * misure.length);
  testa.writeUInt16LE(1, 2);
  testa.writeUInt16LE(misure.length, 4);
  let dove = testa.length;
  misure.forEach(([lato, b], i) => {
    const q = 6 + 16 * i;
    testa[q] = testa[q + 1] = lato;
    testa.writeUInt16LE(1, q + 4);
    testa.writeUInt16LE(32, q + 6);
    testa.writeUInt32LE(b.length, q + 8);
    testa.writeUInt32LE(dove, q + 12);
    dove += b.length;
  });
  return Buffer.concat([testa, ...misure.map(([, b]) => b)]);
}

export function generaFavicon(dati: Buffer): Map<string, Buffer> {
  const img = nativeImage.createFromBuffer(dati);
  if (img.isEmpty()) throw new Error("Non riesco a leggere l'immagine della favicon: scegline un'altra dal menù Sito.");
  const q = quadrata(img, false);
  return new Map([
    ["favicon.ico", ico([16, 32, 48].map((n) => [n, png(q, n)]))],
    ["favicon-192.png", png(q, 192)],
    ["apple-touch-icon.png", png(quadrata(img, true), 180)], // su iPhone e iPad la trasparenza diventa nera
  ]);
}
