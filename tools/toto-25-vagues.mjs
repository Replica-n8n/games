/* toto : un robot niveau 20 (habit feu) joue le Grand Bassin d'affilée jusqu'au mosasaure.
   `node tools/toto-25-vagues.mjs [mutations JSON] [vague de départ - 1]` ; une ligne JSON :
   vague atteinte, mort, mosasaure gagné, vie à l'entrée de chaque vague. ~7 min. */
import { chromium, devices } from "playwright";
import { servir } from "./serveur.mjs";
const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const p = await (await nav.newContext({ ...devices["Pixel 9 landscape"], serviceWorkers: "block" })).newPage();
await p.addInitScript(() => localStorage.setItem("toto-aide", "1"));
await p.goto(srv.base + "toto/"); await p.click("#bNew"); await p.waitForTimeout(300);
const EVO = JSON.parse(process.argv[2]), DEPART = +(process.argv[3] || 0);
const r = await p.evaluate(async ({ EVO, DEPART }) => { const E = window.__essais, P = E.P; P.lvl = 20; P.evo = { ...EVO }; P.habit = "feu"; P.vus = { aquarium: true }; P.hp = 100 * 2.5 * (1 + .25 * (EVO.corps || 0)); P.hp = 100 * 2.5 * (1 + .25 * (EVO.corps || 0));
  E.allerA("aquarium", "E"); const I = E.INT; for (const e of E.ents) if (e.arene) e.dead = true; I.arene = { vague: DEPART, etat: "attente", t: 0, aLacher: [], k: 1 };
  P.x = I.w * I.T / 2; P.y = I.oy + 8 * I.T; const t0 = performance.now(); let recul = 0, colle = 0; const journal = [];
  await new Promise((ok) => { let last = performance.now(); const f = () => { const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; P.hunger = 100;
    const v = I.arene ? I.arene.vague : 0; if (!journal[v]) journal[v] = Math.round(P.hp);
    const boss = E.ents.filter((e) => !e.dead && e.arene && e.boss), cibles = E.ents.filter((e) => !e.dead && e.arene);
    if (cibles.length) { const c = (boss.length && cibles.length < 3 ? boss : cibles).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0], dx = c.x - P.x, dy = c.y - P.y, d = Math.hypot(dx, dy) || 1;
      if (c.boss && c.mode === "charge" && d < 260 && P.dashCd <= 0) { P.dang = Math.atan2(dy, dx); E.dash(); }
      else if (P.saisi > 0 && P.dashCd <= 0) E.dash();
      else if (recul > 0) { recul -= dt; P.vx = -dx / d * 5; P.vy = -dy / d * 5; }
      else { const cible = c.r + P.r * 1.4; if (d > cible) { P.vx = dx / d * 6; P.vy = dy / d * 6 } else { P.vx = P.vy = 0; colle += dt; if (colle > 1.2) { colle = 0; recul = .7 } } if (d < 240 && P.dashCd <= 0 && cibles.length > 3) E.dash(); }
      P.dang = Math.atan2(dy, dx); P.face = dx > 0 ? 1 : -1; }
    if (E.state !== "play" || P.evo.mosa || now - t0 > 900000) ok(); else requestAnimationFrame(f); }; f(); });
  return { vague: I.arene.vague, mort: E.state === "dead", mosa: !!P.evo.mosa, s: Math.round((performance.now() - t0) / 1000), journal: journal.map((h, i) => h === undefined ? null : i + ":" + h).filter(Boolean).join(" ") }; }, { EVO, DEPART });
console.log(JSON.stringify(r)); await nav.close(); srv.arreter();
