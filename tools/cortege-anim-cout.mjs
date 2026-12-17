import { chromium } from "playwright";
import { servir } from "./serveur.mjs";

/* Ce que coûtent les monstres animés (1.8.3), dans la MÊME page et la même scène : une vague
   chargée du village, dessinée avec ANIM.variante '' puis 'b', en alternance (le bruit de la
   machine touche les deux pareil). Carte graphique allumée, écran de Pixel 9.
     node tools/cortege-anim-cout.mjs [--cpu4] */
const CPU4 = process.argv.includes("--cpu4");
const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await nav.newContext({ viewport: { width: 412, height: 815 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (e) => erreurs.push(e.message));
if (CPU4) { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 }); }
await p.goto(srv.base + "cortege/");
await p.waitForSelector("#menu.show");
await p.click("#bPlay");
await p.waitForTimeout(800);
const r = await p.evaluate(async () => {
  const { drawFrame } = await import("/cortege/src/render/draw.js");
  const { ANIM } = await import("/cortege/src/render/anim.js");
  const { spawn } = await import("/cortege/src/core/waves.js");
  const S = window.__cortege.S;
  window.__cortege.freeze(true); window.requestAnimationFrame = () => 0;
  // Une foule de 42 monstres qui marchent (ceux qui ont des pas, et des slimes).
  S.tokT = 1e9; S.toSpawn = 0; S.spT = 1e9; S.en.length = 0;
  const types = ["orc", "torche", "rat", "slime", "pillard", "slime"];
  for (let n = 0; n < 42; n++) {
    const e = spawn(S, types[n % types.length]);
    e.x = 1 + (n % 7) * 1.6; e.y = 1.5 + Math.floor(n / 7) * 2.4;
    if (n % 3 === 0) e.cd = 0.8; // un tiers en plein coup : image de coup, griffure
  }
  const g = document.getElementById("cv").getContext("2d");
  const mesure = (v, N) => {
    ANIM.variante = v;
    const t0 = performance.now();
    for (let i = 0; i < N; i++) { drawFrame(S, 0, i / 60); g.getImageData(0, 0, 1, 1); }
    return (performance.now() - t0) / N;
  };
  // Les monstres bougent d'une image à l'autre pour que la marche change de pas.
  const bouger = () => { for (const e of S.en) { e.x += 0.05; } };
  const res = { "": [], b: [] };
  for (let k = 0; k < 10; k++) for (const v of ["", "b"]) { bouger(); res[v].push(mesure(v, 30)); }
  ANIM.variante = "b";
  const med = (t) => [...t].sort((a, b) => a - b)[Math.floor(t.length / 2)];
  return { monstres: S.en.length, sans: med(res[""]), avec: med(res.b) };
});
console.log(`${r.monstres} monstres${CPU4 ? ", processeur ÷4" : ""} : sans animation ${r.sans.toFixed(2)} ms, avec ${r.avec.toFixed(2)} ms par image (${((r.avec / r.sans - 1) * 100).toFixed(0)} %)`);
if (erreurs.length) { console.log("✗", erreurs); process.exitCode = 1; }
await nav.close();
srv.arreter();
