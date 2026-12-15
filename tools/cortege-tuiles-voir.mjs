import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Les tuiles de super pouvoir : se voit-on qu'elles sont prêtes ? (Julie, 2026-12-15 : « ça ne
   saute pas aux yeux quand un pouvoir peut être lancé pour des gens qui découvrent le jeu »).
   Le VRAI jeu, sur un écran de téléphone, avec le style de chaque version injecté ; pour chacune
   la jauge à moitié puis pleine.
     node tools/cortege-tuiles-voir.mjs → docs/cortege/tuiles/planche.png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "tuiles");
fs.mkdirSync(OUT, { recursive: true });

const CRISTAL = `
.syn.pret .chip:not(:disabled) { background: linear-gradient(180deg, #e6fdff 0 18%, #9ef0ff 18% 70%, #5cc6e6 70%); box-shadow: inset -3px -3px 0 #2e86b8, inset 3px 3px 0 #ffffff, 0 4px 0 #00120a; transform: translateY(-4px); animation: none; }
.syn.pret .chip:not(:disabled) b { color: #00261a; }
.syn.pret .chip:not(:disabled) span { color: #00261a; }
.syn.pret .chip:not(:disabled) canvas { width: 24px; height: 24px; }
`;
const VERSIONS = [
  { id: "actuel", titre: "Aujourd'hui", sous: "un fin anneau bleu qui bat, le reste ne change pas", css: "" },
  { id: "cristal", titre: "A. Cristal", sous: "prêtes, les tuiles deviennent des boutons de cristal en relief, l'icône grossit ; pas prêtes, rien ne change (anneaux cuivre des synergies compris)", css: CRISTAL },
  { id: "nom", titre: "B. Cristal + nom du pouvoir", sous: "comme A, et la tuile prête dit ce qu'elle lance (« Volée », « Soin »…)", css: CRISTAL, nom: true },
  { id: "bulle", titre: "C. Comme B, la première fois", sous: "une seule fois par joueur : une bulle montre les tuiles et la jauge vibre", css: CRISTAL + `
.astuce { position: absolute; left: 50%; transform: translateX(-50%); bottom: 100%; margin-bottom: 14px; width: max-content; max-width: 92%; background: #e6fdff; color: #00261a; padding: 8px 12px; font-size: 17px; box-shadow: inset -3px -3px 0 #5cc6e6, inset 3px 3px 0 #fff, 0 4px 0 #00120a; text-align: center; }
.astuce::after { content: ""; position: absolute; left: 50%; top: 100%; transform: translateX(-50%); border: 10px solid transparent; border-top-color: #e6fdff; }
.jauge { position: relative; }`, nom: true, bulle: true },
];

const srv = await servir();
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 412, height: 817 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const erreurs = [];
const cases = [];
for (const v of VERSIONS) {
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(e.message));
  await p.goto(srv.base + "cortege/");
  await p.waitForSelector("#menu.show");
  await p.click("#bPlay");
  await p.waitForTimeout(1500);
  await p.evaluate(async (v) => {
    await document.fonts.ready;
    const { makeHero, placeCortege } = await import("/cortege/src/core/grid.js");
    const { countClasses } = await import("/cortege/src/core/synergies.js");
    const { SUPER_TEXT } = await import("/cortege/src/ui/texts.js");
    window.__cortege.freeze(true);
    const S = window.__cortege.S;
    S.en.length = 0; S.tok.length = 0;
    // Une file de milieu de partie : chevaliers palier 2, archères et mages palier 1, un clerc.
    const file = [["knight", 2], ["archer", 1], ["mage", 1], ["cleric", 1], ["archer", 1], ["mage", 1], ["knight", 1]].map(([c, t]) => makeHero(S, c, 0, 0, t));
    S.heroes.length = 0; S.heroes.push(...file);
    placeCortege(S); countClasses(S);
    // Figé, le jeu ne redessine pas les tuiles : on les reconstruit une fois.
    const { synergies } = await import("/cortege/src/ui/screens.js");
    synergies(null); synergies(S);
    const st = document.createElement("style"); st.textContent = v.css; document.head.appendChild(st);
    window.__nom = () => {
      if (!v.nom) return;
      for (const d of document.querySelectorAll(".chip")) {
        const k = d.dataset.k, b = d.querySelector("b");
        if (!b.dataset.cls) b.dataset.cls = b.textContent;
        b.textContent = document.getElementById("syn").classList.contains("pret") && !d.disabled ? SUPER_TEXT[k][Math.max(1, S.top[k])].name : b.dataset.cls;
      }
    };
  }, v);
  const prises = [];
  for (const g of [4, 8]) {
    await p.evaluate(async ({ g, bulle }) => {
      const S = window.__cortege.S; S.gauge = g;
      await new Promise((r) => setTimeout(r, 300));
      window.__nom();
      document.querySelector(".astuce")?.remove();
      if (bulle && g === 8) { const a = document.createElement("div"); a.className = "astuce"; a.textContent = "Jauge pleine ! Touche une classe pour lancer son pouvoir"; document.getElementById("jauge").appendChild(a); }
      document.getAnimations().forEach((a) => a.pause());
    }, { g, bulle: !!v.bulle });
    const r = await p.evaluate(() => { const a = document.getElementById("jauge").getBoundingClientRect(), b = document.getElementById("syn").getBoundingClientRect(); return { y: a.top - 110, h: b.bottom - a.top + 114 }; });
    prises.push((await p.screenshot({ clip: { x: 0, y: r.y, width: 412, height: r.h } })).toString("base64"));
  }
  cases.push({ ...v, prises });
  await p.close();
}
const pg = await nav.newPage({ viewport: { width: 1000, height: 800 } });
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:22px;background:#f4f1ea;font:15px system-ui;color:#1d1b18;width:950px}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 14px;color:#4a463f}h2{font-size:17px;margin:18px 0 2px}.s{margin:0 0 8px;color:#4a463f}
.g{display:grid;grid-template-columns:1fr 1fr;gap:16px}figure{margin:0}img{width:100%;display:block;border:1px solid #c9c2b5}figcaption{margin-top:3px;color:#4a463f}</style>
<h1>Cortège : les tuiles de super pouvoir sont-elles « prêtes » ?</h1><p>Le vrai jeu sur un écran de téléphone, bas de l'écran. À gauche jauge à moitié (rien à lancer), à droite jauge pleine (on peut toucher une tuile).</p>
${cases.map((c) => `<h2>${c.titre}</h2><p class="s">${c.sous}</p><div class="g"><figure><img src="data:image/png;base64,${c.prises[0]}"><figcaption>jauge 4 sur 8</figcaption></figure><figure><img src="data:image/png;base64,${c.prises[1]}"><figcaption>jauge pleine</figcaption></figure></div>`).join("")}`);
await pg.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
await nav.close();
srv.arreter();
if (erreurs.length) { console.log(erreurs.join("\n")); process.exit(1); }
console.log("✓ docs/cortege/tuiles/planche.png");
