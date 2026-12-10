import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : la forme de la file, vue dans le vrai jeu.
   1. un encerclement : la file presque refermée autour d'une meute, puis l'éclat ;
   2. l'écran d'amélioration avec une file de 12, un héros choisi, puis échangé.
   Échoue si l'encerclement n'écrase rien, si l'échange ne se fait pas, ou si la
   carte d'amélioration déborde avec 12 héros (deux rangées de boutons).
     node tools/cortege-cercle-voir.mjs   (captures dans docs/cortege/forme/) */
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "docs", "cortege", "forme");
fs.mkdirSync(OUT, { recursive: true });
const ko = [];
const srv = await servir();
const nav = await chromium.launch();
for (const [w, h] of [[412, 915], [360, 640]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => ko.push(`${h} erreur : ${e.message}`));
  await p.goto(srv.base + "cortege/");
  await p.waitForSelector("#menu.show");
  await p.evaluate(() => document.fonts.ready);
  await p.tap("#bPlay");
  await p.waitForTimeout(2600); // le titre « Vague 1 » s’est effacé

  // Un anneau de rayon 2 autour de (6, 9), parcouru dans le sens des aiguilles d'une
  // montre : la tête en r1 va vers r0, la file occupe r1 à r8, la traîne r9 à r15.
  // Au pas suivant, la tête entre en r0, collée à r15 : la boucle se ferme.
  await p.evaluate(async () => {
    const { makeHero } = await import("/cortege/src/core/grid.js");
    const { spawn } = await import("/cortege/src/core/waves.js");
    const c = __cortege, S = c.S;
    c.freeze(true);
    const R = [[4, 7], [5, 7], [6, 7], [7, 7], [8, 7], [8, 8], [8, 9], [8, 10], [8, 11], [7, 11], [6, 11], [5, 11], [4, 11], [4, 10], [4, 9], [4, 8]];
    const cls = ["knight", "archer", "mage", "cleric", "knight", "archer", "mage", "cleric"];
    S.heroes = R.slice(1, 9).map(([x, y], i) => makeHero(S, cls[i], x, y));
    S.trail = R.slice(9).map(([x, y]) => y * S.cols + x);
    S.dir = { x: -1, y: 0 }; S.q.length = 0;
    S.en.length = 0; S.toSpawn = 1; S.spT = 99; S.tok.length = 0; S.tokT = 99;
    for (const h of S.heroes) h.cd = 99;
    for (let i = 0; i < 5; i++) { const e = spawn(S, i === 4 ? "orc" : "slime", false, { x: 6.5, y: 9.5 }); e.hp = e.max = 999; e.sp = 0; }
    S.acc = 0;
  });
  await p.waitForTimeout(120);
  await p.screenshot({ path: path.join(OUT, `${h}-avant.png`) });
  await p.evaluate(() => { const S = __cortege.S; S.acc = S.step - 30; __cortege.freeze(false); });
  await p.waitForTimeout(160);
  await p.screenshot({ path: path.join(OUT, `${h}-cercle.png`) });
  const res = await p.evaluate(() => ({ rings: __cortege.S.rings, en: __cortege.S.en.length }));
  if (res.rings !== 1 || res.en !== 0) ko.push(`${h} : l'encerclement n'a pas tout écrasé (${JSON.stringify(res)})`);

  // Écran d'amélioration, file de 12.
  await p.evaluate(async () => {
    const { addTail } = await import("/cortege/src/core/grid.js");
    const S = __cortege.S;
    for (const k of ["knight", "archer", "mage", "cleric"]) addTail(S, k);
    S.toSpawn = 0; S.en.length = 0;
  });
  await p.waitForSelector("#up.show");
  const deborde = await p.evaluate(() => { const c = document.querySelector("#up .card"); return c.scrollHeight - c.clientHeight; });
  if (deborde > 1) ko.push(`${h} : la carte d'amélioration déborde de ${deborde} px avec 12 héros`);
  const petits = await p.$$eval("#upF .fh", (l) => l.filter((b) => b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44).length);
  if (petits) ko.push(`${h} : ${petits} bouton(s) de la file sous 44 px`);
  await p.tap("#upF .fh >> nth=3");
  await p.screenshot({ path: path.join(OUT, `${h}-file-choisi.png`) });
  // Chaque symbole d'aide ressort d'au moins 3:1 sur le fond de SA case (case choisie comprise).
  const faibles = await p.$$eval("#upF .fh", (l) => {
    const rgb = (c) => { const m = c.match(/\d+/g).map(Number); return m.slice(0, 3); };
    const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    const lum = (v) => { const [r, g, b] = v.map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const out = [];
    for (const b of l) {
      const fond = lum(rgb(getComputedStyle(b).backgroundColor));
      for (const svg of b.querySelectorAll(".pips svg")) {
        const c = lum(hex(svg.querySelector("path").getAttribute("fill")));
        const r = (Math.max(c, fond) + 0.05) / (Math.min(c, fond) + 0.05);
        if (r < 3) out.push(svg.dataset.aide + " " + r.toFixed(2));
      }
    }
    return out;
  });
  if (faibles.length) ko.push(`${h} : symboles d'aide sous 3:1 (${faibles.join(", ")})`);
  const avant = await p.evaluate(() => __cortege.S.heroes.map((x) => x.cls).join(","));
  await p.tap("#upF .fh >> nth=0");
  const apres = await p.evaluate(() => __cortege.S.heroes.map((x) => x.cls).join(","));
  const a = avant.split(","), b = apres.split(",");
  if (!(a[0] === b[3] && a[3] === b[0])) ko.push(`${h} : l'échange n'a pas eu lieu (${avant} → ${apres})`);
  await p.screenshot({ path: path.join(OUT, `${h}-file-echange.png`) });

  // Fusion automatique : deux chevaliers en tête, une archère, un chevalier ; échanger
  // l'archère et le chevalier forme deux trios (chevaliers, archères), qui fusionnent aussitôt.
  await p.evaluate(() => {
    const S = __cortege.S, k = ["knight", "knight", "archer", "knight", "archer", "archer", "mage", "cleric", "cleric", "mage", "mage", "cleric"];
    S.heroes.forEach((x, i) => { x.cls = k[i]; x.tier = 1; });
  });
  await p.tap("#upF .fh >> nth=7"); await p.tap("#upF .fh >> nth=7"); // reconstruit la file (choisir puis lâcher)
  await p.screenshot({ path: path.join(OUT, `${h}-fusion-avant.png`) });
  await p.tap("#upF .fh >> nth=2");
  await p.tap("#upF .fh >> nth=3");
  const apres2 = await p.evaluate(() => __cortege.S.heroes.map((x) => x.cls + x.tier).join(","));
  if (!apres2.startsWith("knight2,archer2")) ko.push(`${h} : l'échange n'a pas fait de paladin (${apres2})`);
  const pastille = await p.textContent("#syn");
  if (!/Paladin/.test(pastille)) ko.push(`${h} : la pastille ne dit pas « Paladin » (${pastille})`);
  await p.screenshot({ path: path.join(OUT, `${h}-fusion-apres.png`) });

  // En jeu : un héros de chaque palier 3, une meute, la traîne en feu et le trait de la Vigie.
  await p.tap("#upL .upc >> nth=0");
  if (await p.isVisible("#upGo")) await p.tap("#upGo");
  await p.waitForTimeout(300);
  await p.evaluate(async () => {
    const { makeHero } = await import("/cortege/src/core/grid.js");
    const { spawn } = await import("/cortege/src/core/waves.js");
    const S = __cortege.S;
    const L = [["knight", 3], ["archer", 3], ["mage", 3], ["cleric", 3], ["knight", 2], ["archer", 2]];
    S.heroes = L.map(([c, t], i) => makeHero(S, c, 6, 9 + i, t));
    S.dir = { x: 0, y: -1 }; S.q.length = 0; S.trail.length = 0;
    S.en.length = 0; S.toSpawn = 1; S.spT = 99;
    for (let i = 0; i < 6; i++) { const e = spawn(S, "orc", false, { x: 6.5, y: 3 }); e.hp = e.max = 400; }
  });
  await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(OUT, `${h}-paliers-jeu.png`) });
  await ctx.close();
}
await nav.close();
srv.arreter();
if (ko.length) { console.log("ÉCHECS :\n- " + ko.join("\n- ")); process.exit(1); }
console.log("cortege-cercle-voir : tout est vert. Captures dans docs/cortege/forme/.");
