import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Carreau au doigt et hors ligne. Ce que le banc prouve :
   1. SHELL existe, et le cache installé est celui du dépôt à l'octet près ;
   2. au doigt : la pièce se pose où elle est montrée, entière au-dessus du doigt ;
      relâchée sans quitter la réserve, elle ne joue rien ;
   3. la consigne ne couvre ni le plateau ni la réserve, aucun bouton ne déborde ;
   4. un niveau gagné et une partie perdue ne reviennent pas à l'accueil ;
   5. recommencer demande deux touchers, le geste retour ouvre puis ferme la pause ;
   6. réseau coupé, la partie reprend ; une mise à jour n'entre qu'à l'accueil.
     node tools/carreau-pwa.mjs             contre le dépôt, captures dans tools/captures/carreau/
     node tools/carreau-pwa.mjs --enligne   contre la production */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const JEU = path.join(ICI, "..", "carreau"), VUES = path.join(ICI, "captures", "carreau");
const ENLIGNE = process.argv.includes("--enligne");
fs.mkdirSync(VUES, { recursive: true });
const echecs = [], verifie = (nom, ok, d) => { if (!ok) echecs.push(nom + (d !== undefined ? " : " + JSON.stringify(d) : "")); };
const swTexte = fs.readFileSync(path.join(JEU, "sw.js"), "utf8");
const VERSION = swTexte.match(/var VERSION = "([^"]+)"/)[1];
const SHELL = [...swTexte.match(/var SHELL = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const srv = ENLIGNE ? null : await servir();
const BASE = ENLIGNE ? "https://replica-n8n.github.io/games/carreau/" : srv.base + "carreau/";
const nav = await chromium.launch(), erreurs = [];

async function telephone(largeur, hauteur) {
  const ctx = await nav.newContext({ ...devices["Pixel 7"], viewport: { width: largeur, height: hauteur }, screen: { width: largeur, height: hauteur } });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => erreurs.push(e.message));
  p.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text()); });
  await p.goto(BASE);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  const cdp = await ctx.newCDPSession(p);
  const doigt = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const lire = () => p.evaluate(() => JSON.parse(localStorage.getItem("carreau.v1")));
  // Pose une sauvegarde puis recharge : la page range la sienne en partant, on écrit donc après
  const poser = async (P) => {
    await p.goto(BASE + "manifest.json");
    await p.evaluate((v) => localStorage.setItem("carreau.v1", JSON.stringify(v)), P);
    await p.goto(BASE);
  };
  const plan = () => p.evaluate(() => { const r = document.getElementById("cv").getBoundingClientRect(), C = (r.width - 12) / 8; return { x: r.left, y: r.top, C, L: r.width, TY: r.top + C * 8 + 18, bas: r.bottom }; });
  return { ctx, p, doigt, lire, poser, plan };
}
const vide = () => Array(64).fill(0);
const etat = (o) => { const S = { mode: "classic", cells: vide(), gems: vide(), goals: null, kinds: 0, hand: [{ s: 12, c: 1, g: {} }, { s: 7, c: 3, g: {} }, { s: 0, c: 2, g: {} }], score: 40, combo: 0, dry: 0, hands: 3, recent: [], undo: 3, hint: 3, bomb: 1, zap: 1, seed: 5, ...o }; S.start = { cells: S.cells.slice(), hand: S.hand, sol: [{ i: 0, x: 0, y: 0 }, { i: 1, x: 0, y: 3 }, { i: 2, x: 7, y: 7 }] }; return S; };
const sauve = (S, P = {}) => ({ best: 900, level: 1, games: S ? { [S.mode]: { S, hist: [] } } : {}, hands: 9, set: {}, ...P });

