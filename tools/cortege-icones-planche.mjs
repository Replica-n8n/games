import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/* Cortège : l'icône actuelle à côté des essais A et B (node tools/cortege-icones.mjs --essai
   d'abord), en grand, en rond comme sur Android, et à la taille d'un écran d'accueil.
     node tools/cortege-icones-planche.mjs   → docs/cortege/icones/planche.png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const D = path.join(ICI, "..", "docs", "cortege", "icones"), J = path.join(ICI, "..", "cortege");
const img = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const lots = [["Actuelle", path.join(J, "icon-512.png"), path.join(J, "icon-maskable-512.png")],
  ["A : le meneur", path.join(D, "A-icon-512.png"), path.join(D, "A-icon-maskable-512.png")],
  ["B : le cortège en marche", path.join(D, "B-icon-512.png"), path.join(D, "B-icon-maskable-512.png")]];
const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 1100, height: 400 } });
await p.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#f4f1ea;font:16px system-ui;color:#1d1b18}
.r{display:flex;gap:28px;align-items:center;margin-bottom:22px}.r b{width:200px}
img{image-rendering:pixelated}.g{width:192px;height:192px}.m{width:120px;height:120px;border-radius:50%}
.tel{display:flex;gap:18px;padding:16px 22px;border-radius:18px;background:linear-gradient(160deg,#3b5a7a,#1e2c40)}.tel img{width:56px;height:56px;border-radius:50%}</style>
${lots.map(([n, a, m]) => `<div class="r"><b>${n}</b><img class="g" src="${img(a)}"><img class="m" src="${img(m)}"><div class="tel"><img src="${img(m)}"><img src="${img(m)}" style="width:44px;height:44px"></div></div>`).join("")}`);
await p.screenshot({ path: path.join(D, "planche.png"), fullPage: true });
await nav.close();
console.log("planche faite");
