// Validation d'un niveau de Lettres & Dragons : schéma zod, puis cohérence de la grille.
// validerNiveau(objet) rend la liste des erreurs (vide = niveau valide).

import { z } from 'zod';

const pos = z.tuple([z.number().int().min(0).max(6), z.number().int().min(0).max(6)]);
const lettres = z.string().regex(/^[A-Z]+$/, 'majuscules sans accents');

export const SchemaMot = z.object({
  d: z.enum(['H', 'V']),
  r: z.number().int().min(1).max(6),
  c: z.number().int().min(1).max(6),
  answer: lettres.min(2).max(6),
  clue: z.string(),
  long: z.string().optional(),
});

export const SchemaSalle = z.object({
  rows: z.array(z.string().regex(/^[A-Z#]{7}$/, '7 cases, lettres ou #')).length(7),
  words: z.array(SchemaMot).min(1),
  key: pos,
  chest: pos,
  item: z.enum(['lanterne', 'parchemin', 'potion']),
  gems: z.array(pos),
  monster: z.object({
    name: z.string().trim().min(1),
    hp: z.number().int().min(1),
    points: z.number().int().min(0),
  }),
});

export const SchemaNiveau = z.object({
  id: z.string().min(1),
  seed: z.number().int(),
  difficulty: z.number().int().min(1).max(4),
  rooms: z.array(SchemaSalle).min(1),
  boss: z.object({ answer: lettres.min(2), clue: z.string() }),
});

/** Nombre de mots maximal d'une définition posée dans une case. */
export const MOTS_PAR_DEFINITION = 5;

/**
 * @param {unknown} brut
 * @param {{brouillon?: boolean, refuses?: Set<string>}} [o]  brouillon : les définitions ne sont
 *   pas encore écrites (sortie du générateur) ; refuses : mots que le jeu ne pose jamais
 * @returns {string[]}
 */
export function validerNiveau(brut, o = {}) {
  const lu = SchemaNiveau.safeParse(brut);
  if (!lu.success) {
    return lu.error.issues.map((i) => 'schéma ' + i.path.join('.') + ' : ' + i.message);
  }
  const niveau = lu.data;
  /** @type {string[]} */
  const err = [];
  if (!o.brouillon && !niveau.boss.clue.trim()) err.push('le gardien n’a pas de définition');
  /** @type {Map<string, string>} */
  const vus = new Map();

  niveau.rooms.forEach((rm, k) => {
    const S = 'salle ' + (k + 1);
    const g = rm.rows;
    /** @param {number} r @param {number} c */
    const lettre = (r, c) => r >= 0 && r < 7 && c >= 0 && c < 7 && g[r][c] !== '#';

    for (let i = 0; i < 7; i++) {
      if (g[0][i] !== '#' || g[i][0] !== '#') err.push(`${S} : la ligne 0 et la colonne 0 ne contiennent que des définitions`);
    }

    /** @type {Map<string, number>} */
    const couverture = new Map();
    /** @type {Set<string>} */
    const departs = new Set();
    /** @type {Map<string, Set<string>>} */
    const flechesDe = new Map();

    rm.words.forEach((w) => {
      const W = `${S}, ${w.answer} (${w.d} ${w.r},${w.c})`;
      const [dr, dc] = w.d === 'H' ? [0, 1] : [1, 0];
      const def = [w.r - dr, w.c - dc];
      if (lettre(def[0], def[1])) err.push(`${W} : sa case définition (${def}) n'est pas une case définition`);
      const fl = flechesDe.get(def.join(',')) || new Set();
      if (fl.has(w.d)) err.push(`${W} : la case (${def}) a déjà une définition ${w.d === 'H' ? '▸' : '▾'}`);
      fl.add(w.d);
      flechesDe.set(def.join(','), fl);
      departs.add(`${w.d}${w.r},${w.c}`);
      for (let i = 0; i < w.answer.length; i++) {
        const r = w.r + dr * i;
        const c = w.c + dc * i;
        if (r > 6 || c > 6) {
          err.push(`${W} : sort de la grille`);
          break;
        }
        if (g[r][c] !== w.answer[i]) err.push(`${W} : la case ${r},${c} contient ${g[r][c]}, pas ${w.answer[i]}`);
        couverture.set(r + ',' + c, (couverture.get(r + ',' + c) || 0) + 1);
      }
      const fin = [w.r + dr * w.answer.length, w.c + dc * w.answer.length];
      if (lettre(fin[0], fin[1])) err.push(`${W} : le mot continue après sa dernière lettre`);
      if (!w.clue.trim() && !o.brouillon) err.push(`${W} : définition vide`);
      const nbMots = w.clue.trim().split(/\s+/).length;
      if (o.refuses && o.refuses.has(w.answer)) err.push(`${W} : mot refusé (donnees/refuses.txt)`);
      if (nbMots > MOTS_PAR_DEFINITION) err.push(`${W} : définition de ${nbMots} mots (max ${MOTS_PAR_DEFINITION})`);
      const avant = vus.get(w.answer);
      if (avant) err.push(`${W} : mot déjà présent (${avant})`);
      else vus.set(w.answer, S);
    });

    // Toute suite de 2 lettres ou plus a sa définition.
    for (let r = 1; r < 7; r++) {
      for (let c = 1; c < 7; c++) {
        if (!lettre(r, c)) continue;
        if (!lettre(r, c - 1) && lettre(r, c + 1) && !departs.has(`H${r},${c}`)) err.push(`${S} : la suite horizontale qui part de ${r},${c} n'a pas de définition`);
        if (!lettre(r - 1, c) && lettre(r + 1, c) && !departs.has(`V${r},${c}`)) err.push(`${S} : la suite verticale qui part de ${r},${c} n'a pas de définition`);
        if (!couverture.get(r + ',' + c)) err.push(`${S} : la lettre ${r},${c} n'appartient à aucun mot`);
      }
    }

    /** @param {string} nom @param {[number, number]} p */
    const surLettre = (nom, p) => {
      if (!lettre(p[0], p[1])) err.push(`${S} : ${nom} (${p}) n'est pas sur une case lettre`);
    };
    surLettre('la clé', rm.key);
    surLettre('le coffre', rm.chest);
    // La clé et le coffre se méritent : deux mots passent par leur case.
    for (const [nom, p] of /** @type {const} */ ([['la clé', rm.key], ['le coffre', rm.chest]])) {
      if (lettre(p[0], p[1]) && (couverture.get(p[0] + ',' + p[1]) || 0) < 2) err.push(`${S} : ${nom} (${p}) n'est pas sur une case croisée`);
    }
    if (rm.key[0] === rm.chest[0] && rm.key[1] === rm.chest[1]) err.push(`${S} : la clé et le coffre sont sur la même case`);
    const gemmes = new Set();
    for (const p of rm.gems) {
      surLettre('une gemme', p);
      if (p[0] === rm.key[0] && p[1] === rm.key[1]) err.push(`${S} : une gemme est sur la case clé`);
      if (gemmes.has(p.join(','))) err.push(`${S} : deux gemmes sur la case ${p}`);
      gemmes.add(p.join(','));
    }
    if (rm.monster.hp > rm.words.length) err.push(`${S} : le monstre a ${rm.monster.hp} PV pour ${rm.words.length} mots`);
  });

  // Les gemmes forment exactement le mot du boss.
  const tri = (/** @type {string} */ s) => [...s].sort().join('');
  const gem = niveau.rooms.flatMap((rm) => rm.gems.map(([r, c]) => rm.rows[r][c] || '#')).join('');
  if (tri(gem) !== tri(niveau.boss.answer)) err.push(`gemmes « ${tri(gem)} » ≠ lettres du boss « ${tri(niveau.boss.answer)} »`);
  return err;
}
