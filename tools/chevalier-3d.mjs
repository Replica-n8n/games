/* LE CHEVALIER EN 3D EST UNE VRAIE APP : ce que les captures ne prouvent pas.

   1. hors ligne après une seule visite, la page 3D ET le secours 2D ;
   2. un téléphone qui a la version 2D (1.38.5) installée passe à la 3D sans rien
      perdre de ses choix, et sans mélanger les fichiers des deux versions ;
   3. une mise à jour ne recharge jamais la page pendant une partie ;
   4. le geste retour d'Android met en pause, un second reprend, hors partie il quitte ;
   5. sans carte graphique, ou si un fichier 3D manque, le jeu 2D s'ouvre ;
   6. le téléphone reprend la carte graphique (changement d'app) : pause, puis l'image revient ;
   7. la règle de sécurité ne bloque rien, et rien ne part vers un autre serveur.

   node tools/chevalier-3d.mjs */
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { chromium } from "playwright"; import { servir } from "./serveur.mjs";

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), ANCIENNE = "3721273"; /* dernier commit de la version 2D seule */
const rates = [], dit = (m, ok, plus = "") => { console.log(ok ? "ok  " : "RATÉ", m, plus); if (!ok) rates.push(m); };
const ARGS = ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"], ecran = { viewport: { width: 412, height: 785 }, deviceScaleFactor: 2 };
const nav = await chromium.launch({ args: ARGS });
const pret = (p) => p.waitForFunction(() => window.pret, null, { timeout: 40000 });
const jouer = async (p) => { await p.click("#jouer"); await p.waitForFunction(() => jeu.ecrans().roue); await p.waitForTimeout(200); await p.mouse.click(200, 300); await p.waitForFunction(() => !jeu.ecrans().pause, null, { timeout: 8000 }); };
const service = (p, v) => p.waitForFunction(async (v) => { const c = navigator.serviceWorker.controller || (await navigator.serviceWorker.getRegistration() || {}).active; return !!c && (await caches.keys()).some((k) => k.endsWith(v)) && c.state === "activated"; }, v, { timeout: 30000 });

async function horsLigne() {
  const site = await servir(), ctx = await nav.newContext(ecran), p = await ctx.newPage(), dehors = [], plaintes = [];
  p.on("request", (r) => { if (!/^(data:|blob:)/.test(r.url()) && !r.url().startsWith(site.base)) dehors.push(r.url()); }); p.on("console", (m) => { if (m.type() === "error") plaintes.push(m.text()); }); p.on("pageerror", (e) => plaintes.push(e.message));
  await p.goto(site.jeu); await pret(p); const v = await p.evaluate(() => VERSION); await service(p, v);
  const manque = await p.evaluate(async (v) => { const c = await caches.open((await caches.keys()).find((k) => k.endsWith(v))); const l = (await c.keys()).map((r) => new URL(r.url).pathname.split("/serpentin/")[1]); return performance.getEntriesByType("resource").map((r) => new URL(r.name).pathname.split("/serpentin/")[1]).filter((f) => f && f !== "sw.js" && !l.includes(f)); }, v);
  dit("tout ce que la page charge est rangé pour le hors ligne", !manque.length, manque.join());
  dit("rien ne part vers un autre serveur, rien n'est bloqué", !dehors.length && !plaintes.length, [...dehors, ...plaintes].slice(0, 3).join(" | "));
  site.arreter(); await ctx.setOffline(true); await p.reload(); await pret(p); await jouer(p); await p.waitForTimeout(800);
  dit("hors ligne : la 3D s'ouvre et la partie avance", await p.evaluate(() => jeu.partie().temps > .3 && jeu.version === VERSION));
  await p.goto(site.jeu + "classique.html"); await p.waitForTimeout(500); dit("hors ligne : le secours 2D s'ouvre aussi", await p.evaluate(() => /2D/.test(document.title) && !!window.jeu)); await ctx.close();
}

async function miseAJour() {
  const vieux = fs.mkdtempSync(path.join(os.tmpdir(), "chevalier-2d-")); fs.writeFileSync(path.join(vieux, "a.tar"), execFileSync("git", ["archive", ANCIENNE, "serpentin"], { cwd: RACINE, maxBuffer: 1e8 })); execFileSync("tar", ["-xf", "a.tar"], { cwd: vieux });
  let site = await servir(0, vieux); const port = +new URL(site.base).port, ctx = await nav.newContext(ecran), p = await ctx.newPage(), err = []; p.on("pageerror", (e) => err.push(e.message));
  await p.goto(site.jeu); await service(p, "1.38.5"); await p.evaluate(() => { Souvenirs.reglerPerso("magicien"); Souvenirs.reglerMonde("volcan"); for (const t of [200, 210, 220]) Souvenirs.ajouter(t); }); await p.reload(); await p.waitForTimeout(300);
  await p.close(); site.arreter(); await new Promise((r) => setTimeout(r, 300)); site = await servir(port);
  const q = await ctx.newPage(); q.on("pageerror", (e) => err.push(e.message)); await q.goto(site.jeu); await pret(q); const v = await q.evaluate(() => VERSION); await service(q, v); await q.waitForTimeout(1200); await pret(q);
  dit("de la 2D installée à la 3D : héros, monde et parties gardés", await q.evaluate(() => jeu.perso() === "magicien" && jeu.mondeCourant() === "volcan" && jeu.souvenirs().parties === 3)); dit("l'ancien cache est parti, la page tourne sans erreur", await q.evaluate(async () => !(await caches.keys()).some((k) => k.includes("1.38"))) && !err.length, err.join(" | "));
  /* une nouvelle version prend la main pendant une partie */
  await jouer(q); await q.evaluate(() => { window.temoin = 1; jeu.partie().joueur.invincibleJusqua = 1e9; navigator.serviceWorker.dispatchEvent(new Event("controllerchange")); }); await q.waitForTimeout(900); dit("une mise à jour ne coupe pas la partie", await q.evaluate(() => window.temoin === 1 && jeu.partie().temps > .5));
  await q.click("#pause"); await Promise.all([q.waitForNavigation({ timeout: 8000 }), q.click("#changer")]); await pret(q); dit("elle s'installe au retour à l'accueil", await q.evaluate(() => !window.temoin && jeu.ecrans().depart)); await ctx.close(); site.arreter(); fs.rmSync(vieux, { recursive: true, force: true });
}

