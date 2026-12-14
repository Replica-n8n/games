import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège 1.6.0, « des hordes à faucher » : le vrai jeu, le robot qui esquive aux commandes,
   le temps avancé à la main (rien ne dépend de la vitesse de la machine).
     node tools/cortege-hordes-voir.mjs → docs/cortege/hordes/planche.png
   Rangée 1 : une vague de chaque monde (crypte 16, village 21, plaine 26) après 25 s de jeu.
   Rangée 2 : le compteur de fauche à ses quatre paliers (3, 10, 25, 50).
   Puis le coût d'une image au plafond de monstres (avec la carte graphique). */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "hordes");
fs.mkdirSync(OUT, { recursive: true });
const erreurs = [];
const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await nav.newContext({ viewport: { width: 412, height: 817 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(e.message));
await p.goto(srv.base + "cortege/");
await p.waitForSelector("#menu.show");
await p.evaluate(() => document.fonts.ready);
await p.click("#bPlay");
await p.waitForTimeout(600);
await p.evaluate(() => { window.__cortege.freeze(true); window.requestAnimationFrame = () => 0; });

/** Une vague jouée par le robot : la vague w, `sec` secondes, un cortège de palier 2-3. */
async function vague(nom, w, sec) {
  const r = await p.evaluate(async ([w, sec]) => {
    const S = window.__cortege.S;
    const M = {
      grid: await import("/cortege/src/core/grid.js"), waves: await import("/cortege/src/core/waves.js"),
      game: await import("/cortege/src/core/game.js"), fx: await import("/cortege/src/render/fx.js"),
      draw: await import("/cortege/src/render/draw.js"), syn: await import("/cortege/src/core/synergies.js"),
      bal: await import("/cortege/src/core/balance.js"), bot: await import("/tools/cortege-bot.mjs"),
      rng: await import("/cortege/src/core/rng.js"),
    };
    window.__M = M;
    M.fx.clearFx();
    S.rng = M.rng.mulberry32(7 + w);
    S.en.length = 0; S.tok.length = 0; S.shots.length = 0; S.gems.length = 0; S.ev.n = 0; S.tokT = 1e9;
    S.phase = "play";
    S.wave = w - 1; M.waves.startWave(S);
    const file = [["knight", 3], ["archer", 3], ["mage", 2], ["knight", 2], ["cleric", 2], ["archer", 2], ["mage", 3], ["knight", 2]];
    S.heroes = file.map(([c, t], i) => M.grid.makeHero(S, c, 6, 9 + i, t));
    M.syn.countClasses(S);
    const bot = M.bot.createBot({ dodge: 6 });
    let pic = 0, fretin = 0;
    for (let k = 0; k < sec * 60 && S.phase === "play"; k++) {
      bot.play(S);
      M.game.tick(S, 1 / 60);
      for (let i = 0; i < S.ev.n; i++) M.fx.fxEvent(S.ev.list[i], S);
      S.ev.n = 0; M.fx.finPas(); M.fx.tickFx(1 / 60);
      pic = Math.max(pic, S.en.length);
      fretin = Math.max(fretin, S.en.filter((e) => M.bal.ENEMIES[e.type].fretin).length);
    }
    M.fx.view.shake = 0;
    M.draw.drawFrame(S, 0, sec);
    return { pic, fretin, en: S.en.length, monde: S.world, heros: S.heroes.length, phase: S.phase };
  }, [w, sec]);
  const f = path.join(OUT, `${nom}.png`);
  await p.locator("#cv").screenshot({ path: f });
  return [f, r];
}

/** Le compteur de fauche après n morts coup sur coup (l'image du haut de l'arène). */
async function compteur(n) {
  await p.evaluate((n) => {
    const { fx, draw } = window.__M, S = window.__cortege.S;
    fx.clearFx();
    S.en.length = 0; S.shots.length = 0; S.gems.length = 0;
    for (let i = 0; i < n; i++) {
      fx.fxEvent({ k: window.__cortege.EV.kill, x: 3 + (i % 7), y: 8 + (i % 5) * 0.6, n: 0, cls: "mini", boss: false }, S);
      fx.tickFx(0.05);
    }
    // 0,2 s après la dernière mort : le jaillissement blanc est passé, la couleur du palier se lit.
    fx.finPas(); fx.tickFx(0.2); fx.view.shake = 0;
    draw.drawFrame(S, 0, 1);
  }, n);
  const box = await p.evaluate(() => {
    const r = document.getElementById("cv").getBoundingClientRect(), T = r.width / window.__cortege.S.cols;
    return { x: r.left + 2 * T, y: r.top, width: r.width - 4 * T, height: 3 * T };
  });
  const f = path.join(OUT, `compteur-${n}.png`);
  await p.screenshot({ path: f, clip: box });
  return f;
}

// Des vagues qui OUVRENT un monde : startWave y pose le décor.
const mondes = [["crypte", 16], ["village", 21], ["plaine", 26]];
const V = [];
for (const [nom, w] of mondes) V.push([nom, w, ...(await vague(nom, w, 25))]);
const C = [];
for (const n of [3, 10, 25, 50]) C.push([n, await compteur(n)]);

/** De près : dans chaque monde, trois fretins à côté des monstres ordinaires (lisibilité). */
async function dePres(monde) {
  await p.evaluate((monde) => {
    const { fx, draw, waves } = window.__M, S = window.__cortege.S;
    fx.clearFx();
    S.wave = [1, 6, 11][monde] - 1; waves.startWave(S);
    S.en.length = 0; S.shots.length = 0; S.gems.length = 0;
    const fretin = ["mini", "flammeche", "tetard"][monde], autres = [["slime", "bat", "orc"], ["slime", "wisp", "orc"], ["slime", "frog", "orc"]][monde];
    [fretin, fretin, fretin, ...autres].forEach((t, i) => { const e = waves.spawn(S, t); e.x = 1.6 + i * 1.7 + (i < 3 ? 0 : 0.6); e.y = 2.6 + (i < 3 ? (i % 2) * 0.3 : 0); e.sp = 0; });
    fx.view.shake = 0;
    draw.drawFrame(S, 0, 1);
  }, monde);
  const box = await p.evaluate(() => {
    const r = document.getElementById("cv").getBoundingClientRect(), T = r.width / window.__cortege.S.cols;
    return { x: r.left + 0.5 * T, y: r.top + 1.4 * T, width: 12 * T, height: 2.4 * T };
  });
  const f = path.join(OUT, `pres-${monde}.png`);
  await p.screenshot({ path: f, clip: box });
  return f;
}
const P = [];
for (const m of [0, 1, 2]) P.push(await dePres(m));

// Le coût d'une image au plafond : la vague 24 remplie jusqu'au plafond de monstres.
const cout = await p.evaluate(() => {
  const { waves, draw, bal } = window.__M, S = window.__cortege.S;
  const mesure = (nb) => {
    S.en.length = 0;
    for (let i = 0; i < nb; i++) { const e = waves.spawn(S, i % 3 ? "tetard" : ["slime", "frog", "orc"][i % 9 === 0 ? 2 : i % 2]); e.x = 0.5 + (i * 0.37) % 12; e.y = 0.5 + (i * 0.61) % 18; }
    for (let k = 0; k < 20; k++) draw.drawFrame(S, 0, k / 60);
    const t0 = performance.now();
    for (let k = 0; k < 120; k++) draw.drawFrame(S, 0, k / 60);
    return (performance.now() - t0) / 120;
  };
  return { trente: mesure(30), plafond: mesure(bal.WAVES.plafond) };
});
await nav.close();
srv.arreter();

for (const [nom, w, , r] of V) {
  if (r.phase !== "play") erreurs.push(`${nom} : la partie s'est arrêtée (${r.phase})`);
  if (!r.fretin) erreurs.push(`${nom} : aucun fretin vu à la vague ${w}`);
}
if (cout.plafond > 8) erreurs.push(`une image coûte ${cout.plafond.toFixed(1)} ms au plafond (plus de 8 ms)`);

const img = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const nav2 = await chromium.launch();
const pg = await nav2.newPage({ viewport: { width: 1400, height: 900 } });
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#f4f1ea;font:15px system-ui;color:#1d1b18}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;color:#4a463f;max-width:1100px}h2{font-size:16px;margin:18px 0 8px}
.g{display:grid;grid-template-columns:repeat(3,330px);gap:16px}.c{display:grid;grid-template-columns:repeat(4,300px);gap:12px}
figure{margin:0}img{width:100%;display:block;border-radius:8px;box-shadow:0 2px 10px #0002}figcaption{margin-top:4px;color:#4a463f}</style>
<h1>Cortège 1.6.0 : des hordes à faucher</h1>
<p>Le vrai jeu, le robot qui esquive aux commandes, 25 s après le début de la vague. Le fretin (petit, sombre) arrive en essaims et meurt d'un coup ; les orcs et les chefs restent grands et clairs.</p>
<h2>Une vague dans chaque monde</h2><div class="g">${V.map(([nom, w, f, r]) => `<figure><img src="${img(f)}"><figcaption>${nom}, vague ${w} : ${r.en} monstres à l'écran (pointe ${r.pic}, dont ${r.fretin} fretins)</figcaption></figure>`).join("")}</div>
<h2>De près : trois fretins à gauche, les monstres ordinaires à droite</h2><div class="g">${P.map((f, i) => `<figure><img src="${img(f)}"><figcaption>${["crypte", "village", "plaine"][i]}</figcaption></figure>`).join("")}</div>
<h2>Le compteur de fauche, à ses quatre paliers</h2><div class="c">${C.map(([n, f]) => `<figure><img src="${img(f)}"><figcaption>${n} morts coup sur coup</figcaption></figure>`).join("")}</div>
<p>Coût du dessin d'une image : ${cout.trente.toFixed(2)} ms à 30 monstres, ${cout.plafond.toFixed(2)} ms au plafond.</p>`);
await pg.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
await nav2.close();
console.log(V.map(([nom, w, , r]) => `${nom} v${w} : ${JSON.stringify(r)}`).join("\n"));
console.log(`dessin : ${cout.trente.toFixed(2)} ms à 30 monstres, ${cout.plafond.toFixed(2)} ms au plafond`);
if (erreurs.length) { console.log("✗ " + erreurs.join(" | ")); process.exit(1); }
console.log("✓ planche : docs/cortege/hordes/planche.png");
process.exit(0);
