/* toto : une foule en feu (feu de niveau 4) : la teinte orange ne vise que les six bêtes les
   plus proches, sur une toile à la taille du dessin ; les images/s ne doivent pas chuter.
   Capture tools/captures/toto-feu-foule.png (bras, queues et tentacules entiers). */
import { chromium, devices } from "playwright"; import { servir } from "./serveur.mjs";
const srv = await servir(); const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const p = await (await nav.newContext({ ...devices["Pixel 9 landscape"], serviceWorkers: "block" })).newPage(); await p.addInitScript(() => localStorage.setItem("toto-aide", "1"));
await p.goto(srv.base + "toto/"); await p.click("#bNew"); await p.waitForTimeout(500);
const pose = (b) => p.evaluate((b) => { const E = window.__essais, P = E.P; clearInterval(window.__t); P.lvl = 12; P.evo = { feu: 4 }; P.habit = "feu"; const x = 7300, y = 900; for (const e of E.ents) e.dead = true;
  const T = ["anguille", "poulpe", "orque", "meduse", "alligator", "cachalot", "marteau"]; for (let i = 0; i < 14; i++) { const e = E.mkEnt(T[i % 6], x - 380 + (i % 7) * 150, y - 230 + Math.floor(i / 7) * 300); e.maquette = [e.x, e.y]; E.ents.push(e); }
  window.__t = setInterval(() => { P.x = x - 650; P.y = y; P.vx = P.vy = 0; P.hp = 1e5; P.hunger = 100; P.inv = 9; for (const e of E.ents) if (e.maquette) { [e.x, e.y] = e.maquette; e.vx = 1; e.vy = 0; e.hp = e.maxhp; e.brule = b ? 99 : 0; e.bruleD = 0; e.atkCd = 9; } else e.dead = true; }, 4); }, b);
const mesure = () => p.evaluate(async () => { let n = 0; const t0 = performance.now(); await new Promise((ok) => { const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); }); return n / 3; });
const a = [], b = []; for (let i = 0; i < 3; i++) { await pose(true); await p.waitForTimeout(400); a.push(await mesure()); await pose(false); await p.waitForTimeout(400); b.push(await mesure()); }
const med = (t) => t.sort((x, y) => x - y)[1], fa = med(a), fb = med(b); const ok = fa > fb - 6;
console.log((ok ? "ok    " : "ÉCHEC ") + `${fa.toFixed(0)} images/s avec 14 bêtes en feu, ${fb.toFixed(0)} sans (carte graphique)`); await pose(true); await p.waitForTimeout(800); await p.screenshot({ path: new URL("captures/toto-feu-foule.png", import.meta.url).pathname.slice(1) }); await nav.close(); srv.arreter(); console.log(ok ? "Tout est vert." : "1 échec(s)"); process.exit(ok ? 0 : 1);
