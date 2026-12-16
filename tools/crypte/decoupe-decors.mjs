// Les décors, icônes et cases murées PEINTS (planches de Julie repeintes par son générateur
// d'images, 2026-12-16), découpés pour le jeu. Jamais redessinés : on découpe, on détoure.
//   donnees/decors/<ambiance>.jpg  -> crypte/decors/<ambiance>.webp  (fond du couloir, 1440 × 672)
//   donnees/decors/portes.png      -> crypte/decors/porte-<etat>.webp (transparence vraie + voile)
//   donnees/decors/icones.jpg      -> crypte/icones/<id>.webp         (fond gris uni détouré ici)
//   donnees/decors/cases-murees.jpg-> crypte/murs/mur-<n>.webp         (carrés opaques)
//   donnees/decors/icone-app.jpg   -> crypte/icone-192.png, icone-512.png, icone-maskable-512.png
// Mesures écrites dans crypte/ui/dessins.js entre /*ARCHES*/ et /*FIN*/ : pour chaque fond,
// l'ouverture de l'arche (où poser la porte) et les deux torches (où poser leur lueur), en
// unités du couloir (360 × 168, comme le SVG d'avant : le fond fait 1440 × 672, 4 fois plus).
// Usage : node tools/crypte/decoupe-decors.mjs [--controle] (--controle : planche des arches
// mesurées, docs/crypte-arches.png).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ici, 'donnees/decors');
const JEU = path.join(ici, '../../crypte');
const url = (/** @type {string} */ f) => `data:image/${f.endsWith('.png') ? 'png' : 'jpeg'};base64,` + fs.readFileSync(path.join(SRC, f)).toString('base64');
const ecrire = (/** @type {string} */ f, /** @type {string} */ d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); };

export const AMBIANCES = ['caves', 'crypte', 'catacombes', 'abime', 'salle'];
/** Ouverture de chaque arche, en pixels du fond (gauche, droite, haut de la voûte, bas des
 *  jambages), MESURÉE à l'œil sur des agrandissements quadrillés : les fonds sont sombres
 *  partout, un remplissage automatique de la zone sombre débordait sur tout le mur. */
const OUVERTURES = { caves: [607, 837, 285, 465], crypte: [610, 840, 297, 477], catacombes: [600, 840, 287, 480], abime: [602, 835, 292, 467], salle: [605, 840, 290, 465] };
const ICONES = ['gemme', 'cle', 'coffre', 'coeur', 'coeur-vide', 'lanterne', 'parchemin', 'potion', 'cadenas-cle', 'cadenas-monstre', 'cadenas-ferme'];

const nav = await chromium.launch();
const page = await nav.newPage();
await page.setContent('<body></body>');
// Outils communs, posés une fois dans la page.
await page.evaluate(() => {
  const w = /** @type {any} */ (window);
  w.charger = async (/** @type {string} */ src) => {
    const im = new Image(); im.src = src; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    return { im, c, x, W: im.width, H: im.height, d: x.getImageData(0, 0, im.width, im.height).data };
  };
  w.sortir = (/** @type {HTMLCanvasElement} */ c, type = 'image/webp', q = 0.85) => c.toDataURL(type, q);
});

// ---------- fonds du couloir : arche et torches ----------
const arches = {};
for (const a of AMBIANCES) {
  const r = await page.evaluate(async (src) => {
    const w = /** @type {any} */ (window);
    const { c, W, H, d } = await w.charger(src);
    const lum = (i, j) => { const k = (j * W + i) * 4; return 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]; };
    // Torches : le pixel le plus clair de chaque côté (flamme), au-dessus du sol.
    const torche = (i0, i1) => { let tx = 0, ty = 0, tl = -1; for (let j = 120; j < 470; j += 2) for (let i = i0; i < i1; i += 2) { const l = lum(i, j); if (l > tl) { tl = l; tx = i; ty = j; } } return [tx, ty]; };
    return { torches: [torche(60, 560), torche(880, 1380)], webp: w.sortir(c, 'image/webp', 0.8) };
  }, url(`${a}.jpg`));
  ecrire(path.join(JEU, `decors/${a}.webp`), r.webp);
  const u = (v) => +(v / 4).toFixed(1);
  const [x0, x1, y0, y1] = OUVERTURES[a];
  arches[a] = { x0: u(x0), x1: u(x1), y0: u(y0), y1: u(y1), torches: r.torches.map(([x, y]) => [u(x), u(y)]) };
  console.log(`${a} : arche x ${x0}-${x1}, y ${y0}-${y1}, torches ${JSON.stringify(r.torches)}`);
}

