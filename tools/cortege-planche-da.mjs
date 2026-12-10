import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : planche des trois directions visuelles (A enluminée, B borne 16 bits,
   C pâte à modeler). Photographie la page entière et chaque téléphone.
     node tools/cortege-planche-da.mjs [dossier]   (da par défaut, da2 = la deuxième planche) */

const ICI = path.dirname(fileURLToPath(import.meta.url));
const DOSSIER = process.argv[2] || "da";
const OUT = path.join(ICI, "..", "docs", "cortege", DOSSIER);

const srv = await servir();
const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 1400, height: 1100 }, deviceScaleFactor: 2 });
const erreurs = [];
p.on("pageerror", (e) => erreurs.push(e.message));
p.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text()); });
p.on("requestfailed", (r) => erreurs.push("échec " + r.url()));
srv.servis.length = 0;

await p.goto(srv.base + "docs/cortege/" + DOSSIER + "/planche.html");
await p.waitForSelector("body[data-pret='1']");
await p.waitForTimeout(200);

// Toutes les polices doivent être là, sinon la planche ment sur la typo.
const polices = await p.evaluate(() => [...document.fonts].map((f) => f.family.replace(/"/g, "") + " " + f.weight + " " + f.status));
const manquees = polices.filter((f) => !f.endsWith("loaded") && /Pixelify|Grenze|Alegreya|Baloo|Nunito|Outfit|Unbounded|Bricolage|Atkinson/.test(f));
const absents = srv.servis.filter((s) => s.code !== 200).map((s) => s.rel);

// Plus petite taille de texte affichée.
const petits = await p.evaluate(() => [...document.querySelectorAll("body *")]
  .filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
  .map((e) => ({ t: e.textContent.trim().slice(0, 30), px: parseFloat(getComputedStyle(e).fontSize) }))
  .filter((x) => x.px < 14));

// Débordements dans les pastilles et le bandeau du haut.
const debords = await p.evaluate(() => [...document.querySelectorAll(".chip, .hud, .fronton, .stats div, .pill")]
  .filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className + " : " + e.textContent.trim().slice(0, 30)));

await p.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
for (const l of ["A", "B", "C"]) await p.locator("#tel" + l).screenshot({ path: path.join(OUT, l + ".png") });

await nav.close();
srv.arreter();

console.log("polices :", polices.join(" | "));
const pbs = [...erreurs, ...absents.map((a) => "404 " + a), ...manquees.map((m) => "police " + m), ...petits.map((x) => `texte de ${x.px} px : ${x.t}`), ...debords.map((d) => "déborde " + d)];
if (pbs.length) { console.error("PROBLÈMES :\n- " + pbs.join("\n- ")); process.exit(1); }
console.log("planche.png, A.png, B.png, C.png écrits dans docs/cortege/" + DOSSIER + "/");
