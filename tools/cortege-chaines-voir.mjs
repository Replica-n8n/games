import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège 1.7.0, « des réactions en chaîne » : chaque chaîne posée dans le vrai jeu et
   photographiée à trois instants, puis une vraie vague jouée par le robot.
     node tools/cortege-chaines-voir.mjs → docs/cortege/chaines/planche.png
   Rangées 1 à 4 : mage, archère, chevalier, clerc (0,05 s, 0,3 s et 0,8 s après la mort).
   Rangée 5 : une vague de chaque monde, cortège de cuivre, au milieu des chaînes ; le
   chevalier en animations réduites. Puis le coût d'une image pendant une grosse vague. */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "chaines");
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
await p.evaluate(async () => {
  window.__cortege.freeze(true); window.requestAnimationFrame = () => 0;
  window.__M = {
    grid: await import("/cortege/src/core/grid.js"), waves: await import("/cortege/src/core/waves.js"),
    game: await import("/cortege/src/core/game.js"), fx: await import("/cortege/src/render/fx.js"),
    draw: await import("/cortege/src/render/draw.js"), syn: await import("/cortege/src/core/synergies.js"),
    bal: await import("/cortege/src/core/balance.js"), bot: await import("/tools/cortege-bot.mjs"),
    rng: await import("/cortege/src/core/rng.js"), combat: await import("/cortege/src/core/combat.js"),
  };
});

/** Pose la scène d'une classe ; rend les monstres posés. */
async function scene(cls) {
  return p.evaluate((cls) => {
    const M = window.__M, S = window.__cortege.S;
    M.fx.clearFx(); M.fx.view.reduced = false;
    S.rng = M.rng.mulberry32(11);
    S.wave = 15; M.waves.startWave(S);
    S.en.length = 0; S.tok.length = 0; S.shots.length = 0; S.gems.length = 0; S.lueurs.length = 0; S.ev.n = 0;
    S.tokT = 1e9; S.toSpawn = 1; S.spT = 1e9; S.phase = "play";
    const file = [[cls, 2], ["knight", 1], ["archer", 1], ["mage", 1], ["cleric", 1]];
    S.heroes = file.map(([c, t], i) => M.grid.makeHero(S, c, 2 + i, 15, t));
    for (const h of S.heroes) { h.cd = 99; h.vx = h.x + 0.5; h.vy = h.y + 0.5; }
    M.syn.countClasses(S);
    const pose = (t, x, y, hp) => { const e = M.waves.spawn(S, t); e.x = x; e.y = y; e.sp = 0; e.cd = 99; if (hp) e.hp = hp; return e; };
    // Un orc au milieu : sa mort lance la chaîne.
    const orc = pose("orc", 6, 6);
    if (cls === "mage") {
      // Un essaim serré et deux slimes blessés autour : l'explosion se propage.
      for (let i = 0; i < 7; i++) pose(S.world === 0 ? "mini" : "tetard", 7.1 + (i % 4) * 0.55, 5.6 + Math.floor(i / 4) * 0.6);
      pose("slime", 4.9, 6.3, 4); pose("slime", 4.2, 5.3, 3);
    } else if (cls === "archer") {
      for (let i = 0; i < 4; i++) pose("slime", 7.6 + i * 1.3, 6 + (i % 2) * 1.2, 3);
    } else if (cls === "knight") {
      for (let a = 0; a < 6; a++) pose("slime", 6 + Math.cos(a) * 1.2, 6 + Math.sin(a) * 1.2);
    } else {
      S.heroes[3].hp = 2; // le mage est blessé : la lueur file vers lui
      pose("slime", 8, 5); pose("slime", 4, 4.5);
    }
    // Le héros de palier 2 tue l'orc.
    const avant = S.en.length;
    S.par = cls; S.parT = 2; S.chId = 0; S.gen = 0;
    M.combat.hurt(S, orc, orc.hp + 1);
    S.par = "";
    M.combat.reap(S);
    for (let i = 0; i < S.ev.n; i++) M.fx.fxEvent(S.ev.list[i], S);
    S.ev.n = 0; M.fx.finPas();
    return avant;
  }, cls);
}

