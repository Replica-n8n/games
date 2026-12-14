import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : le dehors autour de la borne, dans les trois mondes, sur un PC et un téléphone.
     node tools/cortege-dehors-voir.mjs   (captures dans docs/cortege/dehors/) */
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "docs", "cortege", "dehors");
fs.mkdirSync(OUT, { recursive: true });
const ko = [];
const srv = await servir();
const nav = await chromium.launch();
// « pixel9 » : la fenêtre du Pixel 9 de Julie, barres d Android ôtées (412 × 817, mesuré sur sa capture) : il n y reste que deux bandes minces.
for (const [w, h, nom] of [[1280, 800, "pc"], [412, 915, "tel"], [412, 817, "pixel9"]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: nom === "pc" ? 1 : 2.625 });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => ko.push(`${nom} erreur : ${e.message}`));
  await p.goto(srv.base + "cortege/");
  await p.waitForSelector("#menu.show");
  await p.evaluate(() => document.fonts.ready);
  await p.click("#bPlay");
  for (const [v, monde] of [[0, "village"], [5, "plaine"], [10, "marais"], [15, "crypte"]]) {
    if (v) {
      await p.evaluate((v) => { const S = __cortege.S; S.wave = v; S.toSpawn = 0; S.en.length = 0; }, v);
      await p.waitForSelector("#carte.show");
      await p.evaluate(() => __cortege.passerCarte());
      await p.waitForSelector("#up.show");
      await p.click("#upL .upc >> nth=0");
      if (await p.isVisible("#upGo")) await p.click("#upGo");
    }
    // Le cortège file droit sans pilote : figé assez tôt pour ne pas finir dans un mur.
    await p.waitForTimeout(1500);
    await p.evaluate(() => __cortege.freeze(true));
    await p.screenshot({ path: path.join(OUT, `${nom}-${monde}.png`) });
    await p.evaluate(() => __cortege.freeze(false));
  }
  await ctx.close();
}
await nav.close();
srv.arreter();
if (ko.length) { console.log("ÉCHECS :\n- " + ko.join("\n- ")); process.exit(1); }
console.log("cortege-dehors-voir : captures dans docs/cortege/dehors/.");
