// La liste des mots de la crypte : les fréquences de wordfreq (donnees/frequences-fr.tsv),
// gardées seulement si le mot est dans le dictionnaire an-array-of-french-words.
// Tout en MAJUSCULES sans accents (œ -> OE), de 2 à 6 lettres (une grille 7×7 n'en tient pas plus).
import fs from 'node:fs';
import { createRequire } from 'node:module';

/** Les mots de 2 lettres sont presque tous des sigles ou des bouts de mots : liste blanche (celle du POC). */
export const DEUX_LETTRES = new Set(
  'NE ET UN EU CE RE OH EH PU OR SA ES LU TU AN VA AS OU EN TE ON IL LA LE DE DU SE MA TA MI DO SI FA AI AU NU VU BU SU MU NI OS US UT AH HA ME'.split(' '),
);

/**
 * Liste noire (donnees/refuses.txt) : abréviations, mots grammaticaux trop pauvres pour une
 * définition, grossièretés, noms propres et anglais que le dictionnaire laisse passer.
 */
export const REFUSES = new Set(
  fs.readFileSync(new URL('./donnees/refuses.txt', import.meta.url), 'utf8')
    .split('\n').map((l) => l.replace(/#.*/, '')).join(' ').split(/\s+/).filter(Boolean),
);

/** @param {string} s */
export function normaliser(s) {
  return s.replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/Œ/g, 'OE').replace(/Æ/g, 'AE')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
}

/**
 * @typedef {{m: string, rang: number, zipf: number}} MotFrequent
 * rang : place dans la liste (0 = le plus fréquent), après filtrage
 */

/** @returns {MotFrequent[]} du plus fréquent au plus rare, sans doublon */
export function chargerMots(fichier = new URL('./donnees/frequences-fr.tsv', import.meta.url)) {
  const require = createRequire(import.meta.url);
  /** @type {string[]} */
  const dico = require('an-array-of-french-words');
  const connus = new Set(dico.map(normaliser));
  /** @type {MotFrequent[]} */
  const out = [];
  const vus = new Set();
  for (const ligne of fs.readFileSync(fichier, 'utf8').split('\n')) {
    if (!ligne || ligne.startsWith('#')) continue;
    const [, brut, z] = ligne.split('\t');
    if (!/^[\p{L}]+$/u.test(brut)) continue;
    const m = normaliser(brut);
    if (!/^[A-Z]{2,6}$/.test(m)) continue;
    if (m.length === 2 && !DEUX_LETTRES.has(m)) continue;
    if (REFUSES.has(m) || vus.has(m) || !connus.has(m)) continue;
    vus.add(m);
    out.push({ m, rang: out.length, zipf: Number(z) });
  }
  return out;
}
