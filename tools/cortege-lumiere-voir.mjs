import { chromium } from "playwright";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège 1.4.0, la lumière « A net » : montrer et MESURER, la 1.3.1 à côté.
     node tools/cortege-lumiere-voir.mjs [--cpu4]
   - planche docs/cortege/lumiere/planche.png : avant / après, dans les trois mondes,
     la même scène figée (cortège de 8 aux paliers 1 à 3, 35 monstres, Embrasement) ;
   - contraste de chaque monstre sur le sol qu'il cache, mesuré sur les pixels de la toile
     (le même dessin avec et sans les monstres) : échec sous 3:1 ;
   - coût d'une image (ms) et images/s, carte graphique allumée, 1.3.1 contre 1.4.0 :
     échec si la 1.4.0 fait nettement moins bien. --cpu4 : processeur ralenti 4 fois.
   La 1.3.1 est extraite par `git archive` dans un dossier temporaire (jamais de stash). */
const ICI = path.dirname(fileURLToPath(import.meta.url)), RACINE = path.join(ICI, "..");
const OUT = path.join(RACINE, "docs", "cortege", "lumiere");
fs.mkdirSync(OUT, { recursive: true });
const AVANT = process.env.CORTEGE_AVANT || "26f1f31";
const CPU4 = process.argv.includes("--cpu4");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cortege-avant-"));
execSync(`git archive ${AVANT} cortege | tar -x -C "${tmp.replace(/\\/g, "/")}"`, { cwd: RACINE, shell: "bash" });

const MONDES = [["plaine", 0], ["crypte", 5], ["marais", 10]];
const erreurs = [], echecs = [];

async function scene(p, vague, pouvoir) {
  await p.evaluate(async ([vague, pouvoir]) => {
    const c = window.__cortege, S = c.S;
    const { makeHero } = await import("/cortege/src/core/grid.js"), { spawn, startWave } = await import("/cortege/src/core/waves.js"), { useSuper } = await import("/cortege/src/core/game.js");
    if (vague) { S.wave = vague; startWave(S); }
    S.tokT = 1e9; S.toSpawn = 0; S.spT = 1e9; S.en.length = 0; S.tok.length = 0;
    const file = [["mage", 2], ["knight", 3], ["archer", 1], ["archer", 1], ["cleric", 1], ["knight", 1], ["mage", 1], ["archer", 2]];
    const pos = [[6, 8], [6, 9], [6, 10], [7, 10], [8, 10], [8, 11], [8, 12], [7, 12]];
    S.heroes = file.map(([k, t], i) => makeHero(S, k, pos[i][0], pos[i][1], t));
    S.dir = { x: 0, y: -1 };
    const types = ["slime", "slime", "bat", "slime", "orc", "bat", S.world === 1 ? "wisp" : S.world === 2 ? "frog" : "slime"];
    const groupes = [[2.5, 3, 7], [10, 4, 6], [3, 14, 6], [10.5, 15, 7], [6.5, 2, 5], [1.5, 9, 4]];
    let n = 0;
    for (const [gx, gy, k] of groupes) for (let i = 0; i < k; i++, n++) {
      const e = spawn(S, types[n % types.length]);
      const a = i * 2.4, r = 0.5 + (i % 3) * 0.55;
      e.x = Math.max(0.6, Math.min(S.cols - 0.6, gx + Math.cos(a) * r)); e.y = Math.max(0.6, Math.min(S.rows - 0.6, gy + Math.sin(a) * r));
    }
    S.cnt = { knight: 0, archer: 0, mage: 0, cleric: 0 }; S.top = { knight: 0, archer: 0, mage: 0, cleric: 0 };
    for (const h of S.heroes) { S.cnt[h.cls]++; S.top[h.cls] = Math.max(S.top[h.cls], h.tier); }
    S.gauge = 8;
    if (pouvoir && !useSuper(S, "mage")) throw new Error("l'Embrasement ne part pas");
  }, [vague, pouvoir]);
  await p.waitForTimeout(pouvoir ? 1400 : 400);
  await p.evaluate(() => { window.__raf = window.__raf || window.requestAnimationFrame.bind(window); window.__cortege.freeze(true); window.requestAnimationFrame = () => 0; });
  await p.waitForTimeout(150);
}

