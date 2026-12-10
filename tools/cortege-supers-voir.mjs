import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/* Cortège : maquette des super pouvoirs, chaque pouvoir saisi à son moment fort.
   Il faut le serveur de l'aperçu (port 5180, tools/cortege-serveur.mjs).
     node tools/cortege-supers-voir.mjs   → docs/cortege/supers/planche.png (+ une image par pouvoir) */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "supers");
const URL = "http://localhost:5180/docs/cortege/supers/maquette.html";
const NOMS = { knight: ["Rempart", "Charge", "Forteresse"], archer: ["Volée", "Pluie de flèches", "Tempête"], mage: ["Boule de feu", "Embrasement", "Météores"], cleric: ["Soin", "Résurrection", "Sanctuaire"] };
const MOMENT = { knight: [500, 700, 220], archer: [180, 260, 1300], mage: [520, 320, 650], cleric: [200, 550, 600] };
const nav = await chromium.launch();
const erreurs = [];
async function saisir(cls, palier) {
  const p = await nav.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 2 });
  p.on("pageerror", (e) => erreurs.push(`${cls}${palier} : ${e.message}`));
  await p.goto(URL);
  await p.evaluate(async ({ cls, palier }) => {
    await document.fonts.ready;
    const M = window.__maquette, dors = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 8; i++) M.naitre(["slime", "bat", "orc", "wisp"][i % 4]);
    await dors(1500);
    M.palier = palier;
    if (cls === "cleric") { M.heros.forEach((h) => (h.hp = 35)); if (palier === 3) document.getElementById("tomber").click(); }
    M.remplir();
    await dors(400);
  }, { cls, palier });
  const avant = palier === 2 && cls === "knight" ? await p.locator("#tel").screenshot() : null;
  await p.click(`.chip[data-k=${cls}]`);
  await p.waitForTimeout(MOMENT[cls][palier - 1]);
  const img = await p.locator("#tel").screenshot();
  fs.writeFileSync(path.join(OUT, `${cls}-${palier}.png`), img);
  await p.close();
  return { img, avant };
}
const cases = [];
let pret = null;
for (const cls of Object.keys(NOMS)) for (const palier of [1, 2, 3]) {
  const { img, avant } = await saisir(cls, palier);
  if (avant) pret = avant;
  cases.push({ titre: `${NOMS[cls][palier - 1]}`, sous: `${{ knight: "Chevalier", archer: "Archère", mage: "Mage", cleric: "Clerc" }[cls]}, palier ${palier}`, src: "data:image/png;base64," + img.toString("base64") });
}
const pg = await nav.newPage({ viewport: { width: 1200, height: 800 } });
await pg.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:22px;background:#f4f1ea;font:15px system-ui;color:#1d1b18}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 16px;color:#4a463f}.g{display:grid;grid-template-columns:120px repeat(3,300px);gap:14px 18px;align-items:start}
figure{margin:0}img{width:100%;display:block}figcaption{margin-top:4px}figcaption b{display:block}.g>b{font-size:17px;padding-top:20px}</style>
<h1>Cortège : super pouvoirs (maquette)</h1><p>Une ligne par classe, une colonne par palier (le meilleur palier de la classe dans la file).</p>
<div class="g"><b>Avant</b><figure><img src="data:image/png;base64,${pret.toString("base64")}"><figcaption><b>Jauge pleine</b>les 4 tuiles brillent : on en touche une</figcaption></figure><span></span><span></span>
${[0, 3, 6, 9].map((i) => `<b>${cases[i].sous.split(",")[0]}</b>` + cases.slice(i, i + 3).map((c) => `<figure><img src="${c.src}"><figcaption><b>${c.titre}</b>${c.sous.split(", ")[1]}</figcaption></figure>`).join("")).join("")}</div>`);
await pg.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
await nav.close();
if (erreurs.length) { console.log(erreurs.join("\n")); process.exit(1); }
console.log("planche faite : 12 pouvoirs, aucune erreur de page");
