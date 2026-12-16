import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Les monstres animés (essai du 2026-12-16 ; Julie : « les ennemis n'ont aucune animation,
   on ne les voit même pas marcher ou faire des attaques »). Le VRAI dessin du jeu, écran de
   Pixel 9, image par image, pour aujourd'hui, A (marche + élan) et B (A + image de coup,
   griffure, poussière, pillard qui lève sa torche). Puis une vidéo de B, le robot aux commandes.
     node tools/cortege-anim-voir.mjs [--sans-video] → docs/cortege/anim/ */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "anim");
fs.mkdirSync(OUT, { recursive: true });
const VIDEO = !process.argv.includes("--sans-video");
const VARIANTES = [
  { v: "", titre: "Aujourd'hui" },
  { v: "a", titre: "A. Marche et élan" },
  { v: "b", titre: "B. A + coup, griffure, poussière" },
];
/** Une bande = 5 images d'un monstre ; f(i) règle l'instant i (dans la page). */
const BANDES = [
  { id: "orc-marche", titre: "Orc qui marche vers la droite", type: "orc", x: 3, y: 8 },
  { id: "torche-marche", titre: "Orc à torche qui marche vers la gauche", type: "torche", x: 9, y: 8 },
  { id: "rat-marche", titre: "Rat qui court vers la gauche", type: "rat", x: 9, y: 8 },
  { id: "slime-marche", titre: "Slime qui avance", type: "slime", x: 3, y: 8 },
  { id: "orc-coup", titre: "Orc qui frappe le chevalier", type: "orc", coup: true },
  { id: "torche-coup", titre: "Orc à torche qui frappe", type: "torche", coup: true },
  { id: "rat-coup", titre: "Rat qui mord", type: "rat", coup: true },
  { id: "slime-coup", titre: "Slime qui frappe", type: "slime", coup: true },
  { id: "pillard-leve", titre: "Le pillard lève sa torche, puis la lance", type: "pillard", leve: true },
];