async function parcours(nom, l, h) {
  const { ctx, p, doigt, lire, poser, plan } = await telephone(l, h);
  const vue = (n) => p.screenshot({ path: path.join(VUES, `${nom}-${n}.png`) });
  const deborde = (ou) => p.evaluate(() => [...document.querySelectorAll("button")].filter((b) => b.offsetParent && (b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().bottom > innerHeight + 1 || b.getBoundingClientRect().height < 44)).map((b) => b.id || b.textContent)).then((r) => verifie(`${nom}, ${ou} : boutons entiers, 44 px, dans l'écran`, !r.length, r));
  await p.waitForFunction(() => document.getElementById("version").textContent, null, { timeout: 5000 }).catch(() => {});
  verifie("version affichée", (await p.textContent("#version")) === "Version " + VERSION.replace("carreau-", ""));
  verifie("Installer sur l'accueil", await p.isVisible("#installer"));
  await deborde("accueil"); await vue("1-accueil");

  // 2. au doigt
  await poser(sauve(etat())); await p.tap("#goClassic"); await p.waitForTimeout(350);
  const g = await plan(), X = g.x + g.L / 6, Y = g.TY + g.C * 1.35;
  await doigt("touchStart", X, Y); await doigt("touchMove", X + 12, Y - 2); await doigt("touchEnd");
  await p.waitForTimeout(80);
  verifie(`${nom} : relâchée dans la réserve, rien n'est joué`, (await lire()).games.classic.S.score === 40);
  // viser colonne 2, ligne 4 (3 x 3) : on inverse la formule du jeu
  const cx = g.x + 6 + 2 * g.C + 1.5 * g.C, fx = X + (cx - X) / 1.1, fy = Y + (g.y + 6 + 4 * g.C + 3.6 * g.C - Y) / 1.25;
  await doigt("touchStart", X, Y); await doigt("touchMove", (X + fx) / 2, (Y + fy) / 2); await doigt("touchMove", fx, fy);
  await p.waitForTimeout(60); await vue("2-pose");
  await doigt("touchEnd"); await p.waitForTimeout(80);
  let S = (await lire()).games.classic.S;
  const pris = S.cells.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
  verifie(`${nom} : le 3 x 3 tombe où il est montré`, pris.join() === "34,35,36,42,43,44,50,51,52", pris);
  await p.tap("#bUndo"); verifie("annuler rend la pièce", (await lire()).games.classic.S.cells.every((c) => !c));

  // 3. la consigne
  await p.touchscreen.tap(X, Y); await p.waitForTimeout(80);
  const m = await p.evaluate(() => { const r = document.querySelector("#msg b").getBoundingClientRect(); return { bas: r.bottom, haut: r.height, g: r.left, d: r.right }; });
  verifie(`${nom} : consigne au-dessus du plateau, sur une ligne`, m.bas <= g.y + 1 && m.haut < 32 && m.g >= 0 && m.d <= l, { m, plateau: g.y });
  await deborde("classique"); await vue("3-consigne");

  // 5. retour et recommencer
  await p.evaluate(() => history.back()); await p.waitForTimeout(150);
  verifie("retour : la pause s'ouvre", await p.isVisible("#settings")); await deborde("réglages"); await vue("4-reglages");
  await p.tap("#bRestart"); verifie("un toucher ne suffit pas pour effacer", (await lire()).games.classic.S.score === 40 && await p.isVisible("#settings"));
  await p.evaluate(() => history.back()); await p.waitForTimeout(150);
  verifie("second retour : la pause se ferme, partie intacte", !(await p.isVisible("#settings")) && !(await p.isVisible("#home")));
  await p.tap("#bSet"); await p.tap("#bRestart"); await p.tap("#bRestart");
  verifie("deux touchers recommencent", (await lire()).games.classic.S.score === 0);

  // 4. un niveau gagné ne revient pas : une ligne à finir, une gemme à prendre
  const cells = vide(), gems = vide(); for (let x = 1; x < 8; x++) cells[56 + x] = 4; gems[57] = 1;
  const un = { s: 0, c: 2, g: {} };
  await poser(sauve(etat({ mode: "adv", lvl: 1, cells, gems, goals: [1, 0, 0], kinds: 1, hand: [un, { ...un }, { ...un }] })));
  await p.tap("#goAdv"); await p.waitForTimeout(300); await deborde("aventure"); await vue("5-aventure");
  await p.touchscreen.tap(X, Y); await p.touchscreen.tap(g.x + 6 + g.C / 2, (await plan()).y + 6 + 7.5 * g.C); await p.touchscreen.tap(g.x + 6 + g.C / 2, (await plan()).y + 6 + 7.5 * g.C);
  await p.waitForSelector("#lost:not([hidden])", { timeout: 3000 }).catch(() => {});
  verifie("le niveau est gagné", /réussi/.test(await p.textContent("#lTitle"))); await vue("6-gagne");
  await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await p.reload();
  verifie("niveau gagné : l'accueil propose le suivant", (await p.textContent("#hAdv")) === "Niveau 2", await p.textContent("#hAdv"));

  // 4 bis. une partie perdue puis quittée ne revient pas
  const damier = vide().map((_, i) => ((i % 8) + (i >> 3)) % 2 ? 3 : 0);
  await poser(sauve(etat({ cells: damier, score: 1200, hand: [{ s: 12, c: 1, g: {} }, { s: 7, c: 3, g: {} }, null] })));
  await p.tap("#goClassic"); await p.waitForSelector("#lost:not([hidden])"); await p.waitForTimeout(100); await vue("7-perdu"); await deborde("fin");
  verifie("nouveau record annoncé", /record/.test(await p.textContent("#lTitle")));
  await p.evaluate(() => history.back()); await p.waitForTimeout(150); await p.reload();
  verifie("partie perdue : elle ne se propose plus, le record reste", (await p.textContent("#hClassic")).replace(/\s/g, " ") === "Record 1 200", await p.textContent("#hClassic"));
  await ctx.close();
}

