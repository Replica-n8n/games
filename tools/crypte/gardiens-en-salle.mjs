// Un gardien battu revient comme monstre de salle (1.6.0) : on range des donjons gagnés dans
// crypte:faits, on ouvre un donjon dont la salle 1 prend un gardien vaincu, et on photographie.
// Vérifie aussi que le gardien de CE donjon n'apparaît jamais dans ses salles.
// Usage : node tools/crypte/gardiens-en-salle.mjs  ->  docs/crypte-gardien-en-salle.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '../..');
const pack = JSON.parse(fs.readFileSync(path.join(racine, 'crypte/niveaux/pack-1.json'), 'utf8'));
const liste = pack.levels || pack;

/** Même calcul que nomBete de app.js : la salle hache(id) % salles change d'habit. */
function hache(/** @type {string} */ t) {
  let h = 2166136261;
  for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}
// Tous les donjons faciles gagnés sauf un, dont la salle 1 change d'habit.
const cible = liste.find((n) => hache(n.id) % n.rooms.length === 0);
if (!cible) throw new Error('aucun donjon facile dont la salle 1 change');
const faits = Object.fromEntries(liste.filter((n) => n !== cible).map((n) => [n.id, 100]));

const srv = await servir(0, racine);
const nav = await chromium.launch({ args: ['--enable-gpu'] });
const ctx = await nav.newContext({ viewport: { width: 360, height: 732 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
let fautes = 0;
page.on('pageerror', (e) => { console.log('erreur de page', e.message); fautes++; });
await page.goto(srv.base + 'crypte/index.html');
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.evaluate((f) => { localStorage.clear(); localStorage.setItem('crypte:faits', JSON.stringify(f)); }, faits);
await page.reload();
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.tap('[data-dif="1"]');
await page.waitForSelector('#voile:not([hidden])');
await page.tap('#carte [data-b="0"]');
await page.waitForTimeout(600);

const id = await page.evaluate(() => /** @type {any} */ (window).__crypte.niveau().id);
const nom = await page.textContent('#cible .nom');
const base = cible.rooms[0].monster.name;
console.log(`donjon ${id} (gardien ${cible.boss.answer}) : salle 1 = ${nom} au lieu de ${base}`);
if (id !== cible.id) { console.log('FAUTE : pas le bon donjon'); fautes++; }
if (nom === base) { console.log('FAUTE : la salle garde son monstre'); fautes++; }
const sansAccent = (/** @type {string} */ t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
if (sansAccent(nom || '') === cible.boss.answer) { console.log('FAUTE : le gardien du donjon dans sa propre salle'); fautes++; }
const dessin = await page.evaluate(() => {
  const im = /** @type {HTMLImageElement|null} */ (document.querySelector('#bete img.peint'));
  return im ? (im.complete && im.naturalWidth > 0 ? 'peint' : 'cassé') : document.querySelector('#bete svg') ? 'svg' : 'rien';
});
console.log('dessin de la salle :', dessin);
if (dessin === 'rien' || dessin === 'cassé') { console.log('FAUTE : pas de dessin'); fautes++; }
await page.screenshot({ path: path.join(racine, 'docs/crypte-gardien-en-salle.png') });
// Chaque gardien peint : ses trois fichiers existent et se chargent (sinon le jeu montre le SVG).
const D = await import(new URL('../../crypte/ui/dessins.js', import.meta.url).href);
for (const [nom, id] of Object.entries(D.PORTRAITS)) for (const e of ['normal', 'battu', 'ombre']) {
  const ok = await page.evaluate((src) => new Promise((r) => { const i = new Image(); i.onload = () => r(i.naturalWidth > 0); i.onerror = () => r(false); i.src = src; }), `gardiens/${id}-${e}.png`);
  if (!ok) { console.log(`FAUTE : ${nom} ${e} introuvable`); fautes++; }
}
// Une image manquante retombe sur le SVG : on casse l'adresse et on regarde.
const secours = await page.evaluate(() => new Promise((r) => {
  const im = /** @type {HTMLImageElement|null} */ (document.querySelector('#bete img.peint'));
  if (!im) return r('pas d\'image');
  const b = /** @type {HTMLElement} */ (document.getElementById('bete'));
  im.src = 'gardiens/absent.png';
  setTimeout(() => r(b.querySelector('svg') ? 'svg' : 'vide'), 400);
}));
console.log('secours si le fichier manque :', secours);
if (secours === 'vide') { console.log('FAUTE : rien à la place d\'une image absente'); fautes++; }
await nav.close();
await srv.arreter();
console.log(fautes ? `${fautes} faute(s)` : 'Aucune faute');
process.exit(fautes ? 1 : 0);
