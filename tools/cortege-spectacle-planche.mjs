import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : MAQUETTE du « pixel art moderne » (étape 1, le spectacle). Le vrai jeu, figé
   en pleine vague (horde, Embrasement en cours), et trois éclairages posés PAR-DESSUS
   (calques en mode multiplier / superposition) : rien du jeu n'est modifié.
     node tools/cortege-spectacle-planche.mjs → docs/cortege/spectacle/planche.png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "spectacle");
fs.mkdirSync(OUT, { recursive: true });
const erreurs = [];

const TOUTES = [
  { id: "aujourdhui", titre: "Aujourd'hui", sous: "la 1.3.1, sans retouche" },
  { id: "veillee", titre: "A. Veillée", sous: "sans cadre de borne ; le plateau dans la pénombre, chaque héros porte sa lumière, le feu et les sorts éclairent", forme: "sanscadre", ambiant: "#3c4478", heros: 3.2, coul: { knight: "#fff1d6", archer: "#fff1d6", mage: "#fff1d6", cleric: "#fff1d6" }, feu: 2.2, tirs: 0.9, bloom: 0.35, lueur: 0.25 },
  { id: "jour", titre: "B. Diorama", sous: "le plateau posé en biais comme une maquette sur la table, lumière de jour, vraies ombres portées", forme: "diorama", ombres: true, soleil: true, vignette: true, bloom: 0.3 },
  { id: "neon", titre: "C. Magie vive", sous: "sans cadre ; pénombre profonde, lueurs de la couleur de chaque classe, traînée lumineuse du cortège", forme: "sanscadre", ambiant: "#2a2e58", heros: 2.2, coul: { knight: "#9ec9ff", archer: "#a6ffb0", mage: "#ffb0ff", cleric: "#fff2a0" }, feu: 2.6, tirs: 1.2, bloom: 0.6, lueur: 0.55, trainee: true },
];

