// Planches vierges à donner au générateur d'images de Julie (avec le texte de
// docs/crypte-salle/PROMPTS.md) : une case pointillée par élément, son nom dessous.
// Les pointillés ne sont qu'un guide : l'image rendue ne doit pas les garder.
// Usage : node tools/crypte/planches-vierges.mjs -> docs/crypte-salle/vierge-*.png
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url));
const SORTIE = path.join(ici, '../../docs/crypte-salle');
const FOND = '#8a8a8a'; // gris uni, comme les planches de gardiens qui se détouraient bien

/** Une planche : largeur, hauteur, colonnes, cases (nom), carré ou non, fond de case plein. */
const PLANCHES = {
  'vierge-icones': {
    w: 2400, h: 1800, cols: 4,
    noms: ['1 Gemme', '2 Clé', '3 Coffre', '4 Cœur plein', '5 Cœur vide', '6 Lanterne', '7 Parchemin',
      '8 Potion', '9 Cadenas de la clé (or)', '10 Cadenas du monstre (fer griffé)', '11 Cadenas salle refermée'],
  },
  'vierge-fonds-cases': {
    w: 2400, h: 1800, cols: 4, plein: true,
    noms: ['1 Caves', '2 Crypte', '3 Catacombes', '4 Abîme', '5 Caves (variante)', '6 Crypte (variante)',
      '7 Catacombes (variante)', '8 Abîme (variante)'],
  },
  'vierge-details-cases': {
    w: 2400, h: 1800, cols: 4,
    noms: ['1 Crâne', '2 Torche', '3 Toile d’araignée', '4 Bougies', '5 Chaîne', '6 Fissure et mousse',
      '7 Os croisés', '8 Soupirail'],
  },
};

function svg({ w, h, cols, noms, plein }) {
  const rangs = Math.ceil(noms.length / cols);
  const cw = w / cols, ch = h / rangs;
  const libH = 70; // place du nom sous la case
  const cote = Math.min(cw * 0.8, (ch - libH) * 0.86);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${FOND}"/>`;
  noms.forEach((nom, i) => {
    const cx = (i % cols + 0.5) * cw, y0 = Math.floor(i / cols) * ch + (ch - libH - cote) / 2;
    s += `<rect x="${cx - cote / 2}" y="${y0}" width="${cote}" height="${cote}" rx="18" fill="${plein ? '#6f6f6f' : 'none'}"
      stroke="#d8d8d8" stroke-width="5" stroke-dasharray="26 18"/>`;
    s += `<text x="${cx}" y="${y0 + cote + 52}" text-anchor="middle" font-family="Georgia, serif" font-size="40" fill="#f2f2f2">${nom}</text>`;
  });
  return s + '</svg>';
}

const nav = await chromium.launch();
const page = await nav.newPage();
for (const [nom, p] of Object.entries(PLANCHES)) {
  await page.setViewportSize({ width: p.w, height: p.h });
  await page.setContent(`<body style="margin:0">${svg(p)}</body>`);
  await page.screenshot({ path: path.join(SORTIE, `${nom}.png`), clip: { x: 0, y: 0, width: p.w, height: p.h } });
  console.log(`${nom}.png : ${p.w}×${p.h}, ${p.noms.length} cases`);
}
// L'icône de l'application : carré opaque, le rond de 80 % où doit tenir le motif.
await page.setViewportSize({ width: 1024, height: 1024 });
await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
  <rect width="1024" height="1024" fill="${FOND}"/>
  <circle cx="512" cy="512" r="410" fill="none" stroke="#d8d8d8" stroke-width="6" stroke-dasharray="30 20"/>
  <text x="512" y="70" text-anchor="middle" font-family="Georgia, serif" font-size="40" fill="#f2f2f2">Motif dans le rond</text></svg></body>`);
await page.screenshot({ path: path.join(SORTIE, 'vierge-icone-app.png'), clip: { x: 0, y: 0, width: 1024, height: 1024 } });
console.log('vierge-icone-app.png : 1024×1024');
await nav.close();
