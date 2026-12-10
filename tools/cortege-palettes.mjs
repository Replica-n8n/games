import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { servir } from "./serveur.mjs";

/* Cortège : planche des palettes qui remplacent la nuit violette et l'or (trop proches de
   Ghostel, a dit Julie le 2026-12-10). Le JEU ne change pas : seul l'habillage (fonds,
   blocs, boutons, fronton, cases de la file) change de couleurs. Chaque rôle est un TON
   (0 noir, 100 blanc) d'une teinte, calculé par material-color-utilities, jamais choisi à
   l'œil ; puis chaque paire est mesurée : texte 4,5:1, formes et symboles 3:1.
   La page vraie est servie avec un style.css recoloré (seules les couleurs changent).
     node tools/cortege-palettes.mjs   → docs/cortege/palettes/planche.png */
const ICI = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ICI, "..", "docs", "cortege", "palettes");
fs.mkdirSync(OUT, { recursive: true });
const lib = path.join(ICI, "..", "..", "petits-plus", "node_modules", "@material", "material-color-utilities");
const { TonalPalette } = await import(pathToFileURL(path.join(lib, "palettes", "tonal_palette.js")).href);
const { argbFromHex, hexFromArgb } = await import(pathToFileURL(path.join(lib, "utils", "string_utils.js")).href);

/** Une palette = trois teintes : le fond (n), l'accent des boutons et de la sélection (a), le fronton (f). */
/** ta : ton de l'accent ; sous 60, le texte des boutons passe en clair. */
function palette(nom, idee, n, a, f, ta = 80) {
  const sombreSurAccent = ta >= 60;
  const N = TonalPalette.fromInt(argbFromHex(n)), A = TonalPalette.fromInt(argbFromHex(a)), F = TonalPalette.fromInt(argbFromHex(f));
  const t = (P, x) => hexFromArgb(P.tone(x));
  return { nom, idee, r: {
    fondHaut: t(N, 18), nuit: t(N, 12), fondBas: t(N, 7),
    bloc: t(N, 14), blocOmbre: t(N, 6), blocLum: t(N, 34), noir: t(N, 4),
    case: t(N, 22), caseSel: t(N, 30), p2: t(A, 24), p3: t(F, 22),
    borne1: t(N, 24), borne2: t(N, 8), borneLum: t(N, 44), borneOmbre: t(N, 3), crt: t(N, 2),
    ink: t(N, 96), doux: t(N, 90), dim: t(N, 82), tag: t(N, 76), off: t(N, 85), contour: t(N, 5),
    voile: t(N, 5) + "d0",
    accent: t(A, ta), accentTxt: t(A, Math.max(ta, 80) + 8), accentOmbre: t(A, ta - 22), accentLum: t(A, Math.min(ta + 14, 96)), surAccent: sombreSurAccent ? t(A, 10) : t(A, 99),
    fronton: t(F, 62), frontonFonce: t(F, 42), frontonBas: t(F, 24), ombreTitre: t(F, 12),
  } };
}
const PALETTES = [
  palette("Actuelle", "nuit violette et or (Ghostel)", "#2b1a5a", "#ffd25a", "#ff5f8f"),
  palette("Bannière", "azur et vermillon, comme un blason", "#1d3b7a", "#e5533c", "#e5533c", 46),
  palette("Ardoise", "pierre bleu-gris et turquoise", "#3a4656", "#3cc7b4", "#2f8f9d"),
  palette("Taverne", "bois de noyer, parchemin, vin", "#4a3326", "#e8d2a0", "#9c2f3a"),
  palette("Sous-bois", "mousse profonde et cuivre", "#1f4a3a", "#d9824a", "#c0663a", 66),
];
// L'ancienne couleur → son rôle (style.css et le fronton de index.html).
const ROLE = {
  "#3a1d6e": "fondHaut", "#241453": "nuit", "#1a1046": "fondBas",
  "#2b1a5a": "bloc", "#160c36": "blocOmbre", "#5b45a8": "blocLum", "#12082c": "noir",
  "#3a2670": "case", "#5a3aa0": "caseSel", "#5a3a2a": "p2", "#6a2a4a": "p3",
  "#3c2d6e": "borne1", "#150c33": "borne2", "#6b58b0": "borneLum", "#0b0620": "borneOmbre", "#07031a": "crt",
  "#fff3d6": "ink", "#e3d8ff": "doux", "#c9b9f2": "dim", "#b6a6e2": "tag", "#cfc2f2": "off", "#120a24": "contour",
  "#ffd25a": "accent", "#ffe27a": "accentTxt", "#c48a12": "accentOmbre", "#fff1b0": "accentLum", "#2a1405": "surAccent",
  "#ff5f8f": "fronton", "#c2306a": "frontonFonce", "#7a1648": "frontonBas", "#4a0a2c": "ombreTitre",
};
const recolore = (txt, r) => txt.replace(/#0d0a1ad0/gi, r.voile).replace(/#[0-9a-f]{6}\b/gi, (h) => (ROLE[h.toLowerCase()] ? r[ROLE[h.toLowerCase()]] : h));

// Contrastes (WCAG).
const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const PIPS = { bouclier: "#7fb0ff", chevrons: "#5fd07a", "épée": "#ffd84a", "cœur": "#ff7060" };
const ko = [], mesures = {};
for (const { nom, r } of PALETTES) {
  const m = [];
  const exige = (quoi, a, b, min) => { const x = ratio(a, b); m.push([quoi, x]); if (x < min && nom !== "Actuelle") ko.push(`${nom} : ${quoi} ${x.toFixed(2)} < ${min}`); };
  exige("texte sur bloc", r.ink, r.bloc, 4.5);
  exige("texte doux sur case", r.doux, r.case, 4.5);
  exige("texte sur bouton", r.surAccent, r.accent, 4.5);
  exige("titre sur fond", r.accentTxt, r.nuit, 4.5);
  exige("sélection sur bloc", r.accent, r.bloc, 3);
  for (const [k, c] of Object.entries(PIPS)) for (const f of ["case", "caseSel", "p2", "p3"]) exige(`${k} sur ${f}`, c, r[f], 3);
  mesures[nom] = m;
}

const css = fs.readFileSync(path.join(ICI, "..", "cortege", "style.css"), "utf8");
const html = fs.readFileSync(path.join(ICI, "..", "cortege", "index.html"), "utf8");
// --appliquer <nom> : recolore style.css et index.html pour de bon (une fois : ensuite les anciennes
// couleurs n'existent plus, et la planche ne montre plus que la palette appliquée).
const ia = process.argv.indexOf("--appliquer");
if (ia > 0) {
  const P = PALETTES.find((x) => x.nom === process.argv[ia + 1]);
  if (!P) { console.log("palette inconnue"); process.exit(1); }
  if (ko.length) { console.log("ÉCHECS :\n- " + ko.join("\n- ")); process.exit(1); }
  fs.writeFileSync(path.join(ICI, "..", "cortege", "style.css"), recolore(css, P.r));
  fs.writeFileSync(path.join(ICI, "..", "cortege", "index.html"), recolore(html, P.r));
  console.log("Palette « " + P.nom + " » appliquée.");
  process.exit(0);
}
const srv = await servir();
const nav = await chromium.launch();
const vues = {};
for (const P of PALETTES) {
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: "block" });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => ko.push(`${P.nom} erreur : ${e.message}`));
  await p.route("**/cortege/style.css", (rt) => rt.fulfill({ body: recolore(css, P.r), contentType: "text/css" }));
  await p.route("**/cortege/", (rt) => rt.fulfill({ body: recolore(html, P.r), contentType: "text/html" }));
  await p.goto(srv.base + "cortege/");
  await p.waitForSelector("#menu.show");
  await p.evaluate(() => document.fonts.ready);
  const v = [];
  v.push(await p.screenshot());
  await p.tap("#bPlay");
  await p.evaluate(async () => {
    const { addTail } = await import("/cortege/src/core/grid.js");
    const S = __cortege.S;
    for (const k of ["knight", "knight", "archer", "mage", "cleric"]) addTail(S, k);
  });
  await p.waitForTimeout(3000);
  v.push(await p.screenshot());
  await p.evaluate(() => { const S = __cortege.S; for (const e of S.en) e.hp = 0; S.toSpawn = 0; });
  await p.waitForSelector("#up.show");
  await p.tap("#upF .fh >> nth=2");
  v.push(await p.screenshot());
  vues[P.nom] = v.map((b) => "data:image/png;base64," + b.toString("base64"));
  await ctx.close();
}
srv.arreter();

