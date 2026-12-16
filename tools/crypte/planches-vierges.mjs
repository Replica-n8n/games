// Planches « à repeindre » pour le générateur d'images de Julie (avec docs/crypte-salle/PROMPTS.md) :
// les VRAIS dessins actuels du jeu (crypte/ui/dessins.js), chacun seul dans sa case, sur un gris
// uni, son nom dessous. Le générateur les retravaille au lieu d'inventer (une planche vide
// le laissait tout réinventer, Julie, 2026-12-16).
// Usage : node tools/crypte/planches-vierges.mjs -> docs/crypte-salle/a-repeindre-*.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as D from '../../crypte/ui/dessins.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const SORTIE = path.join(ici, '../../docs/crypte-salle');
const FOND = '#8a8a8a'; // gris uni, comme les planches de gardiens qui se détouraient bien

/** Un SVG du jeu agrandi dans une boîte carrée (taille en px de la planche). */
const dans = (/** @type {string} */ svg, /** @type {number} */ t) => svg.replace('<svg ', `<svg width="${t}" height="${t}" `);

const PLANCHES = {
  'a-repeindre-icones': {
    w: 2400, h: 1800, cols: 4, rempli: 0.82,
    cases: [
      ['1 Gemme', D.gemme()], ['2 Clé', D.cle()], ['3 Coffre', D.coffre()], ['4 Cœur plein', D.coeur(true)],
      ['5 Cœur vide', D.coeur(false)], ['6 Lanterne', D.lanterne()], ['7 Parchemin', D.parchemin()], ['8 Potion', D.potion()],
      ['9 Cadenas de la clé', D.cadenas('cle')], ['10 Cadenas du monstre', D.cadenas('monstre')], ['11 Cadenas salle refermée', D.cadenas('ferme')],
    ],
  },
  'a-repeindre-cases-murees': {
    w: 2400, h: 1800, cols: 4, rempli: 1,
    cases: ['1 Crâne', '2 Torche', '3 Toile d’araignée', '4 Bougies', '5 Chaîne', '6 Fissure et mousse', '7 Os croisés', '8 Soupirail']
      .map((nom, i) => [nom, D.mur(i * 9)]), // i * 9 : le détail i (8 détails), une teinte de pierre différente
  },
};

function html({ w, h, cols, cases, rempli }) {
  const rangs = Math.ceil(cases.length / cols);
  const cw = w / cols, ch = h / rangs, libH = 70;
  const cote = Math.min(cw * 0.78, (ch - libH) * 0.84);
  let s = `<div style="position:relative;width:${w}px;height:${h}px;background:${FOND}">`;
  cases.forEach(([nom, svg], i) => {
    const cx = (i % cols + 0.5) * cw, y0 = Math.floor(i / cols) * ch + (ch - libH - cote) / 2;
    const t = cote * rempli;
    s += `<div style="position:absolute;left:${cx - t / 2}px;top:${y0 + (cote - t) / 2}px;width:${t}px;height:${t}px;display:flex;align-items:center;justify-content:center">${dans(svg, t)}</div>`;
    s += `<div style="position:absolute;left:${cx - cw / 2}px;width:${cw}px;top:${y0 + cote + 14}px;text-align:center;font:40px Georgia,serif;color:#f2f2f2">${nom}</div>`;
  });
  return s + '</div>';
}

const nav = await chromium.launch();
const page = await nav.newPage();
for (const [nom, p] of Object.entries(PLANCHES)) {
  await page.setViewportSize({ width: p.w, height: p.h });
  await page.setContent(`<body style="margin:0">${html(p)}</body>`);
  await page.screenshot({ path: path.join(SORTIE, `${nom}.png`), clip: { x: 0, y: 0, width: p.w, height: p.h }, animations: 'disabled' });
  console.log(`${nom}.png : ${p.w}×${p.h}, ${p.cases.length} cases`);
}
await nav.close();
// L'icône de l'application telle qu'elle est aujourd'hui.
fs.copyFileSync(path.join(ici, '../../crypte/icone-512.png'), path.join(SORTIE, 'a-repeindre-icone-app.png'));
console.log('a-repeindre-icone-app.png : copie de crypte/icone-512.png');
