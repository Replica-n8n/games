// Planche des gardiens PEINTS dans le vrai couloir, à la taille d'un Pixel : chaque gardien de
// PORTRAITS en trois états (debout, battu, ombre), posé dans #bete avec les classes du jeu.
// Usage : node tools/crypte/planche-peints.mjs [id,id...] -> docs/crypte-gardiens-peints.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const D = await import(new URL('../../crypte/ui/dessins.js', import.meta.url).href);
const choix = process.argv[2] ? process.argv[2].split(',') : null;
const liste = Object.entries(D.PORTRAITS).filter(([, id]) => !choix || choix.includes(id));
const srv = await servir(0, racine);
const nav = await chromium.launch({ args: ['--enable-gpu'] });
const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
let fautes = 0;
page.on('pageerror', (e) => { console.log('erreur', e.message); fautes++; });
await page.goto(srv.base + 'crypte/index.html');
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.tap('[data-dif="1"]');
await page.waitForSelector('#voile:not([hidden])');
await page.tap('#carte [data-b="0"]');
await page.waitForTimeout(500);
const boite = await page.evaluate(() => { const r = /** @type {HTMLElement} */ (document.getElementById('vue')).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
/** @type {string[]} */
const imgs = [];
for (const [nom, id] of liste) {
  for (const etat of ['normal', 'battu', 'ombre']) {
    const f = D.format(nom);
    const ok = await page.evaluate(({ nom, id, etat, f }) => new Promise((r) => {
      const b = /** @type {HTMLElement} */ (document.getElementById('bete'));
      b.style.aspectRatio = f ? String(f) : '';
      b.innerHTML = `<img class="peint" src="gardiens/${id}-${etat}.png" alt="">`;
      b.className = 'bete peinte' + (etat === 'battu' ? ' mort' : etat === 'ombre' ? ' ombre' : '');
      /** @type {HTMLElement} */ (document.querySelector('#cible .nom') || document.body).textContent = etat === 'ombre' ? '???' : nom;
      const im = /** @type {HTMLImageElement} */ (b.querySelector('img'));
      im.onload = () => r(im.naturalWidth > 0); im.onerror = () => r(false);
    }), { nom, id, etat, f });
    if (!ok) { console.log(`FAUTE : ${id}-${etat} ne charge pas`); fautes++; }
    await page.waitForTimeout(150);
    imgs.push('data:image/png;base64,' + (await page.screenshot({ clip: boite })).toString('base64'));
  }
}
const pl = await ctx.newPage();
await pl.setViewportSize({ width: 1200, height: 800 });
await pl.setContent(`<body style="margin:0;background:#1a1410;padding:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${imgs.map((s) => `<img src="${s}" style="width:100%">`).join('')}</body>`);
await pl.screenshot({ path: path.join(racine, 'docs/crypte-gardiens-peints.png'), fullPage: true });
await nav.close();
await srv.arreter();
console.log(fautes ? `${fautes} faute(s)` : `Aucune faute, ${liste.length} gardiens`);
fs.existsSync; process.exit(fautes ? 1 : 0);
