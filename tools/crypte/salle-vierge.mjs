// La salle VIDE à repeindre par Julie (ni objet, ni torche, ni monstre) et son calque guide.
// Usage : node tools/crypte/salle-vierge.mjs -> docs/crypte-salle/salle-vierge.png, salle-guide.png
// Les zones du guide viennent de mesure-vue.mjs (unités du couloir, viewBox 360 × 168).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { couloirPeint } from './decor-peint.mjs';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dos = path.join(racine, 'docs/crypte-salle');
fs.mkdirSync(dos, { recursive: true });
const K = 6, W = 360 * K, H = 168 * K;
const nu = couloirPeint('aucune', { ambiance: 'crypte', graine: 11, nu: true, forme: 'ronde', id: 'v' });
const zone = (/** @type {number[]} */ [x0, y0, x1, y1], /** @type {string} */ c, /** @type {string} */ t, plein = true, ty = 0) =>
  `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${plein ? c : 'none'}" fill-opacity=".28" stroke="${c}" stroke-width=".8"/>`
  + `<text x="${x0 + 2}" y="${(ty || y0) + 5.5}" fill="#fff" font-size="5" font-family="system-ui" font-weight="700" stroke="#000" stroke-width="1.2" paint-order="stroke">${t}</text>`;
const guide = `<svg viewBox="0 0 360 168" xmlns="http://www.w3.org/2000/svg" style="position:absolute;inset:0;width:100%;height:100%">
<rect width="360" height="168" fill="#000" opacity=".35"/>
<g stroke="#7fd4ff" stroke-width=".5" fill="none" stroke-dasharray="2 1.5"><path d="M0 0 L108 51.6 M360 0 L252 51.6 M0 168 L108 120.4 M360 168 L252 120.4"/><rect x="108" y="51.6" width="144" height="68.8"/></g>
<circle cx="180" cy="86" r="1.6" fill="#7fd4ff"/><text x="183" y="84" fill="#7fd4ff" font-size="4.5" font-family="system-ui" stroke="#000" stroke-width="1" paint-order="stroke">point de fuite</text>
${zone([65, 0, 295, 168], '#46e07a', 'TOUJOURS VISIBLE (x 65 à 295)', false, 160)}
${zone([0, 0, 360, 168], '#ffd34a', 'PEINDRE QUAND MÊME JUSQU\'AU BORD (petits écrans, écran titre)', false, 2)}
${zone([66, 0, 296, 30], '#ff6a6a', 'cœurs, salles, score, menu : haut calme et sombre', true, 9)}
${zone([108, 26, 252, 50], '#ff6a6a', 'nom du monstre et sa barre de vie', true)}
${zone([114, 57, 212, 158], '#c77dff', 'LE MONSTRE (pieds à y 158)', true, 60)}
${zone([206, 134, 296, 166], '#ff6a6a', 'objets', true)}
${zone([141, 70, 219, 121], '#7fd4ff', 'PORTE', false, 112)}
</svg>`;
const nav = await chromium.launch({ args: ['--enable-gpu'] });
const page = await nav.newPage({ viewport: { width: W, height: H } });
const poser = (/** @type {string} */ extra) => page.setContent(`<body style="margin:0;width:${W}px;height:${H}px;position:relative;overflow:hidden"><div style="position:absolute;inset:0">${nu.replace('<svg class="decor"', '<svg style="position:absolute;inset:0;width:100%;height:100%"')}</div>${extra}</body>`);
await poser('');
await page.screenshot({ path: path.join(dos, 'salle-vierge.png') });
await poser(guide);
await page.screenshot({ path: path.join(dos, 'salle-guide.png') });
await nav.close();
console.log(`${W} × ${H} : docs/crypte-salle/salle-vierge.png, salle-guide.png`);
