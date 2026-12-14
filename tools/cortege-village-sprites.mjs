import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège 1.8.0 : les sprites du village en grand, à côté de l'orc de référence, sur fond
   clair et sur le fond de nuit du jeu.
     node tools/cortege-village-sprites.mjs → docs/cortege/village/sprites.png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "village");
fs.mkdirSync(OUT, { recursive: true });
const srv = await servir();
const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 1000, height: 560 } });
await p.goto(srv.base + "cortege/");
const png = await p.evaluate(async () => {
  const { MAPS16, trace16 } = await import("/cortege/src/render/pixels16.js");
  const noms = [["orc", "orc (référence)"], ["torche", "orc à torche"], ["rat", "rat (fretin)"], ["pillard", "chef pillard"]];
  const c = document.createElement("canvas"); c.width = 1000; c.height = 560;
  const g = c.getContext("2d");
  g.fillStyle = "#f3efe6"; g.fillRect(0, 0, 1000, 280);
  g.fillStyle = "#1c2238"; g.fillRect(0, 280, 1000, 280);
  const dessine = (k, x, y, s) => trace16(MAPS16[k]).forEach((r, j) => r.forEach((col, i) => { if (col) { g.fillStyle = col; g.fillRect(x + i * s, y + j * s, s, s); } }));
  noms.forEach(([k, nom], i) => {
    const x = 30 + i * 240;
    dessine(k, x, 30, 11);
    g.fillStyle = "#222"; g.font = "16px sans-serif"; g.fillText(nom, x, 262);
    dessine(k, x + 40, 300, k === "pillard" ? 7 : 4);
    dessine(k, x + 140, 300, 2);
  });
  return c.toDataURL();
});
fs.writeFileSync(path.join(OUT, "sprites.png"), Buffer.from(png.split(",")[1], "base64"));
await nav.close(); srv.arreter();
console.log("docs/cortege/village/sprites.png");
