// La Sirène de la planche 2 ressemblait à l'Ariel de Disney (cheveux rouges, coquillages, queue
// verte). On ne la REDESSINE pas (règle de Julie) : on RECOLORE son image pixel par pixel, par
// teinte. Cheveux (rouges, très saturés), peau (orangée, peu saturée), écailles et coquillages
// (vert d'eau), yeux (vert d'eau, dans la tête : le haut de la figure).
// Usage : node tools/crypte/retouche-sirene.mjs           -> docs/crypte-sirene-variantes.png
//         node tools/crypte/retouche-sirene.mjs <variante> -> réécrit crypte/gardiens/sirene-*.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dos = path.join(racine, 'crypte/gardiens');
/** Teintes cibles [teinte°, saturation, facteur de luminosité] par partie. */
export const VARIANTES = {
  noyee: { nom: 'La noyée', cheveux: [150, 0.45, 0.45], peau: [185, 0.12, 0.95], ecailles: [265, 0.35, 0.55], yeux: [60, 1, 1.25] },
  abysses: { nom: 'Les abysses', cheveux: [220, 0.35, 0.3], peau: [200, 0.08, 1.05], ecailles: [350, 0.55, 0.6], yeux: [0, 1, 1.15] },
  tempete: { nom: 'La tempête', cheveux: [0, 0, 0.92], peau: [210, 0.18, 0.85], ecailles: [215, 0.45, 0.5], yeux: [195, 1, 1.4] },
};
const choix = process.argv[2];
// L'original est gardé à côté, pour pouvoir toujours repartir de lui.
for (const e of ['normal', 'battu']) {
  const o = path.join(racine, `tools/crypte/donnees/gardiens/sirene-${e}-origine.png`);
  if (!fs.existsSync(o)) fs.copyFileSync(path.join(dos, `sirene-${e}.png`), o);
}
const nav = await chromium.launch();
const page = await nav.newPage();
/** @param {string} etat @param {any} v */
const retoucher = (etat, v) => page.evaluate(async ({ src, v }) => {
  const im = new Image(); im.src = src; await im.decode();
  const W = im.width, H = im.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')); x.drawImage(im, 0, 0);
  const img = x.getImageData(0, 0, W, H), d = img.data;
  let top = H; for (let j = 0; j < H && top === H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] > 100) { top = j; break; }
  const tete = top + (H - top) * 0.3;
  const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2; if (M === m) return [0, 0, l]; const dd = M - m, s = l > 0.5 ? dd / (2 - M - m) : dd / (M + m); let h = M === r ? (g - b) / dd + (g < b ? 6 : 0) : M === g ? (b - r) / dd + 2 : (r - g) / dd + 4; return [h * 60, s, l]; };
  const rgb = (h, s, l) => { h /= 360; const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0) * 255, f(8) * 255, f(4) * 255]; };
  // 1) Classe de chaque pixel (0 rien, 1 cheveux, 2 peau, 3 écailles, 4 yeux), puis 2) lissage :
  // un pixel orangé prend la classe la plus fréquente autour de lui (sinon cheveux et peau se
  // mélangeaient en taches).
  const cl = new Uint8Array(W * H), T = new Float32Array(W * H * 3);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const p = j * W + i, k = p * 4; if (d[k + 3] === 0) continue;
    const [h, s, l] = hsl(d[k], d[k + 1], d[k + 2]); T[p * 3] = h; T[p * 3 + 1] = s; T[p * 3 + 2] = l;
    const orange = (h < 33 || h > 340) && s > 0.12; // les étoiles d'or (~45°) restent dorées
    if (orange) cl[p] = s > 0.42 && l < 0.66 ? 1 : l > 0.5 ? 2 : 1;
    else if (h >= 145 && h < 215 && s > 0.08) cl[p] = j < tete ? 4 : 3; // jusqu'au bout pâle des nageoires
  }
  const lisse = new Uint8Array(cl), R = 3;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const p = j * W + i; if (cl[p] !== 1 && cl[p] !== 2) continue;
    let n1 = 0, n2 = 0;
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const q = (j + b) * W + i + a; if (q < 0 || q >= W * H) continue; if (cl[q] === 1) n1++; else if (cl[q] === 2) n2++; }
    lisse[p] = n1 >= n2 ? 1 : 2;
  }
  const cibles = [null, v.cheveux, v.peau, v.ecailles, v.yeux];
  for (let p = 0; p < W * H; p++) {
    const cible = cibles[lisse[p]]; if (!cible) continue;
    const s = T[p * 3 + 1], l = T[p * 3 + 2], k = p * 4;
    const [r, g, b] = rgb(cible[0], cible[1] * Math.min(1, s * 1.4 + 0.2), Math.min(0.95, l * cible[2]));
    d[k] = r; d[k + 1] = g; d[k + 2] = b;
  }
  x.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}, { src: 'data:image/png;base64,' + fs.readFileSync(path.join(racine, `tools/crypte/donnees/gardiens/sirene-${etat}-origine.png`)).toString('base64'), v });

if (choix) {
  const v = /** @type {any} */ (VARIANTES)[choix];
  if (!v) throw new Error(`variante inconnue : ${choix}`);
  for (const e of ['normal', 'battu']) fs.writeFileSync(path.join(dos, `sirene-${e}.png`), Buffer.from((await retoucher(e, v)).split(',')[1], 'base64'));
  console.log(`Sirène « ${v.nom} » écrite (l'ombre ne change pas : même silhouette).`);
} else {
  const cases = [['Original', 'data:image/png;base64,' + fs.readFileSync(path.join(racine, 'tools/crypte/donnees/gardiens/sirene-normal-origine.png')).toString('base64'), 'data:image/png;base64,' + fs.readFileSync(path.join(racine, 'tools/crypte/donnees/gardiens/sirene-battu-origine.png')).toString('base64')]];
  for (const [id, v] of Object.entries(VARIANTES)) cases.push([`${v.nom} (${id})`, await retoucher('normal', v), await retoucher('battu', v)]);
  await page.setViewportSize({ width: 1400, height: 760 });
  await page.setContent(`<body style="margin:0;background:#1a1410;color:#f0e0c0;font:600 18px system-ui;display:flex;gap:10px;padding:10px">${cases.map(([t, a, b]) => `<div style="flex:1;text-align:center"><div style="margin-bottom:6px">${t}</div><div style="background:radial-gradient(#3a2f26,#15100c);padding:8px;border-radius:8px"><img src="${a}" style="width:100%"><img src="${b}" style="width:100%"></div></div>`).join('')}</body>`);
  await page.screenshot({ path: path.join(racine, 'docs/crypte-sirene-variantes.png'), fullPage: true });
  console.log('docs/crypte-sirene-variantes.png');
}
await nav.close();