/** Avance de sec secondes (logique et effets), dessine, photographie la zone de l'action. */
async function instant(nom, sec, reduit = false) {
  const r = await p.evaluate(([sec, reduit]) => {
    const M = window.__M, S = window.__cortege.S;
    M.fx.view.reduced = reduit;
    for (let k = 0; k < Math.round(sec * 60); k++) {
      M.game.tick(S, 1 / 60);
      for (let i = 0; i < S.ev.n; i++) M.fx.fxEvent(S.ev.list[i], S);
      S.ev.n = 0; M.fx.finPas(); M.fx.tickFx(1 / 60);
    }
    M.fx.view.shake = 0;
    M.draw.drawFrame(S, 0, 1 + sec);
    return { en: S.en.length, lueurs: S.lueurs.length, sonnes: S.en.filter((e) => e.sonne > 0).length, soin: S.heroes[3] ? S.heroes[3].hp : 0 };
  }, [sec, reduit]);
  const box = await p.evaluate(() => {
    const c = document.getElementById("cv").getBoundingClientRect(), T = c.width / window.__cortege.S.cols;
    return { x: c.left + 0.5 * T, y: c.top + 2 * T, width: Math.min(c.width - T, 12 * T), height: 14.5 * T };
  });
  const f = path.join(OUT, `${nom}.png`);
  await p.screenshot({ path: f, clip: box });
  return [f, r];
}

const CLASSES = [["mage", "Mage : l'orc explose, l'essaim et les slimes blessés explosent à leur tour"], ["archer", "Archère : la flèche qui tue repart, de monstre en monstre (trait vert)"], ["knight", "Chevalier : une onde bleue sonne les voisins (étoiles), qui n'avancent plus 1 s"], ["cleric", "Clerc : une lueur dorée file soigner le héros le plus blessé"]];
const R = [];
for (const [cls, txt] of CLASSES) {
  const avant = await scene(cls);
  const ligne = [];
  let t = 0;
  for (const s of [0.05, 0.3, 0.8]) { ligne.push([s, ...(await instant(`${cls}-${s}`, s - t))]); t = s; }
  R.push([cls, txt, avant, ligne]);
}
// Vérifications : chaque chaîne a fait ce qu'elle annonce.
const fin = (cls) => R.find((r) => r[0] === cls)[3].at(-1)[2];
const debut = (cls) => R.find((r) => r[0] === cls)[2];
if (!(fin("mage").en < debut("mage") - 3)) erreurs.push(`mage : l'explosion ne s'est pas propagée (${debut("mage")} → ${fin("mage").en})`);
if (!(fin("archer").en < debut("archer"))) erreurs.push(`archère : la flèche n'a rien tué (${debut("archer")} → ${fin("archer").en})`);
if (!(R.find((r) => r[0] === "knight")[3][0][2].sonnes >= 3)) erreurs.push("chevalier : moins de 3 monstres sonnés");
if (!(fin("cleric").soin > 2)) erreurs.push("clerc : la lueur n'a pas soigné");

// Le chevalier en animations réduites : les étoiles sont là, immobiles ; rien ne tremble.
await scene("knight");
const reduit = await instant("knight-reduit", 0.2, true);

