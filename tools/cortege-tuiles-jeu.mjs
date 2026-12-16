import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Les tuiles de pouvoir prêtes (1.8.1, version C) dans le VRAI jeu, au doigt :
   jauge pleine → tuiles de cristal qui disent leur pouvoir, et la première fois une bulle ;
   un pouvoir lancé → la bulle part ; une autre partie, jauge pleine → plus de bulle.
     node tools/cortege-tuiles-jeu.mjs → docs/cortege/tuiles/jeu-*.png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "tuiles");
fs.mkdirSync(OUT, { recursive: true });
const srv = await servir();
const nav = await chromium.launch();
const ko = [], erreurs = [];
for (const [nom, vp] of [["pixel9", { width: 412, height: 815 }], ["court", { width: 360, height: 640 }]]) {
  const ctx = await nav.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(`${nom} : ${e.message}`));
  await p.goto(srv.base + "cortege/");
  await p.waitForSelector("#menu.show");
  await p.click("#bPlay");
  await p.waitForTimeout(1200);
  const etat = () => p.evaluate(() => {
    const c = [...document.querySelectorAll(".chip:not(:disabled)")];
    const vu = (el) => !!el && getComputedStyle(el).display !== "none";
    return { pret: document.getElementById("syn").classList.contains("pret"), bulle: !!document.getElementById("astuce"),
      pw: c.map((d) => vu(d.querySelector(".pw")) ? d.querySelector(".pw").textContent : ""), cl: c.map((d) => vu(d.querySelector(".cl"))),
      fond: c.length ? getComputedStyle(c[0]).backgroundImage : "", vuJauge: JSON.parse(localStorage.getItem("cortege") || "{}")?.seen?.pouvoir };
  });
  const avant = await etat();
  if (avant.pret || avant.bulle) ko.push(`${nom} : prête ou bulle avant la jauge pleine`);
  await p.evaluate(() => { window.__cortege.S.gauge = 8; window.__cortege.S.en.length = 0; });
  await p.waitForTimeout(300);
  await p.evaluate(() => window.__cortege.freeze(true));
  const plein = await etat();
  if (!plein.pret) ko.push(`${nom} : jauge pleine mais tuiles pas prêtes`);
  if (!plein.bulle) ko.push(`${nom} : pas de bulle à la première jauge pleine`);
  if (!plein.fond.includes("gradient")) ko.push(`${nom} : la tuile prête n'est pas en cristal`);
  if (nom === "pixel9" && !plein.pw.every((t) => t)) ko.push(`${nom} : une tuile prête ne dit pas son pouvoir (${plein.pw})`);
  if (plein.cl.some((v) => v)) ko.push(`${nom} : le nom de classe reste affiché sur une tuile prête`);
  const box = await p.evaluate(() => { const a = document.getElementById("astuce").getBoundingClientRect(); return { l: a.left, r: a.right, t: a.top }; });
  if (box.l < 0 || box.r > vp.width || box.t < 0) ko.push(`${nom} : la bulle sort de l'écran (${JSON.stringify(box)})`);
  await p.screenshot({ path: path.join(OUT, `jeu-${nom}-plein.png`) });
  await p.evaluate(() => window.__cortege.freeze(false));
  await p.tap(".chip:not(:disabled)");
  await p.waitForTimeout(200);
  const apres = await etat();
  if (apres.bulle) ko.push(`${nom} : la bulle reste après le pouvoir`);
  if (apres.vuJauge !== true) ko.push(`${nom} : la bulle n'est pas retenue`);
  // Une autre partie : jauge pleine, plus de bulle.
  await p.reload();
  await p.waitForSelector("#menu.show");
  await p.click("#bPlay");
  await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__cortege.S.gauge = 8; });
  await p.waitForTimeout(300);
  const encore = await etat();
  if (encore.bulle) ko.push(`${nom} : la bulle revient à la partie suivante`);
  if (!encore.pret) ko.push(`${nom} : tuiles pas prêtes à la partie suivante`);
  await ctx.close();
}
await nav.close();
srv.arreter();
if (erreurs.length) ko.push(...erreurs);
if (ko.length) { console.log("✗ " + ko.join("\n✗ ")); process.exit(1); }
console.log("✓ tuiles prêtes en cristal avec leur pouvoir, bulle une seule fois (captures docs/cortege/tuiles/jeu-*.png)");