// ---------- portes : vraie transparence, voile effacé, libellés retirés ----------
const portes = await page.evaluate(async (src) => {
  const w = /** @type {any} */ (window);
  const { im, W, H, d } = await w.charger(src);
  const plein = (i, j) => d[(j * W + i) * 4 + 3] > 140;
  // Colonnes de figures (les chaînes de la grille débordent un peu : trous de moins de 14 px fusionnés).
  const col = Array.from({ length: W }, (_, i) => { let n = 0; for (let j = 0; j < H * 0.85; j++) if (plein(i, j)) n++; return n > 20; });
  const figs = []; let s = -1;
  col.forEach((v, i) => { if (v && s < 0) s = i; if ((!v || i === W - 1) && s >= 0) { const der = figs[figs.length - 1]; if (der && s - der[1] < 14) der[1] = i; else figs.push([s, i]); s = -1; } });
  return figs.filter(([a, b]) => b - a > 100).map(([a, b]) => {
    // Haut : première rangée pleine ; bas : la dernière rangée où la porte est encore large (le
    // libellé et la flaque de lumière sous la porte ouverte sont plus bas, ou plus étroits).
    const large = (j) => { let n = 0; for (let i = a; i <= b; i++) if (plein(i, j)) n++; return n; };
    let haut = 0; while (large(haut) < 4) haut++;
    let bas = haut; for (let j = haut; j < H; j++) if (large(j) > (b - a) * 0.6) bas = j;
    const t = document.createElement('canvas'); t.width = b - a + 1; t.height = bas - haut + 1;
    const k = t.getContext('2d'); k.drawImage(im, a, haut, t.width, t.height, 0, 0, t.width, t.height);
    const px = k.getImageData(0, 0, t.width, t.height); for (let i = 3; i < px.data.length; i += 4) if (px.data[i] < 90) px.data[i] = 0;
    k.putImageData(px, 0, 0);
    return { a, b, haut, bas, w: t.width, h: t.height, webp: w.sortir(t, 'image/webp', 0.88) };
  });
}, url('portes.png'));
if (portes.length !== 3) throw new Error(`${portes.length} portes trouvées, il en faut 3`);
const formatPortes = {};
['fermee', 'ouverte', 'grille'].forEach((e, i) => {
  ecrire(path.join(JEU, `decors/porte-${e}.webp`), portes[i].webp);
  formatPortes[e] = +(portes[i].w / portes[i].h).toFixed(3);
  console.log(`porte ${e} : ${portes[i].w}×${portes[i].h} en (${portes[i].a}, ${portes[i].haut})`);
});

// ---------- objets de décor : vraie transparence + voile, une boîte par objet ----------
/** Boîtes des objets dans objets.png (x, y, largeur, hauteur), trouvées par composantes connexes
 *  de l'alpha (> 140), libellés exclus. */
export const OBJETS = {
  'banniere-rouge': [40, 40, 132, 224], 'banniere-violette': [180, 40, 132, 224], 'niche-1': [364, 56, 136, 188],
  'niche-2': [520, 56, 140, 188], tonneaux: [728, 52, 264, 204], chaines: [1084, 56, 184, 200], os: [56, 352, 244, 140],
  flaque: [356, 360, 316, 136], coffre: [748, 328, 212, 168], 'sac-caisse': [1056, 340, 236, 152],
  debris: [320, 564, 320, 140], bougies: [768, 556, 160, 150],
};
const objets = await page.evaluate(async ({ src, OBJETS }) => {
  const w = /** @type {any} */ (window);
  const { im } = await w.charger(src);
  return Object.fromEntries(Object.entries(OBJETS).map(([id, [x, y, l, h]]) => {
    const M = 6, t = document.createElement('canvas'); t.width = l + 2 * M; t.height = h + 2 * M;
    const k = t.getContext('2d', { willReadFrequently: true }); k.drawImage(im, x - M, y - M, t.width, t.height, 0, 0, t.width, t.height);
    const px = k.getImageData(0, 0, t.width, t.height); for (let i = 3; i < px.data.length; i += 4) if (px.data[i] < 90) px.data[i] = 0;
    k.putImageData(px, 0, 0);
    return [id, { l: t.width, h: t.height, webp: w.sortir(t, 'image/webp', 0.88) }];
  }));
}, { src: url('objets.png'), OBJETS });
/** @type {Record<string, number>} */
const formatObjets = {};
for (const [id, o] of Object.entries(objets)) { ecrire(path.join(JEU, `decors/objet-${id}.webp`), o.webp); formatObjets[id] = +(o.l / o.h).toFixed(3); }
console.log('objets :', JSON.stringify(formatObjets));

