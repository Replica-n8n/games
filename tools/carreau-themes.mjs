import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* Les cinq décors de Carreau, sur deux écrans : choisis à l'accueil, retenus après
   rechargement, boutons entiers, textes lisibles, police chargée, une image dessinée assez
   vite (processeur ralenti 4 fois), et une partie d'avant 1.1.0 (sans `pid`) qui s'ouvre.
     node tools/carreau-themes.mjs   -> tools/captures/carreau-decors/ */
const VUES = path.join(path.dirname(fileURLToPath(import.meta.url)), "captures", "carreau-decors"); fs.mkdirSync(VUES, { recursive: true });
const echecs = [], verifie = (n, ok, d) => { if (!ok) echecs.push(n + (d !== undefined ? " : " + JSON.stringify(d) : "")); };
const srv = await servir(), URL_ = srv.base + "carreau/", nav = await chromium.launch(), mesures = [];
const POLICES = { faience: "Bowlby", nuit: "Bowlby", lagon: "Bowlby", bestioles: "Lilita", azulejos: "Yeseva" };
// pièces entières, deux lignes presque pleines (lignes 5 et 6), une gemme
const plan = ["........", "......cc", "aa....cc", "aa..e..b", "ddd.e..b", "fffff.gb", "hh.iiigg", "hh.i.kkg"].join(""), col = { a: 1, b: 2, c: 5, d: 6, e: 2, f: 1, g: 4, h: 5, i: 3, k: 6 };
const cells = [...plan].map((k) => col[k] || 0), pid = [...plan].map((k) => (k === "." ? 0 : k.charCodeAt(0) + 900)), z = () => Array(64).fill(0);
const hand = [{ s: 4, c: 4, g: {} }, { s: 9, c: 1, g: {} }, { s: 18, c: 3, g: {} }];
const partie = (o) => { const S = { mode: "classic", cells, gems: z(), goals: null, kinds: 0, hand, score: 1480, combo: 2, dry: 0, hands: 9, recent: [], undo: 3, hint: 3, bomb: 1, zap: 1, seed: 8, ...o }; S.start = { cells, hand, sol: [{ i: 0, x: 5, y: 5 }] }; return S; };