const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const erreurs = [];
const ctx = await nav.newContext({ viewport: { width: 412, height: 815 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(e.message));
await p.goto(srv.base + "cortege/");
await p.waitForSelector("#menu.show");
await p.evaluate(() => document.fonts.ready);
await p.click("#bPlay");
await p.waitForTimeout(800);
await p.evaluate(async () => {
  window.__cortege.freeze(true); window.requestAnimationFrame = () => 0;
  window.__M = {
    grid: await import("/cortege/src/core/grid.js"), waves: await import("/cortege/src/core/waves.js"),
    fx: await import("/cortege/src/render/fx.js"), draw: await import("/cortege/src/render/draw.js"),
    syn: await import("/cortege/src/core/synergies.js"), anim: await import("/cortege/src/render/anim.js"),
    sprites: await import("/cortege/src/render/sprites.js"), bal: await import("/cortege/src/core/balance.js"),
  };
});

// 1. Les images, en grand.
const images = await p.evaluate(() => {
  const { IMG } = window.__M.anim, { SPR } = window.__M.sprites, out = {};
  const grand = (c) => { const g = document.createElement("canvas"); g.width = g.height = 18 * 7; const x = g.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(c, 0, 0, g.width, g.height); return g.toDataURL(); };
  for (const k of Object.keys(IMG)) out[k] = [grand(SPR[k]), ...IMG[k].pas.map((d) => grand(d[0].n)), IMG[k].coup ? grand(IMG[k].coup[0].n) : null, grand(IMG[k].pas[0][1].n)];
  return out;
});

/** Une bande dans le vrai jeu : 5 recadrages autour du monstre. */
async function bande(B, v) {
  return p.evaluate(([B, v]) => {
    const M = window.__M, S = window.__cortege.S, cv = document.getElementById("cv");
    M.anim.ANIM.variante = v; M.fx.clearFx(); M.fx.view.reduced = false; M.fx.view.shake = 0;
    S.en.length = 0; S.tok.length = 0; S.shots.length = 0; S.gems.length = 0; S.braises.length = 0; S.torches.length = 0; S.ev.n = 0;
    S.heroes = [["knight", 1], ["archer", 1], ["mage", 1]].map(([c, t], i) => M.grid.makeHero(S, c, 6, 9 + i, t));
    for (const h of S.heroes) { h.cd = 99; h.vx = h.x + 0.5; h.vy = h.y + 0.5; h.px = h.x; h.py = h.y; }
    S.dir = { x: 0, y: -1 }; M.syn.countClasses(S);
    const e = M.waves.spawn(S, B.type, B.type === "pillard"); e.sp = 0; e.cd = -1;
    const h = S.heroes[0], T = cv.width / S.cols, out = [];
    // Le monstre se pose une fois (l'écran retient où il était : pas de faux pas au départ).
    const placer = (x, y) => { e.x = x; e.y = y; };
    if (B.coup) placer(h.vx + 0.62, h.vy - 0.1);
    else if (B.leve) placer(9.5, 6.5);
    else placer(B.x + 0.5, B.y + 0.5);
    M.draw.drawFrame(S, 0, 1);
    const dirx = B.x > 6 ? -1 : 1;
    for (let i = 0; i < 5; i++) {
      if (B.coup) { e.cd = M.bal.COMBAT.enemyHitCooldown - [0.001, 0.05, 0.1, 0.16, 0.24][i]; e.hx = h.vx; e.hy = h.vy; }
      else if (B.leve) { e.feuT = [0.6, 0.4, 0.25, 0.08, 0.6][i]; }
      else for (let k = 0; k < 4; k++) { e.x += dirx * 0.04 * (B.type === "rat" ? 1.6 : 1); M.draw.drawFrame(S, 0, 1 + i * 0.1 + k * 0.02); }
      M.fx.view.shake = 0;
      M.draw.drawFrame(S, 0, 1.2 + i * 0.1);
      const cx = B.coup ? (e.x + h.vx) / 2 : e.x, cy = B.coup ? (e.y + h.vy) / 2 - 0.2 : e.y - 0.2;
      const w = (B.coup ? 2.4 : 1.8) * T, r = document.createElement("canvas");
      r.width = Math.round(w); r.height = Math.round(1.8 * T);
      r.getContext("2d").drawImage(cv, Math.round(cx * T - w / 2), Math.round(cy * T - 0.9 * T), r.width, r.height, 0, 0, r.width, r.height);
      out.push(r.toDataURL());
    }
    return out;
  }, [B, v]);
}
const lignes = [];
for (const B of BANDES) {
  const par = [];
  for (const V of VARIANTES) par.push(await bande(B, V.v));
  lignes.push({ B, par });
}

// 2. Le plateau entier, en B, pendant une vraie vague.
const pg = await nav.newPage({ viewport: { width: 1250, height: 900 } });
const img = (d) => `<img src="${d}">`;
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:22px;background:#f4f1ea;font:15px system-ui;color:#1d1b18;width:1300px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:18px;margin:22px 0 8px}p{margin:0 0 12px;color:#4a463f;max-width:1150px}
.sp{display:flex;gap:26px;flex-wrap:wrap}.sp figure{margin:0}.sp .r{display:flex;gap:6px}.sp img{width:84px;image-rendering:pixelated;background:#2a2236;border-radius:4px}
.sp figcaption{font-size:13px;color:#4a463f;margin-top:3px}
table{border-collapse:collapse}td,th{padding:6px 8px;vertical-align:top;text-align:left}th{font-size:15px}td.t{width:150px;font-size:14px;color:#1d1b18}
h3{font-size:15px;margin:0 0 6px}.blocs{display:grid;grid-template-columns:1fr 1fr;gap:22px 30px}.lg{display:flex;align-items:center;gap:8px;margin-bottom:4px}
.lg span{width:86px;font-size:13px;color:#4a463f}.r{display:flex;gap:3px}.lg .r img{height:96px;image-rendering:pixelated;border-radius:3px}</style>
<h1>Cortège : des monstres qui marchent et qui frappent</h1>
<p><b>A</b> : deux images de marche (les pieds se lèvent l'un après l'autre), le monstre se tourne vers où il va, et il bondit vers le héros quand il frappe. <b>B</b> : A, plus une image de coup (bras levés, torche abattue, gueule ouverte), une griffure blanche sur le héros touché, de la poussière sous les pas, et le pillard qui lève sa torche avant de la lancer.</p><p>Aujourd'hui chaque monstre n'a qu'une image : il glisse sur le sol, et son coup ne se voit pas (seuls les PV du héros baissent). Le rat, dessiné de profil, recule quand il va à gauche. Ici le vrai dessin du jeu, écran de Pixel 9, cinq instants de suite. Rien ne change aux règles.</p>
<h2>Les nouvelles images (agrandies)</h2>
<div class="sp">${Object.entries(images).map(([k, l]) => `<figure><div class="r">${l.map((d) => (d ? img(d) : "")).join("")}</div><figcaption>${{ orc: "orc", torche: "orc à torche", pillard: "pillard", rat: "rat" }[k]} : aujourd'hui, pas 1, pas 2${l[3] ? ", coup (B)" : ""}, tourné à gauche</figcaption></figure>`).join("")}</div>
<p style="margin-top:8px">Slime, petit slime, têtard et flammèche n'ont pas de jambes : ils s'écrasent puis s'étirent en avançant, et se dressent pour frapper (B).</p>
<h2>Image par image, dans le vrai jeu</h2>
<div class="blocs">${lignes.map(({ B, par }) => `<div class="bloc"><h3>${B.titre}</h3>${par.map((l, i) => `<div class="lg"><span>${["Aujourd'hui", "A", "B"][i]}</span><div class="r">${l.map(img).join("")}</div></div>`).join("")}</div>`).join("")}</div>`);
await pg.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
await ctx.close();

// 3. La vidéo : variante B, une vraie vague au village, le robot aux commandes.
if (VIDEO) {
  const vctx = await nav.newContext({ viewport: { width: 412, height: 815 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, recordVideo: { dir: OUT, size: { width: 412, height: 815 } } });
  const vp = await vctx.newPage();
  vp.on("pageerror", (e) => erreurs.push("vidéo : " + e.message));
  await vp.goto(srv.base + "cortege/");
  await vp.waitForSelector("#menu.show");
  await vp.click("#bPlay");
  await vp.waitForTimeout(500);
  await vp.evaluate(async () => {
    const { ANIM } = await import("/cortege/src/render/anim.js");
    const { createBot } = await import("/tools/cortege-bot.mjs");
    const { makeHero } = await import("/cortege/src/core/grid.js");
    const { countClasses } = await import("/cortege/src/core/synergies.js");
    const { startWave } = await import("/cortege/src/core/waves.js");
    ANIM.variante = "b";
    const S = window.__cortege.S, bot = createBot();
    S.en.length = 0; S.wave = 4; startWave(S);
    S.heroes = [["knight", 1], ["archer", 2], ["mage", 1], ["knight", 1], ["cleric", 1], ["archer", 1]].map(([c, t], i) => makeHero(S, c, 6, 9 + i, t));
    S.dir = { x: 0, y: -1 }; countClasses(S);
    const raf = window.requestAnimationFrame.bind(window);
    const f = () => { if (window.__cortege.S) bot.play(window.__cortege.S); raf(f); };
    raf(f);
  });
  await vp.waitForTimeout(14000);
  const chemin = await vp.video().path();
  await vctx.close();
  const final = path.join(OUT, "village-b.webm");
  fs.renameSync(chemin, final);
  console.log("vidéo :", final);
}
await nav.close();
srv.arreter();
if (erreurs.length) { console.log(erreurs.join("\n")); process.exit(1); }
console.log("✓ docs/cortege/anim/planche.png");
