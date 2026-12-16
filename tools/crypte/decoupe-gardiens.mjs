// Découpe les gardiens peints (planches sans fond de Julie, 2026-12-15) en trois PNG chacun :
// crypte/gardiens/<id>-normal.png, -battu.png, -ombre.png.
// Une planche = des rangées de 6 cases : un gardien = 3 cases côte à côte (normal, battu, ombre
// peinte). L'ombre peinte (cadenas) n'est PAS reprise : choix de Julie, l'ombre est la
// silhouette noire de l'image normale (la lueur est ajoutée par le CSS, comme pour les SVG).
// Cadrage : les trois images d'un gardien ont la même toile, la même échelle (pixels d'origine,
// jamais agrandis) et sont posées en bas au centre : rien ne saute d'un état à l'autre. La toile
// a les proportions de la boîte du monstre (.bete, 200/210).
// Ajouter un gardien : sa planche dans donnees/gardiens/, une ligne dans GARDIENS, l'id dans
// PORTRAITS de crypte/ui/dessins.js, puis : node tools/crypte/decoupe-gardiens.mjs
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url));
const SORTIE = path.join(ici, '../../crypte/gardiens');
/** id, planche, rangée, première colonne (0 ou 3) ; ou id, planche, 'col', numéro de colonne
 *  (planches 3 et 4 : une créature par COLONNE, rangées normal / battu / ombre) ;
 *  ou id, planche, 'rang', 0 : une seule créature, normal puis battu côte à côte (Sirène repeinte). */
export const GARDIENS = [
  ['meduse', 'planche-1.webp', 0, 0], ['cerbere', 'planche-1.webp', 0, 3],
  ['chimere', 'planche-1.webp', 1, 0], ['sorciere', 'planche-1.webp', 1, 3],
  ['fantome', 'planche-1.webp', 2, 0], ['basilic', 'planche-1.webp', 2, 3],
  ['harpie', 'planche-2.webp', 0, 0], ['sirene', 'sirene-2.png', 'rang', 0],
  ['griffon', 'planche-2.webp', 1, 0], ['manticore', 'planche-2.webp', 1, 3],
  ...['rat', 'chauve-souris', 'gelee', 'gobelin', 'orc', 'zombie', 'gargouille', 'troll', 'golem'].map((id, k) => [id, 'planche-3.png', 'col', k]),
  ...['minotaure', 'dragon', 'vampire', 'kraken', 'squelette', 'araignee'].map((id, k) => [id, 'planche-4.png', 'col', k]),
];
/** Alpha au-dessus duquel un pixel compte comme dessin, et sous lequel il est effacé. Les planches
 *  3 et 4 (PNG) ont un voile à moitié transparent autour des figures ; les webp n'en ont pas. */
const SEUILS = (/** @type {string} */ pl) => (pl.endsWith('.png') ? { SEUIL: 140, VOILE: 90 } : { SEUIL: 24, VOILE: 0 });
const MARGE = 4; // pixels transparents autour de la figure
/** Une créature plus large que haute garde sa largeur jusqu'à ce format (la boîte s'élargit
 *  dans le jeu, FORMATS de dessins.js) : sinon chauve-souris et dragon y paraissaient minuscules. */
const LARGE_MAX = 1.45;

