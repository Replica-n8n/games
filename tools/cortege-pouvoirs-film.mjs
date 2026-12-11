import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : Embrasement, Pluie de flèches et Météores IMAGE PAR IMAGE, sur un téléphone,
   avec une vingtaine de monstres. Une ligne par pouvoir, une colonne par instant.
     node tools/cortege-pouvoirs-film.mjs [nom]  → docs/cortege/supers/film[-nom].png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "supers", "film");
fs.mkdirSync(OUT, { recursive: true });
const nom = process.argv[2] ? "-" + process.argv[2] : "";
const erreurs = [];
const POUVOIRS = [["mage", 2, "Embrasement"], ["archer", 2, "Pluie de flèches"], ["mage", 3, "Météores"]];
const INSTANTS = [150, 400, 700, 1000, 1400, 2000];

const srv = await servir();
const nav = await chromium.launch();
const ctx = await nav.newContext({ ...devices["Pixel 7"] });
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(e.message));
await p.goto(srv.base + "cortege/");
await p.waitForSelector("#menu.show");
await p.evaluate(() => document.fonts.ready);

const lignes = [];
for (const [cls, tier, titre] of POUVOIRS) {
  await p.evaluate(async ({ cls, tier }) => {
    const c = window.__cortege;
    c.newGame();
    const S = c.S, { makeHero } = await import("/cortege/src/core/grid.js"), { spawn } = await import("/cortege/src/core/waves.js");
    S.tokT = 1e9; S.toSpawn = 99; S.spT = 1e9;
    S.heroes = [cls, "knight", "archer", "mage", "cleric", "archer"].map((k, i) => makeHero(S, k, 6, 9 + i, i === 0 ? tier : 1));
    S.dir = { x: 0, y: -1 };
    const types = ["slime", "bat", "slime", "orc", "slime", "bat"];
    for (let i = 0; i < 22; i++) { const e = spawn(S, types[i % types.length]); e.x = 1 + ((i * 5.3) % (S.cols - 2)); e.y = 1 + ((i * 3.7) % (S.rows - 2)); if (Math.abs(e.x - 6) < 1.5 && e.y > 7) e.x += 3; }
    S.gauge = 8;
  }, { cls, tier });
  await p.waitForTimeout(200);
  await p.click(`#syn .chip[data-k="${cls}"]`);
  const t0 = Date.now(), images = [];
  for (const t of INSTANTS) {
    await p.waitForTimeout(Math.max(0, t - (Date.now() - t0)));
    const f = path.join(OUT, `${cls}${tier}-${t}${nom}.png`);
    await p.locator(".arena").screenshot({ path: f });
    images.push([t, f]);
  }
  lignes.push([titre, images]);
}
await nav.close();
srv.arreter();

const img = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const nav2 = await chromium.launch();
const pg = await nav2.newPage({ viewport: { width: 1500, height: 800 } });
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:22px;background:#f4f1ea;font:15px system-ui;color:#1d1b18}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;color:#4a463f}.g{display:grid;grid-template-columns:120px repeat(${INSTANTS.length},210px);gap:12px 10px;align-items:start}
figure{margin:0}img{width:100%;display:block;border-radius:6px}figcaption{margin-top:3px;color:#4a463f}.g>b{font-size:16px;padding-top:20px}</style>
<h1>Cortège : les pouvoirs image par image (téléphone)</h1><p>Lancés au doigt, vingt-deux monstres sur le plateau ; sous chaque image, le temps écoulé depuis le toucher.</p>
<div class="g">${lignes.map(([t, im]) => `<b>${t}</b>` + im.map(([ms, f]) => `<figure><img src="${img(f)}"><figcaption>${(ms / 1000).toFixed(2).replace(".", ",")} s</figcaption></figure>`).join("")).join("")}</div>`);
await pg.screenshot({ path: path.join(OUT, "..", `film${nom}.png`), fullPage: true });
await nav2.close();
if (erreurs.length) { console.log("✗ " + erreurs.join(" | ")); process.exit(1); }
console.log("film : docs/cortege/supers/film" + nom + ".png");
process.exit(0);
