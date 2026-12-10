import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/* Cortège : planche des personnages 16×16, avant (8×8 agrandis) et après.
     node tools/cortege-persos.mjs   → docs/cortege/persos/planche.png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "persos");
fs.mkdirSync(OUT, { recursive: true });
const R = path.join(ICI, "..", "cortege", "src", "render");
const { MAPS, shade16 } = await import(pathToFileURL(path.join(R, "pixels.js")).href);
const { MAPS16, trace16 } = await import(pathToFileURL(path.join(R, "pixels16.js")).href);
const ko = [];
for (const [k, m] of Object.entries(MAPS16)) {
  if (m.length !== 16) ko.push(`${k} : ${m.length} rangées`);
  m.forEach((r, i) => { if (r.length !== 16) ko.push(`${k} rangée ${i} : ${r.length}`); });
}
if (ko.length) { console.log(ko.join("\n")); process.exit(1); }
const svg = (px, z) => { let s = `<svg width="${18 * z}" height="${18 * z}" viewBox="0 0 18 18" shape-rendering="crispEdges">`;
  px.forEach((r, y) => r.forEach((c, x) => { if (c) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`; })); return s + "</svg>"; };
const cles = process.argv[2] ? process.argv[2].split(",") : Object.keys(MAPS16);
const ligne = (k) => `<div class="l"><b>${k}</b>${MAPS[k] ? svg(shade16(MAPS[k]), 6) : "<i></i>"}<span>→</span>${svg(trace16(MAPS16[k]), 6)}
  <div class="jeu">${svg(trace16(MAPS16[k]), 3)}${svg(trace16(MAPS16[k]), 2)}</div></div>`;
const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 1500, height: 300 } });
await p.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#f4f1ea;font:16px system-ui;display:grid;grid-template-columns:repeat(2,1fr);gap:8px 30px}
.l{display:flex;align-items:center;gap:24px;margin-bottom:16px}.l b{width:90px}.l i{width:144px}
.jeu{display:flex;gap:12px;align-items:end;padding:12px;background:#215466;border-radius:8px}</style>
${cles.map(ligne).join("")}`);
await p.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
await nav.close();
console.log("planche faite");
