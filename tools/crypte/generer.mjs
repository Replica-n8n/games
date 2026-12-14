// Fabrique des donjons (définitions vides) et dit ce qu'ils valent.
// node generer.mjs <graine> [difficulté 1-4]          -> un donjon en JSON sur la sortie
// node generer.mjs --mesure [n]                       -> n graines par difficulté : réussite, temps, fréquence des mots
// node generer.mjs --ecrire <dossier> <de> <a> <dif>  -> un fichier par graine
import fs from 'node:fs';
import path from 'node:path';
import { chargerMots } from './mots.mjs';
import { genererNiveau } from './generateur.js';
import { validerNiveau } from './valider-niveau.js';

const mots = chargerMots();
const gardiens = fs.readFileSync(new URL('./donnees/gardiens.txt', import.meta.url), 'utf8')
  .split('\n').map((l) => l.replace(/#.*/, '')).join(' ').split(/\s+/).filter(Boolean);
const rang = new Map(mots.map((w) => [w.m, w.rang]));
const args = process.argv.slice(2);

/** @param {number} graine @param {1|2|3|4} dif */
export function fabriquer(graine, dif) {
  return genererNiveau({ graine, difficulte: dif, mots, gardiens });
}

if (args[0] === '--mesure') {
  const n = Number(args[1] || 20);
  for (const dif of /** @type {const} */ ([1, 2, 3, 4])) {
    let ok = 0, ms = 0, fautes = 0;
    /** @type {number[][]} */
    const parSalle = [[], [], []];
    /** @type {number[][]} */
    const rares = [[], [], []];
    for (let g = 1; g <= n; g++) {
      const t0 = performance.now();
      const N = fabriquer(g, dif);
      ms += performance.now() - t0;
      if (!N) continue;
      ok++;
      if (validerNiveau(N, { brouillon: true }).length) fautes++;
      N.rooms.forEach((rm, k) => {
        const rs = rm.words.map((w) => /** @type {number} */ (rang.get(w.answer))).sort((a, b) => a - b);
        parSalle[k].push(rs[Math.floor(rs.length / 2)]);
        rares[k].push(rs.filter((x) => x >= 1500).length / rs.length);
      });
    }
    const med = (/** @type {number[]} */ l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
    console.log(`difficulté ${dif} : ${ok}/${n} donjons, ${Math.round(ms / n)} ms chacun, ${fautes} refusés par le validateur ; rang médian par salle : ${parSalle.map(med).join(', ')} ; mots hors des 1 500 plus courants : ${rares.map((l) => Math.round((100 * l.reduce((a, b) => a + b, 0)) / l.length) + ' %').join(', ')}`);
  }
} else if (args[0] === '--ecrire') {
  const [, dossier, de, a, dif] = args;
  fs.mkdirSync(dossier, { recursive: true });
  for (let g = Number(de); g <= Number(a); g++) {
    const N = fabriquer(g, /** @type {1|2|3|4} */ (Number(dif)));
    if (!N) { console.log('raté', g); continue; }
    fs.writeFileSync(path.join(dossier, N.id + '.json'), JSON.stringify(N, null, 1) + '\n');
  }
} else {
  const N = fabriquer(Number(args[0] || 1), /** @type {1|2|3|4} */ (Number(args[1] || 1)));
  console.log(JSON.stringify(N, null, 1));
}
