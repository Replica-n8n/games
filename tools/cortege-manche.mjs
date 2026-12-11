import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : le manche (joystick) au doigt, dans le vrai jeu, sur un téléphone.
   Pouce posé n'importe où : l'anneau apparaît ; tenu sur le côté, la file tourne ;
   tenu vers l'ARRIÈRE, elle fait demi-tour (deux virages) ; un coup de doigt bref
   vers l'arrière finit aussi son demi-tour ; lâché, l'anneau disparaît ; sur le menu,
   pas d'anneau. Captures dans docs/cortege/manche/.
     node tools/cortege-manche.mjs */
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "docs", "cortege", "manche");
fs.mkdirSync(OUT, { recursive: true });
const ko = [], erreurs = [];
const verifie = (nom, ok, detail) => { if (!ok) ko.push(nom + (detail !== undefined ? " : " + detail : "")); };
const srv = await servir();
const nav = await chromium.launch();
const ctx = await nav.newContext({ ...devices["Pixel 7"] });
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(e.message));
await p.goto(srv.base + "cortege/");
await p.waitForSelector("#menu.show");
await p.evaluate(() => document.fonts.ready);

// Sur le menu, un doigt posé ne fait pas d'anneau.
const a = await p.locator("#arena").boundingBox();
await p.mouse.move(a.x + 40, a.y + a.height - 60); await p.mouse.down();
verifie("pas d'anneau sur le menu", await p.evaluate(() => document.getElementById("manche").hidden));
await p.mouse.up();

/** Partie calme : file de départ (2 héros) au centre, en montée, aucun monstre. */
async function calme() {
  await p.evaluate(() => {
    const c = window.__cortege; c.newGame();
    const S = c.S; S.toSpawn = 99; S.spT = 1e9; S.en.length = 0; S.tokT = 1e9;
    const H = S.heroes; H.forEach((h, i) => { h.x = h.px = 6; h.y = h.py = 10 + i; });
    S.dir = { x: 0, y: -1 }; S.q.length = 0;
  });
  await p.waitForTimeout(100);
}
const etat = () => p.evaluate(() => { const S = window.__cortege.S; return { dir: S.dir.x + "," + S.dir.y, x: S.heroes[0].x, n: S.heroes.length }; });
const ox = a.x + a.width * 0.3, oy = a.y + a.height * 0.75;

// 1. Tenu vers la droite : la file tourne à droite et continue.
await calme();
await p.mouse.move(ox, oy); await p.mouse.down();
await p.mouse.move(ox + 30, oy + 4, { steps: 4 });
verifie("l'anneau apparaît sous le pouce", !(await p.evaluate(() => document.getElementById("manche").hidden)));
await p.waitForTimeout(500);
await p.screenshot({ path: path.join(OUT, "1-tenu-droite.png") });
let e = await etat();
verifie("tenu à droite : la file va à droite", e.dir === "1,0", JSON.stringify(e));

// 2. Toujours tenu, le pouce part vers la GAUCHE (l'arrière) : demi-tour.
await p.mouse.move(ox - 40, oy, { steps: 6 });
await p.waitForTimeout(250);
await p.screenshot({ path: path.join(OUT, "2-demi-tour.png") });
await p.waitForTimeout(700);
e = await etat();
verifie("tenu vers l'arrière : demi-tour, sans perdre de héros", e.dir === "-1,0" && e.n === 2, JSON.stringify(e));
await p.mouse.up();
verifie("lâché : l'anneau disparaît", await p.evaluate(() => document.getElementById("manche").hidden));

// 3. Un coup de doigt bref vers l'arrière finit son demi-tour tout seul.
await calme();
await p.mouse.move(ox, oy); await p.mouse.down();
await p.mouse.move(ox, oy + 30, { steps: 3 }); await p.mouse.up();
await p.waitForTimeout(1000);
e = await etat();
verifie("coup de doigt vers l'arrière : demi-tour complet", e.dir === "0,1" && e.n === 2, JSON.stringify(e));

// 4. Au clavier, la flèche vers l'arrière aussi.
await calme();
await p.keyboard.press("ArrowDown");
await p.waitForTimeout(1000);
e = await etat();
verifie("flèche vers l'arrière : demi-tour", e.dir === "0,1", JSON.stringify(e));

await nav.close();
srv.arreter();
if (erreurs.length) ko.push("erreurs de la page : " + erreurs.join(" | "));
if (ko.length) { console.log("✗ " + ko.join("\n✗ ")); process.exit(1); }
console.log("✓ manche : anneau, virage tenu, demi-tour tenu, coup de doigt, clavier");
process.exit(0);
