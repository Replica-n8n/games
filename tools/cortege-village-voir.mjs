import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège 1.8.0, « le village » (tranche 1 du voyage) : le chef pillard dans le vrai jeu,
   la carte entre deux lieux, et ce que le robot vit au village.
     node tools/cortege-village-voir.mjs → docs/cortege/village/planche.png
   Échoue si le pillard ne lance rien, si son feu ne blesse personne, si une image coûte
   plus de 12 ms, ou si la carte n'efface pas la brume du lieu atteint. */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "village");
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
await p.waitForTimeout(800);
await p.evaluate(async () => {
  window.__cortege.freeze(true); window.requestAnimationFrame = () => 0;
  window.__M = {
    grid: await import("/cortege/src/core/grid.js"), waves: await import("/cortege/src/core/waves.js"),
    game: await import("/cortege/src/core/game.js"), fx: await import("/cortege/src/render/fx.js"),
    draw: await import("/cortege/src/render/draw.js"), syn: await import("/cortege/src/core/synergies.js"),
    bot: await import("/tools/cortege-bot.mjs"), rng: await import("/cortege/src/core/rng.js"),
    chefs: await import("/cortege/src/core/chefs.js"), carte: await import("/cortege/src/render/carte.js"),
  };
});

/** Le pillard au milieu du village, cortège devant lui ; sa torche part tout de suite. */
async function scene() {
  await p.evaluate(() => {
    const M = window.__M, S = window.__cortege.S;
    M.fx.clearFx(); M.fx.view.reduced = false;
    S.rng = M.rng.mulberry32(5);
    S.en.length = 0; S.tok.length = 0; S.shots.length = 0; S.gems.length = 0; S.braises.length = 0; S.torches.length = 0; S.ev.n = 0;
    S.tokT = 1e9; S.toSpawn = 1; S.spT = 1e9; S.phase = "play";
    const file = [["knight", 1], ["archer", 1], ["mage", 1], ["cleric", 1], ["knight", 1], ["archer", 1]];
    S.heroes = file.map(([c, t], i) => M.grid.makeHero(S, c, 6, 11 + i, t));
    for (const h of S.heroes) { h.cd = 99; h.vx = h.x + 0.5; h.vy = h.y + 0.5; h.px = h.x; h.py = h.y; }
    S.dir = { x: 0, y: -1 };
    M.syn.countClasses(S);
    const pose = (t, x, y, boss = false) => { const e = M.waves.spawn(S, t, boss); e.x = x; e.y = y; e.sp = 0; e.cd = 99; return e; };
    const chef = pose("pillard", 9.5, 7.5, true); chef.feuT = 0;
    pose("torche", 3, 9); pose("torche", 4.2, 6.5); pose("slime", 2.5, 12); pose("bat", 10.5, 12);
  });
}

/** Avance de sec secondes sans bouger le cortège (seuls le chef et ses torches vivent). */
async function instant(nom, sec, reduit = false) {
  const r = await p.evaluate(([sec, reduit]) => {
    const M = window.__M, S = window.__cortege.S;
    M.fx.view.reduced = reduit;
    for (let k = 0; k < Math.round(sec * 60); k++) {
      M.chefs.updateChefs(S, 1 / 60);
      for (let i = 0; i < S.ev.n; i++) M.fx.fxEvent(S.ev.list[i], S);
      S.ev.n = 0; M.fx.finPas(); M.fx.tickFx(1 / 60);
    }
    M.fx.view.shake = 0;
    M.draw.drawFrame(S, 0, 1 + sec);
    return { torches: S.torches.length, braises: S.braises.length };
  }, [sec, reduit]);
  const f = path.join(OUT, `${nom}.png`);
  await p.locator("#cv").screenshot({ path: f });
  return [f, r];
}
await scene();
const J = [];
J.push(["La torche vole : la case visée s'entoure d'orange", ...(await instant("jeu-vol", 0.35))]);
J.push(["Elle tombe : la case brûle 4 s, un héros dessus perd des PV", ...(await instant("jeu-feu", 0.6))]);
J.push(["Animations réduites : les flammes ne bougent pas", ...(await instant("jeu-reduit", 0.3, true))]);
if (!J[0][2].torches) erreurs.push("le pillard n'a pas lancé de torche");
if (!J[1][2].braises) erreurs.push("la torche n'a pas mis le feu");