async function un(skin, nom, l, h) {
  const ctx = await nav.newContext({ ...devices["Pixel 7"], viewport: { width: l, height: h }, screen: { width: l, height: h }, serviceWorkers: "block" }), p = await ctx.newPage(), qui = `${skin} ${nom}`;
  p.on("pageerror", (e) => echecs.push(qui + " : " + e.message));
  p.on("console", (m) => { if (m.type() === "error") echecs.push(qui + " : " + m.text()); });
  const vue = (n) => p.screenshot({ path: path.join(VUES, `${skin}-${nom}-${n}.png`) });
  const controle = (ou) => p.evaluate(() => {
    const T = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgba = (c) => { T.clearRect(0, 0, 1, 1); T.fillStyle = c; T.fillRect(0, 0, 1, 1); const d = T.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
    const lum = (c) => { const [r, g, b] = c.slice(0, 3).map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const fond = (e) => { const pile = []; for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); pile.push(c); if (c[3] > .99) break; } let b = [255, 255, 255]; for (const c of pile.reverse()) b = b.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); return b; };
    const out = [], vu = (e) => e.offsetParent && !e.closest("[inert]") && !e.disabled;
    for (const b of document.querySelectorAll("button")) if (vu(b)) { const r = b.getBoundingClientRect(); if (b.scrollWidth > b.clientWidth + 1 || r.bottom > innerHeight + 1 || r.height < 44 || r.width < 44 || r.left < 0 || r.right > innerWidth) out.push("bouton " + (b.id || b.dataset.k || b.textContent)); }
    for (const e of document.querySelectorAll("h1,h2,p,small,span,b,button,#score,#sub")) if (vu(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) { const a = lum(rgba(getComputedStyle(e).color)), b = lum(fond(e)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), gros = parseFloat(getComputedStyle(e).fontSize) >= 24; if (k < (gros ? 3 : 4.5)) out.push(`contraste ${k.toFixed(2)} « ${e.textContent.trim().slice(0, 24)} »`); }
    return out;
  }).then((r) => verifie(`${qui}, ${ou}`, !r.length, r));
  await p.goto(URL_ + "manifest.json");
  await p.evaluate((v) => localStorage.setItem("carreau.v1", v), JSON.stringify({ best: 3260, level: 1, hands: 9, set: {}, games: { classic: { S: partie({ pid }), hist: [] } } }));
  await p.goto(URL_); await p.waitForTimeout(100);
  verifie(qui + " : la faïence reste le décor de départ", await p.evaluate(() => document.documentElement.dataset.skin === "faience"));
  await p.tap(`#decors [data-k=${skin}]`); await p.reload(); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
  verifie(qui + " : retenu après rechargement", await p.evaluate((k) => document.documentElement.dataset.skin === k && document.querySelector(`#decors [data-k=${k}]`).getAttribute("aria-pressed") === "true", skin));
  verifie(qui + " : police chargée", await p.evaluate((f) => [...document.fonts].some((x) => x.family === f && x.status === "loaded"), POLICES[skin]));
  await controle("accueil"); await vue("1-accueil");
  await p.tap("#goClassic"); await p.waitForTimeout(350); await controle("partie"); await vue("2-partie");
  const g = await p.evaluate(() => { const r = document.getElementById("cv").getBoundingClientRect(), C = (r.width - 12) / 8; return { x: r.left, y: r.top, C, L: r.width, TY: r.top + C * 8 + 18 }; });
  const cdp = await ctx.newCDPSession(p), doigt = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  const X = g.x + g.L / 6, Y = g.TY + g.C * 1.35, fx = X + (g.x + 6 + 5.5 * g.C - X) / 1.1, fy = Y + (g.y + 6 + 5 * g.C + 3.6 * g.C - 2 * g.C - Y) / 1.25;
  await doigt("touchStart", X, Y); await doigt("touchMove", (X + fx) / 2, (Y + fy) / 2); await doigt("touchMove", fx, fy); await p.waitForTimeout(80); await vue("3-viser");
  if (nom === "pixel") { // coût d'une image pendant le geste
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await p.evaluate(() => { window.__t = []; const raf = requestAnimationFrame; window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); __t.push(performance.now() - a); }); });
    for (let k = 0; k < 40; k++) await doigt("touchMove", fx + (k % 2), fy);
    const t = (await p.evaluate(() => __t)).sort((a, b) => a - b), med = t[t.length >> 1]; await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    mesures.push(`${skin} ${med.toFixed(1)} ms`); verifie(qui + " : une image sous 12 ms (processeur ÷ 4)", t.length > 5 && med < 12, { med, n: t.length });
  }
  await doigt("touchEnd"); await p.waitForTimeout(170); await vue("4-ligne"); await p.waitForTimeout(900);
  const S = await p.evaluate(() => JSON.parse(localStorage.getItem("carreau.v1")).games.classic.S);
  verifie(qui + " : une ligne est partie", S.score > 1500, S.score);
  verifie(qui + " : pièces et plateau d'accord", S.cells.every((c, i) => !!c === !!S.pid[i]));
  await p.tap("#bSet"); await p.waitForTimeout(150); await controle("réglages"); await vue("5-reglages");
  verifie(qui + " : cinq décors aux réglages", await p.locator("#skins button").count() === 5);
  await p.tap("#bClose"); await p.tap("#bHome"); await p.tap("#goAdv"); await p.waitForTimeout(350); await controle("aventure"); await vue("6-aventure");
  // une partie d'avant 1.1.0, sans aucune pièce restante qui rentre : fin et solution
  await p.goto(URL_ + "manifest.json"); const plein = z().map((_, i) => ((i % 8) + (i >> 3)) % 2 ? 3 : 0);
  await p.evaluate(({ skin, S }) => localStorage.setItem("carreau.v1", JSON.stringify({ best: 1, level: 1, hands: 9, set: { skin }, games: { classic: { S, hist: [] } } })), { skin, S: partie({ cells: plein, hand: [{ s: 12, c: 1, g: {} }, null, null] }) });
  await p.goto(URL_); await p.tap("#goClassic"); await p.waitForSelector("#lost:not([hidden])"); await p.waitForTimeout(100); await controle("fin"); await vue("7-fin");
  await p.tap("#lSol"); await p.waitForTimeout(800); await vue("8-solution");
  await ctx.close();
}
const file = Object.keys(POLICES).flatMap((k) => [[k, "pixel", 360, 732], [k, "petit", 360, 560]]);
await Promise.all(Array.from({ length: 3 }, async () => { while (file.length) await un(...file.shift()).catch((e) => echecs.push(e.message.split("\n")[0])); }));
await nav.close(); srv.arreter();
console.log("Image pendant le geste : " + mesures.join(", "));
if (echecs.length) { console.log("✗ " + echecs.join("\n✗ ")); process.exit(1); }
console.log("✓ cinq décors, deux écrans");
