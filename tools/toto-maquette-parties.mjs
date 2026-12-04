import { chromium, devices } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";
/* toto : MAQUETTE des parties multiples (trois emplacements, chacun sa sauvegarde et son
   palmarès). Rien n'est branché : un panneau posé sur l'écran titre pour la montrer.
   Captures tools/captures/toto-maquette-parties-*.png. */
const CAPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "captures");
const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const p = await (await nav.newContext({ ...devices["Pixel 9 landscape"], serviceWorkers: "block" })).newPage();
await p.addInitScript(() => localStorage.setItem("toto-aide", "1"));
await p.goto(srv.base + "toto/"); await p.waitForTimeout(600);
await p.evaluate(() => {
  const st = document.createElement("style"); st.textContent = `
  #parties .corps{overflow:auto;padding:12px 14px 14px;display:flex;flex-direction:column;gap:10px}
  .partie{display:flex;align-items:center;gap:14px;background:#fff;border-radius:6px;padding:10px 12px;box-shadow:inset 0 0 0 2px var(--encre)}
  .partie .num{flex:none;width:44px;height:44px;border-radius:50%;background:var(--encre);color:#fff;display:grid;place-items:center;font:700 22px/1 var(--titre,var(--texte))}
  .partie.libre .num{background:transparent;color:var(--encre);box-shadow:inset 0 0 0 2px var(--encre)}
  .partie .txt{flex:1;min-width:0}.partie .txt b{display:block;font:700 17px/1.2 var(--texte)}
  .partie .txt span{display:block;font:500 14px/1.3 var(--texte);opacity:.8}
  .partie .act{display:flex;gap:8px}.partie .btn{padding:0 14px}
  .partie .eff{width:44px;padding:0;font-size:20px}`;
  document.head.appendChild(st);
  const ov = document.createElement("div"); ov.className = "ov on"; ov.id = "parties";
  ov.innerHTML = `<div class="tableau plaque rivets"><header class="h-bleu"><h2 style="flex:1">Choisir une partie</h2><button class="btn">Retour</button></header><div class="corps">
   <div class="partie"><div class="num">1</div><div class="txt"><b>Ancienne, niveau 20</b><span>6 alphas sur 7 · Grand Bassin : vague 20 · habit Feu</span></div><div class="act"><button class="btn">Continuer</button><button class="btn alt eff" aria-label="Effacer la partie 1">✕</button></div></div>
   <div class="partie"><div class="num">2</div><div class="txt"><b>Bébé, niveau 3</b><span>Aucun alpha · la plage</span></div><div class="act"><button class="btn">Continuer</button><button class="btn alt eff" aria-label="Effacer la partie 2">✕</button></div></div>
   <div class="partie libre"><div class="num">3</div><div class="txt"><b>Libre</b><span>Une nouvelle requin, un palmarès vierge</span></div><div class="act"><button class="btn">Commencer</button></div></div></div></div>`;
  document.getElementById("title").classList.remove("on"); document.body.appendChild(ov); });
await p.waitForTimeout(300); await p.screenshot({ path: path.join(CAPT, "toto-maquette-parties-choix.png") });
await p.evaluate(() => { const c = document.querySelector("#parties .corps"); c.innerHTML = `<p style="font:600 17px/1.4 var(--texte);margin:4px 2px">Effacer la partie 2 (Bébé, niveau 3) ? Sa requin et son palmarès disparaissent pour de bon. Les autres parties ne bougent pas.</p><div class="row"><button class="btn" style="background:var(--rouge)">Effacer la partie 2</button><button class="btn alt">Garder</button></div>`; });
await p.waitForTimeout(200); await p.screenshot({ path: path.join(CAPT, "toto-maquette-parties-effacer.png") });
await nav.close(); srv.arreter();
