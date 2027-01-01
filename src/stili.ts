// SPDX-License-Identifier: GPL-3.0-only
// Colori del sito e stili di testo. Gli elementi tengono i valori veri e, accanto, il legame con quello condiviso:
// quando il condiviso cambia si aggiornano tutti, e chi è stato cambiato a mano resta com'è.
import { pesiDi, pesoVicino, tuttiGliElementi } from "./modello.js";
import type { ColoreSito, Elemento, Pagina, Sito, StileTesto, Testo } from "./modello.js";

type Dati = Record<string, unknown>;
export const DI_STILE = ["carattere", "corpo", "peso", "corsivo", "maiuscolo", "interlinea", "spaziatura", "colore"] as const;

/** Chi può usare un colore del sito: elementi, pagine e stili. Il secondo colore di una pagina sta dentro a `fondo`. */
interface Portatore { usa?: Record<string, string>; di: (k: string) => Dati; chi: Elemento | Pagina | StileTesto }
const portatori = (s: Sito): Portatore[] => [
  ...[...tuttiGliElementi(s), ...(s.stili ?? [])].map((e) => ({ get usa() { return e.usa; }, set usa(v) { e.usa = v; }, di: () => e as unknown as Dati, chi: e })),
  ...s.pagine.map((p) => ({ get usa() { return p.usa; }, set usa(v) { p.usa = v; }, di: (k: string) => (k === "sfondo" ? p : p.fondo ?? {}) as unknown as Dati, chi: p })),
];
const stacca = (p: Portatore, k: string) => { const { [k]: _, ...resto } = p.usa!; if (Object.keys(resto).length) p.usa = resto; else delete (p.chi as { usa?: unknown }).usa; };

/** Un colore o uno stile che non è più uguale al condiviso, o che non c'è più, si stacca da solo. */
export function sistemaLegami(s: Sito): void {
  if (s.colori && !s.colori.length) delete s.colori;
  if (s.stili && !s.stili.length) delete s.stili;
  const valori = new Map(s.colori?.map((c) => [c.id, c.valore])), stili = new Set(s.stili?.map((x) => x.id));
  for (const p of portatori(s)) for (const [k, id] of Object.entries(p.usa ?? {})) if (valori.get(id) !== p.di(k)[k]) stacca(p, k);
  for (const e of tuttiGliElementi(s)) if (e.tipo === "testo" && e.stile && !stili.has(e.stile)) delete e.stile;
}

export function cambiaColore(s: Sito, id: string, valore: string): void {
  const c = s.colori?.find((x) => x.id === id), prima = c?.valore;
  if (!c || prima === valore) return;
  c.valore = valore;
  for (const p of portatori(s)) for (const [k, x] of Object.entries(p.usa ?? {})) if (x === id) p.di(k)[k] = valore;
  // Le parole colorate e le colonne delle tabelle non hanno un legame loro: seguono il valore.
  for (const e of tuttiGliElementi(s)) {
    if (e.tipo === "testo") for (const t of e.tratti) if (t.colore === prima) t.colore = valore;
    if (e.tipo === "tabella") for (const t of e.colonne) if (t.colore === prima) t.colore = valore;
  }
}

export function lega(o: Elemento | Pagina | StileTesto, k: string, c: ColoreSito): void { o.usa = { ...o.usa, [k]: c.id }; }

const testi = (s: Sito) => tuttiGliElementi(s).filter((e): e is Testo => e.tipo === "testo");
export const nuovoIdDi = (lista: { id: string }[] | undefined, lettera: string): string => { for (let n = 1; ; n++) if (!lista?.some((x) => x.id === `${lettera}${n}`)) return `${lettera}${n}`; };

export function applicaStile(e: Testo, st: StileTesto): void {
  for (const k of DI_STILE) (e as unknown as Dati)[k] = st[k];
  e.stile = st.id;
  const { colore: _, ...usa } = e.usa ?? {};
  if (st.usa?.colore) usa.colore = st.usa.colore;
  if (Object.keys(usa).length) e.usa = usa; else delete e.usa;
}
/** Le proprietà che in quel testo non sono più quelle dello stile. */
export const diverso = (e: Testo, st: StileTesto) => DI_STILE.filter((k) => e[k] !== st[k]);

