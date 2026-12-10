import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège, l'app installable. Ce que le banc prouve :
   1. SHELL (sw.js) contient TOUT ce que le jeu charge (chaque module ES), et rien
      qui n'existe pas ; le manifeste a ce qu'il faut pour être installable ;
   2. après la première visite, le cache contient chaque fichier À L'OCTET PRÈS
      comme dans le dépôt ;
   3. réseau coupé, le menu se recharge et une partie se lance et avance ;
   4. « Installer le jeu » est sur le menu, la version affichée est celle de sw.js ;
   5. une nouvelle version s'installe seule, ne recharge JAMAIS la page en pleine
      partie, et le menu propose « Recharger ».
     node tools/cortege-pwa.mjs             contre le dépôt
     node tools/cortege-pwa.mjs --enligne   contre la production */

const ICI = path.dirname(fileURLToPath(import.meta.url));
const JEU = path.join(ICI, "..", "cortege");
const ENLIGNE = process.argv.includes("--enligne");
const echecs = [];
const verifie = (nom, ok, detail) => { if (!ok) echecs.push(nom + (detail !== undefined ? " : " + detail : "")); };

const swTexte = fs.readFileSync(path.join(JEU, "sw.js"), "utf8");
const VERSION = swTexte.match(/var VERSION = "([^"]+)"/)[1];
const SHELL = [...swTexte.match(/var SHELL = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);

// 1. SHELL contre le disque, et le manifeste.
for (const f of SHELL) if (f !== "./") verifie(`SHELL : ${f} existe`, fs.existsSync(path.join(JEU, f)));
const tous = (d) => fs.readdirSync(path.join(JEU, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tous(d + "/" + e.name) : e.name.endsWith(".js") ? ["./" + d + "/" + e.name] : []));
for (const m of tous("src")) verifie(`SHELL contient ${m}`, SHELL.includes(m));
const man = JSON.parse(fs.readFileSync(path.join(JEU, "manifest.json"), "utf8"));
verifie("manifeste : nom, nom court, standalone, portrait, couleurs", man.name && man.short_name && man.display === "standalone" && man.orientation === "portrait" && man.theme_color && man.background_color);
verifie("manifeste : icônes 192, 512 et masquable", ["192x192", "512x512"].every((s) => man.icons.some((i) => i.sizes === s)) && man.icons.some((i) => i.purpose === "maskable"));
for (const i of man.icons) verifie(`icône ${i.src} dans SHELL`, SHELL.includes(i.src));

const srv = ENLIGNE ? null : await servir();
const BASE = ENLIGNE ? "https://replica-n8n.github.io/games/cortege/" : srv.base + "cortege/";
const nav = await chromium.launch();
const ctx = await nav.newContext({ ...devices["Pixel 7"] });
const p = await ctx.newPage();
const erreurs = [];
p.on("pageerror", (e) => erreurs.push(e.message));
p.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text()); });

const charges = new Set();
p.on("request", (r) => { const u = new URL(r.url()); if (u.href.startsWith(BASE)) charges.add("./" + u.pathname.slice(new URL(BASE).pathname.length)); });
await p.goto(BASE + "?nc=" + Date.now());
await p.waitForSelector("#menu.show");
await p.evaluate(() => navigator.serviceWorker.ready);
await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
if (!(await p.evaluate(() => !!navigator.serviceWorker.controller))) { await p.reload(); await p.waitForSelector("#menu.show"); }
for (const f of charges) {
  const propre = f.split("?")[0];
  if (propre === "./sw.js") continue;
  verifie(`SHELL contient ${propre}, que le jeu charge`, SHELL.includes(propre) || propre === "./");
}

// 2. Le cache contre le dépôt, à l'octet près. Lu depuis un onglet à part, fermé
// ensuite : un cache ouvert dans une page bloque sa suppression (voir conviction-pwa).
const lecteur = await ctx.newPage();
await lecteur.goto(BASE + "manifest.json");
const contenus = await lecteur.evaluate(async ({ version, shell }) => {
  const noms = await caches.keys();
  const nom = noms.find((k) => k.startsWith("cortege:") && k.endsWith(version));
  if (!nom) return { nom: null, noms };
  const c = await caches.open(nom), out = {};
  for (const f of shell) { const r = await c.match(f); out[f] = r ? Array.from(new Uint8Array(await r.arrayBuffer())) : null; }
  return { nom, out };
}, { version: VERSION, shell: SHELL });
await lecteur.close();
verifie(`un cache « cortege:…${VERSION} » existe`, !!contenus.nom, JSON.stringify(contenus.noms));
if (contenus.nom) for (const f of SHELL) {
  if (f === "./") continue;
  const cache = contenus.out[f];
  if (ENLIGNE) { verifie(`${f} est dans le cache`, !!cache); continue; }
  const disque = fs.readFileSync(path.join(JEU, f));
  verifie(`cache = dépôt pour ${f}`, cache && Buffer.from(cache).equals(disque), cache ? `${cache.length} octets contre ${disque.length}` : "absent du cache");
}

