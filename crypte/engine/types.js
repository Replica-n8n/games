// Types partagés du moteur (JSDoc, vérifiés par tsc en mode strict).

/** @typedef {'H'|'V'} Sens */
/** @typedef {[number, number]} Pos */
/** @typedef {'lanterne'|'parchemin'|'potion'} Objet */

/**
 * @typedef {Object} Mot
 * @property {Sens} d
 * @property {number} r
 * @property {number} c
 * @property {string} answer
 * @property {string} clue
 * @property {string} [long]  définition longue, montrée dans la barre sous la grille (1.7.0)
 */

/**
 * @typedef {Object} Monstre
 * @property {string} name
 * @property {number} hp
 * @property {number} points
 */

/**
 * @typedef {Object} Salle
 * @property {string[]} rows
 * @property {Mot[]} words
 * @property {Pos} key
 * @property {Pos} chest
 * @property {Objet} item
 * @property {Pos[]} gems
 * @property {Monstre} monster
 */

/**
 * @typedef {Object} Niveau
 * @property {string} id
 * @property {number} seed
 * @property {number} difficulty
 * @property {Salle[]} rooms
 * @property {{answer: string, clue: string}} boss
 */

/**
 * @typedef {Object} Config
 * @property {number} coeursDepart
 * @property {number} coeursMax
 * @property {Record<Objet, number>} objetsDepart
 * @property {{mot: number, coffre: number, gemme: number, victoire: number, parCoeur: number}} points
 * @property {boolean} penaliteDouce  la première erreur de chaque mot ne coûte pas de cœur
 * @property {{seuil: number, nom: string}[]} rangs  seuil = part du score maximal (0 à 1), du plus haut au plus bas
 */

/**
 * @typedef {{k: number, wi: number, cur: Pos}} SelMot
 * @typedef {{boss: true, i: number}} SelBoss
 * @typedef {SelMot|SelBoss|null} Selection
 */

/**
 * @typedef {Object} Etat
 * @property {number} v                     version du format de sauvegarde
 * @property {string} niveau                id du niveau
 * @property {number} pv
 * @property {Record<Objet, number>} inv
 * @property {Record<string, string>[]} grid   par salle : "r,c" -> lettre saisie
 * @property {Record<string, true>[]} lock     par salle : "r,c" -> case figée
 * @property {boolean[][]} solved
 * @property {number[]} mon                  PV restants du monstre de chaque salle
 * @property {number} room                   salle où l'on joue (les précédentes sont refermées)
 * @property {number} open                   dernière salle ouverte ; = nombre de salles quand le boss est ouvert
 * @property {boolean[]} chest
 * @property {string[]} bossT
 * @property {Record<string, number>} erreurs  "k:wi" ou "boss" -> nombre d'erreurs
 * @property {number} aides
 * @property {boolean} won
 * @property {boolean} lost
 * @property {Selection} sel
 */

/**
 * @typedef {(
 *  {type: 'motJuste', k: number, wi: number, answer: string, cascade: boolean} |
 *  {type: 'motFaux', k: number, wi: number, saisie: string, coeurPerdu: boolean, monstreMort: boolean} |
 *  {type: 'monstreVaincu', k: number, name: string, points: number} |
 *  {type: 'coffre', k: number, item: Objet} |
 *  {type: 'cadenas', k: number} |
 *  {type: 'porte', k: number, boss: boolean} |
 *  {type: 'gemme', k: number, lettre: string} |
 *  {type: 'salleTerminee', k: number} |
 *  {type: 'demandeFermeture', k: number, restants: number, monstreDebout: boolean} |
 *  {type: 'salleFermee'} |
 *  {type: 'entree', k: number} |
 *  {type: 'objetUtilise', item: Objet} |
 *  {type: 'refus', raison: 'pasDeSelection'|'pasDObjet'|'lanterneBoss'|'parcheminBoss'|'pleineForme'|'partieFinie'|'caseFigee'} |
 *  {type: 'bossFaux', saisie: string, coeurPerdu: boolean} |
 *  {type: 'victoire'} |
 *  {type: 'defaite'}
 * )} Evenement
 */

/**
 * @typedef {(
 *  {t: 'toucherCase', k: number, r: number, c: number, confirme?: boolean} |
 *  {t: 'toucherBoss', i: number, confirme?: boolean} |
 *  {t: 'entrer', k: number, confirme?: boolean} |
 *  {t: 'lettre', ch: string} |
 *  {t: 'effacer'} |
 *  {t: 'objet', nom: Objet}
 * )} Action
 */

export {};