// La planche, en clair : une rangée par palette, ses teintes, ses trois écrans, ses mesures.
const nuancier = (r) => ["nuit", "bloc", "case", "caseSel", "accent", "fronton", "p2", "p3"].map((k) => `<i style="background:${r[k]}" title="${k}"></i>`).join("");
const pire = (m) => m.reduce((a, b) => (b[1] < a[1] ? b : a));
const page = await nav.newPage({ viewport: { width: 1400, height: 400 } });
await page.setContent(`<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:24px;background:#f4f1ea;color:#1d1b18;font:15px system-ui,sans-serif}
h1{margin:0 0 4px;font-size:24px} p.s{margin:0 0 18px;color:#4a463f}
.r{display:grid;grid-template-columns:230px repeat(3,auto);gap:14px;align-items:start;margin-bottom:22px;padding-bottom:22px;border-bottom:1px solid #d8d2c4}
.r img{height:430px;border-radius:10px;box-shadow:0 2px 8px #0003}
h2{margin:0 0 4px;font-size:20px} .idee{color:#4a463f;margin:0 0 10px}
.n{display:flex;gap:4px;margin-bottom:10px}.n i{width:22px;height:22px;border-radius:4px;box-shadow:inset 0 0 0 1px #0002}
.m{font-size:13px;color:#4a463f;line-height:1.5}
</style><h1>Cortège : palettes à la place du violet et de l'or</h1>
<p class="s">Le jeu ne change pas (sol, héros, monstres) : seul l'habillage change. Couleurs calculées (tons HCT), contrastes mesurés.</p>
${PALETTES.map((P) => { const w = pire(mesures[P.nom]); return `<div class="r"><div><h2>${P.nom}</h2><p class="idee">${P.idee}</p><div class="n">${nuancier(P.r)}</div>
<div class="m">texte sur bloc ${mesures[P.nom][0][1].toFixed(1)}:1<br>texte sur bouton ${mesures[P.nom][2][1].toFixed(1)}:1<br>pire symbole : ${w[0]} ${w[1].toFixed(1)}:1</div></div>
${vues[P.nom].map((s) => `<img src="${s}">`).join("")}</div>`; }).join("")}`);
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(OUT, "planche.png"), fullPage: true });
await nav.close();
if (ko.length) { console.log("ÉCHECS :\n- " + ko.join("\n- ")); process.exit(1); }
console.log("cortege-palettes : contrastes tenus. Planche dans docs/cortege/palettes/planche.png");
