// Icônes de Lettres & Dragons, piste D « La grille de pierre » (choisie par Julie le
// 2026-12-14 sur docs/crypte-icones-pistes.png) : un coin de mots fléchés, une case
// définition et sa flèche, un mur à crâne, une torche, les lettres de CRYPTE.
// Usage : node tools/crypte/icones.mjs
//   → crypte/icone-192.png, icone-512.png, icone-maskable-512.png, docs/crypte-icone.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mur } from '../../crypte/ui/dessins.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '../..');
const sortie = path.join(racine, 'crypte');
const cinzel = fs.readFileSync(path.join(sortie, 'polices/cinzel.woff2')).toString('base64');
const sans = (/** @type {string} */ svg) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');

/** Une case de la grille : x, y en cases (0 à 2), contenu dessiné dans un carré de 140. */
const C = 140, G = 8;
const pos = (/** @type {number} */ i) => i * (C + G);

const dalle = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ l) =>
  `<g transform="translate(${pos(x)} ${pos(y)})"><rect width="${C}" height="${C}" rx="16" fill="#1c1410"/>
   <rect x="5" y="5" width="${C - 10}" height="${C - 10}" rx="13" fill="url(#dalle)"/>
   <path d="M14 12 H${C - 14}" stroke="#fffaf0" stroke-width="4" stroke-linecap="round" opacity=".8"/>
   <text x="${C / 2}" y="${C / 2}" dy=".36em" text-anchor="middle" font-family="Cinzel" font-weight="800" font-size="96" fill="#2a2018">${l}</text></g>`;

const definition = (/** @type {number} */ x, /** @type {number} */ y) =>
  `<g transform="translate(${pos(x)} ${pos(y)})"><rect width="${C}" height="${C}" rx="16" fill="#1c1410"/>
   <rect x="5" y="5" width="${C - 10}" height="${C - 10}" rx="13" fill="url(#def)"/>
   <path d="M26 40 H100 M26 62 H86" stroke="#7a4a1e" stroke-width="9" stroke-linecap="round" opacity=".55"/>
   <path d="M78 84 L118 104 L78 124 Z" fill="#7a3b12" stroke="#1c1410" stroke-width="5" stroke-linejoin="round"/></g>`;

const pierre = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ n) =>
  `<g transform="translate(${pos(x)} ${pos(y)})"><clipPath id="m${n}"><rect width="${C}" height="${C}" rx="16"/></clipPath>
   <g clip-path="url(#m${n})"><g transform="scale(${C / 48})">${sans(mur(n))}</g></g></g>`;

/** @param {number} echelle  1 = pleine icône ; plus petit pour la zone sûre de l'icône ronde */
const icone = (echelle) => {
  const L = 3 * C + 2 * G;
  const d = (512 - L * echelle) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs>
  <style>@font-face{font-family:Cinzel;src:url(data:font/woff2;base64,${cinzel})}</style>
  <linearGradient id="dalle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf3de"/><stop offset="1" stop-color="#dcc79a"/></linearGradient>
  <linearGradient id="def" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#e0a24a"/></linearGradient>
  <radialGradient id="fond" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#3a3028"/><stop offset="1" stop-color="#14100d"/></radialGradient>
</defs>
<rect width="512" height="512" fill="url(#fond)"/>
<g transform="translate(${d} ${d}) scale(${echelle})">
  ${pierre(0, 0, 0)}${definition(1, 0)}${pierre(2, 0, 1)}
  ${dalle(0, 1, 'C')}${dalle(1, 1, 'R')}${dalle(2, 1, 'Y')}
  ${dalle(0, 2, 'P')}${dalle(1, 2, 'T')}${dalle(2, 2, 'E')}
</g></svg>`;
};

const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 512, height: 512 } });
/** @param {string} svg @param {number} taille @param {string} fichier */
async function rendre(svg, taille, fichier) {
  await p.setViewportSize({ width: taille, height: taille });
  await p.setContent(`<style>*{margin:0}svg{display:block;width:${taille}px;height:${taille}px}</style>${svg}`);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(100);
  await p.screenshot({ path: fichier });
}
// Pleine : la grille touche presque les bords (les coins arrondis du lanceur rognent le fond).
await rendre(icone(0.9), 512, path.join(sortie, 'icone-512.png'));
await rendre(icone(0.9), 192, path.join(sortie, 'icone-192.png'));
// Ronde (maskable) : tout dans le cercle de 80 % du lanceur Android.
await rendre(icone(0.66), 512, path.join(sortie, 'icone-maskable-512.png'));

// Contrôle : en grand, en rond (le Pixel découpe la maskable en rond) et à 58 px.
const img = (/** @type {string} */ f) => 'data:image/png;base64,' + fs.readFileSync(path.join(sortie, f)).toString('base64');
// Android ne montre de l'icône ronde que le disque central (80 %) : l'aperçu découpe pareil.
const rond = (/** @type {number} */ t) => `<div style="width:${t}px;height:${t}px;border-radius:50%;overflow:hidden;flex:none"><img src="${img('icone-maskable-512.png')}" width="${t * 1.25}" style="margin:${-t * 0.125}px"></div>`;
await p.setViewportSize({ width: 900, height: 330 });
await p.setContent(`<body style="margin:0;padding:24px;background:#ece7dc;display:flex;gap:30px;align-items:center;font:15px sans-serif">
<img src="${img('icone-512.png')}" width="260" style="border-radius:56px">
${rond(260)}
<div style="padding:26px;border-radius:24px;background:linear-gradient(#3b5d7a,#7b5e8a);display:flex;gap:22px">
${rond(58)}<img src="${img('icone-192.png')}" width="58" style="border-radius:14px"></div></body>`);
await p.screenshot({ path: path.join(racine, 'docs/crypte-icone.png') });
await nav.close();
