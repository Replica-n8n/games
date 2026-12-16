// Planches des décors, icônes et cases murées PEINTS, dans le vrai jeu à la taille d'un Pixel :
//   docs/crypte-ecrans-peints.png : l'écran titre et la première salle de chaque difficulté ;
//   docs/crypte-portes-peintes.png : chaque fond avec ses trois portes (fermée, ouverte, grille).
// Échoue si une image du jeu ne se charge pas (réponse réseau autre que 200).
// Usage : node tools/crypte/planche-decors.mjs
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const srv = await servir(0, racine);
const nav = await chromium.launch({ args: ['--enable-gpu'] });
const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
let fautes = 0;
const vues = new Set();
page.on('pageerror', (e) => { console.log('erreur', e.message); fautes++; });
page.on('response', (r) => {
  if (/\/(decors|icones|murs)\/|icone-/.test(r.url())) { vues.add(r.url().split('/crypte/')[1]); if (r.status() !== 200) { console.log('FAUTE', r.status(), r.url()); fautes++; } }
});
await page.goto(srv.base + 'crypte/index.html');
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.waitForTimeout(600);
/** @type {string[]} */
const ecrans = ['data:image/png;base64,' + (await page.screenshot()).toString('base64')];
for (const dif of [1, 2, 3, 4]) {
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  await page.tap(`[data-dif="${dif}"]`);
  await page.waitForSelector('#voile:not([hidden])');
  await page.tap('#carte [data-b="0"]');
  await page.waitForTimeout(900);
  ecrans.push('data:image/png;base64,' + (await page.screenshot()).toString('base64'));
}
// Les trois portes sur chaque fond : le couloir posé directement dans #decor.
const boite = await page.evaluate(() => { const r = /** @type {HTMLElement} */ (document.getElementById('vue')).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
await page.evaluate(() => { /** @type {HTMLElement} */ (document.getElementById('bete')).style.visibility = 'hidden'; });
/** @type {string[]} */
const portes = [];
for (const amb of ['caves', 'crypte', 'catacombes', 'abime', 'salle']) {
  for (const p of ['fermee', 'ouverte', 'grille']) {
    await page.evaluate(async ({ amb, p }) => {
      const D = await import('./ui/dessins.js');
      /** @type {HTMLElement} */ (document.getElementById('decor')).innerHTML = D.couloir(/** @type {any} */ (p), amb);
    }, { amb, p });
    await page.waitForTimeout(250);
    portes.push('data:image/png;base64,' + (await page.screenshot({ clip: boite })).toString('base64'));
  }
}
const pl = await ctx.newPage();
await pl.setViewportSize({ width: 2000, height: 800 });
await pl.setContent(`<body style="margin:0;background:#1a1410;padding:10px;display:grid;grid-template-columns:repeat(5,1fr);gap:10px">${ecrans.map((s) => `<img src="${s}" style="width:100%">`).join('')}</body>`);
await pl.screenshot({ path: path.join(racine, 'docs/crypte-ecrans-peints.png'), fullPage: true });
await pl.setViewportSize({ width: 1500, height: 800 });
await pl.setContent(`<body style="margin:0;background:#1a1410;padding:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${portes.map((s) => `<img src="${s}" style="width:100%">`).join('')}</body>`);
await pl.screenshot({ path: path.join(racine, 'docs/crypte-portes-peintes.png'), fullPage: true });
await nav.close();
await srv.arreter();
console.log(`${vues.size} images peintes chargées : ${[...vues].sort().join(', ')}`);
console.log(fautes ? `${fautes} faute(s)` : 'Aucune faute');
process.exit(fautes ? 1 : 0);
