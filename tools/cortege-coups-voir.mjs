import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège 1.5.0, « des coups qui claquent » : chaque moment photographié image par image,
   sur le vrai jeu, le temps avancé à la main (rien ne dépend de la vitesse de la machine).
     node tools/cortege-coups-voir.mjs → docs/cortege/coups/planche.png
   Rangées : un critique (chiffre, étoile, recul), trois coups selon la part de vie ôtée,
   un critique qui tue un orc (éclats, arrêt sur image), un fauchage de 10. */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "coups");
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
// Plus aucune image dessinée par le jeu : le banc avance le temps lui-même.
await p.evaluate(() => { window.__cortege.freeze(true); window.requestAnimationFrame = () => 0; });

/** Prépare une scène (fonction exécutée dans la page), puis photographie aux instants donnés (ms). */
async function sequence(nom, prepare, instants, centre) {
  await p.evaluate(async ([src, instants]) => {
    const S = window.__cortege.S;
    const M = {
      grid: await import("/cortege/src/core/grid.js"), waves: await import("/cortege/src/core/waves.js"),
      combat: await import("/cortege/src/core/combat.js"), fx: await import("/cortege/src/render/fx.js"),
      draw: await import("/cortege/src/render/draw.js"), syn: await import("/cortege/src/core/synergies.js"),
    };
    M.fx.clearFx();
    S.tokT = 1e9; S.toSpawn = 1; S.spT = 1e9; S.en.length = 0; S.tok.length = 0; S.shots.length = 0; S.gems.length = 0; S.ev.n = 0;
    S.heroes = [M.grid.makeHero(S, "knight", 6, 11, 3), M.grid.makeHero(S, "archer", 6, 12, 1), M.grid.makeHero(S, "mage", 6, 13, 1)];
    for (const h of S.heroes) h.cd = 99;
    M.syn.countClasses(S);
    S.cnt = { knight: 0, archer: 0, mage: 0, cleric: 0 }; S.top = { knight: 0, archer: 0, mage: 0, cleric: 0 };
    for (const h of S.heroes) { S.cnt[h.cls]++; S.top[h.cls] = Math.max(S.top[h.cls], h.tier); }
    window.__M = M;
    window.__vider = () => { for (let i = 0; i < S.ev.n; i++) M.fx.fxEvent(S.ev.list[i], S); S.ev.n = 0; M.fx.finPas(); };
    // Les scènes vivent ici : la page refuse tout code passé en texte (CSP, voulu).
    const orc = (x, y, hp) => { const e = M.waves.spawn(S, "orc"); e.x = x; e.y = y; e.hp = e.max = hp; e.sp = 0; e.cd = 99; return e; };
    const coup = () => { S.rng = () => 0; S.heroes[0].cd = 0; M.combat.heroesAttack(S, 1 / 60); S.heroes[0].cd = 99; };
    const SCENES = {
      crit: () => { orc(6.5, 10.2, 400); coup(); },
      parts: () => { [0.1, 0.5, 0.9].forEach((p, i) => M.combat.hurt(S, orc([4.2, 6.5, 8.8][i], 9.6, 100), 100 * p)); },
      critmort: () => { orc(6.5, 10.2, 30); coup(); M.combat.reap(S); },
      fauche: () => {
        const types = ["slime", "bat", "slime", "orc", "slime", "bat", "slime", "slime", "bat", "slime"];
        for (let i = 0; i < 10; i++) { const e = M.waves.spawn(S, types[i]); const a = i * 0.63; e.x = 6.5 + Math.cos(a) * 1.8; e.y = 9 + Math.sin(a) * 1.3; e.hp = 0; }
        M.combat.reap(S);
      },
    };
    SCENES[src]();
    window.__vider();
    window.__t = 0;
  }, [prepare, instants]);
  const files = [];
  let t = 0;
  for (const ms of instants) {
    await p.evaluate((d) => {
      const { fx, draw } = window.__M, S = window.__cortege.S;
      // Les monstres immobiles reculent et cessent de flasher ; les effets avancent.
      for (let k = 0; k < d; k += 1000 / 60) { window.__M.combat.updateEnemies(S, 1 / 60); fx.tickFx(1 / 60); }
      fx.view.shake = 0;
      draw.drawFrame(S, 0, (window.__t += d) / 1000);
    }, ms - t);
    t = ms;
    const box = await p.evaluate(([cx, cy]) => {
      const r = document.getElementById("cv").getBoundingClientRect(), T = r.width / window.__cortege.S.cols;
      return { x: r.left + (cx - 3) * T, y: r.top + (cy - 3.2) * T, width: 6 * T, height: 5 * T, arret: window.__M.fx.view.arret };
    }, centre);
    const f = path.join(OUT, `${nom}-${ms}.png`);
    await p.screenshot({ path: f, clip: { x: box.x, y: box.y, width: box.width, height: box.height } });
    files.push([ms, f, box.arret]);
  }
  return files;
}

