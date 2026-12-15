// Générateur de donjons de Lettres & Dragons. PUR et DÉTERMINISTE : même graine, même
// vocabulaire = même donjon, au caractère près (aucun Math.random, aucune horloge : la
// recherche s'arrête après un nombre de pas, jamais après un temps).
// Repris de l'algorithme du POC (generateur-poc.py) : gabarits 7×7 tirés au hasard,
// remplissage par retour arrière qui choisit toujours l'emplacement le plus contraint.

/** @typedef {import('../../crypte/engine/types.js').Niveau} Niveau */
/** @typedef {import('../../crypte/engine/types.js').Salle} Salle */
/** @typedef {import('../../crypte/engine/types.js').Objet} Objet */
/** @typedef {import('../../crypte/engine/types.js').Pos} Pos */
/** @typedef {{m: string, rang: number}} MotRang */
/** @typedef {{d: 'H'|'V', r: number, c: number, cells: Pos[]}} Emplacement */

const T = 7;

/** Hasard à graine (mulberry32). @param {number} graine */
export function alea(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** @template X @param {X[]} l @param {() => number} rnd @returns {X[]} */
function melanger(l, rnd) {
  const o = [...l];
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
}

const cle = (/** @type {number} */ r, /** @type {number} */ c) => r * T + c;

/**
 * Les suites de 2 cases lettres ou plus, entre les cases définitions.
 * @param {Set<number>} defs  cases définitions intérieures (la ligne 0 et la colonne 0 le sont toujours)
 * @returns {Emplacement[]}
 */
export function emplacements(defs) {
  /** @type {Emplacement[]} */
  const S = [];
  for (const d of /** @type {const} */ (['H', 'V'])) {
    for (let a = 1; a < T; a++) {
      let b = 1;
      while (b < T) {
        const at = (/** @type {number} */ x) => (d === 'H' ? cle(a, x) : cle(x, a));
        if (defs.has(at(b))) { b++; continue; }
        const debut = b;
        while (b < T && !defs.has(at(b))) b++;
        if (b - debut >= 2) {
          /** @type {Pos[]} */
          const cells = [];
          for (let x = debut; x < b; x++) cells.push(d === 'H' ? [a, x] : [x, a]);
          S.push(d === 'H' ? { d, r: a, c: debut, cells } : { d, r: debut, c: a, cells });
        }
      }
    }
  }
  return S;
}

/**
 * Règles du POC : chaque lettre dans un mot, pas deux définitions intérieures côte à côte,
 * au plus 2 lettres qui ne se croisent pas.
 * @param {Set<number>} defs @returns {Emplacement[]|null}
 */
export function gabaritValide(defs) {
  for (const p of defs) {
    if (defs.has(p + 1) && p % T !== T - 1) return null;
    if (defs.has(p + T)) return null;
  }
  const S = emplacements(defs);
  /** @type {Map<number, number>} */
  const couv = new Map();
  for (const s of S) for (const [r, c] of s.cells) couv.set(cle(r, c), (couv.get(cle(r, c)) || 0) + 1);
  let seules = 0;
  for (let r = 1; r < T; r++) {
    for (let c = 1; c < T; c++) {
      if (defs.has(cle(r, c))) continue;
      const n = couv.get(cle(r, c)) || 0;
      if (n === 0) return null;
      if (n < 2) seules++;
    }
  }
  return seules > 2 ? null : S;
}

/**
 * @typedef {Object} Vocabulaire
 * @property {Map<number, MotRang[]>} parLongueur  du plus fréquent au plus rare
 * @property {Map<number, Map<string, number[]>>} index  longueur -> « position+lettre » -> numéros des mots (croissants)
 */

/** @param {MotRang[]} mots @returns {Vocabulaire} */
export function vocabulaire(mots) {
  /** @type {Map<number, MotRang[]>} */
  const parLongueur = new Map();
  for (const w of [...mots].sort((a, b) => a.rang - b.rang)) {
    const l = parLongueur.get(w.m.length) || [];
    l.push(w);
    parLongueur.set(w.m.length, l);
  }
  /** @type {Map<number, Map<string, number[]>>} */
  const index = new Map();
  for (const [L, liste] of parLongueur) {
    /** @type {Map<string, number[]>} */
    const ix = new Map();
    liste.forEach((w, n) => {
      for (let i = 0; i < L; i++) {
        const k = i + w.m[i];
        const a = ix.get(k);
        if (a) a.push(n); else ix.set(k, [n]);
      }
    });
    index.set(L, ix);
  }
  return { parLongueur, index };
}

/**
 * Remplit les emplacements. Les candidats d'un emplacement sont rangés par tranche de
 * fréquence (`tranche` mots), mélangés dans leur tranche : les mots courants d'abord,
 * jamais toujours les mêmes.
 * @param {Emplacement[]} S @param {Vocabulaire} V @param {() => number} rnd
 * @param {{interdits: Set<string>, plafond: number, tranche: number, budget: number}} o
 * @returns {Map<number, string>|null}  case -> lettre
 */
export function remplir(S, V, rnd, o) {
  /** @type {Map<number, string>} */
  const grille = new Map();
  const pris = new Set(o.interdits);
  const fait = S.map(() => false);
  let pas = 0;
  /** @param {Emplacement} s */
  const candidats = (s) => {
    const L = s.cells.length;
    const liste = V.parLongueur.get(L) || [];
    const ix = /** @type {Map<string, number[]>} */ (V.index.get(L));
    const motif = s.cells.map(([r, c]) => grille.get(cle(r, c)));
    // On part de la contrainte la plus sélective, on vérifie les autres.
    /** @type {number[]|null} */
    let base = null;
    for (let i = 0; i < L; i++) {
      const l = motif[i];
      if (l === undefined) continue;
      const a = ix.get(i + l) || [];
      if (!base || a.length < base.length) base = a;
    }
    /** @type {MotRang[]} */
    const out = [];
    const tous = base === null;
    const n = tous ? liste.length : /** @type {number[]} */ (base).length;
    for (let j = 0; j < n; j++) {
      const w = liste[tous ? j : /** @type {number[]} */ (base)[j]];
      if (w.rang >= o.plafond) break; // listes rangées par fréquence
      if (pris.has(w.m)) continue;
      let ok = true;
      for (let i = 0; i < L && ok; i++) if (motif[i] !== undefined && motif[i] !== w.m[i]) ok = false;
      if (ok) out.push(w);
    }
    return out;
  };
  /** @returns {boolean} */
  const rec = () => {
    if (++pas > o.budget) return false;
    let best = -1;
    /** @type {MotRang[]} */
    let bc = [];
    for (let i = 0; i < S.length; i++) {
      if (fait[i]) continue;
      const cs = candidats(S[i]);
      if (!cs.length) return false;
      if (best < 0 || cs.length < bc.length) { best = i; bc = cs; }
    }
    if (best < 0) return true;
    const essais = melanger(bc, rnd).sort((a, b) => Math.floor(a.rang / o.tranche) - Math.floor(b.rang / o.tranche)).slice(0, 40);
    const s = S[best];
    for (const w of essais) {
      const avant = s.cells.map(([r, c]) => grille.get(cle(r, c)));
      s.cells.forEach(([r, c], i) => grille.set(cle(r, c), w.m[i]));
      pris.add(w.m);
      fait[best] = true;
      if (rec()) return true;
      pris.delete(w.m);
      fait[best] = false;
      s.cells.forEach(([r, c], i) => {
        const a = avant[i];
        if (a === undefined) grille.delete(cle(r, c)); else grille.set(cle(r, c), a);
      });
      if (pas > o.budget) return false;
    }
    return false;
  };
  return rec() ? grille : null;
}

/**
 * Une salle : gabarit, puis remplissage. Les mots de `interdits` (déjà posés dans le
 * donjon) ne reviennent pas.
 * @param {() => number} rnd @param {Vocabulaire} V
 * @param {{interdits: Set<string>, plafond: number, tranche: number}} o
 */
export function genererSalle(rnd, V, o) {
  for (let essai = 0; essai < 4000; essai++) {
    const k = 5 + Math.floor(rnd() * 3);
    /** @type {Set<number>} */
    const defs = new Set();
    while (defs.size < k) defs.add(cle(1 + Math.floor(rnd() * (T - 1)), 1 + Math.floor(rnd() * (T - 1))));
    const S = gabaritValide(defs);
    if (!S) continue;
    const g = remplir(S, V, rnd, { ...o, budget: 3000 });
    if (!g) continue;
    const rows = Array.from({ length: T }, (_, r) =>
      Array.from({ length: T }, (_, c) => (r === 0 || c === 0 || defs.has(cle(r, c)) ? '#' : /** @type {string} */ (g.get(cle(r, c))))).join(''));
    const words = S.map((s) => ({ d: s.d, r: s.r, c: s.c, answer: s.cells.map(([r, c]) => g.get(cle(r, c))).join(''), clue: '' }));
    return { rows, words, essais: essai + 1 };
  }
  return null;
}

/**
 * Cases lettres d'une salle et le nombre de mots qui passent par chacune.
 * @param {{rows: string[], words: {d: string, r: number, c: number, answer: string}[]}} salle
 */
export function croisements(salle) {
  /** @type {Map<number, number>} */
  const n = new Map();
  for (const w of salle.words) {
    for (let i = 0; i < w.answer.length; i++) {
      const p = w.d === 'H' ? cle(w.r, w.c + i) : cle(w.r + i, w.c);
      n.set(p, (n.get(p) || 0) + 1);
    }
  }
  return n;
}

/**
 * Monstres des salles par rang (salle 1, 2, 3), trois par rang : ce sont ceux qui ont un
 * dessin (`MONSTRES` de crypte/ui/dessins.js, même nom). Les points vont avec le rang.
 */
export const RANGS = [
  [{ name: 'Rat', points: 2 }, { name: 'Chauve-souris', points: 2 }, { name: 'Gelée', points: 2 }],
  [{ name: 'Gobelin', points: 3 }, { name: 'Orc', points: 3 }, { name: 'Zombie', points: 3 }, { name: 'Squelette', points: 3 }],
  [{ name: 'Gargouille', points: 4 }, { name: 'Troll', points: 4 }, { name: 'Golem', points: 4 }],
];
/**
 * Le monstre de la salle k au tour n du pack. La salle 1 tourne à chaque donjon, les autres
 * avancent en plus d'un cran (salle 2) ou deux (salle 3) à chaque tour complet de leur rang :
 * douze combinaisons sortent avant qu'une revienne. Le Squelette (1.6.0, trop long pour un
 * gardien) fait de la salle 2 un rang de quatre.
 * @param {number} k @param {number} tour
 */
export const monstreDeSalle = (k, tour) => {
  const rang = RANGS[k % 3], L = rang.length;
  return rang[(tour + (k % 3) * Math.floor(tour / L) + Math.floor(k / 3)) % L];
};
/** @type {Objet[]} */
const OBJETS = ['lanterne', 'potion', 'parchemin'];

/**
 * Répartit les lettres du gardien en gemmes : à peu près autant par salle, chaque gemme
 * sur une case lettre qui porte cette lettre, ni la clé ni le coffre, deux gemmes jamais
 * sur la même case.
 * @param {string} mot @param {{rows: string[]}[]} salles @param {Pos[]} reserve  clé et coffre de chaque salle (par salle)
 * @param {() => number} rnd
 * @returns {Pos[][]|null}
 */
export function placerGemmes(mot, salles, reserve, rnd) {
  const nb = salles.length;
  const parts = salles.map((_, k) => Math.floor(mot.length / nb) + (k < mot.length % nb ? 1 : 0));
  const lettres = melanger([...mot], rnd);
  /** @type {Pos[][]} */
  const gemmes = salles.map(() => []);
  /** @type {Set<string>[]} */
  const prises = salles.map((_, k) => new Set(reserve.slice(2 * k, 2 * k + 2).map((p) => p.join(','))));
  /** @param {number} i @returns {boolean} */
  const rec = (i) => {
    if (i === lettres.length) return true;
    const l = lettres[i];
    for (const k of melanger(salles.map((_, x) => x), rnd)) {
      if (gemmes[k].length >= parts[k]) continue;
      /** @type {Pos[]} */
      const libres = [];
      salles[k].rows.forEach((row, r) => [...row].forEach((ch, c) => {
        if (ch === l && !prises[k].has(r + ',' + c)) libres.push([r, c]);
      }));
      for (const p of melanger(libres, rnd).slice(0, 3)) {
        gemmes[k].push(p);
        prises[k].add(p.join(','));
        if (rec(i + 1)) return true;
        gemmes[k].pop();
        prises[k].delete(p.join(','));
      }
    }
    return false;
  };
  return rec(0) ? gemmes : null;
}

/**
 * Plafond de rang des mots selon la difficulté (1 à 4) et la salle : la difficulté monte
 * d'une salle à l'autre (la dernière salle va jusqu'au plafond, la première aux trois quarts).
 */
export const PLAFONDS = { 1: 2000, 2: 3500, 3: 5500, 4: 8200 };
/**
 * Combien de tranches de fréquence : beaucoup = les mots courants passent toujours devant ;
 * une seule = tout le vocabulaire sous le plafond a sa chance (les mots rares arrivent).
 */
export const TRANCHES = { 1: 6, 2: 4, 3: 2, 4: 1 };

/**
 * Un donjon complet, définitions vides (« clue: "" ») : elles s'écrivent à l'étape suivante.
 * @param {{graine: number, difficulte: 1|2|3|4, mots: MotRang[], gardiens: string[], salles?: number, ordre?: boolean, tour?: number}} o
 *   ordre : essayer les gardiens dans l'ordre donné (le pack les fait tourner), sinon au hasard ;
 *   tour : rang du donjon dans le pack, qui choisit les monstres des salles (`monstreDeSalle`)
 * @returns {Niveau|null}
 */
export function genererNiveau(o) {
  const nb = o.salles || 3;
  const V = vocabulaire(o.mots);
  const rnd = alea(o.graine * 2654435761 + o.difficulte);
  const plafond = PLAFONDS[o.difficulte];
  for (let essai = 0; essai < 20; essai++) {
    /** @type {Set<string>} */
    const interdits = new Set(o.gardiens);
    /** @type {{rows: string[], words: {d: 'H'|'V', r: number, c: number, answer: string, clue: string}[]}[]} */
    const salles = [];
    for (let k = 0; k < nb; k++) {
      const p = Math.round(plafond * (0.75 + (0.25 * k) / Math.max(1, nb - 1)));
      const s = genererSalle(rnd, V, { interdits, plafond: p, tranche: Math.max(200, Math.round(p / TRANCHES[o.difficulte])) });
      if (!s) return null;
      for (const w of s.words) interdits.add(w.answer);
      salles.push({ rows: s.rows, words: s.words });
    }
    // Clé et coffre sur des cases croisées par deux mots, loin l'une de l'autre.
    /** @type {Pos[]} */
    const reserve = [];
    for (const s of salles) {
      const croisees = [...croisements(s)].filter(([, n]) => n >= 2).map(([p]) => /** @type {Pos} */ ([Math.floor(p / T), p % T]));
      if (croisees.length < 2) return null;
      const [cleP, ...autres] = melanger(croisees, rnd);
      const loin = autres.filter((p) => Math.abs(p[0] - cleP[0]) + Math.abs(p[1] - cleP[1]) >= 3);
      const coffre = (loin.length ? loin : autres)[0];
      reserve.push(cleP, coffre);
    }
    for (const g of o.ordre ? o.gardiens : melanger(o.gardiens, rnd)) {
      if (g.length < nb * 2 || g.length > nb * 3 + 1) continue;
      const gemmes = placerGemmes(g, salles, reserve, rnd);
      if (!gemmes) continue;
      const objets = melanger(OBJETS, rnd);
      return {
        id: `crypte-${o.difficulte}-${o.graine}`,
        seed: o.graine,
        difficulty: o.difficulte,
        rooms: salles.map((s, k) => ({
          rows: s.rows,
          words: s.words,
          key: reserve[2 * k],
          chest: reserve[2 * k + 1],
          item: objets[k % objets.length],
          gems: gemmes[k],
          monster: { ...monstreDeSalle(k, o.tour || 0), hp: Math.ceil(s.words.length / 2) },
        })),
        boss: { answer: g, clue: '' },
      };
    }
  }
  return null;
}
