// SPDX-License-Identifier: GPL-3.0-only
// La finestra "Claude": permesso e collegamento.
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function preparaClaude(): void {
  const finestra = $<HTMLDialogElement>("claude"), acceso = $<HTMLInputElement>("mcp-acceso"), errore = $("errore-claude");

  async function aggiorna(si?: boolean): Promise<void> {
    const r = await window.ponte.mcp(si);
    errore.textContent = "errore" in r ? `Non riesco ad attivarlo: ${r.errore}` : "";
    if ("errore" in r) { acceso.checked = false; return; }
    acceso.checked = r.ok.acceso;
    $("comando-claude").textContent = r.ok.comando;
    $("con-comando").hidden = r.ok.comando === null;
    $("senza-comando").hidden = r.ok.comando !== null;
  }

  $("apri-claude").addEventListener("click", () => { finestra.showModal(); void aggiorna(); });
  finestra.querySelector("[data-chiudi]")!.addEventListener("click", () => finestra.close());
  acceso.addEventListener("change", () => void aggiorna(acceso.checked));
  $("copia-comando").addEventListener("click", () => window.ponte.copia($("comando-claude").textContent!));
  $("installa-claude").addEventListener("click", async () => {
    await aggiorna(true); // installarlo ha senso solo con il permesso attivo
    const r = await window.ponte.installaClaude();
    if ("errore" in r) errore.textContent = r.errore;
  });
}
