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
 * @property {{answer: string, clue: string, sceaux?: Sceau[], pouvoir?: Pouvoir, releve?: Sceau}} boss
 */

/**
 * Un sceau du gardien (1.9.0) : un mot à trouver, peut-être avec une lettre imposée [position, lettre].
 * @typedef {{answer: string, clue: string, impose?: [number, string], leurre?: string}} Sceau
 * @typedef {'pierre'|'chant'|'feu'|'sang'|'rebours'|'poison'|'reforge'|'fausse'|'crapaud'|'invisible'|'fige'|'vol'|'or'|'encre'|'releve'|'toile'} Pouvoir
 */

/**
 * @typedef {Object} Config
 * @property {number} coeursDepart
 * @property {number} coeursMax
 * @property {Record<Objet, number>} objetsDepart
 * @property {{mot: number, coffre: number, gemme: number, victoire: number, parCoeur: number}} points
 * @property {boolean} penaliteDouce  la première erreur de chaque mot ne coûte pas de cœur
 * @property {{pierre: number[], soif: number[], fige: number[], encre: number[]}} pouvoirs  par difficulté (1 à 4) : coups pour briser une lettre pétrifiée, secondes entre deux morsures du vampire, secondes de clavier gelé (basilic), coups de doigt pour essuyer l'encre (kraken)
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
 * @property {boolean} [demasque]           son nom trouvé : on brise ses sceaux (1.9.0)
 * @property {number} [sceau]               sceaux déjà brisés
 * @property {string[]} [sceauT]            lettres du sceau en cours (la lettre imposée y est déjà)
 * @property {Record<string, number>} [pierre]  case pétrifiée -> coups qui restent pour la briser
 * @property {boolean} [chant]              clavier mélangé jusqu'au prochain sceau
 * @property {boolean} [brule]              définition du sceau en cours brûlée
 * @property {boolean} [rebours]            le mot s'écrit de droite à gauche jusqu'au prochain sceau (Minotaure)
 * @property {boolean} [poison]             la prochaine erreur coûte deux cœurs (Manticore)
 * @property {number} [soif]                secondes avant la prochaine morsure du vampire
 * @property {1|2} [fausse]                 deux définitions, la vraie est la 1re ou la 2e (Chimère)
 * @property {{l: string, sur: string}} [crapaud]  la lettre l manque au clavier, le crapaud est sur la touche sur (Sorcière)
 * @property {boolean} [invisible]          les lettres tapées ne se voient plus (Fantôme)
 * @property {number} [fige]                secondes de clavier gelé (Basilic)
 * @property {number} [vol]                 sceau où la harpie a volé un cœur ; rendu si le suivant est brisé sans erreur
 * @property {boolean} [sansOr]             le griffon a repris la lettre d'or (tout le combat)
 * @property {{cote: number, reste: number}} [encre]  encre sur une moitié du clavier (0 gauche, 1 droite), coups pour l'essuyer (Kraken)
 * @property {boolean} [touche]             une erreur pendant les sceaux (le squelette se relèvera)
 * @property {boolean} [releve]             le squelette s'est relevé : un sceau de plus
 * @property {boolean} [toile]              la touche Effacer est collée (Araignée)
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
 *  {type: 'refus', raison: 'pasDeSelection'|'pasDObjet'|'lanterneBoss'|'parcheminBoss'|'pleineForme'|'partieFinie'|'caseFigee'|'fige'|'crapaud'|'toile'} |
 *  {type: 'bossFaux', saisie: string, coeurPerdu: boolean} |
 *  {type: 'demasque'} |
 *  {type: 'sceauBrise', n: number} |
 *  {type: 'sceauFaux', saisie: string, coeurPerdu: boolean, pouvoir?: Pouvoir, i?: number} |
 *  {type: 'pierreFrappee', i: number, reste: number} |
 *  {type: 'morsure'} |
 *  {type: 'crapaudPris', l: string} |
 *  {type: 'encreEssuyee'} |
 *  {type: 'degel'} |
 *  {type: 'rendu'} |
 *  {type: 'releve'} |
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
 *  {t: 'objet', nom: Objet} |
 *  {t: 'temps', s: number} |
 *  {t: 'crapaud'} |
 *  {t: 'essuyer'}
 * )} Action
 */

export {};