const R = [];
// 1. Un critique du chevalier de palier 3 sur un orc qui survit : « n! », étoile, recul.
R.push(["Critique d'un chevalier de palier 3 sur un orc : le chiffre « ! », l'étoile, l'orc repoussé", await sequence("crit", "crit", [16, 80, 200, 400], [6.5, 10.6])]);
// 2. La part de vie ôtée : un coup sur un orc plein (petit), sur un orc à moitié (moyen), un coup qui emporte presque tout.
R.push(["Le chiffre suit la part de vie ôtée : petite, moitié, presque tout", await sequence("parts", "parts", [16, 120, 300, 450], [6.5, 9.8])]);
// 3. Un critique qui tue un orc : éclats de ses couleurs, et l'arrêt sur image.
R.push(["Un critique qui tue un orc : il éclate en morceaux, le jeu marque un arrêt", await sequence("critmort", "critmort", [16, 120, 260, 500], [6.5, 10.6])]);
// 4. Un fauchage : dix monstres d'un coup.
R.push(["Dix monstres d'un coup : éclats, compteur, arrêt sur image", await sequence("fauche", "fauche", [16, 120, 260, 500], [6.5, 9.3])]);
await nav.close();
srv.arreter();

// L'arrêt sur image doit être demandé là où il est attendu, et seulement là.
const arret = (i) => R[i][1][0][2] > 0;
const attendus = [false, false, true, true];
attendus.forEach((v, i) => { if (arret(i) !== v) erreurs.push(`rangée ${i + 1} : arrêt sur image ${arret(i) ? "demandé" : "absent"}`); });

const img = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const nav2 = await chromium.launch();
const pg = await nav2.newPage({ viewport: { width: 1400, height: 900 } });
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#f4f1ea;font:15px system-ui;color:#1d1b18}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;color:#4a463f;max-width:1100px}h2{font-size:16px;margin:18px 0 8px}
.g{display:grid;grid-template-columns:repeat(4,300px);gap:12px}figure{margin:0}img{width:100%;display:block;border-radius:8px;box-shadow:0 2px 10px #0002}figcaption{margin-top:4px;color:#4a463f}</style>
<h1>Cortège 1.5.0 : des coups qui claquent</h1>
<p>Le vrai jeu, image par image (le temps sous chaque image). Les critiques n'existent qu'aux paliers 2 et 3 ; l'arrêt sur image est réservé aux grands moments.</p>
${R.map(([t, fs_]) => `<h2>${t}</h2><div class="g">${fs_.map(([ms, f]) => `<figure><img src="${img(f)}"><figcaption>${ms} ms</figcaption></figure>`).join("")}</div>`).join("")}`);
await pg.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
await nav2.close();
if (erreurs.length) { console.log("✗ " + erreurs.join(" | ")); process.exit(1); }
console.log("✓ planche : docs/cortege/coups/planche.png");
process.exit(0);
