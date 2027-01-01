// SPDX-License-Identifier: GPL-3.0-only
// Il programma: apre la finestra, fa il menu, legge e scrive i file.
import { app, BrowserWindow, clipboard, dialog, ipcMain, Menu, safeStorage, shell } from "electron";
import type { MenuItemConstructorOptions } from "electron";
import { readdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { readdir, copyFile, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { pbkdf2, randomBytes } from "node:crypto";
import { promisify } from "node:util";
import { basename, dirname, extname, isAbsolute, join } from "node:path";
import {
  conFavicon, FAVICON, dalServizio, fileProtetti, NOME_DOCUMENTO, protetta, senzaRiservata, sottocartelle, facceUsate, fileCss, generaCss, generaHtml, inTesto, leggiSito, fileProgetto, fileUsati, generaMappa, NOME_FONT, NOME_IMMAGINE, tuttiGliElementi, NOME_MEDIA, nomeFile, nomiFile, partiScript,
} from "./modello.js";
import type { Famiglia, Progetto, Risorse, Sito } from "./modello.js";
import { espandi } from "./raccolte.js";
import { generaPhp, generaScript } from "./dotazione.js";
import { CONTATORE, generaContatore } from "./contatore.js";
import { cartellaRiservata, generaServizio, HTACCESS, paginaProtetta, piatto, SERVIZIO } from "./riservata.js";
import type { Parte } from "./dotazione.js";
import { anteprimaFont, catalogo, genericoNoto, scaricaFont } from "./googlefont.js";
import { generaFavicon } from "./favicon.js";
import { leggiFont } from "./leggifont.js";
import { conSsh, guarda, leggiDestinazione, pubblica } from "./pubblica.js";
import type { Destinazione, Domande, Mandati } from "./pubblica.js";
import { accendiMcp, spegniMcp } from "./mcp.js";
import type { Contenuto } from "./mcp.js";

const FILE_PROGETTO = "progetto.json";
const TIPI: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml",
  mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg", wav: "audio/wav",
  pdf: "application/pdf", zip: "application/zip", txt: "text/plain", csv: "text/csv", epub: "application/epub+zip",
  woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", otf: "font/otf",
};

let finestra: BrowserWindow;
let cartella: string | null = null;
let modificato = false;

function leggiProgetto(dato: unknown): Progetto {
  const d = dato as Progetto;
  return { sito: leggiSito(d.sito), immagini: d.immagini, font: d.font, media: d.media ?? {}, aperta: d.aperta };
}
const inDati = (nome: string, b: Buffer) => `data:${TIPI[extname(nome).slice(1)] ?? "application/octet-stream"};base64,${b.toString("base64")}`;
const daDati = (dati: string) => Buffer.from(dati.slice(dati.indexOf(",") + 1), "base64");

/** Il risultato, o l'errore da mostrare: serve alla finestra per non ricevere messaggi in gergo. */
async function esito<T>(f: () => T | Promise<T>): Promise<{ ok: T } | { errore: string }> {
  try { return { ok: await f() }; } catch (e) { return { errore: (e as Error).message }; }
}

/** Scrive accanto e poi scambia: se qualcosa va storto a metà, il file di prima resta intero. */
async function scriviFile(dove: string, dati: string | Buffer): Promise<void> {
  await writeFile(`${dove}.tmp`, dati);
  await rename(`${dove}.tmp`, dove);
}

/** Tutti i file del sito, così come vanno sul server: percorso -> contenuto. */
function fileDelSito({ sito: disegno, immagini, font, media }: Progetto): Map<string, Buffer> {
  const sito = espandi(disegno); // una pagina per ogni voce delle raccolte
  const file = new Map<string, Buffer>(), nomi = nomiFile(sito);
  const chiusa = sito.riservata && cartellaRiservata(sito.riservata), protetti = fileProtetti(espandi(disegno, true));
  const risorsa = (sotto: string, nome: string, dati: Risorse, buono: boolean) => {
    if (!buono || !dati[nome]) throw new Error(`Manca il file ${sotto}/${nome}`);
    const dove = `${sotto}/${nome}`;
    file.set(protetti.has(dove) ? `${chiusa}/${piatto(dove)}` : dove, daDati(dati[nome]));
  };
  if (chiusa && sito.riservata!.attiva) { // prima la porta, poi quello che ci sta dietro
    file.set(`${chiusa}/.htaccess`, Buffer.from(HTACCESS));
    file.set(`${chiusa}/index.html`, Buffer.from(""));
    file.set(SERVIZIO, Buffer.from(generaServizio(sito.riservata!)));
  }
  const usati = fileUsati(sito), parti = new Set<Parte>();
  for (const f of usati.immagini) risorsa("immagini", f, immagini, NOME_IMMAGINE.test(f));
  for (const f of usati.media) risorsa("media", f, media, NOME_MEDIA.test(f) || NOME_DOCUMENTO.test(f));
  for (const p of sito.pagine) {
    for (const x of partiScript(sito, p)) parti.add(x);
    for (const f of facceUsate(sito, p)) risorsa("font", f.file, font, NOME_FONT.test(f.file));
    const nome = nomi.get(p.id)!;
    if (protetta(sito, p)) {
      file.set(`${nome}.php`, Buffer.from(paginaProtetta(nome)));
      file.set(`${chiusa}/${nome}.html`, Buffer.from(dalServizio(inTesto(generaHtml(sito, p)), protetti)));
      file.set(`${chiusa}/${fileCss(nome)}`, Buffer.from(dalServizio(inTesto(generaCss(sito, p)), protetti)));
      continue;
    }
    file.set(`${nome}.html`, Buffer.from(inTesto(generaHtml(sito, p))));
    file.set(fileCss(nome), Buffer.from(inTesto(generaCss(sito, p))));
  }
  if (conFavicon(sito)) for (const [nome, b] of generaFavicon(daDati(immagini[sito.icona!]))) file.set(nome, b);
  if (parti.size) file.set("sito.js", Buffer.from(generaScript(parti)));
  const diversi = [...new Map(tuttiGliElementi(sito).map((e) => [e.id, e])).values()]; // le pagine di una scheda hanno lo stesso modulo
  const php = generaPhp(sito, diversi), contatore = generaContatore(diversi);
  if (contatore) file.set(CONTATORE, Buffer.from(contatore));
  if (php) file.set("modulo.php", Buffer.from(php));
  const mappa = generaMappa(sito);
  if (mappa) file.set("sitemap.xml", Buffer.from(mappa));
  return file;
}
/** Per guardare: le bozze si vedono come se fossero finite. */
const senzaBozze = (s: Sito): Sito => ({ ...s, ...(s.raccolte ? { raccolte: s.raccolte.map((r) => ({ ...r, voci: r.voci.map(({ bozza: _, ...v }) => v) })) } : {}) });
/** I file generati, che si possono riscrivere e togliere senza perdere nulla. */
function generati(disegno: Sito): string[] {
  const s = espandi(disegno);
  const nomi = nomiFile(s), chiusa = s.riservata && cartellaRiservata(s.riservata);
  return [...s.pagine.flatMap((p) => { const n = nomi.get(p.id)!; return protetta(s, p) ? [`${n}.php`, `${chiusa}/${n}.html`, `${chiusa}/${fileCss(n)}`] : [`${n}.html`, fileCss(n)]; }),
    ...(s.riservata?.attiva ? [SERVIZIO, `${chiusa}/.htaccess`, `${chiusa}/index.html`] : []), "sito.js", "modulo.php", CONTATORE, "sitemap.xml", ...(conFavicon(s) ? FAVICON : [])];
}
/** I nomi che adesso devono sparire dalla parte pubblica, qualunque cosa ci fosse prima. */
const daChiudere = (disegno: Sito) => {
  const s = espandi(disegno), nomi = nomiFile(s);
  return [...fileProtetti(espandi(disegno, true)), ...s.pagine.filter((p) => protetta(s, p)).flatMap((p) => { const n = nomi.get(p.id)!; return [`${n}.html`, fileCss(n)]; }), ...(s.riservata?.attiva ? [] : [SERVIZIO])];
};

/** Scrive il sito completo e il progetto da riaprire. */
async function scrivi(dove: string, dato: unknown): Promise<void> {
  const p = leggiProgetto(dato), file = fileDelSito(p);
  // Si salvano anche i font aggiunti ma non ancora usati, per ritrovarli riaprendo.
  for (const f of p.sito.font) for (const x of f.facce) if (p.font[x.file] && NOME_FONT.test(x.file)) file.set(`font/${x.file}`, daDati(p.font[x.file]));
  // E le foto delle voci in bozza, che sul sito non ci sono ancora.
  const tutti = fileProgetto(p.sito), chiusi = fileProtetti(espandi(p.sito, true));
  for (const [sotto, nomi, dati, regola] of [["immagini", tutti.immagini, p.immagini, NOME_IMMAGINE], ["media", tutti.media, p.media, null]] as const) for (const f of nomi) {
    const dove = `${sotto}/${f}`, posto = chiusi.has(dove) ? `${cartellaRiservata(p.sito.riservata!)}/${piatto(dove)}` : dove;
    if (file.has(posto)) continue;
    if (!dati[f] || !(regola ?? (NOME_MEDIA.test(f) ? NOME_MEDIA : NOME_DOCUMENTO)).test(f)) throw new Error(`Manca il file ${dove}`);
    file.set(posto, daDati(dati[f]));
  }
  let prima: string[] = [];
  try { prima = generati(leggiSito(JSON.parse(await readFile(join(dove, FILE_PROGETTO), "utf8")))); } catch { /* cartella nuova */ }
  for (const sotto of sottocartelle(p.sito)) if ([...file.keys()].some((f) => f.startsWith(`${sotto}/`))) await mkdir(join(dove, sotto), { recursive: true });
  for (const [nome, dati] of file) await scriviFile(join(dove, nome), dati);
  await scriviFile(join(dove, FILE_PROGETTO), JSON.stringify(p.sito, null, 2) + "\n");
  // Le pagine eliminate o rinominate non restano in giro nella cartella.
  for (const f of prima) if (!file.has(f)) await rm(join(dove, f), { force: true });
  // Ciò che è diventato riservato non deve finire online se qualcuno copia la cartella a mano.
  for (const f of chiusi) await rm(join(dove, f), { force: true });
}

async function conErrore<T>(titolo: string, f: () => Promise<T>): Promise<T | null> {
  try {
    return await f();
  } catch (e) {
    await dialog.showMessageBox(finestra, { type: "error", message: titolo, detail: (e as Error).message });
    return null;
  }
}

// ---------- Progetti recenti ----------

const MASSIMO_RECENTI = 8;
const fileRecenti = () => join(app.getPath("userData"), "recenti.json");
let recenti: string[] = [];

function caricaRecenti(): void {
  try {
    const letti: unknown = JSON.parse(readFileSync(fileRecenti(), "utf8"));
    if (Array.isArray(letti)) recenti = letti.filter((r) => typeof r === "string").slice(0, MASSIMO_RECENTI);
  } catch { /* primo avvio, o elenco illeggibile: si riparte da vuoto */ }
}

function cambiaRecenti(nuovi: string[]): void {
  recenti = nuovi.slice(0, MASSIMO_RECENTI);
  try { writeFileSync(fileRecenti(), JSON.stringify(recenti)); } catch { /* l'elenco è solo una comodità */ }
  Menu.setApplicationMenu(menu());
}
const ricorda = (dove: string) => cambiaRecenti([dove, ...recenti.filter((r) => r !== dove)]);
const dimentica = (dove: string) => cambiaRecenti(recenti.filter((r) => r !== dove));

ipcMain.handle("recenti", () => recenti.map((dove) => ({ dove, nome: basename(dove), in: dirname(dove) })));

// ---------- Salva e apri ----------

/** Chiede nome e posto del progetto. Restituisce la cartella, o null se si rinuncia. */
async function chiediDove(dato: unknown): Promise<string | null> {
  const scelta = await dialog.showSaveDialog(finestra, {
    title: "Salva il progetto", buttonLabel: "Salva", nameFieldLabel: "Nome del progetto:",
    message: "Il progetto è una cartella con dentro il sito completo",
    defaultPath: cartella ? `${cartella} copia` : join(app.getPath("documents"), "Il mio sito"),
  });
  if (scelta.canceled || !scelta.filePath) return null;
  const dove = scelta.filePath;
  const presenti = [...generati(leggiProgetto(dato).sito), FILE_PROGETTO].filter((f) => existsSync(join(dove, f)));
  if (dove !== cartella && presenti.length) {
    const r = await dialog.showMessageBox(finestra, {
      type: "warning", buttons: ["Annulla", "Sostituisci"], defaultId: 0, cancelId: 0,
      message: `In "${basename(dove)}" ci sono già dei file`, detail: `Verranno sostituiti: ${presenti.join(", ")}.`,
    });
    if (r.response !== 1) return null;
  }
  return dove;
}

ipcMain.handle("salva", (_e, dato: unknown, conNome: boolean) =>
  conErrore("Non sono riuscito a salvare", async () => {
    const dove = cartella && !conNome ? cartella : await chiediDove(dato);
    if (!dove) return null;
    return salvaIn(dove, dato);
  }));

async function salvaIn(dove: string, dato: unknown): Promise<string> {
  await mkdir(dove, { recursive: true });
  await scrivi(dove, dato);
  cartella = dove;
  ricorda(dove);
  return basename(dove);
}

/** Il salvataggio chiesto da Claude: niente finestre, e mai sopra una cartella che c'è già. */
ipcMain.handle("salvaClaude", (_e, dato: unknown, nome?: string) => esito(() => {
  if (!nome) {
    if (!cartella) throw new Error("Il progetto non ha ancora un nome: passa `nome`, oppure chiedi alla persona di salvarlo.");
    return salvaIn(cartella, dato);
  }
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _-]{0,59}$/u.test(nome)) throw new Error("Nome non valido: usa lettere, numeri, spazi e trattini.");
  const dove = join(app.getPath("documents"), nome);
  if (existsSync(dove)) throw new Error(`In Documenti c'è già "${nome}": scegli un altro nome.`);
  return salvaIn(dove, dato);
}));