export function cambiaStile(s: Sito, id: string, nuovo: Partial<StileTesto>): void {
  const st = s.stili?.find((x) => x.id === id);
  if (!st) return;
  const prima = { ...st };
  Object.assign(st, nuovo);
  if ("usa" in nuovo && !nuovo.usa) delete st.usa;
  for (const e of testi(s)) if (e.stile === id) for (const k of DI_STILE) if (e[k] === prima[k]) {
    (e as unknown as Dati)[k] = st[k];
    if (k === "colore") { const { colore: _, ...usa } = e.usa ?? {}; if (st.usa?.colore) usa.colore = st.usa.colore; if (Object.keys(usa).length) e.usa = usa; else delete e.usa; }
  }
}
export const stileDa = (e: Testo, id: string, nome: string): StileTesto => ({
  id, nome, ...Object.fromEntries(DI_STILE.map((k) => [k, e[k]])), ...(e.usa?.colore ? { usa: { colore: e.usa.colore } } : {}),
}) as unknown as StileTesto;

export const usiColore = (s: Sito, id: string): number => portatori(s).reduce((n, p) => n + Object.values(p.usa ?? {}).filter((x) => x === id).length, 0);
export const usiStile = (s: Sito, id: string): number => testi(s).filter((e) => e.stile === id).length;

/** I font usati, dal più usato. */
export function fontUsati(s: Sito): [nome: string, volte: number][] {
  const conti = new Map<string, number>();
  for (const e of tuttiGliElementi(s)) if ("carattere" in e) conti.set(e.carattere, (conti.get(e.carattere) ?? 0) + 1);
  return [...conti].sort((a, b) => b[1] - a[1]);
}
export function cambiaFont(s: Sito, da: string, a: string): void {
  const pesi = pesiDi(s, a);
  for (const e of [...tuttiGliElementi(s), ...(s.stili ?? [])]) if ("carattere" in e && e.carattere === da) {
    e.carattere = a;
    e.peso = pesoVicino(pesi, e.peso);
    if ("colonne" in e && Array.isArray(e.colonne)) for (const c of e.colonne) if (c.peso) c.peso = pesoVicino(pesi, c.peso);
  }
}

// ---------- Raccogliere quelli che ci sono già ----------