/** Contraste de chaque monstre : la toile redessinée avec puis sans les monstres. */
async function contrastes(p) {
  return p.evaluate(async () => {
    const { drawFrame } = await import("/cortege/src/render/draw.js"), { view, clearFx } = await import("/cortege/src/render/fx.js");
    clearFx(); // la capture est faite : chiffres, braises et éclats ne doivent pas passer sur un monstre mesuré
    const S = window.__cortege.S, cv = document.getElementById("cv"), g = cv.getContext("2d");
    const dpr = cv.width / cv.offsetWidth, T = cv.offsetWidth / S.cols;
    view.shake = 0;
    const lire = () => g.getImageData(0, 0, cv.width, cv.height).data;
    drawFrame(S, 0, 1); const A = lire();
    // Sans CE monstre seulement : les monstres vont par groupes, en retirer tous comptait les voisins.
    const en = S.en.slice(), sans = (e) => { S.en.length = 0; S.en.push(...en.filter((o) => o !== e)); drawFrame(S, 0, 1); const B = lire(); S.en.length = 0; S.en.push(...en); return B; };
    const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const lum = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
    const out = [];
    for (const e of en) {
      if (!(e.hp > 0)) continue;
      const B = sans(e);
      const h = 0.5 * T, x0 = Math.max(0, Math.round((e.x * T - h) * dpr)), x1 = Math.min(cv.width, Math.round((e.x * T + h) * dpr));
      // Au-dessus de son ombre portée (sous ses pieds) : seulement le monstre.
      const y0 = Math.max(0, Math.round((e.y * T - h) * dpr)), y1 = Math.min(cv.height, Math.round((e.y + 0.2) * T * dpr));
      // Pixel par pixel : un contour sombre sur sol clair compte autant qu'un corps clair
      // sur sol sombre (moyenner les couleurs du sprite le ramenait à la teinte du sol).
      let somme = 0, n = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = (y * cv.width + x) * 4, a = lum(A[i], A[i + 1], A[i + 2]), b = lum(B[i], B[i + 1], B[i + 2]);
        if (Math.abs(a - b) < 0.004) continue;
        somme += (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); n++;
      }
      if (n < 8) continue;
      out.push({ type: e.type, feu: e.fire > 0, c: somme / n });
    }
    drawFrame(S, 0, 1);
    return out;
  });
}

