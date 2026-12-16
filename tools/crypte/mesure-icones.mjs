// Taille réelle à l'écran (px CSS et px de l'écran) des icônes et des cases murées, sur plusieurs
// écrans : sert à donner à Julie les tailles minimales de ce qu'elle peint.
// Usage : node tools/crypte/mesure-icones.mjs
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const srv = await servir(0, racine);
const nav = await chromium.launch();
for (const [w, h, dpr] of [[360, 640, 2], [412, 915, 2.6], [430, 932, 3], [768, 1024, 2], [1280, 800, 1]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 700, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(srv.base + 'crypte/index.html');
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  await page.tap('[data-dif="1"]');
  await page.waitForSelector('#voile:not([hidden])');
  await page.tap('#carte [data-b="0"]');
  await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const t = (/** @type {string} */ sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return Math.round(Math.max(r.width, r.height)); };
    const mur = [...document.querySelectorAll('#plateau *')].find((e) => e.tagName === 'svg' && e.getAttribute('viewBox') === '0 0 48 48');
    return {
      case: t('#plateau button'), mur: mur ? Math.round(mur.getBoundingClientRect().width) : null,
      dansCase: t('#plateau button svg:not([viewBox="0 0 48 48"])'),
      objet: t('#ceinture button svg'), boutonObjet: t('#ceinture button'),
      coeur: t('#coeurs svg'), verrous: t('#avancer'), menu: t('#bMenu svg'),
    };
  });
  console.log(`${w}x${h} @${dpr} :`, Object.entries(m).map(([k, v]) => `${k} ${v} (${v ? Math.round(v * dpr) : '-'} px)`).join(', '));
  await ctx.close();
}
await nav.close();
await srv.arreter();
