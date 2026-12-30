// SPDX-License-Identifier: GPL-3.0-only
// Tutto ciò che la finestra può chiedere al programma (vedi preload.cts).
import type { Famiglia, Progetto, Risorse } from "./modello.js";
import type { Esito } from "./strumenti.js";

export type VoceCatalogo = [nome: string, categoria: string, pesi: number[], corsivi: number[]];
export interface FontPronto { famiglia: Famiglia; dati: Risorse }

export interface DatiServer { protocollo: string; server: string; porta: number; utente: string; accesso: string; chiave: string; cartella: string; indirizzo: string }

export interface Modello { id: string; nome: string; descrizione: string; anteprima: string }

export interface Ponte {
  salva(p: Progetto, conNome: boolean): Promise<string | null>;
  apri(recente?: string): Promise<(Progetto & { nome: string }) | null>;
  recenti(): Promise<{ dove: string; nome: string; in: string }[]>;
  modelli(): Promise<Modello[]>;
  /** Stacca il progetto dalla sua cartella; con un modello, ne dà una copia da cui partire. */
  nuovo(modello?: string): Promise<Esito<Progetto | null>>;
  anteprima(p: Progetto): Promise<void>;
  modificato(si: boolean): void;
  chiediModifiche(nome: string): Promise<"salva" | "perdi" | "resta">;
  chiudi(): void;
  comando(f: (nome: string, dato?: string) => void): void;
  catalogo(): Promise<VoceCatalogo[]>;
  anteprimaFont(nome: string): Promise<Esito<string>>;
  scaricaFont(nome: string): Promise<Esito<FontPronto>>;
  importaFont(dati: ArrayBuffer): Promise<Esito<FontPronto & { vietato: boolean }>>;
  informazioni(): Promise<{ versione: string; autore: { name: string; url: string }; componenti: { nome: string; versione: string; licenza: string }[] }>;
  apriLicenze(quali: string): Promise<void>;
  impronta(password: string): Promise<Esito<{ sale: string; giri: number; impronta: string; segreto: string }>>;
  destinazione(): Promise<{ dati: DatiServer | null; conPassword: boolean }>;
  chiaviSsh(): Promise<string[]>;
  scegliChiave(): Promise<string | null>;
  provaServer(d: DatiServer, password: string | null): Promise<Esito<{ trovata: boolean; cartelle: string[]; file: string[] }>>;
  pubblica(p: Progetto, d: DatiServer, password: string | null, ricorda: boolean): Promise<Esito<{ mandati: number; tolti: number; copie: string | null; avviso: string | null } | null>>;
  avanzamento(f: (testo: string) => void): void;
  apriSito(indirizzo: string): Promise<void>;
  copia(testo: string): Promise<void>;
  mcp(acceso?: boolean): Promise<Esito<{ acceso: boolean; comando: string | null }>>;
  installaClaude(): Promise<Esito<void>>;
  salvaClaude(p: Progetto, nome?: string): Promise<Esito<string>>;
  apriClaude(dove: string): Promise<Esito<Progetto & { nome: string }>>;
  strumento(f: (nome: string, argomenti: unknown) => Promise<unknown>): void;
}
declare global { interface Window { ponte: Ponte } }