/** Apre un progetto recente, oppure chiede quale. */
ipcMain.handle("apri", (_e, recente?: string) =>
  conErrore("Non sono riuscito ad aprire il progetto", async () => {
    let dove = recente;
    if (dove === undefined) {
      const scelta = await dialog.showOpenDialog(finestra, {
        title: "Apri un progetto", message: "Scegli la cartella del progetto", buttonLabel: "Apri",
        defaultPath: recenti[0] && dirname(recenti[0]), properties: ["openDirectory"],
      });
      if (scelta.canceled || !scelta.filePaths[0]) return null;
      dove = scelta.filePaths[0];
    }
    return caricaProgetto(dove, recente !== undefined);
  }));
ipcMain.handle("apriClaude", (_e, dove: string) => esito(() => caricaProgetto(dove, true)));

async function caricaProgetto(dove: string, soloRecenti: boolean): Promise<Progetto & { nome: string }> {
  if (soloRecenti && !recenti.includes(dove)) throw new Error("Il progetto non è tra i recenti.");
  if (!existsSync(join(dove, FILE_PROGETTO))) {
    dimentica(dove);
    throw new Error(existsSync(dove)
      ? `Nella cartella "${basename(dove)}" manca ${FILE_PROGETTO}: non è un progetto di questo programma.`
      : `La cartella "${dove}" non c'è più: forse è stata spostata o rinominata.`);
  }
  const p = await leggiCartella(dove);
  cartella = dove;
  ricorda(dove);
  return { ...p, nome: basename(dove) };
}

