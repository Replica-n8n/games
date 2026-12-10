import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/* Cortège : chaque héros de face, de dos, de profil (droite et gauche), en deux pas.
     node tools/cortege-vues.mjs   → docs/cortege/persos/vues.png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "persos");
fs.mkdirSync(OUT, { recursive: true });
const { HEROS16, pas16, trace16 } = await import(pathToFileURL(path.join(ICI, "..", "cortege", "src", "render", "pixels16.js")).href);
const ko = [];
for (const k of HEROS16) for (const v of ["face", "dos", "cote"]) for (const m of pas16(k, v)) {
  if (m.length !== 16 || m.some((r) => r.length !== 16)) ko.push(`${k} ${v} : grille de travers`);
}
if (ko.length) { console.log(ko.join("\n")); process.exit(1); }
const svg = (px, z, miroir) => { let s = `<svg width="${18 * z}" height="${18 * z}" viewBox="0 0 18 18" shape-rendering="crispEdges"${miroir ? ' style="transform:scaleX(-1)"' : ""}>`;
  px.forEach((r, y) => r.forEach((c, x) => { if (c) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`; })); return s + "</svg>"; };
const ligne = (k) => `<div class="l"><b>${k}</b>${["face", "dos", "cote"].map((v) => `<div class="g">${pas16(k, v).map((m) => svg(trace16(m), 4)).join("")}</div>`).join("")}<div class="g">${pas16(k, "cote").map((m) => svg(trace16(m), 4, true)).join("")}</div></div>`;
const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 1500, height: 300 } });
await p.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#f4f1ea;font:15px system-ui;display:grid;grid-template-columns:repeat(2,1fr);gap:6px 30px}
.l{display:flex;align-items:center;gap:14px}.l b{width:70px}.g{display:flex;gap:2px;padding:6px;background:#215466;border-radius:6px}</style>
<div><b>colonnes : face, dos, profil droite, profil gauche ; deux pas chacun</b></div><div></div>${HEROS16.map(ligne).join("")}`);
await p.screenshot({ path: path.join(OUT, "vues.png"), fullPage: true });
await nav.close();
console.log("vues faites");
