import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Le village peint DANS le plateau (essai du 2026-12-16 ; Julie : sur téléphone « on voit la
   grille avec des obstacles qui ne font pas de sens »). Le VRAI jeu sur un écran de Pixel 9, en
   pleine vague au village, pour chaque version : aujourd'hui, A (sol de village et maisons qui
   brûlent), B (A + palissade en feu, cendres, nuit moins noire). Mesure aussi le coût d'une image.
     node tools/cortege-village-sol-voir.mjs → docs/cortege/village-sol/planche.png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "village-sol");
fs.mkdirSync(OUT, { recursive: true });
const VERSIONS = [
  { v: "", titre: "Aujourd'hui (1.8.1)", sous: "sol de dalles, quatre pans de ruine" },
  { v: "a", titre: "A. Le village dans le plateau", sous: "terre battue et cendre, rue pavée en croix, traces de brûlé, paille ; les pans de ruine deviennent quatre maisons de 2×2 cases qui brûlent (toit crevé, cheminée, façade à colombages), leur feu éclaire la nuit ; rue pavée fine et discrète" },
  { v: "b", titre: "B. A + l'incendie autour", sous: "la palissade du village brûle tout autour (le bord, qui arrête déjà la file), des cendres tombent, la nuit est un peu moins noire", teinte: "#5c4c80" },
];
const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const erreurs = [], cases = [];
for (const V of VERSIONS) {
  const ctx = await nav.newContext({ viewport: { width: 412, height: 815 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(`${V.v || "actuel"} : ${e.message}`));
  await p.goto(srv.base + "cortege/");
  await p.waitForSelector("#menu.show");
  await p.click("#bPlay");
  await p.waitForTimeout(1500);
  await p.evaluate(async (V) => {
    await document.fonts.ready;
    const { VILLAGE } = await import("/cortege/src/render/village.js");
    const { TEINTES } = await import("/cortege/src/render/lumieres.js");
    const { repeindreSol } = await import("/cortege/src/render/draw.js");
    const { makeHero } = await import("/cortege/src/core/grid.js");
    const { countClasses } = await import("/cortege/src/core/synergies.js");
    const { spawn } = await import("/cortege/src/core/waves.js");
    VILLAGE.variante = V.v;
    // A et B : une maison = un bloc de 2×2 cases (au lieu des pans de mur de 2×1).
    if (V.v) {
      const { WORLDS } = await import("/cortege/src/core/worlds.js");
      const S0 = window.__cortege.S, w = new Uint8Array(S0.cols * S0.rows);
      for (const [x, y] of [[2, 3], [9, 3], [2, 14], [9, 14]]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) w[(y + b) * S0.cols + x + a] = 1;
      WORLDS[0].walls = w; S0.walls = w;
    }
    if (V.teinte) TEINTES.village = V.teinte;
    repeindreSol();
    window.__cortege.freeze(true);
    const S = window.__cortege.S;
    S.en.length = 0; S.tok.length = 0; S.gauge = 3;
    // La file de six, qui remonte la rue entre les maisons.
    const file = [["knight", 2], ["archer", 1], ["mage", 1], ["cleric", 1], ["archer", 1], ["knight", 1]];
    S.heroes.length = 0;
    file.forEach(([c, t], i) => { const h = makeHero(S, c, 6, 9 + i, t); h.px = 6; h.py = 9 + i; S.heroes.push(h); });
    S.dir = { x: 0, y: -1 };
    countClasses(S);
    // Des orcs à torche, des rats, un slime, comme une vraie vague 5.
    for (const [t, x, y] of [["torche", 4.5, 3.2], ["torche", 11.2, 7.5], ["rat", 8.4, 12.6], ["rat", 9.2, 13.1], ["slime", 2.6, 9.6], ["torche", 3.5, 16.4]]) { const e = spawn(S, t); e.x = x; e.y = y; }
  }, V);
  await p.waitForTimeout(600);
  const plateau = await p.evaluate(() => { const r = document.getElementById("cv").getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const ecran = (await p.screenshot()).toString("base64");
  const gros = (await p.screenshot({ clip: { x: plateau.x + plateau.w * 0.08, y: plateau.y + plateau.h * 0.1, width: plateau.w * 0.5, height: plateau.h * 0.3 } })).toString("base64");
  // Coût d'une image : 120 images dessinées à la suite, au milieu.
  const ms = await p.evaluate(async () => {
    const t = []; let last = performance.now();
    await new Promise((res) => { let n = 0; const f = (now) => { t.push(now - last); last = now; if (++n < 120) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    t.sort((a, b) => a - b); return { med: t[60], pire: t[114] };
  });
  cases.push({ ...V, ecran, gros, ms });
  await ctx.close();
}
const pg = await nav.newPage({ viewport: { width: 1250, height: 900 } });
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:22px;background:#f4f1ea;font:15px system-ui;color:#1d1b18;width:1200px}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 14px;color:#4a463f}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
figure{margin:0}img{width:100%;display:block;border:1px solid #c9c2b5}figcaption{margin-top:4px;color:#4a463f;font-size:14px}figcaption b{display:block;color:#1d1b18;font-size:16px}.z{margin-top:8px}</style>
<h1>Cortège : le village brûlé, peint dans le plateau</h1><p>Le vrai jeu sur un écran de Pixel 9, en pleine vague au village (orcs à torche, rats, un slime). Dessous, un gros plan sur une maison. Les flammes et les cendres bougent dans le jeu.</p>
<div class="g">${cases.map((c) => `<figure><img src="data:image/png;base64,${c.ecran}"><figcaption><b>${c.titre}</b>${c.sous}</figcaption><img class="z" src="data:image/png;base64,${c.gros}"></figure>`).join("")}</div>`);
await pg.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
await nav.close();
srv.arreter();
for (const c of cases) console.log(`${c.v || "actuel"} : image médiane ${c.ms.med.toFixed(1)} ms, 95e centile ${c.ms.pire.toFixed(1)} ms`);
if (erreurs.length) { console.log(erreurs.join("\n")); process.exit(1); }
console.log("✓ docs/cortege/village-sol/planche.png");