fs.mkdirSync(SORTIE, { recursive: true });
const nav = await chromium.launch();
const page = await nav.newPage();
const planches = [...new Set(GARDIENS.map((g) => g[1]))];
/** @type {Record<string, number>} */
const formats = {};
for (const pl of planches) {
  const src = `data:image/${pl.endsWith('.png') ? 'png' : 'webp'};base64,` + fs.readFileSync(path.join(ici, 'donnees/gardiens', pl)).toString('base64');
  const liste = GARDIENS.filter((g) => g[1] === pl).map(([id, , r, c]) => ({ id, r, c }));
  const res = await page.evaluate(async ({ src, liste, MARGE, LARGE_MAX, SEUIL, VOILE }) => {
    const im = new Image(); im.src = src; await im.decode();
    const W = im.width, H = im.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, W, H).data;
    const plein = (i, j) => d[(j * W + i) * 4 + 3] > SEUIL;
    for (let i = 3; i < d.length; i += 4) if (d[i] < VOILE) d[i] = 0;
    x.putImageData(new ImageData(d, W, H), 0, 0);
    /** Suites de valeurs non nulles d'un profil. */
    const suites = (/** @type {number[]} */ a) => { const o = []; let s = -1; a.forEach((v, i) => { if (v && s < 0) s = i; if (!v && s >= 0) { o.push([s, i - 1]); s = -1; } }); if (s >= 0) o.push([s, a.length - 1]); return o; };
    const col = Array.from({ length: W }, (_, i) => { let n = 0; for (let j = 0; j < H; j++) if (plein(i, j)) n++; return n; });
    const cases = suites(col).filter(([a, b]) => b - a > 40);
    const lig = Array.from({ length: H }, (_, j) => { let n = 0; for (let i = 0; i < W; i++) if (plein(i, j)) n++; return n; });
    // Une bande = une rangée de figures + ses libellés ; on regroupe les suites proches.
    const bandes = []; for (const s of suites(lig)) { const der = bandes[bandes.length - 1]; if (der && s[0] - der[1] < 20) der[1] = s[1]; else bandes.push([...s]); }
    /** Boîte de la figure dans une case : on retire le libellé (la dernière suite de lignes). */
    function boite(ci, r) {
      const [x0, x1] = cases[ci], [y0, y1] = bandes[r];
      const p = []; for (let j = y0; j <= y1; j++) { let n = 0; for (let i = x0; i <= x1; i++) if (plein(i, j)) n++; p.push(n); }
      const s = suites(p).map(([a, b]) => [a + y0, b + y0]);
      const lib = s[s.length - 1];
      const fy0 = s[0][0], fy1 = s.length > 1 ? s[s.length - 2][1] : lib[1];
      let a = x1, b = x0; for (let j = fy0; j <= fy1; j++) for (let i = x0; i <= x1; i++) if (plein(i, j)) { if (i < a) a = i; if (i > b) b = i; }
      return { x: a, y: fy0, w: b - a + 1, h: fy1 - fy0 + 1, libelle: lib };
    }
    /** Mode colonnes : dans la rangée r, la k-ième figure (libellé retiré, trous de moins de 14 px fusionnés). */
    function boiteCol(r, k) {
      const [y0, y1] = bandes[r];
      const p = []; for (let j = y0; j <= y1; j++) { let n = 0; for (let i = 0; i < W; i++) if (plein(i, j)) n++; p.push(n); }
      const s = suites(p).map(([a, b]) => [a + y0, b + y0]);
      const fy0 = s[0][0], fy1 = s.length > 1 ? s[s.length - 2][1] : s[0][1];
      const q = []; for (let i = 0; i < W; i++) { let n = 0; for (let j = fy0; j <= fy1; j++) if (plein(i, j)) n++; q.push(n); }
      const cs = []; for (const t of suites(q)) { const der = cs[cs.length - 1]; if (der && t[0] - der[1] < 14) der[1] = t[1]; else cs.push([...t]); }
      const fig = cs.filter(([a, b]) => b - a > 25);
      if (fig.length <= k) throw new Error(`rangée ${r} : ${fig.length} figures, il en faut ${k + 1}`);
      const [x0, x1] = fig[k];
      let a = H, b = 0; for (let j = fy0; j <= fy1; j++) for (let i = x0; i <= x1; i++) if (plein(i, j)) { if (j < a) a = j; if (j > b) b = j; }
      return { x: x0, y: a, w: x1 - x0 + 1, h: b - a + 1, nb: fig.length };
    }
    return liste.map(({ id, r, c: c0 }) => {
      const n = r === 'col' ? boiteCol(0, c0) : r === 'rang' ? boiteCol(0, 0) : boite(c0, r);
      const bt = r === 'col' ? boiteCol(1, c0) : r === 'rang' ? boiteCol(0, 1) : boite(c0 + 1, r);
      let w = Math.max(n.w, bt.w) + 2 * MARGE, h = Math.max(n.h, bt.h) + 2 * MARGE;
      const A = Math.min(LARGE_MAX, Math.max(200 / 210, w / h));
      if (w / h > A) h = Math.ceil(w / A); else w = Math.ceil(h * A);
      const poser = (/** @type {{x:number,y:number,w:number,h:number}} */ b, noir) => {
        const t = document.createElement('canvas'); t.width = w; t.height = h;
        const k = t.getContext('2d');
        k.drawImage(im, b.x, b.y, b.w, b.h, Math.round((w - b.w) / 2), h - MARGE - b.h, b.w, b.h);
        if (noir) { k.globalCompositeOperation = 'source-in'; k.fillStyle = '#000'; k.fillRect(0, 0, w, h); }
        return t.toDataURL('image/png');
      };
      return { id, w, h, A, normal: n, battu: bt, png: { normal: poser(n, false), battu: poser(bt, false), ombre: poser(n, true) } };
    });
  }, { src, liste, MARGE, LARGE_MAX, ...SEUILS(pl) });
  for (const g of res) {
    if (g.A > 200 / 210 + 0.01) formats[g.id] = +g.A.toFixed(3);
    for (const [etat, url] of Object.entries(g.png)) fs.writeFileSync(path.join(SORTIE, `${g.id}-${etat}.png`), Buffer.from(url.split(',')[1], 'base64'));
    console.log(`${g.id} : toile ${g.w}×${g.h}, normal ${g.normal.w}×${g.normal.h} en (${g.normal.x}, ${g.normal.y}), battu ${g.battu.w}×${g.battu.h} en (${g.battu.x}, ${g.battu.y})`);
  }
}
// Chute des battus : un battu couché a souvent un objet tombé DEVANT lui (l'os du Rat, la hache du
// Minotaure) qui touche le bas de l'image, et le corps flottait au-dessus de l'ombre (vu par Julie).
// On mesure le bas du plus grand morceau d'un seul tenant (le corps) : le jeu descend l'image d'autant,
// le corps se pose là où étaient les pieds, l'objet tombé passe un peu plus bas, devant lui.
/** @type {Record<string, number>} */
const chutes = {};
for (const [id] of GARDIENS) {
  const src = 'data:image/png;base64,' + fs.readFileSync(path.join(SORTIE, `${id}-battu.png`)).toString('base64');
  const { H, bas, corps } = await page.evaluate(async (src) => {
    const im = new Image(); im.src = src; await im.decode();
    const W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data;
    const plein = new Uint8Array(W * H); let bas = 0;
    for (let q = 0; q < W * H; q++) if (d[q * 4 + 3] > 140) { plein[q] = 1; bas = Math.max(bas, (q / W) | 0); }
    const vu = new Uint8Array(W * H); let gros = 0, corps = 0;
    for (let q = 0; q < W * H; q++) {
      if (!plein[q] || vu[q]) continue;
      let n = 0, b = 0; const pile = [q];
      while (pile.length) { const k = /** @type {number} */ (pile.pop()); if (k < 0 || k >= W * H || vu[k] || !plein[k]) continue; vu[k] = 1; n++; const j = (k / W) | 0, i = k % W; if (j > b) b = j; if (i > 0) pile.push(k - 1); if (i < W - 1) pile.push(k + 1); pile.push(k - W, k + W); }
      if (n > gros) { gros = n; corps = b; }
    }
    return { H, bas, corps };
  }, src);
  if (bas - corps >= 2) chutes[id] = +((bas - corps) / H * 100).toFixed(2);
}
console.log('chutes des battus (% de la hauteur) :', JSON.stringify(chutes));
await nav.close();
// Les formats larges sont écrits dans dessins.js, entre les deux repères.
const fd = path.join(ici, '../../crypte/ui/dessins.js');
const js = fs.readFileSync(fd, 'utf8').replace(/\/\*FORMATS\*\/[\s\S]*?\/\*FIN\*\//, `/*FORMATS*/${JSON.stringify(formats)}/*FIN*/`)
  .replace(/\/\*CHUTES\*\/[\s\S]*?\/\*FIN\*\//, `/*CHUTES*/${JSON.stringify(chutes)}/*FIN*/`);
fs.writeFileSync(fd, js);
console.log('formats larges :', JSON.stringify(formats));