async function leggiCartella(dove: string): Promise<Progetto> {
  const sito = leggiSito(JSON.parse(await readFile(join(dove, FILE_PROGETTO), "utf8")));
  const immagini: Risorse = {}, font: Risorse = {}, media: Risorse = {}, usati = fileProgetto(sito);
  const chiusa = sito.riservata && cartellaRiservata(sito.riservata), protetti = fileProtetti(espandi(sito, true));
  const risorsa = (f: string) => readFile(protetti.has(f) ? join(dove, chiusa!, piatto(f)) : join(dove, f));
  for (const f of usati.immagini) immagini[f] = inDati(f, await risorsa(`immagini/${f}`));
  for (const f of usati.media) media[f] = inDati(f, await risorsa(`media/${f}`));
  for (const { file } of sito.font.flatMap((f) => f.facce)) font[file] ??= inDati(file, await readFile(join(dove, "font", file)));
  return { sito, immagini, font, media };
}

// ---------- Modelli: progetti già fatti, dentro al programma. Si aprono come copie senza nome. ----------

const MODELLI = join(import.meta.dirname, "modelli");
const nomiModelli = () => readdirSync(MODELLI).filter((f) => existsSync(join(MODELLI, f, FILE_PROGETTO))).sort();
ipcMain.handle("modelli", () => Promise.all(nomiModelli().map(async (id) => {
  const { nome, descrizione } = JSON.parse(await readFile(join(MODELLI, id, "modello.json"), "utf8")) as { nome: string; descrizione: string };
  return { id, nome, descrizione, anteprima: inDati("anteprima.jpg", await readFile(join(MODELLI, id, "anteprima.jpg"))) };
})));
ipcMain.handle("nuovo", (_e, modello?: string) => esito(async () => {
  if (modello && !nomiModelli().includes(modello)) throw new Error(`Modello sconosciuto. Ci sono: ${nomiModelli().join(", ")}.`);
  const p = modello ? await leggiCartella(join(MODELLI, modello)) : null;
  cartella = null;
  return p;
}));

