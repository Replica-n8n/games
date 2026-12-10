import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : chaque écran au doigt, sur un téléphone, avec un robot qui joue.
   Captures dans docs/cortege/ ; échoue sur toute erreur de la page.
     node tools/cortege-ui.mjs [--gpu] */

const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege");
fs.mkdirSync(OUT, { recursive: true });
const echecs = [];
const verifie = (nom, ok, detail) => { if (!ok) echecs.push(nom + (detail !== undefined ? " : " + detail : "")); };

const srv = await servir();
const nav = await chromium.launch({ args: process.argv.includes("--gpu") ? ["--enable-gpu", "--ignore-gpu-blocklist"] : [] });
const ctx = await nav.newContext({ ...devices["Pixel 7"] });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (e) => erreurs.push(e.message));
p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") erreurs.push(m.text()); });
const photo = (nom) => p.screenshot({ path: path.join(OUT, nom + ".png") });

await p.goto(srv.base + "cortege/");
await p.waitForSelector("#menu.show");
await p.evaluate(() => document.fonts.ready);
await photo("1-menu");

// Le robot du dépôt, chargé dans la page : mêmes modules que le jeu.
await p.evaluate(async () => {
  const { createBot } = await import("/tools/cortege-bot.mjs");
  const b = createBot();
  /** @type {any} */ (window).__bot = setInterval(() => {
    const c = /** @type {any} */ (window).__cortege, S = c.S;
    if (!S || /** @type {any} */ (window).__botOff) return;
    if (c.mode === "up") { const cards = document.querySelectorAll("#upL .upc"); if (cards.length) /** @type {HTMLElement} */ (cards[b.choose(S)]).click(); }
    else if (c.mode === "play") b.play(S);
  }, 4);
});

await p.tap("#bPlay");
await p.waitForTimeout(6000);
const jeu = await p.evaluate(() => { const S = __cortege.S; return { mode: __cortege.mode, wave: S.wave, en: S.en.length, heroes: S.heroes.length, ticks: S.ticks }; });
verifie("la partie avance", jeu.ticks > 200, JSON.stringify(jeu));
await photo("2-partie");

// Écran d'amélioration : on arrête le robot à la fin de la vague pour le photographier.
await p.evaluate(() => { /** @type {any} */ (window).__botOff = true; });
await p.evaluate(() => { const S = __cortege.S; for (const e of S.en) e.hp = 0; S.toSpawn = 0; });
await p.waitForSelector("#up.show", { timeout: 5000 }).catch(() => {});
verifie("l'écran d'amélioration s'ouvre à la fin d'une vague", await p.isVisible("#up.show"));
const cartes = await p.$$eval("#upL .upc", (l) => l.map((b) => b.getBoundingClientRect().height));
verifie("trois améliorations, cibles d'au moins 44 px", cartes.length === 3 && cartes.every((h) => h >= 44), JSON.stringify(cartes));
verifie("le focus clavier est sur la première amélioration", await p.evaluate(() => document.activeElement?.classList.contains("upc")));
await photo("3-amelioration");
await p.keyboard.press("Enter");
await p.waitForTimeout(300);
verifie("Entrée choisit l'amélioration et relance la partie", await p.evaluate(() => __cortege.mode === "play" && __cortege.S.phase === "play"));

// Virage au clavier : il entre dans la file tout de suite. La logique est figée
// pendant les essais de commandes, sinon le cortège sans robot percute un mur.
await p.evaluate(() => __cortege.freeze(true));
const avant = await p.evaluate(() => ({ ...__cortege.S.dir }));
await p.keyboard.press(avant.x === 0 ? "ArrowLeft" : "ArrowUp");
const tourne = await p.evaluate(() => __cortege.S.q.length === 1);
verifie("une flèche met un virage en file", tourne);

// Balayage : le virage part pendant le geste, avant de lever le doigt.
const box = await p.locator("#cv").boundingBox();
const cdp = await ctx.newCDPSession(p);
await p.evaluate(() => { __cortege.S.q.length = 0; });
const d0 = await p.evaluate(() => ({ ...__cortege.S.dir }));
const geste = d0.y === 0 ? [0, 60] : [60, 0];
const x0 = box.x + box.width / 2, y0 = box.y + box.height / 2;
await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] });
for (let i = 1; i <= 6; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + (geste[0] * i) / 6, y: y0 + (geste[1] * i) / 6 }] });
const pendant = await p.evaluate((d0) => { const S = __cortege.S; return S.q.length > 0 || S.dir.x !== d0.x || S.dir.y !== d0.y; }, d0);
await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
verifie("le balayage tourne avant que le doigt se lève", pendant);

await p.evaluate(() => { /** @type {any} */ (window).__botOff = false; __cortege.freeze(false); });

// Pause : bouton, puis Espace pour reprendre
// Après un balayage simulé par CDP, Chrome ne fabrique plus de clic à partir d'un
// toucher (artefact de l'émulation : le bouton répond au doigt dans un essai isolé).
await p.click("#pz");
verifie("le bouton II met en pause", await p.isVisible("#pause.show"));
await photo("4-pause");
await p.keyboard.press(" ");
verifie("Espace reprend", await p.evaluate(() => __cortege.mode === "play"));

// Fin de partie
await p.evaluate(() => { for (const h of __cortege.S.heroes) h.hp = 0; });
await p.waitForSelector("#go.show", { timeout: 3000 }).catch(() => {});
verifie("l'écran de fin s'ouvre", await p.isVisible("#go.show"));
await photo("5-fin");

// Cibles tactiles de la barre et des écrans
const petites = await p.$$eval("button", (l) => l.filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 44 || b.getBoundingClientRect().width < 44)).map((b) => b.id || b.textContent));
verifie("aucun bouton visible sous 44 px", petites.length === 0, petites.join(", "));

verifie("aucune erreur dans la page", erreurs.length === 0, erreurs.join(" | "));
await nav.close();
srv.arreter();
if (echecs.length) { console.log("ÉCHECS :\n- " + echecs.join("\n- ")); process.exit(1); }
console.log("cortege-ui : tout est vert. Captures dans docs/cortege/.");
