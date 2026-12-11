import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/* Cortège : les 12 héros (4 classes × 3 paliers), de face, à la taille du jeu sur
   téléphone ET en gros, pour voir lesquels se confondent.
     node tools/cortege-paliers-planche.mjs [nom]  → docs/cortege/persos/paliers[-nom].png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "persos");
const { HEROS16, pas16, trace16 } = await import(pathToFileURL(path.join(ICI, "..", "cortege", "src", "render", "pixels16.js")).href);
const svg = (px, z) => { let s = `<svg width="${18 * z}" height="${18 * z}" viewBox="0 0 18 18" shape-rendering="crispEdges">`;
  px.forEach((r, y) => r.forEach((c, x) => { if (c) s += `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`; })); return s + "</svg>"; };
const NOMS = { knight: ["Chevalier", "Paladin", "Bastion"], archer: ["Archère", "Rôdeuse", "Vigie"], mage: ["Mage", "Archimage", "Flamboyant"], cleric: ["Clerc", "Grand prêtre", "Saint"] };
const cle = (k, t) => (t > 1 ? k + t : k);
const ligne = (k) => `<div class="l"><b>${NOMS[k][0]}</b>${[1, 2, 3].map((t) => `<figure><div class="g">${svg(trace16(pas16(cle(k, t), "face")[0]), 6)}<span class="p">${svg(trace16(pas16(cle(k, t), "face")[0]), 1.6)}</span></div><figcaption>${NOMS[k][t - 1]}</figcaption></figure>`).join("")}</div>`;
const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 760, height: 300 } });
await p.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:18px;background:#f4f1ea;font:15px system-ui}
.l{display:flex;align-items:center;gap:14px;margin-bottom:8px}.l>b{width:84px}figure{margin:0;text-align:center}.g{display:flex;align-items:flex-end;gap:10px;padding:8px;background:#215466;border-radius:6px}.p{background:#0f3c2d;padding:3px;line-height:0}</style>
<p>De face ; à droite de chacun, sa taille réelle sur téléphone.</p>${Object.keys(NOMS).map(ligne).join("")}`);
const nom = process.argv[2] ? "-" + process.argv[2] : "";
await p.screenshot({ path: path.join(OUT, `paliers${nom}.png`), fullPage: true });
await nav.close();
console.log("planche : docs/cortege/persos/paliers" + nom + ".png");