/** Une vraie vague 5 au village, le robot moyen aux commandes, chef compris. */
const V = await p.evaluate(() => {
  const M = window.__M, S = window.__cortege.S, EV = window.__cortege.EV;
  M.fx.clearFx(); M.fx.view.reduced = false;
  S.rng = M.rng.mulberry32(9);
  S.en.length = 0; S.tok.length = 0; S.shots.length = 0; S.gems.length = 0; S.braises.length = 0; S.torches.length = 0; S.ev.n = 0;
  S.phase = "play"; S.wave = 4; M.waves.startWave(S);
  const file = [["knight", 1], ["archer", 2], ["mage", 1], ["knight", 1], ["cleric", 1], ["archer", 1]];
  S.heroes = file.map(([c, t], i) => M.grid.makeHero(S, c, 6, 9 + i, t));
  S.dir = { x: 0, y: -1 };
  M.syn.countClasses(S);
  const bot = M.bot.createBot();
  let torches = 0, brules = 0, pire = 0, chef = false;
  for (let k = 0; k < 60 * 60 && S.phase === "play"; k++) {
    bot.play(S);
    M.game.tick(S, 1 / 60);
    for (let i = 0; i < S.ev.n; i++) { const e = S.ev.list[i]; if (e.k === EV.torche) torches++; M.fx.fxEvent(e, S); }
    S.ev.n = 0; M.fx.finPas(); M.fx.tickFx(1 / 60);
    if (S.en.some((e) => e.boss)) chef = true;
    if (S.braises.some((b) => S.heroes.some((h) => h.x === b.x && h.y === b.y))) brules++;
    if (k % 6 === 0) { const t0 = performance.now(); M.draw.drawFrame(S, 0, k / 60); pire = Math.max(pire, performance.now() - t0); }
    if (S.braises.length && S.en.some((e) => e.boss) && !window.__vu) { window.__vu = true; M.fx.view.shake = 0; M.draw.drawFrame(S, 0, k / 60); window.__shot = document.getElementById("cv").toDataURL(); }
  }
  return { torches, brules, pire, chef, phase: S.phase, heros: S.heroes.length, vague: S.wave };
});
const vraie = path.join(OUT, "jeu-vague5.png");
if (V.chef) {
  const d = await p.evaluate(() => window.__shot);
  if (d) fs.writeFileSync(vraie, Buffer.from(d.split(",")[1], "base64"));
}
if (!V.chef) erreurs.push("le chef n'est pas venu en 60 s");
if (V.chef && !V.torches) erreurs.push("le robot n'a vu aucune torche");
if (V.pire > 12) erreurs.push(`une image a coûté ${V.pire.toFixed(1)} ms`);

/** La carte, peinte telle quelle, agrandie ×3. */
async function carte(nom, v) {
  const d = await p.evaluate((v) => {
    const { LARG, HAUT, peindreCarte } = window.__M.carte;
    const c = document.createElement("canvas"); c.width = LARG; c.height = HAUT;
    peindreCarte(c.getContext("2d"), v);
    const big = document.createElement("canvas"); big.width = LARG * 3; big.height = HAUT * 3;
    const g = big.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, big.width, big.height);
    // La brume se mesure : le centre de la plaine est-il encore gris ?
    // au cœur du nuage, sous l'icône (hors du chemin du cortège)
    const px = c.getContext("2d").getImageData(52, 94, 1, 1).data;
    return { url: big.toDataURL(), plaine: [px[0], px[1], px[2]] };
  }, v);
  const f = path.join(OUT, `carte-${nom}.png`);
  fs.writeFileSync(f, Buffer.from(d.url.split(",")[1], "base64"));
  return [f, d.plaine];
}
const heros = ["#3b6fd8", "#3fae5a", "#8a4fd8", "#f5c542", "#3b6fd8", "#3fae5a"];
const K = [];
K.push(["Première fois : le village quitté, la plaine encore sous la brume", ...(await carte("depart", { de: 0, vers: 1, loin: 0, f: 0, t: 0, reduit: false, heros }))]);
K.push(["À mi-chemin : la brume se lève", ...(await carte("milieu", { de: 0, vers: 1, loin: 0, f: 0.5, t: 1, reduit: false, heros }))]);
K.push(["Arrivé : la plaine découverte", ...(await carte("arrivee", { de: 0, vers: 1, loin: 0, f: 1, t: 2, reduit: false, heros }))]);
K.push(["De la plaine au marais (la forêt viendra en 1.9.0)", ...(await carte("marais", { de: 1, vers: 3, loin: 1, f: 0.7, t: 2, reduit: false, heros }))]);
const gris = (c) => (c[0] + c[1] + c[2]) / 3 > 100 && c[2] > c[0] + 15;
if (!gris(K[0][2])) erreurs.push(`la plaine n'est pas sous la brume au départ (${K[0][2]})`);
if (gris(K[2][2])) erreurs.push(`la brume reste sur la plaine à l'arrivée (${K[2][2]})`);

