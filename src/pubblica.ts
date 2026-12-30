// SPDX-License-Identifier: GPL-3.0-only
// Manda il sito sul server, via SFTP, SSH, FTPS o FTP. Qui non ci sono finestre: le domande passano da `Domande`.
import { Client as Ftp, FTPError } from "basic-ftp";
import { createHash, X509Certificate } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { Readable, Writable } from "node:stream";
import type { ConnectionOptions, TLSSocket } from "node:tls";
import ssh2 from "ssh2";
import type { SFTPWrapper } from "ssh2";

export interface Destinazione {
  protocollo: "sftp" | "ssh" | "ftps" | "ftp";
  server: string;
  porta: number;
  utente: string;
  accesso: "password" | "chiave"; // la chiave vale per SFTP e SSH; la password allora è la sua frase, se c'è
  chiave: string; // il percorso del file
  cartella: string;
  indirizzo: string; // il sito visto dal browser, facoltativo
}
export interface Domande {
  /** Il server si presenta con questa impronta: è già nota, o la persona la accetta? */
  fidati(dest: Destinazione, impronta: string, perche: string): Promise<boolean>;
  sostituire(file: string[]): Promise<boolean>;
  togliere(file: string[]): Promise<boolean>;
  avanza(testo: string): void;
}
type Voce = { nome: string; cartella: boolean };
interface Filo {
  elenco(dove: string): Promise<Voce[] | null>; // null se la cartella non c'è
  leggi(file: string): Promise<Buffer>;
  scrivi(file: string, dati: Buffer): Promise<void>;
  crea(dove: string): Promise<void>;
  togli(file: string): Promise<void>;
  chiudi(): void;
}

/** Le sottocartelle del sito, e i file che non devono più essere pubblici perché sono diventati riservati. */
export interface Regole { sotto: string[]; chiusi: string[] }
/** Fanno la guardia ai file caricati dalla persona, che restano sul server anche a servizio spento. */
const GUARDIA = /^riservata-[0-9a-f]{32}\/(\.htaccess|index\.html)$/;
const ATTESA = 20000;

/** SFTP e SSH parlano con lo stesso server e lo riconoscono allo stesso modo. */
export const conSsh = (d: Pick<Destinazione, "protocollo">) => d.protocollo === "sftp" || d.protocollo === "ssh";

