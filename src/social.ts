// SPDX-License-Identifier: GPL-3.0-only
// I collegamenti ai social: da quello che la persona scrive (un nome, un numero, un indirizzo) al link giusto.
import { NOMI_RETI, RETI } from "./icone-social.js";
import type { NomeRete, Rete } from "./icone-social.js";

export interface Profilo { rete: NomeRete; indirizzo: string } // l'indirizzo è un link completo, o vuoto se manca ancora
export const FORME = ["semplice", "tondo", "quadro"] as const;

/** Di quale social è un indirizzo. */
export function reteDi(indirizzo: string): NomeRete | null {
  if (/^mailto:/i.test(indirizzo)) return "email";
  if (/^tel:/i.test(indirizzo)) return "telefono";
  let host = "";
  try { host = new URL(indirizzo).hostname.toLowerCase(); } catch { return null; }
  return NOMI_RETI.find((r) => RETI[r].host.some((h) => host === h || host.endsWith(`.${h}`))) ?? null;
}

/** Il link completo, o null se non si capisce. */
export function indirizzoSocial(rete: NomeRete, scritto: string): string | null {
  const s = scritto.trim(), base = (RETI[rete] as Rete).base;
  if (!s) return "";
  if (rete === "email") { const m = /^(?:mailto:)?([^\s"<>@:/]+@[^\s"<>@:/]+\.[^\s"<>@:/]+)$/i.exec(s); return m ? `mailto:${m[1]}` : null; }
  if (rete === "telefono") { const n = s.replace(/^tel:/i, ""); return /^\+?[\d ().-]{5,}$/.test(n) ? `tel:${n.replace(/[^\d+]/g, "")}` : null; }
  if (rete === "whatsapp" && /^\+?[\d ().-]{6,}$/.test(s)) {
    const n = s.replace(/\D/g, "").replace(/^00/, "");
    return `${base}${!/^(\+|00)/.test(s) && /^3\d{8,9}$/.test(n) ? "39" : ""}${n}`; // un cellulare italiano senza prefisso
  }
  const federato = rete === "mastodon" && /^@?([\w.-]+)@([\w-]+(?:\.[\w-]+)+)$/.exec(s);
  if (federato) return `https://${federato[2]}/@${federato[1]}`;
  // Un indirizzo: con https, o almeno con una barra o con il sito del social.
  const intero = /^https?:\/\//i.test(s) ? s.replace(/^http:/i, "https:") : `https://${s}`, conosciuto = reteDi(intero);
  if (/^https?:/i.test(s) || conosciuto || /^[^\s/@]+\.[^\s/]+\//.test(s) || (!base && /^[^\s/@]+\.[a-z]{2,}$/i.test(s))) return /^https:\/\/[^\s"<>\\@]+\.[^\s"<>\\]+$/.test(intero) ? intero : null;
  const nome = s.replace(/^@/, "");
  return base && /^[\p{L}\d._-]+$/u.test(nome) ? base + encodeURIComponent(nome) : null;
}

/** Bianco o quasi nero, a seconda di quale si legge meglio sul colore del social. */
export function sopraMarca(colore: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(colore.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? "#111111" : "#ffffff";
}
export const segno = (rete: NomeRete) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${RETI[rete].disegno}"/></svg>`;
