// La définition longue s'affiche dans la barre sous la grille (1.6.0) : on touche chaque case de
// la salle 1 sur deux écrans, on vérifie que la barre ne change JAMAIS de hauteur (la grille
// sauterait) et que le texte n'est pas coupé, puis on photographie.
// Usage : node tools/crypte/barre-definitions.mjs -> docs/crypte-barre-<largeur>-<n>.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const srv = await servir(0, racine);
const nav = await chromium.launch({ args: ['--enable-gpu'] });
let fautes = 0;
const photos = [];
for (const [w, h] of [[360, 732], [412, 915]]) {
  const ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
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
  const hauteurs = new Set();
  /** @type {string[]} */
  const vus = [];
  let prises = 0;
  const cases = await page.$$('#plateau button');
  for (const c of cases) {
    await c.tap().catch(() => {});
    await page.waitForTimeout(40);
    const m = await page.evaluate(() => {
      const b = /** @type {HTMLElement} */ (document.getElementById('indice'));
      const d = /** @type {HTMLElement|null} */ (b.querySelector('.def'));
      return { h: Math.round(b.getBoundingClientRect().height), t: d?.textContent || '', longue: !!d?.classList.contains('longue'), coupe: d ? d.scrollHeight > d.clientHeight + 1 : false };
    });
    if (!m.t) continue;
    hauteurs.add(m.h);
    if (!vus.includes(m.t)) {
      vus.push(m.t);
      if (m.coupe) { console.log(`${w} px : coupée : ${m.t}`); fautes++; }
    }
    if (m.longue && prises < 1) {
      const f = `docs/crypte-barre-${w}.png`;
      await page.screenshot({ path: path.join(racine, f) });
      photos.push(f);
      prises++;
    }
  }
  // Toutes les définitions longues du pack, posées une à une dans la vraie barre.
  const toutes = [...new Set([1, 2, 3, 4].flatMap((d) => {
    const p = JSON.parse(fs.readFileSync(path.join(racine, `crypte/niveaux/pack-${d}.json`), 'utf8'));
    return (p.levels || p).flatMap((/** @type {any} */ N) => N.rooms.flatMap((/** @type {any} */ r) => r.words.filter((/** @type {any} */ x) => x.long).map((/** @type {any} */ x) => `${x.long}|${x.answer.length}`)));
  }))];
  const res = await page.evaluate((liste) => liste.map((e) => {
    const [t, n] = e.split('|');
    const b = /** @type {HTMLElement} */ (document.getElementById('indice'));
    b.innerHTML = `<span class="fl">→</span><span class="def longue">${t}</span><span class="nb">${n} lettres</span>`;
    const d = /** @type {HTMLElement} */ (b.querySelector('.def'));
    return { t, h: Math.round(b.getBoundingClientRect().height), coupe: d.scrollHeight > d.clientHeight + 1 };
  }), toutes);
  for (const r of res) { hauteurs.add(r.h); if (r.coupe) { console.log(`${w} px : coupée : ${r.t}`); fautes++; } }
  vus.push(...res.map((r) => r.t));
  console.log(`${w} px : ${vus.length} définitions vues, hauteurs de barre ${[...hauteurs].join(', ')}`);
  if (hauteurs.size > 1) { console.log('FAUTE : la barre change de hauteur'); fautes++; }
  await ctx.close();
}
await nav.close();
await srv.arreter();
console.log(photos.join(' '));
console.log(fautes ? `${fautes} faute(s)` : 'Aucune faute');
process.exit(fautes ? 1 : 0);
