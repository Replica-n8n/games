import { chromium, devices } from "playwright";
import { servir } from "./serveur.mjs";

/* toto : mesure des vagues d'alphas du Grand Bassin. Pour chaque vague d'alpha, un robot
   niveau 20 (habit feu, mutations au 3e niveau) mord sans arrêt : combien de secondes
   pour vaincre l'alpha (dégâts à la requin comptés sans la tuer), et combien de secondes
   la requin tiendrait au même rythme de dégâts. Échoue si une vague tue la requin parfaite
   avant son alpha (marge .9 : la mesure varie de 10 à 15 %).
   `node tools/toto-alphas-arene.mjs [mutations JSON] [vagues]`. */
const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const p = await (await nav.newContext({ ...devices["Pixel 9 landscape"], serviceWorkers: "block" })).newPage();
const erreurs = []; p.on("pageerror", (e) => erreurs.push(e.message));
await p.addInitScript(() => localStorage.setItem("toto-aide", "1"));
await p.goto(srv.base + "toto/"); await p.click("#bNew"); await p.waitForTimeout(300);
const EVO = JSON.parse(process.argv[2] || '{"os":3,"ombre":3,"elec":3,"feu":3,"corps":3,"sonar":2,"estomac":2}');
let echecs = 0;
const VAGUES = (process.argv[3] || "5,10,15,20,24,25").split(",").map(Number);
for (const n of VAGUES) {
  const r = await p.evaluate(async ({ n, EVO }) => { const E = window.__essais, P = E.P; if (E.INT) E.allerA("");
    P.lvl = 20; P.evo = { ...EVO }; P.habit = "feu"; P.vus = { aquarium: true }; E.allerA("aquarium", "E"); const I = E.INT;
    for (const e of E.ents) if (e.arene) e.dead = true;
    I.arene = { vague: n - 1, etat: "attente", t: 0, aLacher: [], k: 1 }; P.x = I.w * I.T / 2; P.y = I.oy + 8 * I.T;
    const REF = 100 * 2.5 * (1 + .25 * (EVO.corps || 0)); P.hp = REF; const t0 = performance.now(); let recul = 0, colle = 0, perdu = 0, tBoss = 0, vu = false, hpB0 = 0, hpB = 0, morsures = 0, touche = 0;
    await new Promise((ok) => { let last = performance.now(); const f = () => { const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
      P.hunger = 100; perdu += Math.max(0, REF - P.hp); P.hp = REF;
      const boss = E.ents.filter((e) => !e.dead && e.arene && e.boss); const cibles = E.ents.filter((e) => !e.dead && e.arene);
      if (boss.length) { if (!vu) { vu = true; hpB0 = boss.reduce((s, b) => s + b.hp, 0); perdu = 0; } tBoss += dt; }
      if (cibles.length) { const c = (boss.length ? boss : cibles).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0], dx = c.x - P.x, dy = c.y - P.y, d = Math.hypot(dx, dy) || 1;
        if (c.boss && c.mode === "charge" && d < 260 && P.dashCd <= 0) { P.dang = Math.atan2(dy, dx); E.dash(); }
        else if (P.saisi > 0 && P.dashCd <= 0) E.dash();
        else if (recul > 0) { recul -= dt; P.vx = -dx / d * 5; P.vy = -dy / d * 5; }
        else { const cible = c.r + P.r * 1.4; if (d > cible) { P.vx = dx / d * 6; P.vy = dy / d * 6 } else { P.vx = P.vy = 0; colle += dt; if (colle > 1.2) { colle = 0; recul = .7 } } }
        P.dang = Math.atan2(dy, dx); P.face = dx > 0 ? 1 : -1; }
      const fini = vu && !boss.length;
      if (fini || now - t0 > 150000 || E.state !== "play") { hpB = boss.reduce((s, b) => s + b.hp, 0); ok(); } else requestAnimationFrame(f); }; f(); });
    return { n, tBoss: +tBoss.toFixed(1), hpB0: Math.round(hpB0), resteB: Math.round(hpB), perdu: Math.round(perdu), pdmg: +E.pDmg().toFixed(1) }; }, { n, EVO });
  const vieMax = 100 * 2.5 * (1 + .25 * (EVO.corps || 0));
  const dpsRecu = r.perdu / Math.max(1, r.tBoss), survie = vieMax / Math.max(.01, dpsRecu);
  console.log(`vague ${n} : alpha ${r.hpB0} PV, ${r.resteB ? "PAS vaincu, reste " + r.resteB + " PV" : "vaincu"} en ${r.tBoss} s ; dégâts reçus ${dpsRecu.toFixed(0)}/s, la requin (${vieMax} PV) tient ${survie.toFixed(0)} s ; morsure ${r.pdmg}`);
  if (r.resteB || survie < .9 * r.tBoss) { echecs++; console.log("ÉCHEC vague " + n + " : la requin meurt avant l'alpha"); }
  await p.evaluate(() => { localStorage.removeItem("toto-save"); localStorage.removeItem("toto-palmares"); }); await p.reload(); await p.click("#bNew"); await p.waitForTimeout(300);
}
if (erreurs.length) console.log("erreurs :", erreurs.join(" | "));
if (erreurs.length) echecs++;
await nav.close(); srv.arreter();
console.log(""); console.log(echecs ? echecs + " échec(s)" : "Tout est vert."); process.exit(echecs ? 1 : 0);
