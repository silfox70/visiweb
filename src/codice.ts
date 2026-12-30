// SPDX-License-Identifier: GPL-3.0-only
// Il riquadro del codice: numeri di riga, colori, ricerca, completamento. Qui si può scrivere.
import { autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab, redo, selectAll, undo } from "@codemirror/commands";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { highlightSelectionMatches, search, searchKeymap } from "@codemirror/search";
import { Compartment, EditorState, StateEffect, StateField, Transaction } from "@codemirror/state";
import { Decoration, drawSelection, EditorView, highlightActiveLine, keymap, lineNumbers } from "@codemirror/view";
import type { DecorationSet } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import { inTesto } from "./modello.js";
import type { Riga } from "./modello.js";

const colori = HighlightStyle.define([
  { tag: [t.tagName, t.keyword, t.atom], color: "var(--c-tag)" }, { tag: [t.attributeName, t.propertyName], color: "var(--c-nome)" },
  { tag: [t.string, t.attributeValue], color: "var(--c-testo)" }, { tag: [t.number, t.unit, t.color], color: "var(--c-numero)" },
  { tag: t.comment, color: "var(--c-nota)", fontStyle: "italic" }, { tag: [t.className, t.labelName, t.typeName], color: "var(--c-classe)" }, { tag: t.invalid, color: "var(--errore)" },
]);
const aspetto = EditorView.theme({
  "&": { height: "100%", fontSize: "12px", backgroundColor: "var(--campo)" }, "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: "ui-monospace, Menlo, Consolas, monospace", lineHeight: "1.6" },
  ".cm-gutters": { backgroundColor: "var(--campo)", color: "var(--tacca)", border: "0" }, ".cm-cursor": { borderLeftColor: "var(--testo)" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#80a0a01f" }, "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground": { background: "var(--c-scelta)" },
  ".cm-panels, .cm-tooltip": { backgroundColor: "var(--pannello)", color: "var(--testo)", borderColor: "var(--linea)" }, ".cm-textfield": { backgroundColor: "var(--campo)" }, ".cm-button": { backgroundImage: "none", backgroundColor: "var(--campo)" },
  ".cm-scelta": { backgroundColor: "var(--segno-chiaro)" },
});
const FRASI = EditorState.phrases.of({
  "Find": "Cerca", "Replace": "Sostituisci con", "next": "avanti", "previous": "indietro", "all": "tutti", "match case": "maiuscole", "by word": "parole intere",
  "regexp": "regexp", "replace": "sostituisci", "replace all": "sostituisci tutto", "close": "chiudi", "current match": "trovato", "on line": "alla riga",
});

const segna = StateEffect.define<DecorationSet>();
const segnate = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update: (d, tr) => { for (const e of tr.effects) if (e.is(segna)) return e.value; return d.map(tr.changes); },
  provide: (f) => EditorView.decorations.from(f),
});

export interface Riquadro {
  /** Mette il codice generato, cambiando solo ciò che è diverso: cursore e scorrimento restano dove sono. */
  mostra(righe: Riga[], tipo: "html" | "css", scelti: string[]): void;
  vaiAScelta(): void;
  testo(): string;
  attivo(): boolean;
  comando(nome: "annulla" | "ripeti" | "tutto"): void;
}

export function creaCodice(dove: HTMLElement, c: { scritto(): void; finito(): void; clic(id: string): void }): Riquadro {
  const lingua = new Compartment();
  let righe: Riga[] = [], tipo = "", scelti: string[] = [], toccato = false;
  const vista = new EditorView({
    parent: dove,
    state: EditorState.create({
      extensions: [
        lingua.of([]), lineNumbers(), history(), drawSelection(), bracketMatching(), closeBrackets(), indentOnInput(), autocompletion(), search({ top: true }), highlightActiveLine(), highlightSelectionMatches(),
        indentUnit.of("  "), EditorView.lineWrapping, syntaxHighlighting(colori), aspetto, FRASI, segnate, EditorView.contentAttributes.of({ "aria-label": "Codice della pagina", spellcheck: "false" }),
        keymap.of([
          { key: "Mod-Enter", run: (v) => { v.contentDOM.blur(); return true; } },
          ...closeBracketsKeymap, ...completionKeymap, ...searchKeymap, ...historyKeymap, ...defaultKeymap, indentWithTab,
        ]),
        EditorView.updateListener.of((u) => {
          if (u.docChanged && u.transactions.some((x) => x.annotation(Transaction.userEvent) !== undefined)) { toccato = true; c.scritto(); }
        }),
        EditorView.domEventHandlers({
          blur: () => { setTimeout(() => { if (!vista.hasFocus && !dove.contains(document.activeElement)) c.finito(); }); },
          mouseup: (ev) => {
            const p = toccato || !vista.state.selection.main.empty ? null : vista.posAtCoords({ x: ev.clientX, y: ev.clientY });
            const id = p === null ? undefined : righe[vista.state.doc.lineAt(p).number - 1]?.id;
            if (id) c.clic(id);
          },
        }),
      ],
    }),
  });
  /** Le righe degli elementi scelti, come decorazioni. */
  const evidenzia = () => {
    const d = vista.state.doc, giuste = righe.flatMap((r, i) => (r.id && scelti.includes(r.id) && i < d.lines ? [Decoration.line({ class: "cm-scelta" }).range(d.line(i + 1).from)] : []));
    vista.dispatch({ effects: segna.of(Decoration.set(giuste)) });
  };
  return {
    mostra(nuove, nuovoTipo, nuoviScelti) {
      const testo = inTesto(nuove), ora = vista.state.doc.toString(), altro = tipo !== nuovoTipo;
      if (testo === ora && !altro && nuoviScelti.join() === scelti.join()) { righe = nuove; toccato = false; return; }
      righe = nuove;
      scelti = nuoviScelti;
      toccato = false;
      if (altro) { tipo = nuovoTipo; vista.dispatch({ effects: lingua.reconfigure(nuovoTipo === "css" ? css() : html()) }); }
      if (testo !== ora) {
        let da = 0, fineOra = ora.length, fine = testo.length;
        while (da < fineOra && da < fine && ora[da] === testo[da]) da++;
        while (fineOra > da && fine > da && ora[fineOra - 1] === testo[fine - 1]) { fineOra--; fine--; }
        vista.dispatch({ changes: { from: da, to: fineOra, insert: testo.slice(da, fine) }, annotations: Transaction.addToHistory.of(false) });
      }
      evidenzia();
    },
    vaiAScelta() {
      const i = righe.findIndex((r) => r.id && scelti.includes(r.id));
      if (i >= 0 && !vista.hasFocus) vista.dispatch({ effects: EditorView.scrollIntoView(vista.state.doc.line(i + 1).from, { y: "start", yMargin: 40 }) });
    },
    testo: () => vista.state.doc.toString(),
    attivo: () => dove.contains(document.activeElement),
    comando(nome) { ({ annulla: undo, ripeti: redo, tutto: selectAll })[nome](vista); },
  };
}
