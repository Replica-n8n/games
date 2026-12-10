import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : planche des héros et de leurs paliers (1, 2, 3), en 16 bits, à la taille
   du jeu et en grand. Sortie : docs/cortege/paliers.png
     node tools/cortege-paliers-voir.mjs */
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "docs", "cortege", "paliers.png");
const srv = await servir();
const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 760, height: 560 } });
await p.goto(srv.base + "cortege/");
await p.evaluate(async () => {
  const { MAPS, shade16 } = await import("/cortege/src/render/pixels.js");
  const { CLASS_TEXT } = await import("/cortege/src/ui/texts.js");
  await document.fonts.ready;
  document.body.innerHTML = "";
  const c = document.createElement("canvas");
  c.width = 760; c.height = 560;
  Object.assign(c.style, { position: "fixed", inset: "0", zIndex: 99 });
  document.body.appendChild(c);
  const g = c.getContext("2d");
  g.fillStyle = "#215466"; g.fillRect(0, 0, 760, 560);
  g.font = '16px "Tiny5",monospace'; g.textAlign = "center";
  ["knight", "archer", "mage", "cleric"].forEach((k, r) => {
    for (let t = 1; t <= 3; t++) {
      const px = shade16(MAPS[t > 1 ? k + t : k]), x0 = 30 + (t - 1) * 245, y0 = 20 + r * 135;
      for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) if (px[y][x]) { g.fillStyle = px[y][x]; g.fillRect(x0 + x * 5, y0 + y * 5, 5, 5); }
      for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) if (px[y][x]) { g.fillStyle = px[y][x]; g.fillRect(x0 + 110 + x * 1.5, y0 + 60 + y * 1.5, 1.5, 1.5); }
      g.fillStyle = "#ffe27a"; g.fillText(CLASS_TEXT[k].tiers[t].name, x0 + 140, y0 + 40);
    }
  });
});
await p.waitForTimeout(200);
await p.screenshot({ path: OUT });
await nav.close();
srv.arreter();
console.log("planche : " + OUT);
