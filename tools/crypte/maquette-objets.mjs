// MAQUETTE (rien dans le jeu) : trois façons de poser les objets peints dans le couloir, sur les
// quatre fonds, dans le vrai écran à la taille d'un Pixel, monstre compris.
//   A « Sobre »      : un objet au mur du fond, un au sol devant à gauche.
//   B « Habité »     : deux au mur (de chaque côté de l'arche), deux au sol.
//   C « Par lieu »   : comme B, mais chaque fond a SES objets (tonneaux aux caves, os aux catacombes…).
// Usage : node tools/crypte/maquette-objets.mjs -> docs/crypte-objets-maquette.png
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
/** Places, en unités du couloir (360 × 168) : centre x, bas y, hauteur. */
const PLACES = {
  murG: [104, 108, 36], murD: [234, 106, 38],
  solG: [86, 163, 32], solD: [262, 131, 24],
};
const PROPOSITIONS = {
  A: { caves: [['murG', 'chaines'], ['solG', 'tonneaux']], crypte: [['murG', 'banniere-rouge'], ['solG', 'coffre']],
    catacombes: [['murG', 'niche-1'], ['solG', 'os']], abime: [['murD', 'chaines'], ['solG', 'debris']] },
  B: { caves: [['murG', 'banniere-rouge'], ['murD', 'chaines'], ['solG', 'tonneaux'], ['solD', 'sac-caisse']],
    crypte: [['murG', 'niche-1'], ['murD', 'banniere-violette'], ['solG', 'coffre'], ['solD', 'bougies']],
    catacombes: [['murG', 'banniere-violette'], ['murD', 'niche-2'], ['solG', 'debris'], ['solD', 'os']],
    abime: [['murG', 'chaines'], ['murD', 'banniere-rouge'], ['solG', 'sac-caisse'], ['solD', 'debris']] },
  C: { caves: [['murG', 'chaines'], ['murD', 'chaines'], ['solG', 'tonneaux'], ['solD', 'sac-caisse']],
    crypte: [['murG', 'banniere-rouge'], ['murD', 'banniere-violette'], ['solG', 'coffre'], ['solD', 'bougies']],
    catacombes: [['murG', 'niche-1'], ['murD', 'niche-2'], ['solG', 'os'], ['solD', 'bougies']],
    abime: [['murG', 'chaines'], ['murD', 'banniere-violette'], ['solG', 'debris'], ['solD', 'os']] },
};
const DIF = { caves: 1, crypte: 2, catacombes: 3, abime: 4 };

const srv = await servir(0, racine);
const nav = await chromium.launch({ args: ['--enable-gpu'] });
const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('erreur', e.message));
await page.goto(srv.base + 'crypte/index.html');
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.tap('[data-dif="1"]');
await page.waitForSelector('#voile:not([hidden])');
await page.tap('#carte [data-b="0"]');
await page.waitForTimeout(800);
const boite = await page.evaluate(() => { const r = /** @type {HTMLElement} */ (document.getElementById('vue')).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
/** @type {string[]} */
const imgs = [];
for (const [lettre, prop] of Object.entries(PROPOSITIONS)) {
  for (const [amb, liste] of Object.entries(prop)) {
    await page.evaluate(async ({ amb, liste, PLACES }) => {
      const D = await import('./ui/dessins.js');
      const F = /** @type {any} */ (D).FORMATS_DECOR;
      const el = /** @type {HTMLElement} */ (document.getElementById('decor'));
      el.innerHTML = D.couloir('fermee', amb);
      const svg = /** @type {SVGSVGElement} */ (el.querySelector('svg'));
      const ombre = svg.querySelector('ellipse');
      for (const [place, id] of liste) {
        const [cx, by, h] = PLACES[place], w = h * F[id];
        const im = document.createElementNS('http://www.w3.org/2000/svg', 'image');
        im.setAttribute('href', `decors/objet-${id}.webp`);
        im.setAttribute('x', String(cx - w / 2)); im.setAttribute('y', String(by - h)); im.setAttribute('width', String(w)); im.setAttribute('height', String(h));
        svg.insertBefore(im, ombre);
      }
    }, { amb, liste, PLACES });
    await page.waitForTimeout(300);
    imgs.push(`<figure style="margin:0"><img src="data:image/png;base64,${(await page.screenshot({ clip: boite })).toString('base64')}" style="width:100%"><figcaption>${lettre} · ${amb} (${DIF[amb]})</figcaption></figure>`);
  }
}
const pl = await ctx.newPage();
await pl.setViewportSize({ width: 2000, height: 800 });
const titres = { A: 'A « Sobre » : 2 objets', B: 'B « Habité » : 4 objets mélangés', C: 'C « Par lieu » : 4 objets propres à chaque fond' };
await pl.setContent(`<body style="margin:0;background:#1a1410;padding:12px;color:#f2e6c8;font:26px Georgia,serif">${Object.keys(PROPOSITIONS).map((l, i) => `<h2 style="margin:14px 0 8px">${titres[l]}</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;font-size:20px">${imgs.slice(i * 4, i * 4 + 4).join('')}</div>`).join('')}</body>`);
await pl.screenshot({ path: path.join(racine, 'docs/crypte-objets-maquette.png'), fullPage: true });
await nav.close();
await srv.arreter();
console.log('docs/crypte-objets-maquette.png');