const canali = (v: string) => [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
/** Un nome che si capisce: "Verde scuro", "Grigio chiaro"... */
export function nomeColore(v: string): string {
  const [r, g, b] = canali(v), max = Math.max(r, g, b), min = Math.min(r, g, b), croma = max - min, luce = (max + min) / 510;
  if (luce > 0.96) return "Bianco";
  if (luce < 0.12) return "Nero";
  const tono = luce > 0.8 ? " chiaro" : luce < 0.3 ? " scuro" : "";
  if (croma < 24) return `Grigio${tono}`;
  const h = (((max === r ? (g - b) / croma : max === g ? 2 + (b - r) / croma : 4 + (r - g) / croma) * 60) + 360) % 360;
  if (h >= 12 && h < 45 && luce < 0.45) return `Marrone${tono}`;
  const nomi: [number, string][] = [[12, "Rosso"], [42, "Arancione"], [70, "Giallo"], [165, "Verde"], [200, "Turchese"], [255, "Blu"], [290, "Viola"], [345, "Rosa"], [361, "Rosso"]];
  return `${nomi.find(([fino]) => h < fino)![1]}${tono}`;
}
const unico = (nome: string, lista: { nome: string }[]) => { let n = nome; for (let i = 2; lista.some((x) => x.nome === n); i++) n = `${nome} ${i}`; return n; };

/** I colori di un elemento che si vedono davvero, e se servono a scrivere. */
function coloriDi(o: Portatore): [chiave: string, testo: boolean][] {
  const c = o.chi;
  if (!("tipo" in c)) return "elementi" in c ? [["sfondo", false], ...(c.fondo?.colore2 ? [["colore2", false] as [string, boolean]] : [])] : [["colore", true]];
  switch (c.tipo) {
    case "riquadro": case "fascia": return [...(c.vuoto ? [] : [["colore", false] as [string, boolean]]), ...(c.riempimento ? [["colore2", false] as [string, boolean]] : []), ...("bordo" in c && c.bordo ? [["coloreBordo", false] as [string, boolean]] : [])];
    case "testo": return [["colore", true]];
    case "pulsante": return [["colore", true], ["sfondo", false], ["sfondoSopra", false], ...(c.bordo ? [["coloreBordo", false] as [string, boolean]] : [])];
    case "menu": return [["colore", true], ["coloreQui", true]];
    case "contatore": return [["colore", true], ...(c.aspetto === "cifre" ? [["coloreCifre", true], ["sfondo", false]] as [string, boolean][] : [])];
    case "modulo": case "riservata": return [["colore", true], ["sfondo", false]];
    case "raccolta": return [["colore", true], ["coloreSopra", true], ...(c.vuoto ? [] : [["sfondo", false] as [string, boolean]]), ...(c.bordo ? [["coloreBordo", false] as [string, boolean]] : [])];
    case "social": return c.marca ? [] : [["colore", c.forma === "semplice"], ...(c.forma === "semplice" ? [] : [["sfondo", false] as [string, boolean]]), ["coloreSopra", c.forma === "semplice"]];
    case "tabella": return [["colore", true], ["coloreLinea", false], ...(c.righe.some((r) => r.link) ? [["coloreSopra", true] as [string, boolean]] : [])];
    default: return [];
  }
}

/** Fa diventare condivisi i colori già usati. Il nero e il bianco dei testi restano separati da quelli degli sfondi. */
export function raccogliColori(s: Sito): number {
  const liberi = new Map<string, { valore: string; testo: boolean; chi: [Portatore, string][] }>();
  for (const p of portatori(s)) for (const [k, testo] of coloriDi(p)) {
    const valore = p.di(k)[k] as string;
    if (p.usa?.[k] || !valore) continue;
    const c = canali(valore), neutro = Math.max(...c) - Math.min(...c) < 40, chiave = valore + (neutro ? testo : "");
    if (!liberi.has(chiave)) liberi.set(chiave, { valore, testo, chi: [] });
    liberi.get(chiave)!.chi.push([p, k]);
  }
  const lista = s.colori ?? [], prima = lista.length;
  const gruppi = [...liberi.values()].sort((a, b) => b.chi.length - a.chi.length);
  for (const g of gruppi) {
    const doppio = gruppi.some((x) => x !== g && x.valore === g.valore);
    let c = lista.find((x) => x.valore === g.valore && !doppio);
    if (!c && lista.length < MASSIMI) lista.push(c = { id: nuovoIdDi(lista, "c"), nome: unico(nomeColore(g.valore) + (doppio ? (g.testo ? " dei testi" : " degli sfondi") : ""), lista), valore: g.valore });
    if (c) for (const [p, k] of g.chi) p.usa = { ...p.usa, [k]: c.id };
  }
  if (lista.length) s.colori = lista;
  return lista.length - prima;
}
export const MASSIMI = 40;

/** Fa diventare stili gli aspetti usati da più testi. Prima i colori, così gli stili li seguono. */
export function raccogliStili(s: Sito): number {
  const aspetto = (e: Testo | StileTesto) => JSON.stringify(DI_STILE.filter((k) => k !== "colore").map((k) => e[k]));
  const gruppi = new Map<string, Testo[]>(), lista = s.stili ?? [], prima = lista.length;
  for (const e of testi(s)) if (!e.stile) { const k = aspetto(e); gruppi.set(k, [...(gruppi.get(k) ?? []), e]); }
  const buoni = [...gruppi].filter(([k, l]) => l.length > 1 || l.some((e) => e.ruolo !== "p") || lista.some((x) => aspetto(x) === k)).sort((a, b) => b[1].length - a[1].length);
  const corpi = new Map<string, number>(); // il più usato si chiama "Testo", gli altri dicono se sono più grandi o più piccoli
  for (const [k, l] of buoni) {
    let st = lista.find((x) => aspetto(x) === k);
    if (!st) {
      if (lista.length >= MASSIMI) break;
      const volte = new Map<string, Testo[]>();
      for (const e of l) volte.set(e.colore, [...(volte.get(e.colore) ?? []), e]);
      const tipico = [...volte.values()].sort((a, b) => b.length - a.length)[0][0], ruolo = { h1: "Titolo", h2: "Sottotitolo", p: "Testo" }[tipico.ruolo], base = corpi.get(ruolo);
      if (base === undefined) corpi.set(ruolo, tipico.corpo);
      const nome = base === undefined || base === tipico.corpo ? ruolo : `${ruolo} ${tipico.corpo > base ? "grande" : "piccolo"}`;
      lista.push(st = stileDa(tipico, nuovoIdDi(lista, "s"), unico(nome, lista)));
    }
    for (const e of l) e.stile = st.id; // chi ha un altro colore lo tiene
  }
  if (lista.length) s.stili = lista;
  return lista.length - prima;
}
