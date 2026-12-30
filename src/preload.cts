// SPDX-License-Identifier: GPL-3.0-only
// Il ponte tra la finestra (che non può toccare i file) e il programma.
import { contextBridge, ipcRenderer } from "electron";

const ponte = {
  salva: (progetto: unknown, conNome: boolean) => ipcRenderer.invoke("salva", progetto, conNome),
  apri: (recente?: string) => ipcRenderer.invoke("apri", recente),
  recenti: () => ipcRenderer.invoke("recenti"),
  modelli: () => ipcRenderer.invoke("modelli"),
  nuovo: (modello?: string) => ipcRenderer.invoke("nuovo", modello),
  anteprima: (progetto: unknown) => ipcRenderer.invoke("anteprima", progetto),
  modificato: (si: boolean) => ipcRenderer.send("modificato", si),
  chiediModifiche: (nome: string) => ipcRenderer.invoke("chiediModifiche", nome),
  chiudi: () => ipcRenderer.send("chiudi"),
  catalogo: () => ipcRenderer.invoke("catalogo"),
  anteprimaFont: (nome: string) => ipcRenderer.invoke("anteprimaFont", nome),
  scaricaFont: (nome: string) => ipcRenderer.invoke("scaricaFont", nome),
  importaFont: (dati: ArrayBuffer) => ipcRenderer.invoke("importaFont", dati),
  informazioni: () => ipcRenderer.invoke("informazioni"),
  apriLicenze: (quali: string) => ipcRenderer.invoke("apriLicenze", quali),
  impronta: (password: string) => ipcRenderer.invoke("impronta", password),
  destinazione: () => ipcRenderer.invoke("destinazione"),
  chiaviSsh: () => ipcRenderer.invoke("chiaviSsh"),
  scegliChiave: () => ipcRenderer.invoke("scegliChiave"),
  provaServer: (dati: unknown, password: string | null) => ipcRenderer.invoke("provaServer", dati, password),
  pubblica: (progetto: unknown, dati: unknown, password: string | null, ricorda: boolean) => ipcRenderer.invoke("pubblica", progetto, dati, password, ricorda),
  avanzamento: (f: (testo: string) => void) => { ipcRenderer.on("avanzamento", (_e, testo: string) => f(testo)); },
  apriSito: (indirizzo: string) => ipcRenderer.invoke("apriSito", indirizzo),
  copia: (testo: string) => ipcRenderer.invoke("copia", testo),
  mcp: (acceso?: boolean) => ipcRenderer.invoke("mcp", acceso),
  installaClaude: () => ipcRenderer.invoke("installaClaude"),
  salvaClaude: (progetto: unknown, nome?: string) => ipcRenderer.invoke("salvaClaude", progetto, nome),
  apriClaude: (dove: string) => ipcRenderer.invoke("apriClaude", dove),
  strumento: (f: (nome: string, argomenti: unknown) => Promise<unknown>) => {
    ipcRenderer.on("strumento", (_e, n: number, nome: string, argomenti: unknown) => {
      f(nome, argomenti).then((ok) => ({ ok }), (e: Error) => ({ errore: e.message })).then((r) => ipcRenderer.send("rispostaStrumento", n, r));
    });
  },
  comando: (f: (nome: string, dato?: string) => void) => { ipcRenderer.on("comando", (_e, nome: string, dato?: string) => f(nome, dato)); },
};
contextBridge.exposeInMainWorld("ponte", ponte);
