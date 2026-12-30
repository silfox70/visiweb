// SPDX-License-Identifier: GPL-3.0-only
// Esegue le prove una alla volta, su qualunque sistema. Uso: node prove/tutte.mjs [nomi]
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";

const FUORI = ["avvia.mjs", "tutte.mjs"], scelte = process.argv.slice(2);
const nomi = scelte.length ? scelte : readdirSync("prove").filter((f) => f.endsWith(".mjs") && !FUORI.includes(f)).map((f) => f.slice(0, -4));
let male = 0;
for (const n of nomi) {
  const r = spawnSync(process.execPath, [`prove/${n}.mjs`], { encoding: "utf8", timeout: 120000 });
  const fatte = r.stdout.split("\n").filter((x) => x.startsWith("ok ")).length;
  if (r.status === 0) { console.log(`${n}: ${fatte} ok`); continue; }
  male++;
  const testo = `${n}: si ferma dopo ${fatte}\n${r.stderr.slice(0, 1800)}`;
  console.log(testo);
  // Su GitHub l'errore compare anche nella pagina della prova.
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=${n}::${testo.replaceAll("%", "%25").replaceAll("\r", "").replaceAll("\n", "%0A")}`);
}
if (process.env.GITHUB_ACTIONS) console.log(`::notice title=Riepilogo ${process.platform}::${nomi.length - male} gruppi di prove su ${nomi.length} passano`);
process.exitCode = male ? 1 : 0;
