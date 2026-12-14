// Banc hors ligne de Lettres & Dragons.
// Usage : node tools/crypte/pwa.mjs            (le dépôt, servi en local)
//         node tools/crypte/pwa.mjs --enligne  (la production, replica-n8n.github.io)
// 1. SHELL liste CHAQUE module importé (suivi depuis app.js) et chaque fichier lu.
// 2. Le service s'installe, son cache contient tout SHELL, sous le nom crypte:<portée>:VERSION.
// 3. Réseau coupé juste après l'installation : la page revient, on joue un mot.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '../..');
const dossier = path.join(racine, 'crypte');
const enLigne = process.argv.includes('--enligne');
/** @type {string[]} */
const fautes = [];

const sw = fs.readFileSync(path.join(dossier, 'sw.js'), 'utf8');
const VERSION = /var VERSION = "([^"]+)"/.exec(sw)?.[1];
const SHELL = JSON.parse(/var SHELL = (\[[\s\S]*?\]);/.exec(sw)?.[1] || '[]');

// 1. Les modules, suivis d'import en import depuis app.js.
const vus = new Set();
/** @param {string} f  chemin relatif à crypte/ */
function suivre(f) {
  if (vus.has(f)) return;
  vus.add(f);
  const src = fs.readFileSync(path.join(dossier, f), 'utf8');
  for (const m of src.matchAll(/^\s*import\s[^'"]*['"](\.[^'"]+)['"]/gm)) {
    suivre(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
  }
  for (const m of src.matchAll(/fetch\('([^']+)'\)/g)) vus.add(path.posix.normalize(m[1]));
}
suivre('app.js');
for (const f of vus) if (!SHELL.includes('./' + f)) fautes.push(`SHELL n'a pas ./${f}`);
for (const f of SHELL) if (f !== './' && !fs.existsSync(path.join(dossier, f))) fautes.push(`SHELL nomme ${f}, qui n'existe pas`);
if (fautes.length) {
  console.log(fautes.join('\n'));
  process.exit(1);
}

// 2 et 3. Dans le navigateur.
const srv = enLigne ? null : await servir(0, racine);
const base = enLigne ? 'https://replica-n8n.github.io/games/' : /** @type {any} */ (srv).base;
const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 360, height: 732 }, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => fautes.push('erreur de page ' + e.message));
await page.goto(base + 'crypte/index.html');
await page.waitForFunction(() => navigator.serviceWorker.controller !== null || navigator.serviceWorker.ready.then(() => true), null, { timeout: 20000 });
await page.evaluate(() => navigator.serviceWorker.ready);
// Un cache se lit depuis un onglet à part : ouvert dans la page, il bloquerait sa suppression.
const p2 = await ctx.newPage();
await p2.goto(base + 'crypte/manifest.json');
const contenu = await p2.evaluate(async () => {
  const noms = await caches.keys();
  /** @type {Record<string, string[]>} */
  const out = {};
  for (const n of noms.filter((x) => x.startsWith('crypte:'))) out[n] = (await (await caches.open(n)).keys()).map((r) => new URL(r.url).pathname);
  return out;
});
await p2.close();
const noms = Object.keys(contenu);
if (noms.length !== 1) fautes.push(`caches crypte : ${noms.join(', ') || 'aucun'}`);
else {
  const [nom] = noms;
  if (!nom.endsWith(':' + VERSION)) fautes.push(`le cache s'appelle ${nom}, la version est ${VERSION}`);
  const dedans = contenu[nom];
  for (const f of SHELL) {
    const chemin = new URL(f, base + 'crypte/').pathname;
    if (!dedans.includes(chemin)) fautes.push(`le cache n'a pas ${f}`);
  }
}
const affichee = await page.textContent('#version');
if (affichee !== 'Version ' + VERSION?.replace(/^crypte-/, '')) fautes.push(`l'accueil affiche « ${affichee} », la version est ${VERSION}`);

await ctx.setOffline(true);
await page.reload();
await page.waitForSelector('body[data-pret="1"]', { state: 'attached', timeout: 10000 });
await page.tap(await page.isVisible('#bJouer') ? '#bJouer' : '[data-dif="1"]');
if (await page.isVisible('#voile:not([hidden])')) await page.tap('#carte [data-b="0"]');
const N = await page.evaluate(() => /** @type {any} */ (window).__crypte.niveau());
const m = N.rooms[0].words.find((/** @type {any} */ w) => w.d === 'H');
await page.tap(`#plateau [data-r="${m.r}"][data-c="${m.c - 1}"]`);
for (const l of m.answer) await page.tap(`[data-k="${l}"]`);
const s = await page.evaluate(() => /** @type {any} */ (window).__crypte.etat());
if (!s.solved[0][N.rooms[0].words.indexOf(m)]) fautes.push('hors ligne, le mot tapé ne se grave pas');
await nav.close();
srv?.arreter();

if (fautes.length) {
  console.log(fautes.join('\n'));
  process.exit(1);
}
console.log(`Hors ligne : ${SHELL.length} fichiers en cache sous ${VERSION}, partie jouée réseau coupé. Aucune faute.`);
