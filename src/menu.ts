// SPDX-License-Identifier: GPL-3.0-only
// I menù a tendina in alto. Un menù aperto si cambia passando sul vicino, o con le frecce.
const barra = document.getElementById("barra")!;
const titoli = [...barra.querySelectorAll<HTMLButtonElement>("button")];
const menuDi = (b: HTMLButtonElement) => b.popoverTargetElement as HTMLElement;
const MAC = navigator.platform.startsWith("Mac");

export const menuAperto = () => document.querySelector<HTMLElement>(".menu:popover-open");

/** `prepara` viene chiamata prima di ogni apertura, per spegnere le voci che non servono. */
export function preparaMenu(prepara: (voci: HTMLButtonElement[]) => void): void {
  for (const b of document.querySelectorAll<HTMLElement>(".menu [data-tasti]")) {
    const kbd = document.createElement("kbd"), t = b.dataset.tasti!;
    kbd.textContent = MAC ? `${t.replace("Maiusc+", "⇧").replace("Alt+", "⌥").replace(/(.)$/, "⌘$1")}` : `Ctrl+${t}`;
    kbd.setAttribute("aria-hidden", "true");
    if (b.querySelector("small")) b.querySelector("small")!.before(kbd); else b.append(kbd);
  }
  const apri = (b: HTMLButtonElement) => { menuAperto()?.hidePopover(); menuDi(b).showPopover({ source: b }); };
  for (const b of titoli) {
    const m = menuDi(b), voci = () => [...m.querySelectorAll<HTMLButtonElement>("button:enabled")];
    b.addEventListener("pointerenter", () => { const a = menuAperto(); if (a && a !== m) apri(b); });
    b.addEventListener("keydown", (ev) => { if (ev.key === "ArrowDown") { ev.preventDefault(); if (menuAperto() !== m) apri(b); voci()[0]?.focus(); } });
    m.addEventListener("beforetoggle", (ev) => {
      if (ev.newState === "open") prepara([...m.querySelectorAll<HTMLButtonElement>("button")]);
      b.classList.toggle("aperto", ev.newState === "open");
    });
    // Prima si chiude il menù, poi la voce fa il suo lavoro.
    m.addEventListener("click", (ev) => { if ((ev.target as HTMLElement).closest("button")) m.hidePopover(); }, true);
    m.addEventListener("pointermove", (ev) => (ev.target as HTMLElement).closest<HTMLElement>("button:enabled")?.focus({ preventScroll: true }));
  }
  document.addEventListener("keydown", (ev) => {
    const m = menuAperto();
    if (!m) return;
    const voci = [...m.querySelectorAll<HTMLButtonElement>("button:enabled")], qui = voci.indexOf(document.activeElement as HTMLButtonElement);
    const verso = { ArrowDown: 1, ArrowUp: -1 }[ev.key], accanto = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
    if (verso) voci[(qui + verso + voci.length) % voci.length]?.focus();
    else if (accanto) {
      const b = titoli[(titoli.findIndex((t) => menuDi(t) === m) + accanto + titoli.length) % titoli.length];
      apri(b);
      menuDi(b).querySelector<HTMLButtonElement>("button:enabled")?.focus();
    } else return;
    ev.preventDefault();
    ev.stopPropagation();
  });
}