async function installation() {
  for (const f of SHELL) if (f !== "./") verifie(`SHELL : ${f} existe`, fs.existsSync(path.join(JEU, f)));
  const { ctx, p, lire } = await telephone(360, 732);
  const cache = await p.evaluate(async ({ v, shell }) => { const n = (await caches.keys()).find((k) => k.startsWith("carreau:") && k.endsWith(v)); if (!n) return {}; const c = await caches.open(n), o = {}; for (const f of shell) { const r = await c.match(f); o[f] = r && Array.from(new Uint8Array(await r.arrayBuffer())); } return o; }, { v: VERSION, shell: SHELL });
  for (const f of SHELL) if (f !== "./") verifie(`cache = dépôt : ${f}`, cache[f] && Buffer.from(cache[f]).toString("latin1").replace(/\r/g, "") === fs.readFileSync(path.join(JEU, f)).toString("latin1").replace(/\r/g, ""));
  await p.tap("#goClassic"); const avant = (await lire()).games.classic.S.seed;
  await ctx.setOffline(true); await p.reload(); await p.tap("#goClassic");
  verifie("hors ligne, la partie reprend", (await lire()).games.classic.S.seed === avant && !(await p.isVisible("#home")));
  verifie("hors ligne, la police est là", await p.evaluate(async () => { await document.fonts.load("20px Bowlby"); return document.fonts.check("20px Bowlby"); }));
  await ctx.setOffline(false);
  if (!ENLIGNE) {
    const SW = path.join(JEU, "sw.js"), remettre = () => fs.writeFileSync(SW, swTexte); process.on("exit", remettre);
    await p.evaluate(() => { window.__meme = true; });
    fs.writeFileSync(SW, swTexte.replace(`"${VERSION}"`, `"${VERSION}9"`));
    await p.evaluate(() => new Promise((ok) => { navigator.serviceWorker.addEventListener("controllerchange", ok); setTimeout(ok, 8000); navigator.serviceWorker.getRegistration().then((r) => r.update()); }));
    await p.waitForTimeout(300);
    verifie("mise à jour : la partie n'est pas rechargée", await p.evaluate(() => window.__meme === true));
    await p.tap("#bHome"); await p.waitForTimeout(700);
    verifie("mise à jour : prise à l'accueil", await p.evaluate(() => !window.__meme));
    remettre();
  }
  await ctx.close();
}
await Promise.all([parcours("pixel", 360, 732), parcours("petit", 360, 560)]);
await installation();
verifie("aucune erreur de page", !erreurs.length, erreurs);
await nav.close(); srv?.arreter();
if (echecs.length) { console.log("✗ " + echecs.join("\n✗ ")); process.exit(1); }
console.log(`✓ Carreau ${VERSION} ${ENLIGNE ? "en production" : "dans le dépôt"} : doigt, retour, fins de partie, hors ligne, mise à jour`);
