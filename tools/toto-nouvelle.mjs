import { chromium, devices } from "playwright";
import { servir } from "./serveur.mjs";

/* toto : trois parties, chacune sa sauvegarde et son palmarès. « Plonger » démarre au
   premier lancement ; ensuite « Parties » ouvre les emplacements. Une partie neuve ne
   touche pas aux autres, effacer se confirme, une mort n'efface rien.
   Captures toto-parties-*.png. */
const srv = await servir();
const nav = await chromium.launch();
const p = await (await nav.newContext({ ...devices["Pixel 9 landscape"] })).newPage();
const erreurs = []; p.on("pageerror", (e) => erreurs.push(e.message));
let echecs = 0; const verifie = (ok, m) => { console.log((ok ? "ok    " : "ÉCHEC ") + m); if (!ok) echecs++; };
await p.addInitScript(() => localStorage.setItem("toto-aide", "1"));
await p.goto(srv.base + "toto/");
verifie((await p.textContent("#bNew")) === "Plonger", "premier lancement : « Plonger » démarre directement");
await p.click("#bNew"); await p.waitForTimeout(300);
// une partie avancée, des exploits d'or
await p.evaluate(() => { const E = window.__essais, P = E.P; P.lvl = 12; P.bosses = { b0: 1 }; for (const x of E.EXPLOITS) E.palm.stats[x.id] = x.s[2]; E.palm.alphas.b0 = true; E.exploit("manges", 1); localStorage.setItem("toto-save", JSON.stringify({ lvl: 12, xp: 0, nut: { p: 0, f: 0, m: 0, mu: 0 }, evo: {}, bosses: { b0: 1 }, gates: {}, grotto: 0 })); });
// mourir n'efface pas le palmarès
await p.evaluate(() => { const P = window.__essais.P; P.hunger = 0; P.hp = .01; }); await p.waitForTimeout(500);
let tro = await p.evaluate(() => window.__essais.trophees().length);
verifie(tro >= 7, `une mort laisse les trophées (${tro})`);
await p.click("#bResp"); await p.waitForTimeout(200);
await p.reload(); await p.waitForTimeout(300);
const tx = (sel) => p.textContent(sel).then((t) => t.replace(/\s+/g, " ").trim());
verifie((await tx("#bNew")) === "Parties" && /partie 1/.test(await tx("#bCont")), "avec une partie : « Parties » et « Continuer (partie 1) »");
await p.click("#bNew"); await p.waitForTimeout(200);
let liste = await tx("#partiesL");
verifie(/Adulte, niveau 12/.test(liste) && /1 alpha sur/.test(liste), "partie 1 résumée : " + liste.slice(0, 80));
verifie((liste.match(/Libre/g) || []).length === 2, "parties 2 et 3 libres");
await p.screenshot({ path: new URL("captures/toto-parties-choix.png", import.meta.url).pathname.slice(1) });
// l'invité prend la partie 2
await p.click('[data-neuve="2"]'); await p.waitForTimeout(400);
let r = await p.evaluate(() => { const E = window.__essais; return { st: E.state, lvl: E.P.lvl, tro: E.trophees().length, partie: localStorage.getItem("toto-partie") }; });
verifie(r.st === "play" && r.lvl === 1 && r.tro === 0 && r.partie === "2", "partie 2 : une requin neuve, palmarès vierge");
await p.evaluate(() => { const E = window.__essais; E.P.lvl = 3; E.exploit("manges", 1); }); await p.evaluate(() => window.__essais.P.lvl = 3);
await p.evaluate(() => { document.getElementById("bQuit").click(); }); await p.waitForTimeout(200);
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("toto-save-2") || "null"); if (s) { s.lvl = 3; localStorage.setItem("toto-save-2", JSON.stringify(s)); } });
const p1 = await p.evaluate(() => ({ save: JSON.parse(localStorage.getItem("toto-save")).lvl, manges: JSON.parse(localStorage.getItem("toto-palmares")).stats.manges }));
verifie(p1.save === 12 && p1.manges > 0, "la partie 1 n'a pas bougé (niveau 12, son palmarès intact)");
await p.reload(); await p.waitForTimeout(300);
verifie(/partie 2/.test(await tx("#bCont")), "« Continuer » reprend la dernière partie jouée (la 2)");
// effacer la partie 2, en hésitant d'abord
await p.click("#bNew"); await p.waitForTimeout(200);
await p.click('[data-effacer="2"]'); await p.waitForTimeout(200);
verifie((await tx("#partiesT")) === "Effacer une partie" && /Les autres parties ne bougent pas/.test(await tx("#partiesL")), "effacer demande confirmation");
await p.screenshot({ path: new URL("captures/toto-parties-effacer.png", import.meta.url).pathname.slice(1) });
await p.click('[data-garder="1"]'); await p.waitForTimeout(200);
verifie(await p.evaluate(() => !!localStorage.getItem("toto-save-2")), "« Garder » ne touche à rien");
await p.click('[data-effacer="2"]'); await p.waitForTimeout(200); await p.click('[data-oui="2"]'); await p.waitForTimeout(200);
liste = await tx("#partiesL");
verifie(await p.evaluate(() => !localStorage.getItem("toto-save-2") && !localStorage.getItem("toto-palmares-2") && !!localStorage.getItem("toto-save")), "partie 2 effacée, partie 1 toujours là");
verifie((liste.match(/Libre/g) || []).length === 2, "la liste se met à jour");
// reprendre la partie 1
await p.click('[data-jouer="1"]'); await p.waitForTimeout(400);
r = await p.evaluate(() => { const E = window.__essais; return { st: E.state, lvl: E.P.lvl, tro: E.trophees().length }; });
verifie(r.st === "play" && r.lvl === 12 && r.tro >= 7, "la partie 1 reprend : niveau 12, ses trophées");
verifie(!erreurs.length, "console sans erreur " + erreurs.join(" | "));
await nav.close(); srv.arreter();
console.log(""); console.log(echecs ? echecs + " échec(s)" : "Tout est vert."); process.exit(echecs ? 1 : 0);