// 4. Installer et version
verifie("« Installer le jeu » est sur le menu", await p.isVisible("#installer"));
await p.waitForFunction(() => document.getElementById("version").textContent.length > 0, null, { timeout: 5000 }).catch(() => {});
const affichee = await p.textContent("#version");
verifie("le menu affiche la version de sw.js", affichee === "Version " + VERSION.replace("cortege-", ""), affichee);

// 3. Réseau coupé : le menu revient, une partie se lance et avance.
await ctx.setOffline(true);
await p.reload();
await p.waitForSelector("#menu.show", { timeout: 10000 }).catch(() => {});
verifie("hors ligne, le menu s'affiche", await p.isVisible("#menu.show"));
verifie("hors ligne, la police du jeu est là", await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px "Pixelify Sans"'); }));
await p.tap("#bPlay");
await p.waitForTimeout(1500);
const joue = await p.evaluate(() => (window.__cortege && window.__cortege.S ? { ticks: window.__cortege.S.ticks, mode: window.__cortege.mode } : null));
verifie("hors ligne, une partie se lance et avance", joue && joue.ticks > 30, JSON.stringify(joue));
await ctx.setOffline(false);

// 5. Mise à jour en pleine partie : le serveur publie une version suivante.
if (!ENLIGNE) {
  const SUIVANTE = VERSION + "-essai";
  // Publiée sur le disque (le service worker ne passe pas par les routes de Playwright),
  // remise en place quoi qu'il arrive.
  const SW = path.join(JEU, "sw.js");
  const remettre = () => fs.writeFileSync(SW, swTexte);
  process.on("exit", remettre);
  fs.writeFileSync(SW, swTexte.replace(`"${VERSION}"`, `"${SUIVANTE}"`));
  // Une partie neuve, logique figée : sans joueur, le cortège percuterait un mur pendant l'attente.
  await p.evaluate(() => { const c = /** @type {any} */ (window).__cortege; c.newGame(false); c.freeze(true); /** @type {any} */ (window).__memePage = true; });
  await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
  await p.waitForFunction(() => !document.getElementById("maj").hidden, null, { timeout: 15000 }).catch(() => {});
  const apres = await p.evaluate(() => ({ meme: /** @type {any} */ (window).__memePage === true, mode: /** @type {any} */ (window).__cortege.mode, bandeau: !document.getElementById("maj").hidden }));
  verifie("la nouvelle version n'a pas rechargé la page en pleine partie", apres.meme && apres.mode === "play", JSON.stringify(apres));
  verifie("le bandeau « Nouvelle version disponible » attend sur le menu", apres.bandeau);
  // L'ancien cache part pendant l'activation, juste après le changement de service.
  // (waitForFunction n'attend pas une promesse : on boucle ici.)
  let noms = [];
  for (let i = 0; i < 25; i++) {
    noms = await p.evaluate(() => caches.keys());
    if (!noms.some((n) => n.endsWith(VERSION))) break;
    await p.waitForTimeout(200);
  }
  verifie("l'ancien cache est effacé, le nouveau est là", noms.some((n) => n.endsWith(SUIVANTE)) && !noms.some((n) => n.endsWith(VERSION)), JSON.stringify(noms));
  await p.click("#pz");
  await p.click("#bQuit");
  verifie("le menu montre le bandeau, avec Recharger", await p.isVisible("#maj") && await p.isVisible("#recharger"));
  remettre();
}

verifie("aucune erreur de page", erreurs.length === 0, erreurs.join(" | "));
await nav.close();
if (srv) srv.arreter();
if (echecs.length) { console.log("✗ " + echecs.join("\n✗ ")); process.exit(1); }
console.log(`✓ PWA vérifiée ${ENLIGNE ? "en production" : "contre le dépôt"} : ${SHELL.length} fichiers, ${VERSION}, hors ligne, mise à jour entre deux parties`);