/** Controlla ciò che si è scritto nel modulo. */
export function leggiDestinazione(v: unknown): Destinazione {
  const d = v as Destinazione, pulito = (s: unknown) => String(s ?? "").trim();
  const server = pulito(d.server).replace(/^\w+:\/\//, "").replace(/\/.*$/, ""), utente = pulito(d.utente);
  if (!["sftp", "ssh", "ftps", "ftp"].includes(d.protocollo)) throw new Error("Scegli come collegarti.");
  if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/i.test(server)) throw new Error("Il nome del server non va bene: dovrebbe essere simile a ftp.esempio.it.");
  if (!utente) throw new Error("Manca il nome utente.");
  const porta = Number(d.porta);
  if (!Number.isInteger(porta) || porta < 1 || porta > 65535) throw new Error("La porta non va bene.");
  const cartella = pulito(d.cartella).replace(/\/+$/, "") || (pulito(d.cartella) ? "/" : "");
  let indirizzo = pulito(d.indirizzo);
  if (indirizzo && !/^https?:\/\//i.test(indirizzo)) indirizzo = `https://${indirizzo}`;
  if (indirizzo && !/^https?:\/\/[^\s"<>]+$/i.test(indirizzo)) throw new Error("L'indirizzo del sito non va bene.");
  const accesso = d.accesso === "chiave" && conSsh(d) ? "chiave" : "password", chiave = pulito(d.chiave).replace(/^~(?=[/\\])/, homedir());
  if (accesso === "chiave" && !isAbsolute(chiave)) throw new Error("Scegli il file della chiave SSH.");
  if (/[\0-\x1f]/.test(utente + cartella)) throw new Error("Ci sono caratteri non ammessi.");
  if (cartella.split("/").includes("..")) throw new Error("La cartella non può contenere \"..\".");
  return { protocollo: d.protocollo, server, porta, utente, accesso, chiave, cartella, indirizzo };
}

/** Gli errori di rete, detti in modo comprensibile. */
function spiega(e: unknown): Error {
  const { code, message = "", level } = e as { code?: string | number; message?: string; level?: string };
  if (level === "client-authentication" || code === 530) return new Error("Il server non accetta questo nome utente o questa password.");
  if (code === "ENOTFOUND" || code === "EAI_AGAIN") return new Error("Non trovo questo server: controlla il nome e la connessione.");
  if (code === "ECONNREFUSED") return new Error("Il server non risponde su questa porta: controlla porta e tipo di collegamento.");
  if (code === "ETIMEDOUT" || code === "EHOSTUNREACH" || /timed? ?out/i.test(message)) return new Error("Il server non ha risposto in tempo.");
  if (e instanceof FTPError && [500, 502, 504, 534].includes(e.code)) return new Error("Questo server non offre FTPS: prova SFTP.");
  if (/no matching|handshake/i.test(message)) return new Error(`Non riesco ad accordarmi col server sulla cifratura (${message}).`);
  return e instanceof Error ? e : new Error(message);
}

class DaVerificare extends Error {
  constructor(readonly impronta: string, readonly perche: string) { super("Collegamento interrotto: il server non è stato confermato."); }
}

function promessa<T>(f: (cb: (e: Error | null | undefined, v?: T) => void) => void): Promise<T> {
  return new Promise((si, no) => f((e, v) => (e ? no(e) : si(v as T))));
}

/** Legge la chiave e controlla che si apra, prima di collegarsi. Non esce mai da questo computer: serve solo a firmare. */
async function leggiChiave(file: string, frase: string): Promise<Buffer> {
  const dati = await readFile(file).catch(() => { throw new Error(`Non riesco a leggere la chiave ${file}.`); });
  const prova = ssh2.utils.parseKey(dati, frase || undefined), k = Array.isArray(prova) ? prova[0] : prova;
  if (k instanceof Error) {
    if (/no passphrase/i.test(k.message)) throw new Error("Questa chiave è protetta da una frase: scrivila nel campo qui sopra.");
    if (/integrity|decrypt|passphrase/i.test(k.message)) throw new Error("La frase della chiave non è giusta.");
    throw new Error("Questo file non è una chiave SSH che riesco a leggere.");
  }
  if (!k.isPrivateKey()) throw new Error("Questa è la parte pubblica della chiave (.pub): scegli l'altro file, quello senza .pub.");
  return dati;
}

async function apriSsh(d: Destinazione, password: string, nota: string | null): Promise<Filo> {
  const conChiave = d.accesso === "chiave";
  const accesso = conChiave ? { privateKey: await leggiChiave(d.chiave, password), passphrase: password || undefined } : { password, tryKeyboard: true };
  const c = new ssh2.Client();
  let impronta = "";
  await new Promise<void>((si, no) => {
    c.on("ready", () => si());
    c.on("error", (e) => no(impronta && impronta !== nota ? new DaVerificare(impronta, "")
      : conChiave && (e as { level?: string }).level === "client-authentication" ? new Error("Il server non accetta questa chiave per questo utente. Controlla il nome utente, e che la parte pubblica della chiave sia tra quelle autorizzate sul server.") : e));
    c.on("keyboard-interactive", (_n, _i, _l, richieste, rispondi) => rispondi(richieste.map(() => password)));
    c.connect({
      host: d.server, port: d.porta, username: d.utente, ...accesso, readyTimeout: ATTESA,
      // Prima si controlla chi è il server, poi si manda la password o si usa la chiave.
      hostVerifier: (chiave: Buffer) => { impronta = `SHA256:${createHash("sha256").update(chiave).digest("base64").replace(/=+$/, "")}`; return impronta === nota; },
    });
  }).catch((e) => { c.end(); throw e; });
  try { return d.protocollo === "ssh" ? filoComandi(c) : filoSftp(c, await promessa<SFTPWrapper>((cb) => c.sftp(cb as never))); } catch (e) {
    c.end();
    throw /subsystem|open failure/i.test((e as Error).message) ? new Error("Questo server non offre SFTP: in \"Collegamento\" scegli SSH.") : e;
  }
}

function filoSftp(c: ssh2.Client, s: SFTPWrapper): Filo {
  return {
    elenco: async (dove) => {
      try {
        type Dati = { isDirectory(): boolean; isSymbolicLink(): boolean };
        const voci = await promessa<{ filename: string; attrs: Dati }[]>((cb) => s.readdir(dove || ".", cb as never));
        // "www" spesso è un collegamento alla cartella vera.
        return await Promise.all(voci.map(async ({ filename, attrs }) => ({
          nome: filename,
          cartella: attrs.isSymbolicLink() ? await promessa<Dati>((cb) => s.stat(unisci(dove, filename), cb as never)).then((x) => x.isDirectory(), () => false) : attrs.isDirectory(),
        })));
      } catch (e) { if ((e as { code?: number }).code === 2) return null; throw e; }
    },
    leggi: (file) => promessa<Buffer>((cb) => s.readFile(file, cb as never)),
    scrivi: (file, dati) => promessa<void>((cb) => s.writeFile(file, dati, cb as never)),
    crea: (dove) => promessa<void>((cb) => s.mkdir(dove, cb)),
    togli: (file) => promessa<void>((cb) => s.unlink(file, cb)),
    chiudi: () => c.end(),
  };
}

/** Per i server senza SFTP: gli stessi passi, con i comandi di base che ogni server Unix ha. */
function filoComandi(c: ssh2.Client): Filo {
  const tra = (s: string) => `'${s.replace(/'/g, "'\\''")}'`, INIZIO = "--editor-visivo--\n", MANCA = 44;
  const esegui = (script: string, dati?: Buffer) => new Promise<{ codice: number | null; uscita: Buffer }>((si, no) => {
    // Un benvenuto stampato dal server finisce prima di INIZIO, e si scarta.
    c.exec(`exec /bin/sh -c ${tra(`printf '%s\\n' '${INIZIO.trim()}'\n${script}`)}`, (e, canale) => {
      if (e) { no(e); return; }
      const pezzi: Buffer[] = [], guai: Buffer[] = [];
      let codice: number | null = null;
      canale.on("data", (p: Buffer) => pezzi.push(p));
      canale.stderr.on("data", (p: Buffer) => guai.push(p));
      canale.on("exit", (n: number | null) => { codice = n; });
      canale.on("error", no);
      canale.on("close", () => {
        const tutto = Buffer.concat(pezzi), i = tutto.indexOf(INIZIO);
        if (i < 0) no(new Error("Questo server non permette comandi via SSH: in \"Collegamento\" scegli SFTP."));
        else if (codice !== 0 && codice !== MANCA) no(new Error(`Il server ha risposto: ${Buffer.concat(guai).toString("utf8").trim().slice(0, 300) || "collegamento interrotto"}`));
        else si({ codice, uscita: tutto.subarray(i + INIZIO.length) });
      });
      canale.end(dati);
    });
  });
  return {
    elenco: async (dove) => {
      const { codice, uscita } = await esegui(
        `[ -d ${tra(dove || ".")} ] || exit ${MANCA}\ncd -- ${tra(dove || ".")} || exit 1\nfor f in * .[!.]*; do\n  if [ -d "$f" ]; then printf 'd%s\\000' "$f"; elif [ -e "$f" ] || [ -L "$f" ]; then printf 'f%s\\000' "$f"; fi\ndone\nexit 0`);
      return codice === MANCA ? null : uscita.toString("utf8").split("\0").filter(Boolean).map((x) => ({ nome: x.slice(1), cartella: x[0] === "d" }));
    },
    leggi: async (file) => (await esegui(`cat < ${tra(file)}`)).uscita,
    scrivi: async (file, dati) => {
      const { uscita } = await esegui(`cat > ${tra(file)} && wc -c < ${tra(file)}`, dati);
      if (Number(uscita.toString().trim()) !== dati.length) throw new Error(`Il file ${file} non è arrivato intero: riprova.`);
    },
    crea: async (dove) => { await esegui(`mkdir -- ${tra(dove)}`); },
    togli: async (file) => { await esegui(`rm -f -- ${tra(file)}`); },
    chiudi: () => c.end(),
  };
}

const DUBBI_CERTIFICATO = /certificate|self.signed|altname|unable to (get|verify)/i;

async function apriFtp(d: Destinazione, password: string, nota: string | null): Promise<Filo> {
  let c = new Ftp(ATTESA);
  try {
    await c.connect(d.server, d.porta);
    if (d.protocollo === "ftps") {
      const opzioni: ConnectionOptions = { host: d.server, servername: d.server };
      try { await c.useTLS(opzioni); } catch (e) {
        if (!DUBBI_CERTIFICATO.test(`${(e as { code?: string }).code} ${(e as Error).message}`)) throw e;
        // Il certificato non convince: si guarda quale sia, senza mandare nessuna password.
        c.close();
        c = new Ftp(ATTESA);
        await c.connect(d.server, d.porta);
        const controlla = (x: TLSSocket) => createHash("sha256").update(new X509Certificate(x.getPeerCertificate().raw).raw).digest("hex");
        await c.useTLS({ ...opzioni, rejectUnauthorized: false });
        const impronta = controlla(c.ftp.socket as TLSSocket);
        if (impronta !== nota) throw new DaVerificare(impronta, (e as Error).message);
      }
    }
    await c.login(d.utente, password);
    await c.useDefaultSettings();
  } catch (e) { c.close(); throw e; }
  const manca = (e: unknown) => e instanceof FTPError && (e.code === 550 || e.code === 450);
  return {
    elenco: async (dove) => {
      // Alcuni server rispondono con un elenco vuoto anche se la cartella non c'è: entrarci è più sicuro.
      const prima = await c.pwd();
      try { if (dove) await c.cd(dove); return (await c.list()).map((x) => ({ nome: x.name, cartella: x.isDirectory })); }
      catch (e) { if (manca(e)) return null; throw e; } finally { if (!c.closed) await c.cd(prima); }
    },
    leggi: async (file) => {
      const pezzi: Buffer[] = [];
      await c.downloadTo(new Writable({ write(p: Buffer, _c, fatto) { pezzi.push(p); fatto(); } }), file);
      return Buffer.concat(pezzi);
    },
    scrivi: async (file, dati) => { await c.uploadFrom(Readable.from([dati]), file); },
    crea: async (dove) => { await c.send(`MKD ${dove}`); },
    togli: async (file) => { await c.remove(file); },
    chiudi: () => c.close(),
  };
}

async function apri(d: Destinazione, password: string, domande: Domande): Promise<Filo> {
  if (/[\r\n\0]/.test(password)) throw new Error("La password contiene caratteri non ammessi.");
  const prova = (nota: string | null) => (conSsh(d) ? apriSsh : apriFtp)(d, password, nota);
  domande.avanza("Mi collego…");
  try {
    return await prova(null);
  } catch (e) {
    if (!(e instanceof DaVerificare)) throw spiega(e);
    if (!(await domande.fidati(d, e.impronta, e.perche))) throw e;
    try { return await prova(e.impronta); } catch (e2) { throw spiega(e2); }
  }
}

const unisci = (cartella: string, file: string) => (!cartella ? file : cartella === "/" ? `/${file}` : `${cartella}/${file}`);
const NON_C_E = "Questa cartella non c'è sul server. Con \"Prova il collegamento\" vedi quelle che ci sono.";

/** Si collega e dice che cosa c'è nella cartella, senza cambiare nulla. */
export async function guarda(d: Destinazione, password: string, domande: Domande): Promise<{ trovata: boolean; cartelle: string[]; file: string[] }> {
  const filo = await apri(d, password, domande);
  try {
    const voci = await filo.elenco(d.cartella), dentro = voci ?? (await filo.elenco("")) ?? [];
    const nomi = (cartelle: boolean) => dentro.filter((v) => v.cartella === cartelle && !v.nome.startsWith(".")).map((v) => v.nome).sort();
    return { trovata: voci !== null, cartelle: nomi(true), file: nomi(false) };
  } catch (e) { throw spiega(e); } finally { filo.chiudi(); }
}

/** Cosa abbiamo già mandato: file -> impronta del contenuto. */
export type Mandati = Record<string, string>;

export async function pubblica(
  d: Destinazione, password: string, sito: Map<string, Buffer>, { sotto: cartelleSito, chiusi }: Regole, mandati: Mandati, copie: string,
  domande: Domande, ricorda: (m: Mandati) => Promise<void>,
): Promise<{ mandati: number; tolti: number; copie: string | null; scoperti: string[] } | null> {
  const filo = await apri(d, password, domande);
  try {
    domande.avanza("Guardo che cosa c'è sul server…");
    const presenti = new Set<string>(), cartelle = new Set<string>(), radice = await filo.elenco(d.cartella);
    if (!radice) throw new Error(NON_C_E);
    for (const v of radice) (v.cartella ? cartelle : presenti).add(v.nome);
    for (const sotto of cartelleSito)
      if (cartelle.has(sotto)) for (const v of (await filo.elenco(unisci(d.cartella, sotto))) ?? []) presenti.add(`${sotto}/${v.nome}`);

    const impronte = new Map([...sito].map(([f, b]) => [f, createHash("sha256").update(b).digest("hex")]));
    // Le pagine per ultime, e per ultima quella di ingresso: chi visita intanto non trova pezzi mancanti.
    const ordine = (f: string) => (GUARDIA.test(f) ? -1 : f === "index.html" ? 3 : f.endsWith(".html") ? 2 : /\.(css|js|xml|php)$/.test(f) ? 1 : 0);
    const daMandare = [...sito.keys()].filter((f) => !presenti.has(f) || mandati[f] !== impronte.get(f)).sort((a, b) => ordine(a) - ordine(b));

    // File che c'erano già e che non abbiamo messo noi: si chiede, e prima se ne tiene una copia.
    const altrui = daMandare.filter((f) => presenti.has(f) && !mandati[f]);
    let copiati: string | null = null;
    if (altrui.length) {
      if (!(await domande.sostituire(altrui))) return null;
      for (const f of altrui) {
        domande.avanza(`Copio sul computer ${f}`);
        await mkdir(dirname(join(copie, f)), { recursive: true });
        await writeFile(join(copie, f), await filo.leggi(unisci(d.cartella, f)));
      }
      copiati = copie;
    }

    for (const sotto of cartelleSito)
      if (!cartelle.has(sotto) && daMandare.some((f) => f.startsWith(`${sotto}/`))) await filo.crea(unisci(d.cartella, sotto));
    let n = 0;
    for (const f of daMandare) {
      domande.avanza(`${++n} di ${daMandare.length}: ${f}`);
      await filo.scrivi(unisci(d.cartella, f), sito.get(f)!);
      mandati = { ...mandati, [f]: impronte.get(f)! };
      await ricorda(mandati); // se si interrompe, la prossima volta si riparte da qui
    }

    // File messi da noi in passato che il sito non usa più.
    let tolti = 0;
    // Quelli diventati riservati si tolgono senza chiedere: finché restano, si aprono senza password.
    const via = chiusi.filter((f) => presenti.has(f) && !sito.has(f)), scoperti = via.filter((f) => !mandati[f]);
    for (const f of via.filter((x) => mandati[x])) {
      domande.avanza(`Tolgo ${f}`);
      await filo.togli(unisci(d.cartella, f));
      tolti++;
      presenti.delete(f);
      mandati = Object.fromEntries(Object.entries(mandati).filter(([x]) => x !== f));
      await ricorda(mandati);
    }
    const vecchi = Object.keys(mandati).filter((f) => !sito.has(f) && !GUARDIA.test(f)), ancora = vecchi.filter((f) => presenti.has(f));
    if (ancora.length && (await domande.togliere(ancora))) {
      for (const f of ancora) { domande.avanza(`Tolgo ${f}`); await filo.togli(unisci(d.cartella, f)); tolti++; }
      mandati = Object.fromEntries(Object.entries(mandati).filter(([f]) => sito.has(f) || GUARDIA.test(f)));
      await ricorda(mandati);
    }
    return { mandati: daMandare.length, tolti, copie: copiati, scoperti };
  } catch (e) { throw spiega(e); } finally { filo.chiudi(); }
}
