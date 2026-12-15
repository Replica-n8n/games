// Mesure, sur plusieurs écrans, quelle partie du couloir (viewBox 360 × 168) se voit, et où
// tombent l'interface et le monstre, en unités du couloir. Sert à donner le gabarit d'un décor peint.
import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';
const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const srv = await servir(0, racine);
const nav = await chromium.launch();
const ECRANS = [[360, 640], [360, 780], [393, 852], [412, 915], [430, 932], [768, 1024]];
const out = [];
for (const [w, h] of ECRANS) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 700, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(srv.base + 'crypte/index.html');
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  const titre = await page.evaluate(() => { const r = document.getElementById('titreVue').getBoundingClientRect(); return [r.width, r.height]; });
  await page.tap('[data-dif="1"]');
  await page.waitForSelector('#voile:not([hidden])');
  await page.tap('#carte [data-b="0"]');
  await page.waitForTimeout(600);
  const m = await page.evaluate(() => {
    const v = document.getElementById('vue').getBoundingClientRect();
    const s = Math.max(v.width / 360, v.height / 168), ox = (v.width - 360 * s) / 2, oy = (v.height - 168 * s) / 2;
    const vb = (/** @type {DOMRect} */ r) => [(r.left - v.left - ox) / s, (r.top - v.top - oy) / s, (r.right - v.left - ox) / s, (r.bottom - v.top - oy) / s].map((x) => Math.round(x));
    const q = (/** @type {string} */ sel) => { const e = document.querySelector(sel); return e ? vb(e.getBoundingClientRect()) : null; };
    return { css: [Math.round(v.width), Math.round(v.height)], echelle: s, visible: vb(v), hud: q('#vue .hud'), cible: q('#cible'), bete: q('#bete'), ceinture: q('#ceinture') };
  });
  out.push({ ecran: `${w}x${h}`, titre: titre.map(Math.round), ...m, pxParUnite: +(m.echelle * (w < 700 ? 2.6 : 2)).toFixed(2) });
  await ctx.close();
}
console.log(JSON.stringify(out, null, 1));
await nav.close(); await srv.arreter();
