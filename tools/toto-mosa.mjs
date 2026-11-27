import { chromium, devices } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* toto : le mosasaure.
   - absent des habits avant la 25e vague du Grand Bassin, gagné en la finissant ;
   - ne se choisit que dans une grotte de l'océan (pas dans une poche d'air d'intérieur) ;
   - la brèche de l'épave lui reste fermée (le narrateur dit pourquoi), ouverte à la requin ;
   - morsure 4 fois plus forte qu'en requin naturelle (sa seule différence de jeu) ;
   - images/s avec la carte graphique, capture en jeu.
   `node tools/toto-mosa.mjs` ; capture tools/captures/toto-mosa-jeu.png. */
const CAPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "captures");
const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const p = await (await nav.newContext({ ...devices["Pixel 9 landscape"], serviceWorkers: "block" })).newPage();
const erreurs = []; p.on("pageerror", (e) => erreurs.push(e.message));
let echecs = 0; const verifie = (ok, m) => { console.log((ok ? "ok    " : "ÉCHEC ") + m); if (!ok) echecs++; };
await p.addInitScript(() => localStorage.setItem("toto-aide", "1"));
await p.goto(srv.base + "toto/"); await p.click("#bNew"); await p.waitForTimeout(400);
const habits = () => p.evaluate(() => { window.__essais.renderEvo(); return document.getElementById("habits").textContent.replace(/\s+/g, " "); });

await p.evaluate(() => { const P = window.__essais.P; P.lvl = 20; P.evo = { os: 1 }; P.inv = 99; P.hp = 1e5; });
verifie(!/Mosasaure/.test(await habits()), "avant la 25e vague : pas de mosasaure dans les habits");

// finir la vague 25 au Grand Bassin
const gagne = await p.evaluate(async () => { const E = window.__essais, P = E.P; E.allerA("aquarium"); const I = E.INT;
  for (const e of E.ents) if (e.arene) e.dead = true; I.arene = { vague: 25, etat: "combat", t: 0, aLacher: [], k: 1 };
  await new Promise((ok) => setTimeout(ok, 400)); return { mosa: P.evo.mosa, narr: E.narr, lieu: E.INT && E.INT.id }; });
verifie(gagne.mosa === 1, "la 25e vague finie donne le mosasaure");
verifie(/mosasaure/i.test(gagne.narr), "le narrateur l'annonce : « " + gagne.narr.slice(0, 90) + "… »");
verifie(!/Mosasaure/.test(await habits()), "dans une poche d'air d'intérieur : on ne peut pas le choisir");
await p.evaluate(() => window.__essais.allerA(""));
const dehors = await habits();
verifie(/Mosasaure/.test(dehors) && /Morsure ×4/.test(dehors), "dans une grotte de l'océan : on peut le choisir (« Morsure ×4 »)");

// aucun pouvoir : la morsure fait les mêmes dégâts
const morsure = await p.evaluate(() => { const E = window.__essais, P = E.P, r = {}; for (const h of ["", "mosa"]) { P.habit = h; P.evo = { mosa: 1 }; r[h] = E.pDmg(); } return r; });
verifie(Math.abs(morsure.mosa - 4 * morsure[""]) < 1e-9, `morsure ×4 : ${morsure.mosa.toFixed(1)} en mosasaure, ${morsure[""].toFixed(1)} en requin`);

// la brèche de l'épave : fermée au mosasaure, ouverte à la requin
for (const h of ["mosa", ""]) {
  const r = await p.evaluate(async (h) => { const E = window.__essais, P = E.P; P.habit = h; P.bosses = { b0: 1, b1: 1, b2: 1, b3: 1 }; P.porteCd = 0; E.taire();
    let dit = ""; for (const e of E.ents) if (e.boss) e.dead = true;
    // d'abord à côté de la brèche, le temps que les répliques d'arrivée dans la zone passent
    const t1 = performance.now(); while (performance.now() - t1 < 6000) { P.x = E.BRECHE.x - 400; P.y = E.BRECHE.y - 150; P.vx = P.vy = 0; await new Promise((ok) => setTimeout(ok, 50)); } E.taire(); const t0 = performance.now(); while (performance.now() - t0 < (h ? 7000 : 1800) && !dit) { P.x = E.BRECHE.x; P.y = E.BRECHE.y; P.vx = P.vy = 0; await new Promise((ok) => setTimeout(ok, 30)); if (/trop gros/i.test(E.narr)) dit = E.narr; if (E.INT) break; }
    await new Promise((ok) => setTimeout(ok, 1100)); const r = { lieu: E.INT ? E.INT.id : "dehors", narr: dit || E.narr }; if (E.INT) E.allerA(""); return r; }, h);
  if (h === "mosa") verifie(r.lieu === "dehors" && /trop gros/i.test(r.narr), "mosasaure à la brèche : il reste dehors, « " + r.narr.slice(0, 60) + "… »");
  else verifie(r.lieu === "epave", "requin à la brèche : elle entre dans l'épave");
}

// en jeu : dessin, morsure, images/s
await p.evaluate(() => { const E = window.__essais, P = E.P; P.habit = "mosa"; P.evo = { mosa: 1 }; P.x = 4600; P.y = 820; P.inv = 0; P.hp = 1e6; for (const e of E.ents) if (Math.hypot(e.x - 4600, e.y - 820) < 900) e.dead = true; });
const mesure = () => p.evaluate(async () => { let n = 0; const t0 = performance.now(); await new Promise((ok) => { const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); }); return n / 3; });
const med = (t) => t.sort((a, b) => a - b)[1]; const fm = [], f0 = [];
for (let i = 0; i < 3; i++) for (const h of ["mosa", ""]) { await p.evaluate((h) => { window.__essais.P.habit = h; }, h); await p.waitForTimeout(400); (h ? fm : f0).push(await mesure()); }
await p.evaluate(() => { window.__essais.P.habit = "mosa"; }); const fps = med(fm), fps0 = med(f0);
verifie(fps > fps0 - 6, `${fps.toFixed(0)} images/s en mosasaure, ${fps0.toFixed(0)} en requin au même endroit (carte graphique)`);
await p.evaluate(() => { const E = window.__essais, P = E.P; P.biteCd = 0; E.bite(); });
await p.waitForTimeout(60); await p.screenshot({ path: path.join(CAPT, "toto-mosa-jeu-morsure.png") });
await p.waitForTimeout(900); await p.screenshot({ path: path.join(CAPT, "toto-mosa-jeu.png") });
verifie(!erreurs.length, "console sans erreur " + erreurs.join(" | "));
await nav.close(); srv.arreter();
console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est vert."); process.exit(echecs ? 1 : 0);