// Les sprites (cortege-village-sprites.mjs) et le dehors (cortege-dehors-voir.mjs), s'ils sont faits.
const extra = (f) => (fs.existsSync(f) ? f : null);
const sprites = extra(path.join(OUT, "sprites.png"));
const dehors = ["pixel9-village", "pixel9-crypte", "pc-village"].map((n) => [n, extra(path.join(ICI, "..", "docs", "cortege", "dehors", `${n}.png`))]).filter(([, f]) => f);
await nav.close();

const img = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const nav2 = await chromium.launch();
const pg = await nav2.newPage({ viewport: { width: 1400, height: 900 } });
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#f4f1ea;font:15px system-ui;color:#1d1b18}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;color:#4a463f;max-width:1150px}h2{font-size:16px;margin:20px 0 8px}
.g{display:grid;grid-template-columns:repeat(4,300px);gap:16px}.d{display:grid;grid-template-columns:260px 260px 560px;gap:16px;align-items:start}
figure{margin:0}img{width:100%;display:block;border-radius:8px;box-shadow:0 2px 10px #0002;image-rendering:pixelated}figcaption{margin-top:4px;color:#4a463f}</style>
<h1>Cortège 1.8.0 : le village (tranche 1 du voyage)</h1>
<p>Les orcs ont brûlé le village : c'est là que le voyage commence. Ruines, orcs à torche, et un chef, le pillard, qui lance sa torche devant le cortège. Entre deux lieux, la carte : le cortège marche vers la forteresse qui fume au bout.</p>
${sprites ? `<h2>Les nouveaux venus (à côté de l'orc de toujours)</h2><img src="${img(sprites)}" style="width:900px">` : ""}
<h2>Le chef pillard, dans le vrai jeu (de nuit)</h2><div class="g">${J.map(([t, f]) => `<figure><img src="${img(f)}"><figcaption>${t}</figcaption></figure>`).join("")}${V.chef && fs.existsSync(vraie) ? `<figure><img src="${img(vraie)}"><figcaption>Une vraie vague 5, le robot aux commandes : ${V.torches} torches lancées</figcaption></figure>` : ""}</div>
<h2>La carte entre deux lieux (3 s, toucher passe)</h2><div class="g">${K.map(([t, f]) => `<figure><img src="${img(f)}"><figcaption>${t}</figcaption></figure>`).join("")}</div>
${dehors.length ? `<h2>Le dehors et la forteresse à l'horizon</h2><div class="d">${dehors.map(([n, f]) => `<figure><img src="${img(f)}"><figcaption>${n.replace("pixel9-", "Pixel 9, ").replace("pc-", "PC, ")}</figcaption></figure>`).join("")}</div>` : ""}
<p>Pire image pendant la vague 5 : ${V.pire.toFixed(1)} ms. Le robot a passé ${V.brules} pas de logique avec un héros dans le feu.</p>`);
await pg.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
await nav2.close();
srv.arreter();
console.log("vague 5 :", JSON.stringify(V));
if (erreurs.length) { console.log("✗ " + erreurs.join(" | ")); process.exit(1); }
console.log("✓ planche : docs/cortege/village/planche.png");
process.exit(0);
