// Planche de l'étape 3 : un donjon généré par difficulté (graine 1), ses trois salles,
// sans définitions (elles s'écrivent à l'étape 4). -> docs/crypte-etape3.png
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import * as D from '../../crypte/ui/dessins.js';
import { chargerMots } from './mots.mjs';
import { genererNiveau, croisements } from './generateur.js';

const mots = chargerMots();
const rang = new Map(mots.map((w) => [w.m, w.rang]));
const gardiens = fs.readFileSync(new URL('./donnees/gardiens.txt', import.meta.url), 'utf8')
  .split('\n').map((l) => l.replace(/#.*/, '')).join(' ').split(/\s+/).filter(Boolean);
const graine = Number(process.argv[2] || 1);
const racine = path.resolve('../..');
const NOMS = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile', 4: 'Expert' };
const polices = path.join(racine, 'crypte/polices');
const police = (/** @type {string} */ f) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(polices, f)).toString('base64');
const fichiers = fs.readdirSync(polices);

/** @param {any} rm @param {number} k */
function grille(rm, k) {
  const depart = new Map();
  for (const w of rm.words) {
    const p = w.d === 'H' ? `${w.r},${w.c - 1}` : `${w.r - 1},${w.c}`;
    depart.set(p, [...(depart.get(p) || []), w]);
  }
  const g = rm.gems.map((/** @type {number[]} */ p) => p.join(','));
  let murs = 0;
  let h = '<div class="g">';
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const p = `${r},${c}`;
      if (rm.rows[r][c] === '#') {
        const ws = depart.get(p) || [];
        if (!ws.length) { h += `<div class="c mur">${D.mur(k * 3 + murs++)}</div>`; continue; }
        h += `<div class="c df">${ws.map((/** @type {any} */ w) => `<span>${w.d === 'H' ? '▸' : '▾'} ${w.answer.length}</span>`).join('')}</div>`;
        continue;
      }
      let ic = '';
      if (g.includes(p)) ic = D.gemme();
      if (rm.key.join(',') === p) ic = D.cle();
      if (rm.chest.join(',') === p) ic = D.coffre();
      const rare = rm.words.some((/** @type {any} */ w) => {
        const dans = w.d === 'H' ? w.r === r && c >= w.c && c < w.c + w.answer.length : w.c === c && r >= w.r && r < w.r + w.answer.length;
        return dans && (rang.get(w.answer) || 0) >= 1500;
      });
      h += `<div class="c lt${rare ? ' rare' : ''}">${rm.rows[r][c]}${ic ? `<i>${ic}</i>` : ''}</div>`;
    }
  }
  return h + '</div>';
}

let html = '';
for (const d of /** @type {const} */ ([1, 2, 3, 4])) {
  const N = genererNiveau({ graine, difficulte: d, mots, gardiens });
  if (!N) throw new Error('raté ' + d);
  const ws = N.rooms.flatMap((rm) => rm.words);
  const rares = Math.round((100 * ws.filter((w) => (rang.get(w.answer) || 0) >= 1500).length) / ws.length);
  html += `<section><h2>${NOMS[d]} <small>${ws.length} mots · ${rares} % de mots rares (soulignés) · gardien : ${N.boss.answer}</small></h2><div class="salles">${
    N.rooms.map((rm, k) => `<figure>${grille(rm, k)}<figcaption>Salle ${k + 1} · ${rm.monster.name} (${rm.monster.hp} PV) · coffre : ${rm.item}</figcaption></figure>`).join('')}</div></section>`;
}
void croisements;

const nav = await chromium.launch({ args: ['--enable-gpu'] });
const page = await nav.newPage({ viewport: { width: 1180, height: 800 } });
await page.setContent(`<style>
${fichiers.map((f) => `@font-face{font-family:${f.startsWith('Cinzel') ? 'Cinzel' : 'Inter'};src:url(${police(f)})}`).join('\n')}
body{margin:0;padding:22px;background:#ece7dc;font-family:Inter,sans-serif;color:#2a1f17}
h1{font:800 26px Cinzel,serif;margin:0 0 6px}
p.l{margin:0 0 14px;font-size:14px}
section{margin-bottom:18px}
h2{font:800 19px Cinzel,serif;margin:0 0 8px}
h2 small{font:500 13px Inter,sans-serif;margin-left:10px;color:#5a4a3a}
.salles{display:flex;gap:22px}
figure{margin:0}
figcaption{font-size:12px;margin-top:5px;color:#4a3a2a}
.g{display:grid;grid-template-columns:repeat(7,46px);gap:3px;padding:6px;background:#2a231d;border-radius:8px;width:max-content}
.c{width:46px;height:46px;border-radius:4px;position:relative;overflow:hidden}
.mur svg{width:100%;height:100%}
.df{background:#d8c9a8;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:2px;font:600 11px Inter;color:#7a5a30}
.lt{background:#f6ecd4;display:grid;place-items:center;font:800 24px Inter}
.lt.rare{text-decoration:underline 3px #c5641c;text-underline-offset:3px}
.lt i{position:absolute;right:1px;bottom:1px;width:16px;height:16px}
.lt i svg{width:100%;height:100%}
</style><h1>Lettres & Dragons · étape 3 : donjons générés (graine ${graine})</h1>
<p class="l">Grilles tirées par le générateur, sans définitions (étape 4). Chiffre des cases définitions : longueur du mot. Souligné : mot hors des 1 500 plus courants.</p>${html}`);
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(racine, 'docs/crypte-etape3.png'), fullPage: true });
await nav.close();
console.log('docs/crypte-etape3.png');
