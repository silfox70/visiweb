// Fotografa le pagine dei modelli e segnala i testi che si toccano o escono: serve a crea.mjs.
const { app, BrowserWindow } = require("electron"), { readFileSync, writeFileSync } = require("node:fs");
app.on("window-all-closed", () => {});
app.whenReady().then(async () => {
  for (const p of JSON.parse(readFileSync(process.argv.at(-1), "utf8"))) {
    const w = new BrowserWindow({ show: false, frame: false, useContentSize: true, enableLargerThanScreen: true, width: 1440, height: p.altezza, webPreferences: { offscreen: true } });
    await w.loadFile(p.file);
    await w.webContents.insertCSS("* { animation: none !important; transition: none !important; }");
    const guai = await w.webContents.executeJavaScript(`document.fonts.ready.then(() => Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.decode().catch(() => {}); }))).then(() => {
      const main = document.querySelector("main"), m = main.getBoundingClientRect(), g = [], t = [...main.querySelectorAll("[id]")].filter((e) => !e.matches("[data-manca], .fascia, .fascia *, section *, form *, nav *") && /^(testo|tabella|pulsante|modulo|menu|galleria)-/.test(e.id)).map((e) => ({ e, r: (() => { const r = document.createRange(); r.selectNodeContents(e); const c = e.matches("a, form, table, div") ? e.getBoundingClientRect() : r.getBoundingClientRect(); return c; })() }));
      for (const { e, r } of t) { if (r.right > m.right + 1 || r.left < m.left - 1 || r.bottom > m.bottom) g.push(e.id + " esce dalla pagina: " + e.textContent.trim().slice(0, 30)); if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== "inline") g.push(e.id + " è troppo stretto: " + e.textContent.trim().slice(0, 30)); }
      for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) { const a = t[i].r, b = t[j].r; if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 3 && b.top < a.bottom - 3) g.push(t[i].e.id + " tocca " + t[j].e.id + ": " + t[i].e.textContent.trim().slice(0, 24) + " / " + t[j].e.textContent.trim().slice(0, 24) + " (" + Math.round(a.bottom - b.top) + ")"); }
      const f = [...document.fonts].filter((x) => x.status === "error").map((x) => "font non letto: " + x.family); return [...g, ...f]; })`);
    console.log(`${p.modello} ${p.file.split("/").pop()}${guai.length ? "\n  " + guai.join("\n  ") : ": ok"}`);
    await new Promise((si) => setTimeout(si, 250));
    const img = await w.webContents.capturePage();
    writeFileSync(p.foto, img.toPNG());
    if (p.anteprima) writeFileSync(p.anteprima, img.crop({ x: 40, y: 0, width: 1360, height: 1020 }).resize({ width: 640, quality: "best" }).toJPEG(84));
    w.destroy();
  }
  app.exit(0);
}).catch((e) => { console.error(e); app.exit(1); });
