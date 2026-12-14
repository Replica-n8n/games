// Planche des directions : 3 directions × (portrait, paysage) au format Pixel 9, plus la
// vitrine des dessins. Échoue sur une erreur de page ou une page qui déborde.
// Usage : node tools/crypte/planche.mjs  →  docs/crypte-directions.png, docs/crypte-dessins.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '../..');
const sortie = path.join(racine, 'docs/crypte-maquette');
fs.mkdirSync(sortie, { recursive: true });

const srv = await servir(0, racine);
const nav = await chromium.launch({ args: ['--enable-gpu'] });
const erreurs = [];
/** @type {Record<string, string>} */
const rapports = {};

/** @param {string} url @param {{width:number,height:number}} vp @param {string} fichier */
async function capturer(url, vp, fichier) {
  const ctx = await nav.newContext({ viewport: vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreurs.push(url + ' : ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(url + ' : ' + m.text()); });
  await page.goto(srv.base + url);
  await page.waitForSelector('body[data-pret="1"]', { timeout: 15000 });
  const d = await page.evaluate(() => ({ police: document.body.dataset.police, debord: document.body.dataset.debord, trop: document.body.dataset.trop }));
  rapports[fichier] = `police mini ${d.police} px, déborde : ${d.debord}, ne tiennent pas : ${d.trop || 'aucune'}`;
  if (d.debord === 'true') erreurs.push(`${fichier} : la page déborde de l'écran`);
  await page.screenshot({ path: path.join(sortie, fichier) });
  await ctx.close();
}

const P = { width: 360, height: 732 };
const L = { width: 732, height: 360 };
await capturer('tools/crypte/maquette.html?o=vitrine', { width: 1300, height: 330 }, 'dessins.png');
for (const d of ['A', 'B', 'C']) {
  await capturer(`tools/crypte/maquette.html?d=${d}`, P, `${d}-portrait.png`);
  await capturer(`tools/crypte/maquette.html?d=${d}&o=l`, L, `${d}-paysage.png`);
}

// La planche : chaque direction en colonne, portrait au-dessus du paysage.
const img = (/** @type {string} */ f) => 'data:image/png;base64,' + fs.readFileSync(path.join(sortie, f)).toString('base64');
const NOMS = { A: 'A · Bas-relief', B: 'B · Fenêtres de combat', C: 'C · Couloir' };
const planche = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Inter;src:url(${srv.base}crypte/polices/inter.woff2)}
body{margin:0;background:#ece7dc;font:600 26px Inter;color:#2a2420}
.l{display:flex;gap:40px;padding:30px}.col{display:flex;flex-direction:column;align-items:center;gap:22px}
h2{margin:0;font-size:30px}img{border-radius:28px;box-shadow:0 0 0 10px #f8f5ee,0 0 0 12px #c9c1b0}
.p{width:360px;height:732px}.ls{width:732px;height:360px}</style>
<div class="l">${['A', 'B', 'C'].map((d) => `<div class="col"><h2>${NOMS[d]}</h2><img class="p" src="${img(d + '-portrait.png')}"><img class="ls" src="${img(d + '-paysage.png')}"></div>`).join('')}</div>`;
const ctx = await nav.newContext({ viewport: { width: 2400, height: 1250 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.setContent(planche);
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(racine, 'docs/crypte-directions.png'), fullPage: true });
await nav.close();
srv.arreter();

for (const [f, r] of Object.entries(rapports)) console.log(f.padEnd(16), r);
if (erreurs.length) {
  console.error('ERREURS :\n' + erreurs.join('\n'));
  process.exit(1);
}
console.log('planche : docs/crypte-directions.png');