// ---------- icônes : fond gris uni détouré par remplissage depuis le bord de chaque case ----------
const icones = await page.evaluate(async (src) => {
  const w = /** @type {any} */ (window);
  const { im, W, H, d } = await w.charger(src);
  const cols = 4, rangs = 3, cw = W / cols, ch = H / rangs;
  const out = [];
  for (let n = 0; n < 11; n++) {
    const ci = n % cols, ri = Math.floor(n / cols);
    // La case sans son libellé (le nom est dans le dernier sixième de la rangée et plus bas).
    const X0 = Math.round(ci * cw + 4), X1 = Math.round((ci + 1) * cw - 4), Y0 = Math.round(ri * ch + 4), Y1 = Math.round(ri * ch + ch * 0.76);
    const cw2 = X1 - X0, ch2 = Y1 - Y0;
    const t = document.createElement('canvas'); t.width = cw2; t.height = ch2;
    const k = t.getContext('2d', { willReadFrequently: true }); k.drawImage(im, X0, Y0, cw2, ch2, 0, 0, cw2, ch2);
    const px = k.getImageData(0, 0, cw2, ch2), p = px.data;
    // Couleur du fond : la médiane du bord de la case.
    const bord = []; for (let i = 0; i < cw2; i++) bord.push(i, (ch2 - 1) * cw2 + i); for (let j = 0; j < ch2; j++) bord.push(j * cw2, j * cw2 + cw2 - 1);
    const med = (o) => { const v = bord.map((q) => p[q * 4 + o]).sort((x, y) => x - y); return v[v.length >> 1]; };
    const F = [med(0), med(1), med(2)];
    const dist = (q) => Math.hypot(p[q * 4] - F[0], p[q * 4 + 1] - F[1], p[q * 4 + 2] - F[2]);
    const fond = new Uint8Array(cw2 * ch2), pile = [...bord];
    while (pile.length) { const q = /** @type {number} */ (pile.pop()); if (fond[q] || dist(q) > 30) continue; fond[q] = 1; const i = q % cw2, j = (q / cw2) | 0; if (i > 0) pile.push(q - 1); if (i < cw2 - 1) pile.push(q + 1); if (j > 0) pile.push(q - cw2); if (j < ch2 - 1) pile.push(q + cw2); }
    // Bord adouci : un pixel de fond touchant le dessin garde un peu d'alpha selon sa distance.
    let a = cw2, b = 0, h0 = ch2, h1 = 0;
    for (let q = 0; q < fond.length; q++) {
      if (fond[q]) { p[q * 4 + 3] = Math.max(0, Math.min(255, (dist(q) - 14) * 16)); }
      if (p[q * 4 + 3] > 60) { const i = q % cw2, j = (q / cw2) | 0; if (i < a) a = i; if (i > b) b = i; if (j < h0) h0 = j; if (j > h1) h1 = j; }
    }
    k.putImageData(px, 0, 0);
    // Toile carrée, figure centrée, marge de 4 %.
    const cote = Math.ceil(Math.max(b - a, h1 - h0) * 1.08);
    const s = document.createElement('canvas'); s.width = s.height = cote;
    s.getContext('2d').drawImage(t, a, h0, b - a + 1, h1 - h0 + 1, Math.round((cote - (b - a)) / 2), Math.round((cote - (h1 - h0)) / 2), b - a + 1, h1 - h0 + 1);
    out.push({ cote, fond: F, webp: w.sortir(s, 'image/webp', 0.9) });
  }
  return out;
}, url('icones.jpg'));
icones.forEach((r, i) => { ecrire(path.join(JEU, `icones/${ICONES[i]}.webp`), r.webp); console.log(`icône ${ICONES[i]} : ${r.cote}×${r.cote}, fond ${r.fond}`); });

