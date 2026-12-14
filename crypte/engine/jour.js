// Donjon du jour, statistiques et partage. Pur : aucun DOM, la date est toujours passée.

/** @typedef {import('./types.js').Niveau} Niveau */
/** @typedef {import('./types.js').Etat} Etat */
/** @typedef {import('./types.js').Config} Config */

/** La date locale du téléphone, « 2026-12-14 ». @param {Date} d */
export const cleDuJour = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Numéro du jour depuis le 1er janvier 2026 (calendrier, sans heure ni fuseau). @param {string} cle */
export const numeroDuJour = (cle) => {
  const [a, m, j] = cle.split('-').map(Number);
  return Math.round((Date.UTC(a, m - 1, j) - Date.UTC(2026, 0, 1)) / 86400000);
};

/** La difficulté suit la semaine : facile en début de semaine, expert le dimanche. */
export const DIF_DU_JOUR = /** @type {const} */ ([4, 1, 1, 2, 2, 3, 3]); // dimanche, lundi… samedi

/**
 * Le donjon du jour : le même pour tout le monde à une date donnée. Dans sa difficulté,
 * les donjons se suivent dans un ordre mélangé (pas deux fois le même deux semaines de suite).
 * @param {Record<number, Niveau[]>} packs @param {string} cle
 */
export function donjonDuJour(packs, cle) {
  const n = numeroDuJour(cle);
  const [a, m, j] = cle.split('-').map(Number);
  const js = new Date(Date.UTC(a, m - 1, j)).getUTCDay();
  const liste = packs[DIF_DU_JOUR[js]];
  const semaine = Math.floor((n + 3) / 7); // la semaine change le lundi (le 1er janvier 2026 est un jeudi)
  // Les deux jours de même difficulté (lundi, mardi…) prennent deux donjons voisins.
  return liste[(semaine * 2 + (js % 2 === 0 ? 1 : 0)) % liste.length];
}

/**
 * Statistiques du joueur.
 * @typedef {{jouees: number, gagnees: number, mots: number, jours: Record<string, number>, meilleure: number}} Stats
 *  jours : date -> score du donjon du jour (0 = perdu) ; meilleure : plus longue série de jours gagnés
 */

/** @returns {Stats} */
export const statsVides = () => ({ jouees: 0, gagnees: 0, mots: 0, jours: {}, meilleure: 0 });

/** Jours gagnés d'affilée, en finissant aujourd'hui ou hier (la série tient tant qu'aujourd'hui n'est pas raté). @param {Stats} st @param {string} cle */
export function serie(st, cle) {
  let n = numeroDuJour(cle);
  const gagne = (/** @type {number} */ k) => {
    const d = new Date(Date.UTC(2026, 0, 1) + k * 86400000);
    const c = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    return (st.jours[c] || 0) > 0;
  };
  if (st.jours[cle] === 0) return 0; // perdu aujourd'hui : la série tombe
  if (!gagne(n)) n--; // pas encore joué aujourd'hui : elle tient encore
  let s = 0;
  while (gagne(n - s)) s++;
  return s;
}

/**
 * Une partie finie entre dans les statistiques.
 * @param {Stats} st @param {{gagne: boolean, mots: number, score: number, jour?: string}} p
 * @returns {Stats}
 */
export function noterPartie(st, p) {
  const r = { ...st, jours: { ...st.jours } };
  r.jouees++;
  if (p.gagne) r.gagnees++;
  r.mots += p.mots;
  if (p.jour) {
    r.jours[p.jour] = p.gagne ? p.score : 0;
    r.meilleure = Math.max(r.meilleure, serie(r, p.jour));
  }
  return r;
}

/**
 * Le résultat à partager, façon Wordle : une ligne par salle (un carré par mot : vert du
 * premier coup, jaune après une erreur, noir pas trouvé ; une tête de mort si le monstre
 * est battu), puis le gardien et les cœurs. Aucune lettre : rien n'est dévoilé.
 * @param {Niveau} niveau @param {Etat} s @param {{titre: string, score: number}} o
 */
export function texteResultat(niveau, s, o) {
  const lignes = niveau.rooms.map((rm, k) => rm.words.map((_, wi) =>
    !s.solved[k][wi] ? '⬛' : s.erreurs[`${k}:${wi}`] ? '🟨' : '🟩').join('') + (s.mon[k] <= 0 ? ' 💀' : ''));
  const fin = s.won ? `🐉 ${'❤️'.repeat(s.pv)}${'🖤'.repeat(Math.max(0, 5 - s.pv))}` : '🪦';
  return `${o.titre}\n${lignes.join('\n')}\n${fin}\n${o.score} points${s.aides ? ` · ${s.aides} aide${s.aides > 1 ? 's' : ''}` : ''}`;
}