async function retour() {
  const site = await servir(), ctx = await nav.newContext(ecran), p = await ctx.newPage(); await p.goto(site.base + "serpentin/icone-192.png"); await p.goto(site.jeu); await pret(p); await jouer(p);
  const back = async () => { await p.evaluate(() => history.back()); await p.waitForTimeout(350); }, e = () => p.evaluate(() => jeu.ecrans());
  await back(); dit("retour en pleine partie : pause", (await e()).menu); await back(); dit("un second retour : la partie reprend", !(await e()).menu && !(await e()).pause);
  await p.mouse.click(200, 400); await p.click("#pause"); await p.click("#menu .aide-ouvrir"); await back(); dit("retour ferme l'aide, pas la pause", await p.evaluate(() => document.getElementById("aide").hidden && jeu.ecrans().menu));
  await p.mouse.click(20, 700); await p.click("#continuer"); await p.evaluate(() => { const P = jeu.partie(); P.xpProchain = 1; P.graines.push({ x: P.joueur.x, y: P.joueur.y, valeur: 6 }); __essai.choisir(); }); await p.click("#pause"); dit("pendant un choix de carte, la pause passe au-dessus", await p.evaluate(() => { const b = document.getElementById("son").getBoundingClientRect(); return document.elementFromPoint(b.x + 20, b.y + 20).id === "son" && jeu.ecrans().menu; }));
  await p.click("#continuer"); dit("et les cartes attendent toujours", (await e()).cartes === 3 && !(await e()).menu); await p.click(".carte"); await p.click("#pause"); await p.click("#changer"); await p.waitForTimeout(200); await back(); await p.waitForTimeout(500); dit("à l'accueil, un retour quitte le jeu d'un coup", !p.url().endsWith("/serpentin/"), p.url()); await ctx.close(); site.arreter();
}

async function secours() {
  const site = await servir(), sans = await nav.newContext(ecran), p = await sans.newPage(); await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await p.goto(site.jeu); await p.waitForURL(/classique/, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(400); dit("sans carte graphique : le jeu 2D s'ouvre", await p.evaluate(() => /classique/.test(location.href) && !!window.jeu)); await sans.close();
  const casse = await nav.newContext({ ...ecran, serviceWorkers: "block" }), q = await casse.newPage(); await q.route("**/modeles.js", (r) => r.abort()); await q.goto(site.jeu); await q.waitForURL(/classique/, { timeout: 15000 }).catch(() => {}); dit("un fichier 3D manque : le jeu 2D s'ouvre", /classique/.test(q.url())); await casse.close();
  const c = await nav.newContext(ecran), r = await c.newPage(); await r.goto(site.jeu); await pret(r); await jouer(r); const vu = async () => { const b = await r.screenshot(); return b.length; }, avant = await vu(), ext = await r.evaluate(() => { const x = __essai.rendu.getContext().getExtension("WEBGL_lose_context"); window.__x = x; x.loseContext(); return !!x; }); await r.waitForTimeout(400);
  dit("la carte graphique est reprise : pause", ext && await r.evaluate(() => jeu.ecrans().menu)); await r.evaluate(() => __x.restoreContext()); await r.waitForTimeout(2500); await r.click("#continuer"); await r.waitForTimeout(700); const apres = await vu(); dit("elle revient : l'image aussi", apres > avant * .6 && await r.evaluate(() => !jeu.ecrans().pause && !__essai.erreur), `${avant} puis ${apres} octets`); await r.screenshot({ path: path.join(RACINE, "tools/captures/3d-retour.png") }); await c.close(); site.arreter();
}
fs.mkdirSync(path.join(RACINE, "tools/captures"), { recursive: true });
for (const f of [horsLigne, miseAJour, retour, secours]) await f().catch((e) => dit(f.name, false, String(e).slice(0, 400)));
console.log(rates.length ? rates.length + " raté(s)" : "tout est bon"); await nav.close(); process.exit(rates.length ? 1 : 0);
