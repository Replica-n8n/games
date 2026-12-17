// Tous les réglages de la partie. Le moteur ne contient aucune de ces valeurs en dur.

/** @type {import('./types.js').Config} */
export const CONFIG = {
  coeursDepart: 5,
  coeursMax: 5,
  objetsDepart: { lanterne: 1, parchemin: 0, potion: 0 },
  points: { mot: 1, coffre: 2, gemme: 2, victoire: 10, parCoeur: 2 },
  penaliteDouce: false,
  pouvoirs: { pierre: [2, 3, 3, 4], soif: [15, 15, 15, 15], fige: [2, 3, 3, 4], encre: [3, 4, 5, 6] },
  rangs: [
    { seuil: 0.9, nom: 'Maître de la crypte' },
    { seuil: 0.7, nom: 'Gardien des glyphes' },
    { seuil: 0.5, nom: 'Graveur de runes' },
    { seuil: 0.3, nom: 'Déchiffreur de dalles' },
    { seuil: 0, nom: 'Porteur de torche' },
  ],
};

/**
 * Config de base, surchargée par les réglages du joueur.
 * @param {Partial<import('./types.js').Config>} [reglages]
 * @returns {import('./types.js').Config}
 */
export function configAvec(reglages = {}) {
  return { ...CONFIG, ...reglages };
}
