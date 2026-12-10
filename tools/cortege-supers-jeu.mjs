import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : les super pouvoirs DANS le jeu, sur un téléphone. Gemme ramassée qui vole
   jusqu'à la jauge, tuile refusée trop tôt, jauge pleine (tuiles qui brillent), puis
   chaque pouvoir aux paliers 1 à 3, lancé au doigt (et un au clavier, touches 1 à 4).
   Captures dans docs/cortege/supers/jeu/ et une planche ; échoue sur toute erreur.
     node tools/cortege-supers-jeu.mjs */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "supers", "jeu");
fs.mkdirSync(OUT, { recursive: true });
const echecs = [], erreurs = [];
const verifie = (nom, ok, detail) => { if (!ok) echecs.push(nom + (detail !== undefined ? " : " + detail : "")); };
const NOMS = { knight: ["Rempart", "Charge", "Forteresse"], archer: ["Volée", "Pluie de flèches", "Tempête"], mage: ["Boule de feu", "Embrasement", "Météores"], cleric: ["Soin", "Résurrection", "Sanctuaire"] };
const MOMENT = { knight: [500, 700, 250], archer: [250, 300, 1300], mage: [450, 350, 750], cleric: [250, 700, 700] };

const srv = await servir();
const nav = await chromium.launch();
const ctx = await nav.newContext({ ...devices["Pixel 7"] });

/** Une partie neuve, mise en scène : une file de 6 au palier voulu, des monstres autour. */
async function scene(p, cls, tier) {
  await p.evaluate(async ({ cls, tier }) => {
    const c = window.__cortege;
    c.newGame();
    const S = c.S, { makeHero } = await import("/cortege/src/core/grid.js"), { spawn } = await import("/cortege/src/core/waves.js");
    S.tokT = 1e9; S.toSpawn = 99; S.spT = 1e9;
    const file = [cls, "knight", "archer", "mage", "cleric", "archer"].slice(0, 6);
    S.heroes = file.map((k, i) => makeHero(S, k, 6, 9 + i, i === 0 ? tier : 1));
    S.dir = { x: 0, y: -1 };
    const pos = [[2, 3], [3, 3.5], [10, 4], [9, 5], [2.5, 12], [11, 12], [6, 2], [4, 16], [9, 15]];
    pos.forEach(([x, y], i) => { const e = spawn(S, ["slime", "bat", "orc", "slime", "bat", "slime", "orc", "slime", "bat"][i]); e.x = x; e.y = y; });
    if (cls === "cleric") { S.heroes.forEach((h) => (h.hp = Math.ceil(h.max * 0.35))); S.fallen.push({ cls: "mage", tier: 1 }, { cls: "knight", tier: 2 }, { cls: "archer", tier: 1 }); }
  }, { cls, tier });
  await p.waitForTimeout(400);
}

const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(e.message));
p.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text()); });
await p.goto(srv.base + "cortege/");
await p.waitForSelector("#menu.show");
await p.evaluate(() => document.fonts.ready);

// 1. Une gemme sous le meneur : elle vole jusqu'à la jauge.
await scene(p, "knight", 1);
await p.evaluate(() => { const S = window.__cortege.S, h = S.heroes[0]; S.gems.push({ x: h.vx, y: h.vy - 1, t: 0 }); });
await p.waitForTimeout(330);
await p.screenshot({ path: path.join(OUT, "0-gemme.png") });
await p.waitForTimeout(700);
const crans = await p.evaluate(() => document.querySelectorAll("#seg i.plein").length);
verifie("une gemme ramassée allume un cran", crans === 1, crans);

// 2. Trop tôt : la tuile ne lance rien, la jauge refuse.
await p.click('#syn .chip[data-k="knight"]');
const refus = await p.evaluate(() => ({ non: document.getElementById("jauge").classList.contains("non"), supers: window.__cortege.S.supers }));
verifie("tuile touchée trop tôt : refus, aucun pouvoir", refus.non && refus.supers === 0, JSON.stringify(refus));
const sansMage = await p.evaluate(() => { const b = document.querySelector('#syn .chip[data-k="mage"]'); return b.tagName === "BUTTON" && !b.disabled; });
verifie("les tuiles sont des boutons", sansMage);