// ---------- cases murées : les carrés de pierre, un peu rognés (pas de gris au bord) ----------
const murs = await page.evaluate(async (src) => {
  const w = /** @type {any} */ (window);
  const { im, W, H, d } = await w.charger(src);
  const cols = 4, cw = W / cols, ch = H / 2;
  const sombre = (i, j) => { const k = (j * W + i) * 4; return 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2] < 105; };
  const out = [];
  for (let n = 0; n < 8; n++) {
    const X0 = Math.round((n % cols) * cw), Y0 = Math.round(Math.floor(n / cols) * ch), X1 = Math.round(X0 + cw), Y1 = Math.round(Y0 + ch * 0.86);
    // Le carré = les colonnes et rangées où la pierre sombre couvre plus de la moitié.
    const cs = []; for (let i = X0; i < X1; i++) { let m = 0; for (let j = Y0; j < Y1; j++) if (sombre(i, j)) m++; if (m > (Y1 - Y0) * 0.5) cs.push(i); }
    const rs = []; for (let j = Y0; j < Y1; j++) { let m = 0; for (let i = X0; i < X1; i++) if (sombre(i, j)) m++; if (m > (X1 - X0) * 0.5) rs.push(j); }
    const R = 3, a = cs[0] + R, b = cs[cs.length - 1] - R, h0 = rs[0] + R, h1 = rs[rs.length - 1] - R;
    const cote = Math.min(b - a, h1 - h0);
    const s = document.createElement('canvas'); s.width = s.height = cote;
    s.getContext('2d').drawImage(im, a, h0, cote, cote, 0, 0, cote, cote);
    out.push({ a, h0, cote, webp: w.sortir(s, 'image/webp', 0.85) });
  }
  return out;
}, url('cases-murees.jpg'));
murs.forEach((r, i) => { ecrire(path.join(JEU, `murs/mur-${i}.webp`), r.webp); console.log(`case murée ${i} : ${r.cote}×${r.cote} en (${r.a}, ${r.h0})`); });

// ---------- icône de l'application ----------
const app = await page.evaluate(async (src) => {
  const w = /** @type {any} */ (window);
  const { im } = await w.charger(src);
  const tirer = (t, marge) => {
    const c = document.createElement('canvas'); c.width = c.height = t; const k = c.getContext('2d');
    k.imageSmoothingQuality = 'high';
    if (marge) {
      // Masquable : le motif réduit dans les 80 % du centre, le mur agrandi et assombri autour.
      k.filter = 'blur(6px) brightness(.55)'; k.drawImage(im, -t * 0.1, -t * 0.1, t * 1.2, t * 1.2); k.filter = 'none';
      k.drawImage(im, t * 0.1, t * 0.1, t * 0.8, t * 0.8);
    } else k.drawImage(im, 0, 0, t, t);
    return c.toDataURL('image/png');
  };
  return { p192: tirer(192, false), p512: tirer(512, false), m512: tirer(512, true) };
}, url('icone-app.jpg'));
ecrire(path.join(JEU, 'icone-192.png'), app.p192);
ecrire(path.join(JEU, 'icone-512.png'), app.p512);
ecrire(path.join(JEU, 'icone-maskable-512.png'), app.m512);

// ---------- planche de contrôle : les arches mesurées, tracées sur chaque fond ----------
if (process.argv.includes('--controle')) {
  const html = AMBIANCES.map((a) => {
    const r = arches[a];
    return `<svg viewBox="0 0 360 168" width="720" height="336" style="margin:4px"><image href="${url(`${a}.jpg`)}" width="360" height="168"/>
      <rect x="${r.x0}" y="${r.y0}" width="${r.x1 - r.x0}" height="${r.y1 - r.y0}" fill="none" stroke="#0f0" stroke-width="1"/>
      ${r.torches.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="none" stroke="#0ff"/>`).join('')}
      <text x="6" y="14" fill="#fff" font-size="11">${a}</text></svg>`;
  }).join('');
  const pl = await nav.newPage({ viewport: { width: 1480, height: 400 } });
  await pl.setContent(`<body style="margin:0;background:#222">${html}</body>`);
  await pl.screenshot({ path: path.join(ici, '../../docs/crypte-arches.png'), fullPage: true });
}
await nav.close();

const fd = path.join(JEU, 'ui/dessins.js');
const js = fs.readFileSync(fd, 'utf8');
if (!js.includes('/*ARCHES*/')) throw new Error('repère /*ARCHES*/ absent de dessins.js');
fs.writeFileSync(fd, js.replace(/\/\*ARCHES\*\/[\s\S]*?\/\*FIN\*\//, `/*ARCHES*/${JSON.stringify({ arches, portes: formatPortes, objets: formatObjets })}/*FIN*/`));
console.log('arches et portes écrites dans dessins.js');
