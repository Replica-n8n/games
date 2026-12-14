// Planche de pistes d'icône pour Lettres & Dragons : chaque piste en grand (carré et
// découpée en rond comme sur Android), puis toutes en petit sur un faux écran d'accueil.
// Usage : node tools/crypte/icones-pistes.mjs  →  docs/crypte-icones-pistes.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { couloir, cle, ratDesOssuaires, mur } from '../../crypte/ui/dessins.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '../..');
const b64 = (/** @type {string} */ f) => fs.readFileSync(path.join(racine, 'crypte/polices', f)).toString('base64');

const FOND = `<defs><radialGradient id="halo" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#4a3a2a"/><stop offset="1" stop-color="#120e0b"/></radialGradient>
<radialGradient id="feu" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd27a" stop-opacity=".9"/><stop offset=".5" stop-color="#ff9a3a" stop-opacity=".35"/><stop offset="1" stop-color="#ff8a20" stop-opacity="0"/></radialGradient>
<linearGradient id="dalle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf3de"/><stop offset="1" stop-color="#dcc79a"/></linearGradient>
<linearGradient id="def" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#e0a24a"/></linearGradient>
<linearGradient id="bois" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2414"/><stop offset=".5" stop-color="#5a3a20"/><stop offset="1" stop-color="#2a1a0e"/></linearGradient>
<linearGradient id="arche" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a6a58"/><stop offset="1" stop-color="#3e342a"/></linearGradient></defs>`;

/** Une dalle de lettre (carré cs, coin x,y). */
const dalle = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ cs, /** @type {string} */ l, fond = 'url(#dalle)', taille = 0.66) =>
  `<rect x="${x}" y="${y}" width="${cs}" height="${cs}" rx="${cs * 0.12}" fill="#1c1410"/>
   <rect x="${x + 5}" y="${y + 5}" width="${cs - 10}" height="${cs - 10}" rx="${cs * 0.1}" fill="${fond}"/>
   <text x="${x + cs / 2}" y="${y + cs / 2}" dy=".36em" text-anchor="middle" font-family="Cinzel" font-weight="800" font-size="${cs * taille}" fill="#2a2018">${l}</text>`;

