// Lecture d'un niveau : cases de chaque mot, solution, mots d'une case. Pur, mémorisé.

/** @typedef {import('./types.js').Niveau} Niveau */
/** @typedef {import('./types.js').Pos} Pos */
/** @typedef {import('./types.js').Mot} Mot */

/**
 * @typedef {Object} MotPrepare
 * @property {Mot} mot
 * @property {Pos[]} cells
 * @property {Pos} def      case définition du mot
 */

/**
 * @typedef {Object} SallePreparee
 * @property {MotPrepare[]} mots
 * @property {Record<string, number[]>} motsDe   "r,c" -> indices des mots qui passent par la case
 * @property {Record<string, string>} sol        "r,c" -> lettre juste
 * @property {Set<string>} gemmes
 * @property {string} cle
 * @property {string} coffre
 */

/** @param {number} r @param {number} c */
export const P = (r, c) => r + ',' + c;

/** @type {WeakMap<Niveau, SallePreparee[]>} */
const memo = new WeakMap();

/**
 * @param {Niveau} niveau
 * @returns {SallePreparee[]}
 */
export function preparer(niveau) {
  const deja = memo.get(niveau);
  if (deja) return deja;
  const salles = niveau.rooms.map((rm) => {
    /** @type {Record<string, number[]>} */
    const motsDe = {};
    /** @type {Record<string, string>} */
    const sol = {};
    const mots = rm.words.map((mot, wi) => {
      /** @type {Pos[]} */
      const cells = [];
      for (let i = 0; i < mot.answer.length; i++) {
        /** @type {Pos} */
        const q = mot.d === 'H' ? [mot.r, mot.c + i] : [mot.r + i, mot.c];
        cells.push(q);
        const p = P(q[0], q[1]);
        (motsDe[p] = motsDe[p] || []).push(wi);
        sol[p] = mot.answer[i];
      }
      /** @type {Pos} */
      const def = mot.d === 'H' ? [mot.r, mot.c - 1] : [mot.r - 1, mot.c];
      return { mot, cells, def };
    });
    return {
      mots,
      motsDe,
      sol,
      gemmes: new Set(rm.gems.map(([r, c]) => P(r, c))),
      cle: P(rm.key[0], rm.key[1]),
      coffre: P(rm.chest[0], rm.chest[1]),
    };
  });
  memo.set(niveau, salles);
  return salles;
}

/**
 * Mots dont la définition est dans la case (r,c), le ▸ avant le ▾.
 * @param {Niveau} niveau @param {number} k @param {number} r @param {number} c
 * @returns {number[]}
 */
export function motsDeDefinition(niveau, k, r, c) {
  return preparer(niveau)[k].mots
    .map((m, wi) => ({ m, wi }))
    .filter(({ m }) => m.def[0] === r && m.def[1] === c)
    .sort((a, b) => (a.m.mot.d < b.m.mot.d ? -1 : 1))
    .map(({ wi }) => wi);
}

/**
 * @param {Niveau} niveau @param {number} k @param {number} r @param {number} c
 */
export function estCaseLettre(niveau, k, r, c) {
  const row = niveau.rooms[k].rows[r];
  return row !== undefined && c >= 0 && c < row.length && row[c] !== '#';
}
