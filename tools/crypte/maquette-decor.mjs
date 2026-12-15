// Maquette : le couloir actuel contre le couloir PEINT (decor-peint.mjs), dans le vrai jeu,
// sous le gardien peint, à la taille d'un Pixel. Rien n'est intégré : on remplace #decor à la main.
// Usage : node tools/crypte/maquette-decor.mjs  ->  docs/crypte-decor-avant-apres.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';
import { couloirPeint } from './decor-peint.mjs';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '../..');
const pack = JSON.parse(fs.readFileSync(path.join(racine, 'crypte/niveaux/pack-1.json'), 'utf8'));
const liste = pack.levels || pack;
function hache(/** @type {string} */ t) { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }
const cible = liste.find((n) => hache(n.id) % n.rooms.length === 0 && n.boss.answer !== 'CERBERE');
const faits = Object.fromEntries(liste.filter((n) => n !== cible).map((n) => [n.id, 100]));

const srv = await servir(0, racine);
const nav = await chromium.launch({ args: ['--enable-gpu'] });
const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('erreur de page', e.message));
await page.goto(srv.base + 'crypte/index.html');
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.evaluate((f) => { localStorage.clear(); localStorage.setItem('crypte:faits', JSON.stringify(f)); }, faits);
await page.reload();
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.tap('[data-dif="1"]');
await page.waitForSelector('#voile:not([hidden])');
await page.tap('#carte [data-b="0"]');
await page.waitForTimeout(700);
// On force le Cerbère peint dans la salle, pour juger le décor sous un gardien peint.
await page.evaluate(() => {
  const b = /** @type {HTMLElement} */ (document.getElementById('bete'));
  b.innerHTML = '<img class="peint" src="gardiens/cerbere-normal.png" alt="">'; b.className = 'bete peinte';
});
await page.waitForTimeout(300);
const boite = await page.evaluate(() => { const r = /** @type {HTMLElement} */ (document.getElementById('decor')).parentElement.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
const dos = path.join(racine, 'docs/crypte-decor');
fs.mkdirSync(dos, { recursive: true });
await page.screenshot({ path: path.join(dos, 'avant.png'), clip: boite });
const variantes = [];
for (const amb of ['caves', 'crypte', 'catacombes', 'abime']) for (const g of [3, 11, 24]) variantes.push([amb, g]);
for (const [amb, g] of variantes) {
  await page.evaluate((s) => { /** @type {HTMLElement} */ (document.getElementById('decor')).innerHTML = s; }, couloirPeint('fermee', { ambiance: amb, graine: g }));
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(dos, `v-${amb}-${g}.png`), clip: boite });
}
for (const p of ['ouverte', 'grille']) {
  await page.evaluate((s) => { /** @type {HTMLElement} */ (document.getElementById('decor')).innerHTML = s; }, couloirPeint(/** @type {any} */ (p), { ambiance: 'crypte', graine: 11 }));
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(dos, `porte-${p}.png`), clip: boite });
}
const img = (/** @type {string} */ f) => 'data:image/png;base64,' + fs.readFileSync(path.join(dos, f)).toString('base64');
const NOMS = { caves: 'Caves (Facile)', crypte: 'Crypte (Moyen)', catacombes: 'Catacombes (Difficile)', abime: 'Abîme (Expert)' };
const planche = await ctx.newPage();
await planche.setViewportSize({ width: 1200, height: 1000 });
await planche.setContent(`<body style="margin:0;background:#1a1410;color:#f0e0c0;font:600 17px system-ui;padding:14px">
${Object.keys(NOMS).map((amb) => `<div style="margin:0 0 6px">${NOMS[amb]}</div><div style="display:flex;gap:10px;margin-bottom:14px">${[3, 11, 24].map((g) => `<img src="${img(`v-${amb}-${g}.png`)}" style="width:33%">`).join('')}</div>`).join('')}
<div style="margin:0 0 6px">Portes ouverte et grille (Crypte)</div><div style="display:flex;gap:10px">${['ouverte', 'grille'].map((p) => `<img src="${img(`porte-${p}.png`)}" style="width:33%">`).join('')}</div></body>`);
await planche.screenshot({ path: path.join(racine, 'docs/crypte-decor-variantes.png'), fullPage: true });
await nav.close();
await srv.arreter();
console.log('docs/crypte-decor-variantes.png');