ipcMain.handle("anteprima", (_e, dato: unknown) =>
  conErrore("Non sono riuscito ad aprire l'anteprima", async () => {
    const dove = await mkdtemp(join(tmpdir(), "anteprima-"));
    const { aperta } = dato as Progetto, sito = senzaBozze(senzaRiservata((dato as Progetto).sito));
    await scrivi(dove, { ...(dato as Progetto), sito });
    const errore = await shell.openPath(join(dove, `${nomiFile(sito).get(aperta ?? "") ?? "index"}.html`));
    if (errore) throw new Error(errore);
  }));

// ---------- Font ----------

function importaFont(b: Buffer): { famiglia: Famiglia; dati: Risorse; vietato: boolean } {
  const f = leggiFont(b);
  const file = `${nomeFile(f.nome, "font")}-${f.pesoMin === f.pesoMax ? f.pesoMin : "variabile"}${f.corsivo ? "-corsivo" : ""}.${f.estensione}`;
  return {
    famiglia: { nome: f.nome, generico: genericoNoto(f.nome) ?? f.generico, facce: [{ file, pesoMin: f.pesoMin, pesoMax: f.pesoMax, corsivo: f.corsivo }] },
    dati: { [file]: inDati(file, b) }, vietato: f.vietato,
  };
}
ipcMain.handle("catalogo", () => catalogo);
ipcMain.handle("anteprimaFont", (_e, nome: string) => esito(() => anteprimaFont(nome)));
ipcMain.handle("scaricaFont", (_e, nome: string) => esito(() => scaricaFont(nome)));
ipcMain.handle("importaFont", (_e, dati: ArrayBuffer) => esito(() => importaFont(Buffer.from(dati))));

// ---------- Informazioni ----------

// L'autore si scrive in package.json, alla voce "author".
ipcMain.handle("informazioni", async () => ({
  versione: app.getVersion(),
  autore: (JSON.parse(await readFile(join(import.meta.dirname, "../package.json"), "utf8")) as { author: { name: string; url: string } }).author,
  componenti: [
    { nome: "Electron", versione: process.versions.electron, licenza: "MIT" }, { nome: "Chromium", versione: process.versions.chrome, licenza: "BSD e altre" }, { nome: "Node.js", versione: process.versions.node, licenza: "MIT" },
    ...(JSON.parse(await readFile(join(import.meta.dirname, "componenti.json"), "utf8")) as { nome: string; versione: string; licenza: string }[]),
  ],
}));
const LICENZE: Record<string, string> = { visiweb: "licenza-visiweb.txt", font: "licenze-font.txt", componenti: "licenze.txt", electron: "licenza-electron.txt", chromium: "licenze-chromium.html" };
ipcMain.handle("apriLicenze", async (_e, quali: string) => { if (Object.hasOwn(LICENZE, quali)) await shell.openPath(join(import.meta.dirname, LICENZE[quali])); });

// ---------- Area riservata ----------

/** Della password resta solo l'impronta: con questi giri provarne tante costa moltissimo. */
ipcMain.handle("impronta", (_e, password: string) => esito(async () => {
  if (typeof password !== "string" || [...password].length < 10 || password.length > 200) throw new Error("La password deve avere almeno 10 caratteri.");
  const sale = randomBytes(16), giri = 210_000;
  return { sale: sale.toString("hex"), giri, impronta: (await promisify(pbkdf2)(password, sale, giri, 64, "sha512")).toString("hex"), segreto: randomBytes(16).toString("hex") };
}));

// ---------- Pubblicazione ----------

/** Per ogni progetto: dove si pubblica, la password cifrata dal sistema se si vuole, e cosa si è già mandato. */
interface Pubblicazione { destinazione: Destinazione; password?: string; mandati: Record<string, Mandati> }
interface Archivio { progetti: Record<string, Pubblicazione>; server: Record<string, string> }
const fileArchivio = () => join(app.getPath("userData"), "pubblicazione.json");

async function leggiArchivio(): Promise<Archivio> {
  let testo: string;
  try { testo = await readFile(fileArchivio(), "utf8"); } catch { return { progetti: {}, server: {} }; }
  try { return JSON.parse(testo) as Archivio; } catch { return { progetti: {}, server: {} }; }
}
async function cambiaArchivio(f: (a: Archivio) => void): Promise<void> {
  const a = await leggiArchivio();
  f(a);
  await writeFile(`${fileArchivio()}.tmp`, JSON.stringify(a, null, 1), { mode: 0o600 });
  await rename(`${fileArchivio()}.tmp`, fileArchivio());
}

/** Su qualche Linux non c'è un portachiavi: lì la password non si conserva. */
const cassaforte = () => safeStorage.isEncryptionAvailable() && (process.platform !== "linux" || safeStorage.getSelectedStorageBackend() !== "basic_text");