const PISTES = [
  {
    nom: 'A · La dalle',
    idee: 'Une lettre gravée devant la porte ouverte du couloir, la clé à côté.',
    svg: `<svg viewBox="0 0 512 512">${FOND}<foreignObject width="512" height="512"><div xmlns="http://www.w3.org/1999/xhtml" style="width:512px;height:512px;position:relative">${couloir('ouverte').replace('<svg class="decor"', '<svg style="position:absolute;inset:0;width:100%;height:100%"')}</div></foreignObject>
      <circle cx="256" cy="200" r="150" fill="url(#feu)" opacity=".7"/>
      ${dalle(146, 170, 220, 'C', 'url(#dalle)', 0.7)}
      <g transform="translate(318 330) scale(2.6)">${cle().replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`,
  },
  {
    nom: 'B · Le gardien des os',
    idee: 'La tête du Rat des ossuaires, le premier monstre : le jeu a une mascotte.',
    svg: `<svg viewBox="0 0 512 512">${FOND}<rect width="512" height="512" fill="url(#halo)"/>
      <circle cx="256" cy="230" r="230" fill="url(#feu)" opacity=".45"/>
      <g transform="translate(6 40) scale(2.5)">${ratDesOssuaires().replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`,
  },
  {
    nom: 'C · La porte de la crypte',
    idee: 'Une porte en arc dans la pierre ; sur ses planches, MOTS gravé ; la serrure luit.',
    svg: `<svg viewBox="0 0 512 512">${FOND}<rect width="512" height="512" fill="url(#halo)"/>
      <path d="M86 512 V230 C86 110 426 110 426 230 V512 Z" fill="url(#arche)" stroke="#1c1410" stroke-width="10"/>
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = Math.PI * (1 - i / 6); return `<path d="M${256 + 170 * Math.cos(a)} ${232 - 120 * Math.sin(a)} L${256 + 128 * Math.cos(a)} ${232 - 92 * Math.sin(a)}" stroke="#1c1410" stroke-width="6"/>`; }).join('')}
      <path d="M128 512 V240 C128 150 384 150 384 240 V512 Z" fill="url(#bois)" stroke="#1c1410" stroke-width="8"/>
      <path d="M192 170 V512 M256 158 V512 M320 170 V512" stroke="#1e130a" stroke-width="5"/>
      <path d="M128 300 H384 M128 430 H384" stroke="#8a8f96" stroke-width="16"/><path d="M128 300 H384 M128 430 H384" stroke="#1c1410" stroke-width="3" opacity=".5"/>
      ${['M', 'O', 'T', 'S'].map((l, i) => `<text x="${160 + i * 64}" y="390" text-anchor="middle" font-family="Cinzel" font-weight="800" font-size="62" fill="#ffd27a" stroke="#1c1410" stroke-width="3" paint-order="stroke">${l}</text>`).join('')}
      <circle cx="256" cy="236" r="44" fill="url(#feu)"/>
      <path d="M256 214 a13 13 0 0 1 8 23 l6 26 h-28 l6 -26 a13 13 0 0 1 8 -23 z" fill="#1c1410"/><path d="M256 220 a8 8 0 0 1 4 14 l4 22 h-16 l4 -22 a8 8 0 0 1 4 -14 z" fill="#ffcf5a"/></svg>`,
  },
  {
    nom: 'D · La grille de pierre',
    idee: 'Un coin de mots fléchés : une définition (flèche), un mur à crâne, une torche, des lettres.',
    svg: `<svg viewBox="0 0 512 512">${FOND}<rect width="512" height="512" fill="#2a231d"/>
      <g transform="translate(40 40)">
        <g transform="scale(${144 / 48})">${mur(0).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
        <rect x="148" y="0" width="140" height="140" rx="14" fill="#1c1410"/><rect x="153" y="5" width="130" height="130" rx="12" fill="url(#def)"/>
        <text x="218" y="84" text-anchor="middle" font-size="64" fill="#7a3b12">▸</text>
        <g transform="translate(296 0) scale(${136 / 48})">${mur(1).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
        ${dalle(0, 148, 140, 'C')}${dalle(148, 148, 140, 'R')}${dalle(296, 148, 136, 'Y')}
        ${dalle(0, 296, 140, 'P')}${dalle(148, 296, 140, 'T', 'url(#dalle)')}${dalle(296, 296, 136, 'E')}
      </g></svg>`,
  },
];

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Cinzel;src:url(data:font/woff2;base64,${b64('cinzel.woff2')})}
@font-face{font-family:Inter;src:url(data:font/woff2;base64,${b64('inter.woff2')})}
body{margin:0;background:#ece7dc;font:16px/1.35 Inter;color:#2a2420;padding:28px}
.pistes{display:grid;grid-template-columns:repeat(4,330px);gap:28px}
h2{font:700 22px Inter;margin:0 0 4px}p{margin:0 0 12px;min-height:44px;color:#5a5048}
.duo{display:flex;gap:12px;align-items:end}
.ic svg{display:block;width:100%;height:100%}
.grand{width:200px;height:200px;border-radius:44px;overflow:hidden;box-shadow:0 6px 18px #0004}
.rond{width:110px;height:110px;border-radius:50%;overflow:hidden;box-shadow:0 4px 12px #0004}
.ecran{margin-top:34px;width:430px;padding:26px 22px 30px;border-radius:34px;background:linear-gradient(#3b5d7a,#7b5e8a);display:grid;grid-template-columns:repeat(4,1fr);gap:22px 10px;color:#fff;font:500 13px Inter}
.app{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}
.app .ic{width:58px;height:58px;border-radius:50%;overflow:hidden;box-shadow:0 2px 6px #0006}
.voisin{width:58px;height:58px;border-radius:50%}
</style>
<div class="pistes">${PISTES.map((p) => `<div><h2>${p.nom}</h2><p>${p.idee}</p><div class="duo"><div class="ic grand">${p.svg}</div><div class="ic rond">${p.svg}</div></div></div>`).join('')}</div>
<div style="display:flex;gap:40px;align-items:start">
<div class="ecran">${PISTES.map((p) => `<div class="app"><div class="ic">${p.svg}</div>${p.nom[0]}</div>`).join('')}
${['#e94b3c', '#2f9e66', '#f2b134', '#4a7bd0'].map((c, i) => `<div class="app"><div class="voisin" style="background:${c}"></div>${['Agenda', 'Messages', 'Photos', 'Météo'][i]}</div>`).join('')}</div>
<p style="margin-top:40px;max-width:520px">En bas, les quatre pistes à la taille d'une icône du Pixel (58 px), à côté d'applis ordinaires : c'est là qu'une icône doit se reconnaître d'un coup d'œil.</p></div>`;

const nav = await chromium.launch();
const page = await nav.newPage({ viewport: { width: 1480, height: 900 }, deviceScaleFactor: 1.5 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(racine, 'docs/crypte-icones-pistes.png'), fullPage: true });
await nav.close();
