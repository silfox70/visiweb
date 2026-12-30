// SPDX-License-Identifier: GPL-3.0-only
// Avvia il programma vero con cartelle provvisorie sue, e finestre di dialogo che rispondono da sole.
import { _electron } from "playwright-core";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

export const errori = [];
export const passo = (t) => console.log("ok", t);
export const dir = mkdtempSync(join(tmpdir(), "prova-"));
export const presa = process.platform === "win32" ? `\\\\.\\pipe\\${basename(dir)}` : join(dir, "claude.sock");
/** Il testo intero nel riquadro del codice: a schermo ci sono solo le righe che si vedono. */
export const codice = async (w) => {
  await w.click("#copia"); await w.waitForTimeout(20);
  return w.evaluate(() => navigator.clipboard.readText().then((t) => t.replaceAll("\r\n", "\n")));
};
export function conMenu(w) {
  // Le voci dei menù a tendina: prima si apre il menù, come farebbe una persona.
  const clic = w.click.bind(w);
  w.click = async (s, o) => {
    const m = /^(#[\w-]+|\[data-comando=\w+\])$/.test(s) ? await w.evaluate((s) => { const x = document.querySelector(s)?.closest(".menu"); return x && !x.matches(":popover-open") ? x.id : null; }, s) : null;
    if (m) await clic(`[popovertarget=${m}]`);
    return clic(s, o);
  };
}
export async function avvia(ambiente = {}) {
  const pronta = process.env.VISIWEB_APP; // per provare il programma già impacchettato invece del sorgente
  const app = await _electron.launch({
    ...(pronta ? { executablePath: pronta, chromiumSandbox: true } : {}),
    args: [`--user-data-dir=${join(dir, "dati")}`, ...(process.getuid?.() === 0 ? ["--no-sandbox"] : []), ...(pronta ? [] : ["."])],
    env: { ...process.env, EDITOR_VISIVO_PRESA: presa, ...ambiente, ...(process.platform === "win32" && ambiente.HOME ? { USERPROFILE: ambiente.HOME } : {}) }, timeout: 15000,
  });
  const w = await app.firstWindow({ timeout: 10000 });
  w.setDefaultTimeout(5000);
  conMenu(w);
  w.on("pageerror", (e) => errori.push(e.message));
  w.on("console", (m) => m.type() === "error" && errori.push(m.text()));
  await w.waitForSelector("#proprieta h2");
  await app.evaluate(({ dialog, app }, dir) => {
    app.setPath("documents", dir);
    globalThis.d = { salva: null, apri: null, risposta: 0, visti: [] };
    dialog.showSaveDialog = async () => ({ canceled: !d.salva, filePath: d.salva ?? "" });
    dialog.showOpenDialog = async () => ({ canceled: !d.apri, filePaths: [d.apri] });
    dialog.showMessageBox = async (_f, o) => { d.visti.push(`${o.message} ${o.detail}`); return { response: d.risposta }; };
  }, dir);
  return {
    app, w, f: w.frameLocator("#pagina"),
    imposta: (x) => app.evaluate((_e, x) => Object.assign(globalThis.d, x), x),
    visti: () => app.evaluate(() => globalThis.d.visti),
    css: async () => { await w.click("#vedi-css"); return codice(w); },
    html: async () => { await w.click("#vedi-html"); return codice(w); },
  };
}
