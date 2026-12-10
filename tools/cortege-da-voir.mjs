import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège, direction « Borne 16 bits » : chaque écran sur trois hauteurs de téléphone.
   Échoue si une carte déborde (défile) ou si une cible fait moins de 44 px.
     node tools/cortege-da-voir.mjs   (captures dans docs/cortege/borne/) */
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "docs", "cortege", "borne");
fs.mkdirSync(OUT, { recursive: true });
const srv = await servir();
const nav = await chromium.launch();
const ko = [];
for (const [w, h] of [[412, 915], [360, 732], [360, 640]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => ko.push(`${w}x${h} erreur : ${e.message}`));
  await p.goto(srv.base + "cortege/");
  await p.waitForSelector("#menu.show");
  await p.evaluate(() => document.fonts.ready);
  const deborde = async (nom) => {
    const r = await p.evaluate(() => { const c = document.querySelector(".ov.show .card"); return c ? c.scrollHeight - c.clientHeight : 0; });
    if (r > 1) ko.push(`${w}x${h} ${nom} : la carte déborde de ${r} px`);
    const petits = await p.evaluate(() => [...document.querySelectorAll("button")].filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44)).map((b) => b.id || b.textContent.trim()));
    if (petits.length) ko.push(`${w}x${h} ${nom} : cibles < 44 px : ${petits.join(", ")}`);
  };
  // Première carte ; une recrue laisse l'écran ouvert sur « Reprendre ».
  const choisir = async () => { await p.click("#upL .upc >> nth=0"); if (await p.isVisible("#upGo")) await p.click("#upGo"); };
  await deborde("menu");
  await p.screenshot({ path: path.join(OUT, `${h}-menu.png`) });
  await p.tap("#bPlay");
  await p.evaluate(async () => {
    const { addTail } = await import("/cortege/src/core/grid.js");
    const S = __cortege.S;
    for (const k of ["knight", "knight", "archer", "mage", "cleric"]) addTail(S, k);
  });
  await p.waitForTimeout(3500);
  await p.screenshot({ path: path.join(OUT, `${h}-partie.png`) });
  await p.evaluate(() => { const S = __cortege.S; for (const e of S.en) e.hp = 0; S.toSpawn = 0; });
  await p.waitForSelector("#up.show");
  await deborde("amélioration");
  await p.screenshot({ path: path.join(OUT, `${h}-amelioration.png`) });
  for (const [v, nom] of [[5, "crypte"], [10, "marais"]]) {
    if (h !== 732) break;
    await p.evaluate((v) => { const S = __cortege.S; S.wave = v; S.toSpawn = 0; S.en.length = 0; }, v);
    await p.waitForTimeout(300);
    if (!(await p.isVisible("#up.show"))) await p.waitForSelector("#up.show");
    await choisir();
    await p.waitForTimeout(2500);
    await p.screenshot({ path: path.join(OUT, `${h}-${nom}.png`) });
  }
  if (await p.isVisible("#up.show")) await choisir();
  await p.click("#pz");
  await deborde("pause");
  await p.click("#bResume");
  await p.evaluate(() => { const S = __cortege.S; S.heroes.length = 1; S.heroes[0].hp = 0; });
  await p.waitForSelector("#go.show", { timeout: 5000 });
  await deborde("fin");
  await p.screenshot({ path: path.join(OUT, `${h}-fin.png`) });
  await ctx.close();
}
await nav.close();
srv.arreter();
if (ko.length) { console.log("ÉCHECS :\n- " + ko.join("\n- ")); process.exit(1); }
console.log("cortege-da-voir : tout tient. Captures dans docs/cortege/borne/.");
