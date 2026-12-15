// Que devient l'écran de jeu en paysage ? Taille des cases en portrait et en paysage, et capture.
// Usage : node tools/crypte/paysage.mjs -> docs/crypte-paysage.png
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const srv = await servir(0, racine);
const nav = await chromium.launch();
for (const [w, h, nom] of [[412, 915, 'portrait'], [915, 412, 'paysage']]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(srv.base + 'crypte/index.html');
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  await page.tap('[data-dif="1"]');
  await page.waitForSelector('#voile:not([hidden])');
  await page.tap('#carte [data-b="0"]');
  await page.waitForTimeout(600);
  const m = await page.evaluate(() => {
    const c = document.querySelector('#plateau button')?.getBoundingClientRect();
    const v = document.getElementById('vue')?.getBoundingClientRect();
    const k = document.getElementById('clavier')?.getBoundingClientRect();
    return { caseCss: c ? Math.round(c.width) : 0, vue: v ? [Math.round(v.width), Math.round(v.height)] : null, clavier: k ? [Math.round(k.width), Math.round(k.height)] : null, defile: document.documentElement.scrollHeight > innerHeight + 2 };
  });
  console.log(nom, JSON.stringify(m));
  await page.screenshot({ path: path.join(racine, `docs/crypte-${nom}.png`) });
  await ctx.close();
}
await nav.close();
await srv.arreter();
