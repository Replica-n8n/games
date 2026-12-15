// Le pack de donjons du jeu, rangé par difficulté : node pack.mjs [--brouillon]
// Fabrique les donjons (graines dans l'ordre), pose les définitions écrites à la main
// (donnees/definitions.tsv, une par mot ; donnees/enigmes.tsv, une par gardien), les
// valide et écrit crypte/niveaux/pack-<difficulté>.json. --brouillon écrit à la place
// donnees/a-definir.txt : les mots du pack qui n'ont pas encore de définition.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerMots } from './mots.mjs';
import { genererNiveau } from './generateur.js';
import { validerNiveau } from './valider-niveau.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
/** Combien de donjons par difficulté (30 en tout). */
export const PACK = { 1: 8, 2: 8, 3: 7, 4: 7 };
/** Les gardiens qui ont un dessin, dans l'ordre où ils tournent. */
// SQUELETTE et KRAKEN ne sortent jamais (lettres trop longues ou trop rares) ; le Squelette est
// monstre de salle depuis 1.6.0. Les retirer changerait l'ordre de rotation, donc 19 grilles.
export const GARDIENS = ['MINOTAURE', 'DRAGON', 'VAMPIRE', 'KRAKEN', 'SQUELETTE', 'ARAIGNEE',
  'MEDUSE', 'CERBERE', 'CHIMERE', 'SORCIERE', 'FANTOME', 'BASILIC', 'HARPIE', 'SIRENE', 'GRIFFON', 'MANTICORE'];

/** @param {string} f */
const tsv = (f) => {
  const m = new Map();
  if (!fs.existsSync(path.join(ici, 'donnees', f))) return m;
  for (const l of fs.readFileSync(path.join(ici, 'donnees', f), 'utf8').split('\n')) {
    if (!l.trim() || l.startsWith('#')) continue;
    const [mot, def] = l.split('\t');
    if (def && def.trim()) m.set(mot.trim(), def.trim());
  }
  return m;
};

export function fabriquerPack() {
  const mots = chargerMots();
  /** @type {Record<number, any[]>} */
  const pack = {};
  /** Combien de fois chaque gardien est déjà sorti : le moins vu passe devant. */
  const vus = new Map(GARDIENS.map((g) => [g, 0]));
  let n = 0;
  for (const dif of /** @type {const} */ ([1, 2, 3, 4])) {
    pack[dif] = [];
    for (let graine = 1; pack[dif].length < PACK[dif]; graine++) {
      const tour = [...GARDIENS.slice(n % GARDIENS.length), ...GARDIENS.slice(0, n % GARDIENS.length)]
        .sort((a, b) => /** @type {number} */ (vus.get(a)) - /** @type {number} */ (vus.get(b)));
      const N = genererNiveau({ graine, difficulte: dif, mots, gardiens: tour, ordre: true, tour: n });
      if (!N) continue;
      vus.set(N.boss.answer, /** @type {number} */ (vus.get(N.boss.answer)) + 1);
      pack[dif].push(N);
      n++;
    }
  }
  return pack;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const brouillon = process.argv.includes('--brouillon');
  const defs = tsv('definitions.tsv');
  const enigmes = tsv('enigmes.tsv');
  // Définitions longues (barre sous la grille) : chaque apparition d'un mot prend la suivante.
  const longues = new Map([...tsv('definitions-longues.tsv')].map(([m, d]) => [m, d.split('|').map((/** @type {string} */ x) => x.trim()).filter(Boolean)]));
  /** @type {Map<string, number>} */
  const tours = new Map();
  const pack = fabriquerPack();
  /** @type {Map<string, number>} */
  const manque = new Map();
  let fautes = 0;
  for (const [dif, liste] of Object.entries(pack)) {
    for (const N of liste) {
      for (const rm of N.rooms) for (const w of rm.words) {
        w.clue = defs.get(w.answer) || '';
        const alt = longues.get(w.answer);
        if (alt) { const t = tours.get(w.answer) || 0; w.long = alt[t % alt.length]; tours.set(w.answer, t + 1); }
        if (!w.clue) manque.set(w.answer, (manque.get(w.answer) || 0) + 1);
      }
      N.boss.clue = enigmes.get(N.boss.answer) || '';
      if (!N.boss.clue) manque.set(N.boss.answer + ' (gardien)', 1);
      const f = validerNiveau(N, { brouillon });
      if (f.length) { fautes++; console.log(N.id, f.slice(0, 3)); }
    }
    if (!brouillon) fs.writeFileSync(path.join(ici, '../../crypte/niveaux', `pack-${dif}.json`), JSON.stringify(liste) + '\n');
  }
  const tous = new Set(Object.values(pack).flat().flatMap((N) => N.rooms.flatMap((/** @type {any} */ r) => r.words.map((/** @type {any} */ w) => w.answer))));
  console.log(`${Object.values(pack).flat().length} donjons, ${tous.size} mots différents, ${manque.size} sans définition, ${fautes} refusés`);
  if (brouillon) fs.writeFileSync(path.join(ici, 'donnees/a-definir.txt'), [...manque.keys()].sort().join('\n') + '\n');
  if (fautes || (!brouillon && manque.size)) process.exitCode = 1;
}
