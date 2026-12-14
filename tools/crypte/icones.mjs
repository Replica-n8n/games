// Icônes de Crypte des Mots : le couloir, la porte ouverte, une dalle gravée d'un « C ».
// Usage : node tools/crypte/icones.mjs  →  crypte/icone-192.png, icone-512.png, icone-maskable-512.png
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { couloir, cle } from '../../crypte/ui/dessins.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const sortie = path.join(ici, '../../crypte');
const cinzel = fs.readFileSync(path.join(ici, '../../crypte/polices/cinzel.woff2')).toString('base64');

/** @param {number} marge  part du bord laissée libre (icône maskable : zone sûre) */
const page = (marge) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Cinzel;src:url(data:font/woff2;base64,${cinzel})}
*{margin:0}html,body{width:512px;height:512px;background:#100d0b;overflow:hidden}
.d{position:absolute;inset:0}.d svg{width:100%;height:100%}
.dalle{position:absolute;left:50%;top:50%;width:${Math.round(230 * (1 - marge))}px;aspect-ratio:1;transform:translate(-50%,-10%);border-radius:14%;
background:linear-gradient(#f8efd8,#e3d2a8);box-shadow:0 0 0 ${Math.round(12 * (1 - marge))}px #3b3128,0 18px 40px #000;display:grid;place-items:center;
font:800 ${Math.round(170 * (1 - marge))}px/1 Cinzel,serif;color:#2a2018}
.cle{position:absolute;right:-12%;bottom:-12%;width:42%;height:42%;filter:drop-shadow(0 3px 4px #000)}
</style><div class="d">${couloir('ouverte')}</div>
<div class="dalle">C<div class="cle">${cle()}</div></div>`;

const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 512, height: 512 } });
for (const [fichier, marge, taille] of [['icone-512.png', 0, 512], ['icone-maskable-512.png', 0.22, 512], ['icone-192.png', 0, 192]]) {
  await p.setViewportSize({ width: 512, height: 512 });
  await p.setContent(page(/** @type {number} */ (marge)));
  await p.evaluate(() => document.fonts.ready);
  const buf = await p.screenshot({ type: 'png' });
  if (taille === 512) { await p.screenshot({ path: path.join(sortie, /** @type {string} */ (fichier)) }); continue; }
  await p.setContent(`<style>*{margin:0}</style><img src="data:image/png;base64,${buf.toString('base64')}" width="${taille}" height="${taille}">`);
  await p.setViewportSize({ width: /** @type {number} */ (taille), height: /** @type {number} */ (taille) });
  await p.screenshot({ path: path.join(sortie, /** @type {string} */ (fichier)) });
}
await nav.close();