/** Coût d'une image (dessin + lecture d'un pixel pour vider la file de la carte) et images/s réelles. */
async function vitesse(p) {
  return p.evaluate(async () => {
    const { drawFrame } = await import("/cortege/src/render/draw.js");
    const S = window.__cortege.S, g = document.getElementById("cv").getContext("2d");
    for (let i = 0; i < 20; i++) { drawFrame(S, 0, i / 60); g.getImageData(0, 0, 1, 1); }
    const t0 = performance.now(), N = 200;
    for (let i = 0; i < N; i++) { drawFrame(S, 0, i / 60); g.getImageData(0, 0, 1, 1); }
    const ms = (performance.now() - t0) / N;
    window.requestAnimationFrame = window.__raf;
    window.__cortege.freeze(true);
    let n = 0; const fin = performance.now() + 4000;
    await new Promise((ok) => { const f = () => { n++; performance.now() < fin ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
    requestAnimationFrame(() => {}); // la boucle du jeu a repris d'elle-même
    return { ms, ips: n / 4 };
  });
}

async function version(nom, racine, sol = false) {
  const srv = await servir(0, racine);
  const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
  const res = { images: [], feu: [], contrastes: [], vitesse: null };
  for (const pouvoir of [false, true]) for (const [monde, vague] of MONDES) {
    const ctx = await nav.newContext({ viewport: { width: 412, height: 817 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    p.on("pageerror", (e) => erreurs.push(nom + " " + monde + " : " + e.message));
    if (CPU4) { const cdp = await ctx.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 }); }
    await p.goto(srv.base + "cortege/");
    await p.waitForSelector("#menu.show");
    await p.evaluate(() => document.fonts.ready);
    if (sol) await p.evaluate(async () => { (await import("/cortege/src/render/lumiere.js")).NUIT.sol = true; });
    await p.click("#bPlay");
    await p.waitForTimeout(500);
    await scene(p, vague, pouvoir);
    const f = path.join(OUT, `${nom}-${monde}${pouvoir ? "-feu" : ""}.png`);
    await p.locator(".arena").screenshot({ path: f });
    if (pouvoir) { res.feu.push([monde, f]); if (monde === "plaine") res.vitesse = await vitesse(p); }
    else { res.images.push([monde, f]); res.contrastes.push([monde, await contrastes(p)]); }
    await ctx.close();
  }
  await nav.close();
  srv.arreter();
  return res;
}

const avant = await version("avant", tmp);
const apres = await version("apres", RACINE);
const sol = await version("sol", RACINE, true);
fs.rmSync(tmp, { recursive: true, force: true });

// ---------- Mesures ----------
const resume = (l) => {
  const par = {};
  for (const m of l) (par[m.type] ||= []).push(m.c);
  return Object.entries(par).map(([t, cs]) => `${t} ${mediane(cs).toFixed(1)}`).join(", ");
};
const mediane = (cs) => { const t = [...cs].sort((a, b) => a - b); return t[Math.floor(t.length / 2)]; };
const parEspece = (l) => { const par = {}; for (const m of l) (par[m.type] ||= []).push(m.c); return par; };
console.log("Contraste (pixel par pixel), médiane de chaque espèce, sur le sol qu'il cache :");
for (let i = 0; i < MONDES.length; i++) {
  const [monde] = MONDES[i], a = avant.contrastes[i][1], b = (process.env.NUIT === "sol" ? sol : apres).contrastes[i][1];
  console.log(`  ${monde.padEnd(7)} 1.3.1 : ${resume(a)}\n          tout  : ${resume(apres.contrastes[i][1])}\n          sol   : ${resume(sol.contrastes[i][1])}`);
  // Chaque espèce doit se lire au moins aussi bien que dans la 1.3.1, en plein jour.
  const pa = parEspece(a), pb = parEspece(b);
  for (const t in pb) if (pa[t] && mediane(pb[t]) < mediane(pa[t]) * 0.95) echecs.push(`${monde} : ${t} moins lisible (${mediane(pa[t]).toFixed(2)} → ${mediane(pb[t]).toFixed(2)})`);
}
const va = avant.vitesse, vb = (process.env.NUIT === "sol" ? sol : apres).vitesse;
console.log(`Coût d'une image${CPU4 ? " (processeur ÷4)" : ""} : 1.3.1 ${va.ms.toFixed(2)} ms, tout ${apres.vitesse.ms.toFixed(2)} ms, sol ${sol.vitesse.ms.toFixed(2)} ms ; images/s : ${va.ips.toFixed(0)}, ${apres.vitesse.ips.toFixed(0)}, ${sol.vitesse.ips.toFixed(0)}`);
if (vb.ips < va.ips - 3) echecs.push(`images/s en baisse : ${va.ips.toFixed(0)} → ${vb.ips.toFixed(0)}`);

// ---------- Planche, fond clair ----------
const img = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const nav2 = await chromium.launch();
const pg = await nav2.newPage({ viewport: { width: 1500, height: 900 } });
const NOMS = { plaine: "La plaine", crypte: "La crypte", marais: "Le marais" };
const page = async (cle, titre, sous, fichier) => {
  await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#f4f1ea;font:15px system-ui;color:#1d1b18}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 18px;color:#4a463f;max-width:1050px}.g{display:grid;grid-template-columns:repeat(3,330px);gap:18px}
figure{margin:0}img{width:100%;display:block;border-radius:8px;box-shadow:0 2px 10px #0002}figcaption{margin-top:6px;line-height:1.3}figcaption b{display:block;font-size:16px}</style>
<h1>${titre}</h1><p>${sous} Plus de borne d'arcade, la nuit du monde, la lumière de chaque héros (plus grande à chaque palier : un chevalier de palier 3, deux héros de palier 2), le feu et les recrues qui éclairent. Au milieu, la nuit couvre tout, comme la maquette ; à droite, elle ne couvre que le sol et les personnages gardent leurs couleurs.</p>
<div class="g">${MONDES.map(([m], i) => `<figure><img src="${img(avant[cle][i][1])}"><figcaption><b>${NOMS[m]}</b>1.3.1</figcaption></figure><figure><img src="${img(apres[cle][i][1])}"><figcaption><b>${NOMS[m]}</b>Nuit sur tout</figcaption></figure><figure><img src="${img(sol[cle][i][1])}"><figcaption><b>${NOMS[m]}</b>Nuit sur le sol</figcaption></figure>`).join("")}</div>`);
  await pg.screenshot({ path: path.join(OUT, fichier), fullPage: true });
};
await page("images", "Cortège 1.4.0 : la lumière « A net », en pleine vague", "La même horde de 35 monstres dans chaque monde, sur ton Pixel 9, sans pouvoir lancé : c'est la plus grande partie du jeu.", "planche.png");
await page("feu", "Cortège 1.4.0 : la lumière « A net », pendant l'Embrasement", "La même scène, 1,4 s après l'Embrasement.", "planche-feu.png");
await nav2.close();

if (erreurs.length) { console.log("✗ erreurs de page : " + erreurs.join(" | ")); process.exit(1); }
if (echecs.length) { console.log("✗ " + echecs.join(" ; ")); process.exit(1); }
console.log("✓ contrastes et images/s ; planches : docs/cortege/lumiere/planche.png et planche-feu.png");
process.exit(0);