const domande: Domande = {
  avanza: (testo) => finestra.webContents.send("avanzamento", testo),
  fidati: async (d, impronta, perche) => {
    const chi = `${conSsh(d) ? "sftp" : d.protocollo}://${d.server}:${d.porta}`, nota = (await leggiArchivio()).server[chi];
    if (nota === impronta) return true;
    const r = await dialog.showMessageBox(finestra, {
      type: "warning", buttons: ["Annulla", "Mi fido"], defaultId: 0, cancelId: 0,
      message: nota ? `L'identità di ${d.server} è cambiata` : perche ? `Il certificato di ${d.server} non è verificabile` : `È la prima volta che ti colleghi a ${d.server}`,
      detail: `${nota ? "Può succedere se l'hosting ha cambiato macchina, ma anche se qualcuno si è messo in mezzo. Se non sei sicuro, chiedi all'hosting prima di continuare."
        : perche ? `Motivo: ${perche.split(";")[0]}\nCon gli hosting condivisi capita spesso, perché il certificato ha il nome del loro server. Controlla di aver scritto il nome che ti ha dato l'hosting.`
        : "Se il tuo hosting pubblica l'impronta del server, controlla che sia questa."}\n\nImpronta: ${impronta}\n\n${d.accesso === "chiave" ? "La chiave non è ancora stata usata" : "La password non è ancora stata mandata"}.`,
    });
    if (r.response !== 1) return false;
    await cambiaArchivio((a) => { a.server[chi] = impronta; });
    return true;
  },
  sostituire: async (file) => (await dialog.showMessageBox(finestra, {
    type: "warning", buttons: ["Annulla", "Copia e sostituisci"], defaultId: 0, cancelId: 0,
    message: "Sul server ci sono già file con questi nomi, non messi da questo progetto",
    detail: `${elenca(file)}\n\nSe continui li sostituisco. Prima ne salvo una copia sul tuo computer.`,
  })).response === 1,
  togliere: async (file) => (await dialog.showMessageBox(finestra, {
    type: "question", buttons: ["Lasciali", "Toglili dal server"], defaultId: 0, cancelId: 0,
    message: "Il sito non usa più alcuni file pubblicati in passato", detail: elenca(file),
  })).response === 1,
};
const elenca = (file: string[]) => file.slice(0, 12).join("\n") + (file.length > 12 ? `\ne altri ${file.length - 12}` : "");

async function passwordPer(d: Destinazione, scritta: string | null): Promise<string> {
  if (scritta) return scritta;
  const p = cartella ? (await leggiArchivio()).progetti[cartella] : undefined;
  // Quella ricordata vale solo per lo stesso server e lo stesso utente.
  const stessa = p && p.destinazione.server === d.server && p.destinazione.utente === d.utente
    && (p.destinazione.accesso ?? "password") === d.accesso && (d.accesso === "password" || p.destinazione.chiave === d.chiave);
  if (!p?.password || !stessa) {
    if (d.accesso === "chiave") return ""; // non tutte le chiavi hanno una frase
    throw new Error("Manca la password.");
  }
  try { return safeStorage.decryptString(Buffer.from(p.password, "base64")); } catch { throw new Error("Non riesco a leggere la password ricordata: scrivila di nuovo."); }
}

ipcMain.handle("destinazione", async () => {
  const p = cartella ? (await leggiArchivio()).progetti[cartella] : undefined;
  return { dati: p?.destinazione ?? null, conPassword: p?.password !== undefined };
});
/** Le chiavi SSH già presenti dove le mettono tutti i programmi, le più moderne per prime. */
ipcMain.handle("chiaviSsh", async () => {
  const dove = join(app.getPath("home"), ".ssh"), trovate: string[] = [];
  for (const n of (await readdir(dove).catch(() => [])).filter((x) => !/\.pub$|^(known_hosts|authorized_keys|config)/.test(x))) {
    const testa = await readFile(join(dove, n), "utf8").then((t) => t.slice(0, 80), () => "");
    if (/^-----BEGIN [A-Z ]*PRIVATE KEY-----|^PuTTY-User-Key-File/.test(testa)) trovate.push(join(dove, n));
  }
  return trovate.sort((a, b) => Number(b.includes("ed25519")) - Number(a.includes("ed25519")) || a.localeCompare(b));
});
ipcMain.handle("scegliChiave", async () => {
  const casa = join(app.getPath("home"), ".ssh");
  const r = await dialog.showOpenDialog(finestra, {
    title: "Scegli la chiave SSH", buttonLabel: "Usa questa chiave", properties: ["openFile", "showHiddenFiles"],
    ...(await stat(casa).then(() => ({ defaultPath: casa }), () => ({}))),
  });
  return r.canceled ? null : r.filePaths[0] ?? null;
});
ipcMain.handle("provaServer", (_e, dati: unknown, password: string | null) => esito(async () => {
  const d = leggiDestinazione(dati);
  return guarda(d, await passwordPer(d, password), domande);
}));
ipcMain.handle("pubblica", (_e, dato: unknown, dati: unknown, scritta: string | null, ricorda: boolean) => esito(async () => {
  if (!cartella) throw new Error("Prima salva il progetto.");
  const mia = cartella, d = leggiDestinazione(dati), password = await passwordPer(d, scritta);
  // Protocolli diversi possono portare a cartelle diverse dello stesso server: si tengono separati.
  const dove = `${d.protocollo}|${d.server}|${d.porta}|${d.utente}|${d.cartella}`, mandati = (await leggiArchivio()).progetti[mia]?.mandati ?? {};
  const conserva = ricorda && password !== "" && cassaforte();
  const quando = new Date().toISOString().slice(0, 16).replace("T", " ").replace(":", ".");
  const annota = (m?: Mandati) => cambiaArchivio((a) => {
    a.progetti[mia] = {
      destinazione: d, mandati: { ...a.progetti[mia]?.mandati, ...(m ? { [dove]: m } : {}) },
      ...(conserva ? { password: safeStorage.encryptString(password).toString("base64") } : {}),
    };
  });
  const progetto = leggiProgetto(dato);
  const r = await pubblica(d, password, fileDelSito(progetto), { sotto: sottocartelle(progetto.sito), chiusi: daChiudere(progetto.sito) }, mandati[dove] ?? {},
    join(app.getPath("documents"), "VisiWeb - copie", `${d.server} ${quando}`), domande, annota);
  if (r) await annota();
  return r && { mandati: r.mandati, tolti: r.tolti, copie: r.copie, avviso: [
    r.scoperti.length ? `Attenzione: sul server ci sono ancora ${r.scoperti.join(", ")}, che non ho messo io. Chi ne conosce l'indirizzo li apre senza password: se non ti servono, cancellali dal pannello dell'hosting.` : "",
    ricorda && password && !conserva ? "Questo computer non ha un portachiavi: la password non è stata ricordata." : "",
  ].filter(Boolean).join(" ") || null };
}));
ipcMain.handle("apriSito", (_e, indirizzo: string) => {
  const url = /^https?:\/\//i.test(indirizzo) ? indirizzo : `https://${indirizzo}`;
  if (URL.canParse(url)) return shell.openExternal(url);
});

// ---------- Claude (MCP) ----------

const fileImpostazioni = () => join(app.getPath("userData"), "impostazioni.json");
let mcpAcceso = false;

async function accendi(si: boolean): Promise<void> {
  if (si) await accendiMcp(strumento); else await spegniMcp();
  mcpAcceso = si;
}
ipcMain.handle("mcp", (_e, si?: boolean) => esito(async () => {
  if (si !== undefined && si !== mcpAcceso) {
    await accendi(si);
    await writeFile(fileImpostazioni(), JSON.stringify({ mcp: si }));
  }
  const ponte = join(import.meta.dirname, "ponte-mcp.cjs");
  const comando = process.platform === "win32"
    ? `claude mcp add editor-visivo -e ELECTRON_RUN_AS_NODE=1 -- "${process.execPath}" "${ponte}"`
    : `claude mcp add editor-visivo -e ELECTRON_RUN_AS_NODE=1 -- '${process.execPath}' '${ponte}'`;
  // macOS avvia da un posto provvisorio le app non ancora spostate: quel percorso domani non c'è più.
  return { acceso: mcpAcceso, comando: process.execPath.includes("/AppTranslocation/") ? null : comando };
}));
ipcMain.handle("copia", (_e, testo: string) => clipboard.writeText(testo));
ipcMain.handle("installaClaude", () => esito(async () => {
  const file = join(app.getPath("userData"), "VisiWeb.mcpb");
  await copyFile(join(import.meta.dirname, "editor-visivo.mcpb"), file);
  if (await shell.openPath(file)) {
    shell.showItemInFolder(file);
    throw new Error("Non trovo l'app Claude. Ti ho mostrato il file: trascinalo nella finestra di Claude.");
  }
}));

/** Chiede alla finestra di fare qualcosa per Claude e aspetta la risposta. */
let numero = 0;
const attese = new Map<number, (r: { ok: unknown } | { errore: string }) => void>();
ipcMain.on("rispostaStrumento", (_e, n: number, r: { ok: unknown } | { errore: string }) => { attese.get(n)?.(r); attese.delete(n); });
function allaFinestra(nome: string, argomenti: unknown): Promise<unknown> {
  const n = ++numero;
  return new Promise((si, no) => {
    const orologio = setTimeout(() => { attese.delete(n); no(new Error("L'editor non risponde.")); }, 30000);
    attese.set(n, (r) => { clearTimeout(orologio); if ("errore" in r) no(new Error(r.errore)); else si(r.ok); });
    finestra.webContents.send("strumento", n, nome, argomenti);
  });
}

async function leggiDaDisco(percorso: unknown, tipi: string[]): Promise<Buffer> {
  if (typeof percorso !== "string" || !isAbsolute(percorso)) throw new Error("Serve un percorso completo.");
  if (!tipi.includes(extname(percorso).slice(1).toLowerCase())) throw new Error(`Tipo di file non previsto. Vanno bene: ${tipi.join(", ")}.`);
  const s = await stat(percorso).catch(() => { throw new Error(`Non trovo il file ${percorso}`); });
  if (!s.isFile() || s.size > 60_000_000) throw new Error("Il file non è leggibile o supera 60 MB.");
  return readFile(percorso);
}

const paginaAperta = ({ sito, aperta }: Progetto) => sito.pagine.find((p) => p.id === aperta) ?? sito.pagine[0];

/** Fotografa la pagina come la vedrà chi visita il sito. */
async function schermata(progetto: Progetto, daY: number, altezza: number): Promise<Contenuto> {
  const dove = await mkdtemp(join(tmpdir(), "schermata-"));
  const sito = senzaBozze(senzaRiservata(progetto.sito)), pagina = paginaAperta(progetto), larghezza = pagina.larghezza;
  const foto = new BrowserWindow({
    show: false, frame: false, width: larghezza, height: altezza, useContentSize: true, enableLargerThanScreen: true,
    webPreferences: { offscreen: true, sandbox: true },
  });
  // Il codice libero del sito qui gira davvero: non deve aprire finestre o andarsene altrove.
  foto.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  foto.webContents.on("will-navigate", (e) => e.preventDefault());
  foto.webContents.setAudioMuted(true);
  try {
    await scrivi(dove, { ...progetto, sito });
    await foto.loadFile(join(dove, `${nomiFile(sito).get(pagina.id)}.html`));
    await foto.webContents.insertCSS(`html { overflow: hidden } body { margin-top: ${-daY}px !important } * { animation: none !important; }`);
    await foto.webContents.executeJavaScript(
      "Promise.race([new Promise((si) => setTimeout(si, 4000)), Promise.all([document.fonts.ready, ...[...document.images].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })])]).then(() => new Promise((si) => requestAnimationFrame(() => requestAnimationFrame(() => si()))))");
    let img = await foto.webContents.capturePage();
    if (img.getSize().width > 1400) img = img.resize({ width: 1400 });
    return { type: "image", mimeType: "image/png", data: img.toPNG().toString("base64") };
  } finally {
    foto.destroy();
    await rm(dove, { recursive: true, force: true });
  }
}

const MEDIA = ["mp4", "webm", "mov", "mp3", "m4a", "ogg", "wav"];
const DOCUMENTI = ["pdf", "zip", "txt", "csv", "epub", "rtf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "odt", "ods", "odp"];
const IMMAGINI = ["png", "jpg", "jpeg", "gif", "webp", "svg"];

/** Gli strumenti che toccano file o rete si preparano qui; il resto lo fa la finestra. */
async function strumento(nome: string, a: Record<string, unknown>): Promise<Contenuto[]> {
  const testo = (v: unknown): Contenuto[] => [{ type: "text", text: typeof v === "string" ? v : JSON.stringify(v, null, 1) }];
  switch (nome) {
    case "cerca_font": {
      const lettera = { "sans-serif": "s", serif: "r", titoli: "d", "a mano": "h", monospace: "m" }[String(a.categoria)];
      const cerca = String(a.testo ?? "").toLowerCase();
      const trovati = catalogo.filter((v) => v[0].toLowerCase().includes(cerca) && (!lettera || v[1] === lettera));
      return testo({ trovati: trovati.length, primi: trovati.slice(0, 60).map(([n, , pesi, corsivi]) => ({ nome: n, pesi, corsivo: corsivi.length > 0 })) });
    }
    case "aggiungi_font": {
      const f = a.percorso === undefined
        ? await scaricaFont(String(a.nome ?? ""))
        : importaFont(await leggiDaDisco(a.percorso, ["woff2", "woff", "ttf", "otf"]));
      return testo(await allaFinestra(nome, f));
    }
    case "carica_file":
    case "aggiungi_immagine": {
      const { percorso, dati_base64, nome: titolo, ...resto } = a;
      const conDati = typeof dati_base64 === "string";
      const file = String(conDati ? titolo ?? "" : percorso ?? ""), tipo = extname(file).slice(1).toLowerCase().replace("jpeg", "jpg");
      const ammessi = nome === "carica_file" ? [...IMMAGINI, ...MEDIA, ...DOCUMENTI] : IMMAGINI;
      if (!ammessi.includes(tipo)) throw new Error(`Tipo di file non previsto. Serve ${ammessi.join(", ")}: passa \`percorso\`, oppure \`dati_base64\` con \`nome\`.`);
      const b = conDati ? Buffer.from(dati_base64, "base64") : await leggiDaDisco(percorso, ammessi);
      return testo(await allaFinestra(nome, { ...resto, titolo: basename(file, extname(file)), ...(nome === "carica_file" ? { estensione: tipo } : {}), dati: inDati(`x.${tipo}`, b) }));
    }
    case "schermata": {
      const progetto = leggiProgetto(await allaFinestra("progetto", {}));
      const daY = Math.max(0, Math.min(Number(a.da_y) || 0, paginaAperta(progetto).altezza - 1));
      return [await schermata(progetto, daY, Math.max(1, Math.min(Number(a.altezza) || 1600, 2400, paginaAperta(progetto).altezza - daY)))];
    }
    default:
      return testo(await allaFinestra(nome, a));
  }
}

ipcMain.on("modificato", (_e, si: boolean) => {
  modificato = si;
  finestra.setDocumentEdited(si);
});

/** Prima di lasciare un progetto modificato: salvare, perdere o restare? */
ipcMain.handle("chiediModifiche", async (_e, nome: string) => {
  const r = await dialog.showMessageBox(finestra, {
    type: "warning", buttons: ["Salva", "Annulla", "Non salvare"], defaultId: 0, cancelId: 1,
    message: `Vuoi salvare le modifiche a "${nome}"?`, detail: "Se non salvi, andranno perse.",
  });
  return (["salva", "resta", "perdi"] as const)[r.response];
});
ipcMain.on("chiudi", () => finestra.destroy());

function menu(): Menu {
  const voce = (label: string, comando: string, accelerator?: string): MenuItemConstructorOptions =>
    ({ label, accelerator, click: () => finestra.webContents.send("comando", comando) });
  // Come un clic sul pulsante della finestra: così valgono anche i pulsanti che fanno scegliere un file.
  const clic = (label: string, id: string, accelerator?: string): MenuItemConstructorOptions => ({
    label, accelerator, click: () => void finestra.webContents.executeJavaScript(`document.querySelector("dialog[open]") || document.getElementById("${id}").click()`, true),
  });
  const separa: MenuItemConstructorOptions = { type: "separator" };
  const mac = process.platform === "darwin";
  return Menu.buildFromTemplate([
    ...(mac ? [{
      label: "VisiWeb",
      submenu: [
        clic("Informazioni su VisiWeb", "apri-informazioni"), separa, { role: "services", label: "Servizi" }, separa,
        { role: "hide", label: "Nascondi VisiWeb" }, { role: "hideOthers", label: "Nascondi altre" }, { role: "unhide", label: "Mostra tutte" }, separa,
        { role: "quit", label: "Esci da VisiWeb" },
      ],
    } as MenuItemConstructorOptions] : []),
    {
      label: "File",
      submenu: [
        voce("Nuovo", "nuovo", "CmdOrCtrl+N"), voce("Apri…", "apri", "CmdOrCtrl+O"),
        {
          label: "Apri recenti", enabled: recenti.length > 0,
          submenu: [
            ...recenti.map((dove): MenuItemConstructorOptions =>
              ({ label: basename(dove).replace(/&/g, "&&"), sublabel: dirname(dove), click: () => finestra.webContents.send("comando", "apri", dove) })),
            separa, { label: "Svuota elenco", click: () => { cambiaRecenti([]); finestra.webContents.send("comando", "aggiornaRecenti"); } },
          ],
        },
        separa,
        voce("Salva", "salva", "CmdOrCtrl+S"), voce("Salva con nome…", "salvaCome", "CmdOrCtrl+Shift+S"), separa,
        voce("Anteprima nel browser", "anteprima", "CmdOrCtrl+P"),
        separa, clic("Informazioni…", "apri-informazioni"), separa, mac ? voce("Esci", "chiudi") : { role: "quit", label: "Esci" },
      ],
    },
    {
      label: "Modifica",
      submenu: [
        voce("Annulla", "annulla", "CmdOrCtrl+Z"), voce("Ripeti", "ripeti", "CmdOrCtrl+Shift+Z"), separa,
        { role: "cut", label: "Taglia" }, { role: "copy", label: "Copia" }, { role: "paste", label: "Incolla" },
        voce("Seleziona tutto", "tutto", "CmdOrCtrl+A"), separa, voce("Duplica", "duplica", "CmdOrCtrl+D"), voce("Elimina", "elimina"),
        voce("Raggruppa", "raggruppa", "CmdOrCtrl+G"), voce("Separa il gruppo", "separa", "CmdOrCtrl+Shift+G"), separa,
        voce("Copia l'aspetto", "copiaAspetto", "CmdOrCtrl+Alt+C"), voce("Incolla l'aspetto", "incollaAspetto", "CmdOrCtrl+Alt+V"),
      ],
    },
    {
      label: "Inserisci",
      submenu: [
        clic("Testo", "piu-testo"), clic("Immagine…", "piu-immagine"), clic("Riquadro", "piu-riquadro"), clic("Pulsante", "piu-pulsante"), separa,
        clic("Fascia a tutta larghezza", "piu-fascia"), clic("Tabella", "piu-tabella"), clic("Elenco a righe", "piu-elenco"), clic("Elenco degli articoli", "piu-blog"), clic("Elenco del catalogo", "piu-catalogo"), separa,
        clic("Galleria…", "piu-galleria"), clic("Prima e dopo…", "piu-confronto"), clic("Video o audio…", "piu-media"), clic("Collegamenti ai social…", "piu-social"), clic("Modulo di contatto", "piu-modulo"), clic("Contatore di visite", "piu-contatore"), clic("File da scaricare…", "piu-file"), clic("Codice HTML", "piu-codice"), separa, clic("Area riservata", "piu-riservata"),
      ],
    },
    {
      label: "Pagine",
      submenu: [
        voce("Nuova pagina", "nuovaPagina"), voce("Duplica questa pagina", "duplicaPagina"), voce("Nuova finestra a comparsa", "nuovaFinestra"), separa,
        voce("Pulsante Home in ogni pagina", "mettiHome"), voce("Menù di tutte le pagine", "mettiMenu"), voce("Link dall'elemento scelto…", "collega"),
      ],
    },
    {
      label: "Sito",
      submenu: [
        clic("Blog…", "apri-blog"), clic("Catalogo…", "apri-catalogo"), separa, clic("Colori e stili…", "apri-stili"), clic("Sfondo…", "apri-sfondo"), clic("Caratteri…", "apri-caratteri"), clic("Favicon…", "apri-favicon"), clic("Impostazioni del sito…", "apri-sito"), clic("Area riservata…", "apri-riservata"), clic("Controllo…", "apri-controllo"), clic("Usa con Claude…", "apri-claude"), separa,
        clic("Invia al server…", "apri-pubblica", "CmdOrCtrl+Shift+U"),
      ],
    },
    {
      label: "Vista",
      submenu: [
        voce("Interfaccia bianca o nera", "nero"), separa, voce("Miniature delle pagine", "miniature"), voce("Righelli", "righelli", "CmdOrCtrl+R"), voce("Griglia", "griglia", "CmdOrCtrl+'"), voce("Colonne", "colonne"), voce("Guide", "guide"), voce("Misure di griglia e colonne…", "misureGriglia"), separa,
        voce("Ingrandisci", "zoomPiu", "CmdOrCtrl+Plus"), voce("Riduci", "zoomMeno", "CmdOrCtrl+-"), voce("Grandezza reale", "zoomReale", "CmdOrCtrl+0"), voce("Adatta alla finestra", "zoomAdatta", "CmdOrCtrl+9"), separa,
        { role: "togglefullscreen", label: "Schermo intero" }, { role: "toggleDevTools", label: "Strumenti sviluppatore" }],
    },
  ]);
}

// Una copia sola: due finestre scriverebbero gli stessi file di impostazioni.
if (!app.requestSingleInstanceLock()) app.quit();
app.on("second-instance", () => { if (finestra.isMinimized()) finestra.restore(); finestra.focus(); });

app.whenReady().then(async () => {
  finestra = new BrowserWindow({
    width: 1520, height: 940, minWidth: 1100, minHeight: 560, ...(process.platform === "linux" ? { icon: join(import.meta.dirname, "icona.png") } : {}),
    webPreferences: { preload: join(import.meta.dirname, "preload.cjs"), sandbox: true, contextIsolation: true },
  });
  // Su Windows e Linux i menù sono già nella finestra: quelli di sistema restano solo per le scorciatoie.
  if (process.platform !== "darwin") finestra.setMenuBarVisibility(false);
  // La finestra mostra solo l'editor: niente navigazione e niente finestre nuove.
  finestra.webContents.on("will-navigate", (e) => e.preventDefault());
  finestra.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  let bloccata = false;
  finestra.webContents.on("render-process-gone", () => { bloccata = true; });
  finestra.on("close", (e) => {
    if (!modificato || bloccata) return;
    e.preventDefault();
    finestra.webContents.send("comando", "chiudi"); // chiede lei se salvare, poi risponde "chiudi"
  });
  caricaRecenti();
  Menu.setApplicationMenu(menu());
  await finestra.loadFile(join(import.meta.dirname, "index.html"));
  try {
    if ((JSON.parse(readFileSync(fileImpostazioni(), "utf8")) as { mcp?: unknown }).mcp === true) await accendi(true);
  } catch { /* mai acceso, o presa occupata: resta spento */ }
});
app.on("window-all-closed", () => { void spegniMcp(); app.quit(); });
