/* Cortège : ce qui se MONTRE au lieu de s’écrire (doigt de départ, échange de deux héros).
     node tools/cortege-montrer-voir.mjs   (captures dans docs/cortege/montrer/) */
import { chromium } from "playwright";
import { servir } from "./serveur.mjs";
import { fileURLToPath } from "node:url";
const OUT = fileURLToPath(new URL("../docs/cortege/montrer/", import.meta.url));
import fs from "node:fs"; fs.mkdirSync(OUT, { recursive: true });
const srv = await servir(); const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const ko = [];
p.on("pageerror", (e) => ko.push(e.message));
await p.goto(srv.base + "cortege/"); await p.waitForSelector("#menu.show"); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: OUT + "1-menu.png" });
await p.tap("#bPlay"); await p.waitForTimeout(900);
const geste = await p.evaluate(() => !document.getElementById("geste").hidden);
await p.screenshot({ path: OUT + "2-geste.png" });
// un vrai balayage efface le doigt et s'en souvient
await p.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" })));
await p.waitForTimeout(100);
const apres = await p.evaluate(() => ({ cache: document.getElementById("geste").hidden, vu: JSON.parse(localStorage.getItem("cortege")).seen }));
await p.evaluate(async () => { const { addTail } = await import("/cortege/src/core/grid.js"); const S = __cortege.S; for (const k of ["knight", "archer", "mage"]) addTail(S, k); S.toSpawn = 0; S.en.length = 0; });
await p.waitForSelector("#up.show");
await p.waitForTimeout(1350);
await p.screenshot({ path: OUT + "3-echange-demo.png" });
const anim = await p.evaluate(() => document.getAnimations().length);
await p.waitForTimeout(3500);
await p.tap("#upF .fh >> nth=2");
await p.screenshot({ path: OUT + "4-heros-choisi.png" });
const ok = geste && apres.cache && apres.vu.geste && anim >= 2 && !ko.length;
console.log(ok ? "cortege-montrer-voir : tout est vert. Captures dans docs/cortege/montrer/." : "ÉCHEC : " + JSON.stringify({ geste, apres, anim, ko }));
if (!ok) process.exitCode = 1;
await nav.close(); srv.arreter();