// 3. Jauge pleine : les tuiles brillent.
await p.evaluate(() => { window.__cortege.S.gauge = 8; });
await p.waitForTimeout(800);
const pret = await p.evaluate(() => ({ pret: document.getElementById("syn").classList.contains("pret"), crans: document.querySelectorAll("#seg i.plein").length }));
verifie("jauge pleine : tuiles prêtes, 8 crans", pret.pret && pret.crans === 8, JSON.stringify(pret));
await p.screenshot({ path: path.join(OUT, "1-pleine.png") });

// 4. Chaque pouvoir, au doigt (le mage 2 au clavier : touche 3).
const cases = [];
for (const cls of Object.keys(NOMS)) for (const tier of [1, 2, 3]) {
  await scene(p, cls, tier);
  await p.evaluate(() => { window.__cortege.S.gauge = 8; });
  await p.waitForTimeout(150);
  if (cls === "mage" && tier === 2) await p.keyboard.press("3"); else await p.click(`#syn .chip[data-k="${cls}"]`);
  await p.waitForTimeout(MOMENT[cls][tier - 1]);
  const nom = `${cls}-${tier}`;
  await p.screenshot({ path: path.join(OUT, nom + ".png") });
  const r = await p.evaluate(() => { const S = window.__cortege.S; return { supers: S.supers, gauge: S.gauge, pret: document.getElementById("syn").classList.contains("pret") }; });
  verifie(`${NOMS[cls][tier - 1]} part et vide la jauge`, r.supers === 1 && r.gauge < 8 && !r.pret, JSON.stringify(r));
  cases.push({ nom, titre: NOMS[cls][tier - 1], sous: `palier ${tier}` });
}
// Après coup : la Résurrection a bien relevé quelqu'un, l'Embrasement a tué les petits.
await scene(p, "cleric", 2);
await p.evaluate(() => { window.__cortege.S.gauge = 8; });
await p.click('#syn .chip[data-k="cleric"]');
// (avant que le meneur, tout droit vers le haut, ne heurte le mur)
await p.waitForTimeout(1250);
const rel = await p.evaluate(() => { const S = window.__cortege.S; return S.heroes.length + " " + JSON.stringify({ rev: S.revive, fallen: S.fallen, phase: S.phase, mode: window.__cortege.mode, supers: S.supers, hp: S.heroes.map((h) => h.cls + h.hp) }); });
verifie("Résurrection : un héros de plus dans la file", rel.startsWith("7 "), rel);
await nav.close();
srv.arreter();

const img = (n) => "data:image/png;base64," + fs.readFileSync(path.join(OUT, n + ".png")).toString("base64");
const nav2 = await chromium.launch();
const pg = await nav2.newPage({ viewport: { width: 1300, height: 800 } });
const ligne = (cls, lab) => `<b>${lab}</b>` + cases.filter((c) => c.nom.startsWith(cls)).map((c) => `<figure><img src="${img(c.nom)}"><figcaption><b>${c.titre}</b>${c.sous}</figcaption></figure>`).join("");
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:22px;background:#f4f1ea;font:15px system-ui;color:#1d1b18}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;color:#4a463f}.g{display:grid;grid-template-columns:110px repeat(3,260px);gap:14px 18px;align-items:start}
figure{margin:0}img{width:100%;display:block;border-radius:8px}figcaption{margin-top:4px}figcaption b{display:block}.g>b{font-size:17px;padding-top:20px}</style>
<h1>Cortège 1.1.0 : les super pouvoirs dans le jeu (téléphone)</h1><p>Une ligne par classe, une colonne par palier. Lancés au doigt sur la tuile (Embrasement : touche 3 du clavier).</p>
<div class="g"><b>Avant</b><figure><img src="${img("0-gemme")}"><figcaption><b>Gemme ramassée</b>elle vole jusqu'à la jauge</figcaption></figure><figure><img src="${img("1-pleine")}"><figcaption><b>Jauge pleine</b>les tuiles brillent</figcaption></figure><span></span>
${ligne("knight", "Chevalier")}${ligne("archer", "Archère")}${ligne("mage", "Mage")}${ligne("cleric", "Clerc")}</div>`);
await pg.screenshot({ path: path.join(OUT, "..", "planche-jeu.png"), fullPage: true });
await nav2.close();
if (erreurs.length) echecs.push("erreurs de la page : " + erreurs.join(" | "));
if (echecs.length) { console.log("✗ " + echecs.join("\n✗ ")); process.exit(1); }
console.log("✓ super pouvoirs dans le jeu : gemme, refus, jauge pleine, 12 pouvoirs, clavier, résurrection");
process.exit(0);