/** Une vraie vague, cortège de cuivre, le robot qui esquive : ce que voit Julie. */
async function vague(nom, w, sec) {
  const r = await p.evaluate(([w, sec]) => {
    const M = window.__M, S = window.__cortege.S;
    M.fx.clearFx(); M.fx.view.reduced = false;
    S.rng = M.rng.mulberry32(7 + w);
    S.en.length = 0; S.tok.length = 0; S.shots.length = 0; S.gems.length = 0; S.lueurs.length = 0; S.ev.n = 0; S.tokT = 1e9;
    S.phase = "play";
    S.wave = w - 1; M.waves.startWave(S);
    const file = [["knight", 2], ["archer", 2], ["mage", 2], ["knight", 2], ["cleric", 2], ["archer", 2], ["mage", 2], ["knight", 2]];
    S.heroes = file.map(([c, t], i) => M.grid.makeHero(S, c, 6, 9 + i, t));
    M.syn.countClasses(S);
    const bot = M.bot.createBot({ dodge: 6 });
    let chaines = 0, pire = 0;
    for (let k = 0; k < sec * 60 && S.phase === "play"; k++) {
      bot.play(S);
      M.game.tick(S, 1 / 60);
      for (let i = 0; i < S.ev.n; i++) { if (S.ev.list[i].k === window.__cortege.EV.chaine) chaines++; M.fx.fxEvent(S.ev.list[i], S); }
      S.ev.n = 0; M.fx.finPas(); M.fx.tickFx(1 / 60);
      // Le dessin pendant les chaînes : on garde la pire image des 4 dernières secondes.
      if (k > (sec - 4) * 60) { const t0 = performance.now(); M.draw.drawFrame(S, 0, k / 60); pire = Math.max(pire, performance.now() - t0); }
    }
    M.fx.view.shake = 0;
    M.draw.drawFrame(S, 0, sec);
    return { chaines, en: S.en.length, phase: S.phase, pire };
  }, [w, sec]);
  const f = path.join(OUT, `${nom}.png`);
  await p.locator("#cv").screenshot({ path: f });
  return [f, r];
}
const V = [];
for (const [nom, w] of [["crypte", 16], ["village", 21], ["plaine", 26]]) V.push([nom, w, ...(await vague(nom, w, 20))]);
for (const [nom, , , r] of V) {
  if (r.phase !== "play") erreurs.push(`${nom} : la partie s'est arrêtée (${r.phase})`);
  if (!r.chaines) erreurs.push(`${nom} : aucune chaîne en 20 s avec un cortège de cuivre`);
  if (r.pire > 12) erreurs.push(`${nom} : une image a coûté ${r.pire.toFixed(1)} ms pendant les chaînes`);
}
await nav.close();
srv.arreter();

const img = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const nav2 = await chromium.launch();
const pg = await nav2.newPage({ viewport: { width: 1400, height: 900 } });
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#f4f1ea;font:15px system-ui;color:#1d1b18}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;color:#4a463f;max-width:1150px}h2{font-size:16px;margin:18px 0 8px}
.g{display:grid;grid-template-columns:repeat(4,250px);gap:14px;align-items:start}.v{display:grid;grid-template-columns:repeat(3,330px);gap:16px}
figure{margin:0}img{width:100%;display:block;border-radius:8px;box-shadow:0 2px 10px #0002}figcaption{margin-top:4px;color:#4a463f;font-size:14px}</style>
<h1>Cortège 1.7.0 : des réactions en chaîne</h1>
<p>Quand la tuile d'une classe est cerclée de cuivre, un monstre tué par un de ses héros de palier 2 ou plus lance la chaîne de la classe. Chaque scène : un orc tué au milieu, puis 0,05 s, 0,3 s et 0,8 s après.</p>
${R.map(([cls, txt, avant, L]) => `<h2>${txt}</h2><div class="g">${L.map(([s, f, r]) => `<figure><img src="${img(f)}"><figcaption>${s} s : ${r.en} monstres (${avant} avant la mort de l'orc)</figcaption></figure>`).join("")}${cls === "knight" ? `<figure><img src="${img(reduit[0])}"><figcaption>animations réduites : étoiles immobiles, rien ne tremble</figcaption></figure>` : ""}</div>`).join("")}
<h2>Une vraie vague, cortège de cuivre, le robot qui esquive (20 s)</h2><div class="v">${V.map(([nom, w, f, r]) => `<figure><img src="${img(f)}"><figcaption>${nom}, vague ${w} : ${r.chaines} chaînes en 20 s, pire image ${r.pire.toFixed(1)} ms</figcaption></figure>`).join("")}</div>`);
await pg.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
await nav2.close();
console.log(R.map(([cls, , avant, L]) => `${cls} : ${avant} → ${L.map((l) => JSON.stringify(l[2])).join(" ")}`).join("\n"));
console.log(V.map(([nom, w, , r]) => `${nom} v${w} : ${JSON.stringify(r)}`).join("\n"));
if (erreurs.length) { console.log("✗ " + erreurs.join(" | ")); process.exit(1); }
console.log("✓ planche : docs/cortege/chaines/planche.png");
process.exit(0);
