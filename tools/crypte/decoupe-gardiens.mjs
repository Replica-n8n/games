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
/** id, planche, rangée, première colonne (0 ou 3) */
export const GARDIENS = [
  ['meduse', 'planche-1.webp', 0, 0], ['cerbere', 'planche-1.webp', 0, 3],
  ['chimere', 'planche-1.webp', 1, 0], ['sorciere', 'planche-1.webp', 1, 3],
  ['fantome', 'planche-1.webp', 2, 0], ['basilic', 'planche-1.webp', 2, 3],
  ['harpie', 'planche-2.webp', 0, 0], ['sirene', 'planche-2.webp', 0, 3],
  ['griffon', 'planche-2.webp', 1, 0], ['manticore', 'planche-2.webp', 1, 3],
];
const MARGE = 4; // pixels transparents autour de la figure

fs.mkdirSync(SORTIE, { recursive: true });
const nav = await chromium.launch();
const page = await nav.newPage();
const planches = [...new Set(GARDIENS.map((g) => g[1]))];
for (const pl of planches) {
  const src = 'data:image/webp;base64,' + fs.readFileSync(path.join(ici, 'donnees/gardiens', pl)).toString('base64');
  const liste = GARDIENS.filter((g) => g[1] === pl).map(([id, , r, c]) => ({ id, r, c }));
  const res = await page.evaluate(async ({ src, liste, MARGE }) => {
    const im = new Image(); im.src = src; await im.decode();
    const W = im.width, H = im.height;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, W, H).data;
    const plein = (i, j) => d[(j * W + i) * 4 + 3] > 24;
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
    return liste.map(({ id, r, c: c0 }) => {
      const n = boite(c0, r), bt = boite(c0 + 1, r);
      let w = Math.max(n.w, bt.w) + 2 * MARGE, h = Math.max(n.h, bt.h) + 2 * MARGE;
      if (w / h > 200 / 210) h = Math.ceil((w * 210) / 200); else w = Math.ceil((h * 200) / 210);
      const poser = (/** @type {{x:number,y:number,w:number,h:number}} */ b, noir) => {
        const t = document.createElement('canvas'); t.width = w; t.height = h;
        const k = t.getContext('2d');
        k.drawImage(im, b.x, b.y, b.w, b.h, Math.round((w - b.w) / 2), h - MARGE - b.h, b.w, b.h);
        if (noir) { k.globalCompositeOperation = 'source-in'; k.fillStyle = '#000'; k.fillRect(0, 0, w, h); }
        return t.toDataURL('image/png');
      };
      return { id, w, h, normal: n, battu: bt, png: { normal: poser(n, false), battu: poser(bt, false), ombre: poser(n, true) } };
    });
  }, { src, liste, MARGE });
  for (const g of res) {
    for (const [etat, url] of Object.entries(g.png)) fs.writeFileSync(path.join(SORTIE, `${g.id}-${etat}.png`), Buffer.from(url.split(',')[1], 'base64'));
    console.log(`${g.id} : toile ${g.w}×${g.h}, normal ${g.normal.w}×${g.normal.h} en (${g.normal.x}, ${g.normal.y}), battu ${g.battu.w}×${g.battu.h} en (${g.battu.x}, ${g.battu.y})`);
  }
}
await nav.close();