const VEILLEE = TOUTES[1];
const VARIANTES = [
  { ...VEILLEE, id: "a-avant", titre: "A d'avant", sous: "halo flou sur toute l'image" },
  { ...VEILLEE, id: "a-net", titre: "A net", sous: "aucun halo : les sprites restent piqués, la lumière est douce", bloom: 0, lueur: 0.15 },
  { ...VEILLEE, id: "a-paliers", titre: "A en paliers", sous: "aucun halo, et la lumière tombe en anneaux nets, comme dessinée en pixels", bloom: 0, lueur: 0, paliers: 4 },
];
const DIRECTIONS = process.argv[2] === "veillee" ? VARIANTES : TOUTES;
const NOM = process.argv[2] === "veillee" ? "planche-veillee" : "planche";
const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu"] });
const ctx = await nav.newContext({ viewport: { width: 412, height: 817 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on("pageerror", (e) => erreurs.push(e.message));
await p.goto(srv.base + "cortege/");
await p.waitForSelector("#menu.show");
await p.evaluate(() => document.fonts.ready);
await p.click("#bPlay");
await p.waitForTimeout(500);

// La scène : un cortège de 8 (paliers 1 et 2) qui serpente, une horde autour, puis l'Embrasement.
await p.evaluate(async () => {
  const c = window.__cortege, S = c.S;
  const { makeHero } = await import("/cortege/src/core/grid.js"), { spawn } = await import("/cortege/src/core/waves.js"), { useSuper } = await import("/cortege/src/core/game.js");
  S.tokT = 1e9; S.toSpawn = 0; S.spT = 1e9; S.en.length = 0;
  const file = [["mage", 2], ["knight", 2], ["archer", 1], ["archer", 1], ["cleric", 1], ["knight", 1], ["mage", 1], ["archer", 2]];
  const pos = [[6, 8], [6, 9], [6, 10], [7, 10], [8, 10], [8, 11], [8, 12], [7, 12]];
  S.heroes = file.map(([k, t], i) => makeHero(S, k, pos[i][0], pos[i][1], t));
  S.dir = { x: 0, y: -1 };
  const types = ["slime", "slime", "bat", "slime", "orc", "bat"];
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
  if (!useSuper(S, "mage")) throw new Error("l'Embrasement ne part pas");
});
await p.waitForTimeout(1400);
// Tout s'arrête, effets compris : plus aucune image n'est redessinée.
await p.evaluate(() => { window.__cortege.freeze(true); window.requestAnimationFrame = () => 0; });
await p.waitForTimeout(150);

const FORMES = {
  sanscadre: ".borne{padding:0!important;background:none!important;box-shadow:none!important}.crt{border-radius:6px!important;box-shadow:none!important}.crt::after{display:none!important}",
  diorama: ".borne{padding:0!important;background:none!important;box-shadow:none!important}.crt::after{display:none!important}.crt{border-radius:4px!important;transform:perspective(620px) rotateX(24deg) scale(.97);transform-origin:50% 55%;box-shadow:0 10px 0 #3a2a1a,0 22px 26px #0008!important}",
};
const images = [];
for (const d of DIRECTIONS) {
  await p.evaluate((d) => {
    for (const el of document.querySelectorAll(".maquette-lumiere")) el.remove();
    document.getElementById("maquette-forme")?.remove();
    if (d.forme) { const st = document.createElement("style"); st.id = "maquette-forme"; st.textContent = d.formeCss; document.head.appendChild(st); }
    if (d.id === "aujourdhui") return;
    const cv = document.getElementById("cv"), S = window.__cortege.S, r = { width: cv.offsetWidth, height: cv.offsetHeight };
    const T = r.width / S.cols, dpr = devicePixelRatio;
    const calque = (mode, opacite = 1) => {
      const c = document.createElement("canvas");
      c.className = "maquette-lumiere";
      c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
      Object.assign(c.style, { position: "absolute", left: "0px", top: "0px", width: r.width + "px", height: r.height + "px", mixBlendMode: mode, opacity: opacite, pointerEvents: "none", zIndex: 50, imageRendering: "pixelated" });
      cv.parentElement.appendChild(c);
      const g = c.getContext("2d"); g.scale(dpr, dpr);
      return g;
    };
    const tache = (g, x, y, rad, col, a = 1) => {
      const gr = g.createRadialGradient(x * T, y * T, 0, x * T, y * T, rad * T);
      if (d.paliers) {
        // Des anneaux nets : chaque palier garde sa force jusqu'au suivant.
        const n = d.paliers;
        for (let i = 0; i < n; i++) { const a = (1 - i / n).toFixed(3); gr.addColorStop(i / n, col + Math.round(a * 255).toString(16).padStart(2, "0")); gr.addColorStop(Math.min(1, (i + 1) / n - 0.001), col + Math.round(a * 255).toString(16).padStart(2, "0")); }
        gr.addColorStop(1, "transparent");
      } else { gr.addColorStop(0, col); gr.addColorStop(1, "transparent"); }
      g.globalAlpha = a; g.fillStyle = gr; g.fillRect((x - rad) * T, (y - rad) * T, rad * 2 * T, rad * 2 * T); g.globalAlpha = 1;
    };
    const vivants = S.en.filter((e) => e.hp > 0), enFeu = vivants.filter((e) => e.fire > 0 && !(e.fireWait > 0));

    // Ombres portées (plein jour) : une ellipse décalée sous chaque personnage.
    if (d.ombres) {
      const g = calque("multiply");
      g.fillStyle = "rgba(20,16,40,0.45)";
      for (const h of S.heroes) { g.beginPath(); g.ellipse((h.vx + 0.18) * T, (h.vy + 0.42) * T, T * 0.42, T * 0.16, 0, 0, 7); g.fill(); }
      for (const e of vivants) { g.beginPath(); g.ellipse((e.x + 0.16) * T, (e.y + 0.38) * T, T * 0.38 * e.sz, T * 0.14 * e.sz, 0, 0, 7); g.fill(); }
    }
    // Pénombre : un voile multiplié, que les lumières percent.
    if (d.ambiant) {
      const g = calque("multiply");
      g.fillStyle = d.ambiant; g.fillRect(0, 0, r.width, r.height);
      g.globalCompositeOperation = "lighter";
      for (const h of S.heroes) tache(g, h.vx, h.vy, d.heros, d.coul[h.cls], 0.9);
      for (const e of enFeu) tache(g, e.x, e.y, d.feu, "#ffb070", 0.9);
      for (const s of S.shots) tache(g, s.x, s.y, d.tirs, "#ffffff", 0.7);
      for (const gm of S.gems) tache(g, gm.x, gm.y, 1, "#9ef0ff", 0.8);
      for (const b of S.blasts) tache(g, b.x, b.y, 2.5, "#ffc080", 0.9);
    }
    // Lueurs colorées (superposition).
    if (d.lueur) {
      const g = calque("screen", d.lueur);
      g.globalCompositeOperation = "lighter";
      for (const h of S.heroes) tache(g, h.vx, h.vy, 1.3, d.coul[h.cls], 0.6);
      for (const e of enFeu) tache(g, e.x, e.y - 0.2, 1.4, "#ff7a2a", 0.9);
      for (const s of S.shots) tache(g, s.x, s.y, 0.6, "#d9b8ff", 0.9);
      if (d.trainee) for (let i = 0; i + 1 < S.heroes.length; i++) {
        const a = S.heroes[i], b = S.heroes[i + 1];
        g.strokeStyle = d.coul[a.cls]; g.globalAlpha = 0.35; g.lineWidth = T * 0.5; g.lineCap = "round";
        g.beginPath(); g.moveTo(a.vx * T, (a.vy + 0.35) * T); g.lineTo(b.vx * T, (b.vy + 0.35) * T); g.stroke(); g.globalAlpha = 1;
      }
    }
    // Soleil : une lumière chaude venue d'en haut à gauche.
    if (d.soleil) {
      const g = calque("soft-light", 0.55), gr = g.createLinearGradient(0, 0, r.width, r.height);
      gr.addColorStop(0, "#fff0b0"); gr.addColorStop(0.6, "#ffffff00"); gr.addColorStop(1, "#30205080");
      g.fillStyle = gr; g.fillRect(0, 0, r.width, r.height);
    }
    if (d.vignette) {
      const g = calque("multiply"), gr = g.createRadialGradient(r.width / 2, r.height / 2, r.width * 0.35, r.width / 2, r.height / 2, r.height * 0.75);
      gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, "#8a80a8");
      g.fillStyle = gr; g.fillRect(0, 0, r.width, r.height);
    }
    // Halo (bloom) : l'image du jeu, floutée et éclaircie, superposée.
    if (d.bloom) {
      const g = calque("screen", d.bloom);
      g.filter = "blur(" + Math.round(T * 0.35) + "px) brightness(1.25) saturate(1.3)";
      g.drawImage(cv, 0, 0, r.width, r.height);
    }
  }, { ...d, formeCss: FORMES[d.forme] || "" });
  await p.waitForTimeout(150);
  const f = path.join(OUT, d.id + ".png");
  await p.locator(".arena").screenshot({ path: f });
  images.push([d, f]);
}
await nav.close();
srv.arreter();

const img = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const nav2 = await chromium.launch();
const pg = await nav2.newPage({ viewport: { width: 1500, height: 900 } });
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#f4f1ea;font:15px system-ui;color:#1d1b18}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 18px;color:#4a463f;max-width:1100px}.g{display:grid;grid-template-columns:repeat(${DIRECTIONS.length},330px);gap:20px}
figure{margin:0}img{width:100%;display:block;border-radius:10px;box-shadow:0 2px 10px #0002}figcaption{margin-top:8px;line-height:1.35}figcaption b{display:block;font-size:17px}</style>
<h1>${NOM === "planche" ? "Cortège, étape 1 : trois directions pour le « pixel art moderne »" : "Cortège : la Veillée, avec et sans flou"}</h1>
<p>${NOM === "planche" ? "" : "Seuls le halo et la façon dont tombe la lumière changent. "}La même image du vrai jeu, sur ton Pixel 9 : un cortège de 8 en pleine vague, une horde de 35 monstres, l'Embrasement en cours. Les sprites et les effets sont ceux d'aujourd'hui ; changent la lumière, le cadre (la borne d'arcade disparaît) et, pour B, l'angle de vue.</p>
<div class="g">${images.map(([d, f]) => `<figure><img src="${img(f)}"><figcaption><b>${d.titre}</b>${d.sous}</figcaption></figure>`).join("")}</div>`);
await pg.screenshot({ path: path.join(OUT, NOM + ".png"), fullPage: true });
await nav2.close();
if (erreurs.length) { console.log("✗ " + erreurs.join(" | ")); process.exit(1); }
console.log("planche : docs/cortege/spectacle/" + NOM + ".png");
process.exit(0);
