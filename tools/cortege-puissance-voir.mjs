import { chromium, devices } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : montrer la force du cortège. Un cortège de 12 (trois de chaque classe)
   à la vague 6, le robot qui esquive, des captures prises pendant que les meutes
   arrivent ; puis l'écran d'amélioration qui dit « avant → après ».
     node tools/cortege-puissance-voir.mjs  (captures dans docs/cortege/puissance/) */
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "docs", "cortege", "puissance");
const srv = await servir();
const nav = await chromium.launch();
const p = await (await nav.newContext({ ...devices["Pixel 7"] })).newPage();
const erreurs = [];
p.on("pageerror", (e) => erreurs.push(e.message));
await p.goto(srv.base + "cortege/");
await p.waitForSelector("#menu.show");
await p.evaluate(() => document.fonts.ready);
await p.tap("#bPlay");
await p.evaluate(async () => {
  const { createBot } = await import("/tools/cortege-bot.mjs");
  const { addTail } = await import("/cortege/src/core/grid.js");
  const S = __cortege.S;
  while (S.heroes.length < 12) addTail(S, ["knight", "archer", "mage", "cleric"][S.heroes.length % 4]);
  S.wave = 5; S.toSpawn = 0; S.en.length = 0;
  const b = createBot({ dodge: 6 });
  window.__bot = setInterval(() => {
    const c = __cortege;
    if (window.__botOff || !c.S) return;
    if (c.mode === "up") { const cards = document.querySelectorAll("#upL .upc"); if (cards.length) cards[0].click(); else document.getElementById("upGo")?.click(); }
    else if (c.mode === "play") b.play(c.S);
  }, 4);
});
const prises = [];
for (let i = 0; i < 8; i++) {
  await p.waitForTimeout(1500);
  const n = await p.evaluate(() => __cortege.S.en.length);
  prises.push(n);
  await p.screenshot({ path: path.join(OUT, `jeu-${i}.png`) });
}
await p.evaluate(() => { window.__botOff = true; const S = __cortege.S; for (const e of S.en) e.hp = 0; S.toSpawn = 0; });
await p.waitForSelector("#up.show", { timeout: 8000 });
await p.screenshot({ path: path.join(OUT, "amelioration.png") });
console.log("monstres à l'écran :", prises.join(", "), erreurs.length ? "ERREURS " + erreurs.join(" | ") : "aucune erreur");
await nav.close();
srv.arreter();
