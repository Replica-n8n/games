import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* L'anneau de feu de l'Embrasement, lancé près du bord gauche comme dans la capture de Julie
   (2026-12-14 : « le cercle de feu est mal fermé »), photographié à trois instants.
     node tools/cortege-anneau-voir.mjs [nom] → docs/cortege/anneau/<nom>-<t>.png
   Vérifie aussi, pixel par pixel, que l'anneau est d'un seul tenant : le long d'un cercle
   au milieu de sa bande, aucune case vide. */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "anneau");
fs.mkdirSync(OUT, { recursive: true });
const nom = process.argv[2] || "apres";
const srv = await servir();
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 412, height: 817 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (e) => erreurs.push(e.message));
await p.goto(srv.base + "cortege/");
await p.waitForSelector("#menu.show");
await p.click("#bPlay");
await p.waitForTimeout(500);
await p.evaluate(async () => {
  window.__cortege.freeze(true); window.requestAnimationFrame = () => 0;
  window.__M = { fx: await import("/cortege/src/render/fx.js"), draw: await import("/cortege/src/render/draw.js") };
  const S = window.__cortege.S;
  S.en.length = 0; S.tok.length = 0; S.heroes.length = 1; S.heroes[0].x = 0; S.heroes[0].y = 11;
  const M = window.__M; M.fx.clearFx(); M.fx.view.reduced = false;
  M.fx.fxEvent({ k: window.__cortege.EV.super, x: 0.5, y: 11.5, n: 2, cls: "mage", boss: false, f: 0 }, S);
});
const trous = [];
let t = 0;
for (const s of [0.25, 0.5, 0.8]) {
  const r = await p.evaluate(([dt, s]) => {
    const M = window.__M, S = window.__cortege.S;
    for (let k = 0; k < Math.round(dt * 60); k++) M.fx.tickFx(1 / 60);
    M.fx.view.shake = 0;
    M.draw.drawFrame(S, 0, 1 + s);
    // Le long du cercle au milieu de la bande (rayon du front moins 0,7 case), dans l'arène.
    const cv = document.getElementById("cv"), g = cv.getContext("2d"), dpr = cv.width / cv.clientWidth, T = cv.clientWidth / S.cols;
    const { SUPER } = window.__SUPER || {};
    return { T, dpr };
  }, [s - t, s]);
  t = s;
  await p.locator("#cv").screenshot({ path: path.join(OUT, `${nom}-${s}.png`) });
}
// Mesure de l'anneau : on le redessine seul, sans lumière ni décor, et on suit son milieu.
const mesure = await p.evaluate(async () => {
  const { SUPER } = await import("/cortege/src/core/balance.js");
  const M = window.__M, S = window.__cortege.S;
  M.fx.clearFx();
  M.fx.fxEvent({ k: window.__cortege.EV.super, x: 0.5, y: 11.5, n: 2, cls: "mage", boss: false, f: 0 }, S);
  for (let k = 0; k < 30; k++) M.fx.tickFx(1 / 60);
  const T = 24, c = document.createElement("canvas"); c.width = S.cols * T; c.height = S.rows * T;
  const g = c.getContext("2d");
  M.fx.drawFx(g, T);
  // Au milieu de la bande, tout le tour doit être plein ; au cœur de l'anneau, tout vide.
  const R = Math.min(30 / 60 * SUPER.blazeSpeed, 99) * T, vides = [];
  for (let a = 0; a < 360; a += 2) {
    const at = (r) => { const x = Math.round(0.5 * T + Math.cos(a * Math.PI / 180) * r), y = Math.round(11.5 * T + Math.sin(a * Math.PI / 180) * r); return x < 0 || y < 0 || x >= c.width || y >= c.height ? null : g.getImageData(x, y, 1, 1).data[3]; };
    const bande = at(R - 0.7 * T), coeur = at(R - 2.5 * T);
    if (bande !== null && bande < 20) vides.push(a + "° bande vide");
    if (coeur !== null && coeur > 20) vides.push(a + "° cœur plein");
  }
  return vides;
});
await nav.close(); srv.arreter();
if (erreurs.length) { console.log("✗ " + erreurs.join(" | ")); process.exit(1); }
if (mesure.length) { console.log(`✗ l'anneau a des trous aux angles : ${mesure.join(", ")}`); process.exit(1); }
console.log(`✓ anneau d'un seul tenant ; captures dans docs/cortege/anneau/${nom}-*.png`);
