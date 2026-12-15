// TOUT l'équilibrage du jeu vit ici. Rien ne se règle au jugé :
// après un changement, relancer `node tools/cortege-simulation.mjs`.

export const GRID = { cols: 13, rows: 19 };

/** Pas de la logique : 60 fois par seconde, quel que soit l'écran. */
export const TICK = 1 / 60;

/** Pas de grille du cortège, en millisecondes. */
export const STEP = {
  baseMs: 200,
  perWaveMs: 7,
  minMs: 115,
  /** « Vitesse réduite » (option d'accessibilité) : multiplie le pas. */
  slowOption: 1.35,
  /** Après une collision : le nouveau meneur attend ce fragment de pas en plus. */
  crashGrace: 0.8,
};

/** Tolérance au mur (« coyote ») : devant un mur ou le cortège, sans virage demandé,
 * le meneur s'arrête holdMs avant de tomber, le temps qu'un virage tardif arrive.
 * Si l'écran a été touché il y a moins de touchWindow secondes (un balayage que le
 * téléphone n'a pas reconnu), il tourne tout seul vers le côté le plus dégagé. */
export const COYOTE = { holdMs: 120, touchWindow: 1 };

/** Les héros. hp : PV, dmg : dégâts, cd : secondes entre deux attaques, rng : portée en cases. */
export const CLASSES = {
  knight: { hp: 16, dmg: 3, cd: 0.7, rng: 1.6 },
  archer: { hp: 9, dmg: 2, cd: 0.75, rng: 5 },
  mage: { hp: 8, dmg: 3, cd: 1.5, rng: 4.5 },
  cleric: { hp: 10, dmg: 1, cd: 1.8, rng: 3.5 },
};
export const CLASS_KEYS = Object.keys(CLASSES);

/** Héros du départ, de la tête à la queue. */
export const START = ['knight', 'archer'];

/** 2 héros d'une classe : ×two ; 3 et plus : ×three et pouvoir spécial. */
export const SYNERGY = { two: 1.3, three: 1.6 };

export const POWERS = {
  /** Chevalier ×3 : à chaque coup reçu, renvoie thornsReflect fois le coup (au moins
   * thorns), avec les bonus de dégâts. Avant : 2 fixes, invisibles dès la vague 5. */
  thorns: 2,
  thornsReflect: 2,
  /** Archère ×3 : nombre de rebonds de chaque flèche. */
  bounces: 2,
  /** Archère ×3 : la flèche rebondit vers un 2e ennemi à cette distance, avec ces dégâts. */
  bounceRange: 3,
  bounceDamage: 0.7,
  /** Mage ×3 : rayon d'explosion (sinon `mageRadius`). */
  mageRadiusBig: 2,
};

export const COMBAT = {
  mageRadius: 1.4,
  mageShotSpeed: 7,
  shotSpeed: 12,
  healBase: 2,
  /** Sans cible à portée, un héros regarde de nouveau après ce délai. */
  retarget: 0.1,
  enemyHitCooldown: 0.9,
  reach: 0.62,
  reachBoss: 1.05,
  separation: 0.35,
  batWobbleFreq: 7,
  batWobble: 0.8,
  /** Acharnement : un monstre vivant depuis plus de rageAfter secondes accélère de
   * rageGain par seconde, jusqu'à aller rageCatchUp fois plus vite que le cortège.
   * Sans ça, un monstre qui poursuit un cortège plus rapide que lui tournait en rond
   * hors de portée et la vague ne finissait jamais (graines 1002 et 1004). */
  rageAfter: 12,
  rageGain: 0.08,
  rageCatchUp: 1.2,
};

export const ENEMIES = {
  slime: { hp: 5, sp: 1.1, dmg: 2, pts: 10 },
  bat: { hp: 3, sp: 2.1, dmg: 1, pts: 12 },
  orc: { hp: 14, sp: 0.8, dmg: 4, pts: 30 },
  /** La crypte : il garde ses distances et tire des orbes (que les piliers arrêtent). */
  wisp: { hp: 4, sp: 1.2, dmg: 2, pts: 20 },
  /** Le marais : elle avance lentement puis bondit sur le cortège. */
  frog: { hp: 7, sp: 0.7, dmg: 3, pts: 25 },
  /** Le village (1.8.0) : l'orc à torche, plus rapide et plus fragile que l'orc. */
  torche: { hp: 8, sp: 1.25, dmg: 3, pts: 18 },
  /** Les chefs n'apparaissent que comme chefs : PV, vitesse et coups viennent de BOSS. */
  pillard: { hp: 14, sp: 0.7, dmg: 6, pts: 300 },
  /** Le fretin (1.6.0), un par monde (WORLDS[].fretin) : il arrive en essaims et meurt
   * d'un coup, toujours (ses PV ne suivent pas hpScale). Petit (sz) : il se serre. Avant,
   * la difficulté montait par des PV au carré : à la vague 21 le cortège mettait 18 s à
   * vider l'écran, les monstres s'entassaient et bouchaient l'arène (cortege-foule.mjs). */
  mini: { hp: 1, sp: 1.5, dmg: 1, pts: 3, sz: 0.6, fretin: true },
  flammeche: { hp: 1, sp: 1.7, dmg: 1, pts: 3, sz: 0.6, fretin: true },
  tetard: { hp: 1, sp: 1.3, dmg: 1, pts: 3, sz: 0.6, fretin: true },
  rat: { hp: 1, sp: 1.6, dmg: 1, pts: 3, sz: 0.6, fretin: true },
};

/**
 * Les chefs (1.8.0) : un par lieu (WORLDS[].chef), chacun avec UN geste à lui. Leurs PV,
 * vitesse et coups restent ceux de BOSS. Le pillard du village lance une torche toutes les
 * feuEvery s sur une case devant le meneur (vol de vol s, la case marquée) ; elle brûle
 * dure s, et un héros dessus perd degats (× dmgScale) toutes les tic s.
 */
export const CHEFS = {
  pillard: { feuEvery: 3.2, premier: 2, vol: 0.7, avance: 3, dure: 4, tic: 0.5, degats: 2 },
};

export const WISP = { keepMin: 3, keepMax: 4.2, shootEvery: 2.2, orbSpeed: 4, orbLife: 3, orbHit: 0.45 };
export const FROG = { leapEvery: 2.6, leapTime: 0.4, leapDist: 3.5, leapFrom: 5 };

/** Boue du marais : le pas suivant du cortège dure mudSlow fois plus longtemps. */
export const MUD = { slow: 1.5 };

export const BOSS = { every: 5, type: 'orc', hpBase: 50, hpPerWave: 8, sp: 0.7, dmg: 6, pts: 300, size: 2 };

export const WAVES = {
  countBase: 6,
  countPerWave: 4,
  firstSpawn: 1.4,
  /** Les monstres arrivent par meutes de floor(packBase + packPerWave × vague), au plus
   * packMax, éparpillées sur packSpread cases, une meute toutes les gap secondes.
   * Avant : un par un, et un cortège de 12 n'avait jamais rien à faucher. */
  packBase: 3,
  packPerWave: 0.4,
  packMax: 8,
  packSpread: 2.4,
  gapBase: 3.2,
  gapPerWave: 0.1,
  gapMin: 1.6,
  /** Courbe de difficulté. Jusqu'à la vague `gentleUntil`, les PV montent en ligne
   * droite (×(1 + hpGrowth × vague)) ; ensuite s'ajoute hpLate × (vague - gentleUntil)²,
   * et les coups des monstres frappent de dmgLate en plus par vague.
   * 1.6.0 : hpLate 0,1 → 0,05 et dmgLate 0,2 → 0,5. Avec des PV au carré, le cortège
   * mettait 18 s à vider l'écran à la vague 21 et les monstres bouchaient l'arène ; la fin
   * de partie vient maintenant des coups (et du fretin), plus d'un mur de PV. Vague moyenne
   * du robot : 21,2 (1.5.0 : 21,9), médiane 18 inchangée. */
  gentleUntil: 10,
  hpGrowth: 0.12,
  hpLate: 0.05,
  dmgLate: 0.5,
  /** Dès la vague 1, les coups montent aussi de dmgEarly par vague. */
  dmgEarly: 0.15,
  /** Vitesse des monstres : ×(1 + speedGrowth × vague). */
  speedGrowth: 0.02,
  /** Vagues 3 à 8 : le cortège y fusionne ses premiers héros (file courte et solide) ;
   * sans ce coup de pression, tourner en rond sans regarder ne coûtait plus rien
   * (0,12 héros perdu par vague, contre 0,57 avant que la fusion des recrues marche).
   * Les monstres y frappent de earlyDmg en plus, et earlyOrc d'orcs en plus. */
  earlyFrom: 3,
  earlyTo: 8,
  earlyDmg: 0.45,
  earlyOrc: 0.25,
  orcFromWave: 3,
  orcChanceBase: 0.15,
  orcChancePerWave: 0.02,
  slimeShare: 0.6,
  /** Les monstres n'apparaissent pas à moins de cette distance du meneur (8 essais). */
  safeSpawn: 4,
  clearBonusPerWave: 50,
  /** Essaims de fretin (1.6.0) : dès la vague fretinFrom, une meute devient un essaim avec
   * la chance fretinPart(w) (de fretinPartBase, +fretinPartPerWave par vague, au plus
   * fretinPartMax). Un essaim prend fretinCout places de la vague et compte essaim(w)
   * fretins (essaimBase + essaimPerWave par vague, au plus essaimMax). Dès la vague 4, ils
   * rendaient les vagues 4 à 6 sans risque pour qui tourne en rond (0,42 héros perdu par
   * vague, cortege-puissance.mjs --controle ; 0,58 sans eux) ; dès la 6, 0,47 : ils
   * arrivent à la vague 7, après la fenêtre où tourner en rond doit coûter. */
  fretinFrom: 7,
  fretinPartBase: 0.3,
  fretinPartPerWave: 0.03,
  fretinPartMax: 0.6,
  fretinCout: 1,
  essaimBase: 6,
  essaimPerWave: 0.35,
  essaimMax: 15,
  /** Au-delà de `plafond` monstres vivants, la meute suivante attend (images/s mesurées). */
  plafond: 110,
};

/** Bannières de recrutement. */
export const TOKENS = { firstDelay: 3, delayBase: 12, delayRand: 6, maxOnBoard: 2, maxHeroes: 12, minDistLeader: 3 };

/** Améliorations proposées entre les vagues. */
export const UPGRADES = { damage: 1.2, rate: 1.15, hp: 4, banner: 1.4, slowMs: 14, choices: 3 };

/**
 * Encerclement : la file refermée sur elle-même (meneur collé à un héros de la file ou
 * à sa TRAÎNE, les `trail` dernières cases quittées par la queue) écrase tous les
 * monstres ordinaires enfermés ; un chef y perd bossShare de ses PV max. Puis une
 * pause de `cooldown` secondes. Les monstres écrasés valent `ptsBonus` fois leurs points.
 * La traîne permet à un cortège de 2 de fermer une boucle autour d'une case. Chaque
 * monstre écrasé rend `heal` PV à chaque héros (au plus healMax par encerclement) : aller
 * au contact pour encercler coûtait plus de héros que ça n'en sauvait.
 */
export const ENCIRCLE = { trail: 10, bossShare: 0.25, cooldown: 0.6, ptsBonus: 2, heal: 1, healMax: 4 };

/**
 * Ordre de la file : chaque héros aide ses deux voisins (devant et derrière).
 * Chevalier : coups reçus × guard. Archère : vitesse d'attaque × rate. Mage : dégâts
 * (et soins) × dmg. Clerc : regen PV par seconde. Deux voisins de la même classe ne
 * cumulent pas ; deux classes différentes, si.
 */
export const NEIGHBOR = { guard: 0.8, rate: 1.15, dmg: 1.15, regen: 0.25 };

/**
 * Paliers. Trois héros de la même classe ET du même palier, côte à côte, fusionnent
 * aussitôt en un héros du palier suivant (3 au plus). Un palier 3 vaut PLUS que les
 * trois paliers 2 qu'il remplace (en 8 PV / 6 dégâts, il valait moins : +0,4 vague). Il a `hp` fois les PV et
 * `dmg` fois les dégâts (et les soins) de sa classe. Pour les synergies, un héros compte
 * pour `weight` héros de sa classe. Pouvoirs : palier 2 = l'ancien pouvoir « ×3 » ;
 * palier 3 = une règle qui change (voir TIER3).
 */
// 1.5.0 : dmg 2,5 → 2,4 et 8 → 7,5 pour reprendre ce qu'ajoutent les critiques (CRIT) ;
// robot sur 400 parties : vague moyenne 21,9 → 22,1, médiane 19 → 19 (sans reprise : 22,6).
export const TIERS = {
  1: { hp: 1, dmg: 1, weight: 1 },
  2: { hp: 3, dmg: 2.4, weight: 3 },
  3: { hp: 9, dmg: 7.5, weight: 9 },
};

/**
 * Critiques (1.5.0, « des coups qui claquent ») : MÉRITÉS, jamais au palier 1 (Julie : pas
 * de gros dégâts dès le début si on ne l'a pas mérité). Tirés quand le héros frappe ; un
 * rebond, un soin ou un pouvoir ne critiquent pas. Ce qu'ils ajoutent en moyenne
 * (chance × (mult − 1)) est repris sur TIERS[n].dmg, réglé au robot.
 */
export const CRIT = { chance: { 2: 0.08, 3: 0.15 }, mult: 2 };

/**
 * Recul (1.5.0) : un coup d'un héros de palier 2 ou 3 qui ôte au moins `part` de la vie max
 * d'un monstre qui survit, ou un critique, le repousse de dist × part cases (au plus `max`),
 * sans dégât en plus. Un chef recule `chef` fois moins. MÉRITÉ comme les critiques : ouvert
 * au palier 1, il éloignait les petits monstres de la file et tourner en rond ne coûtait
 * plus rien aux vagues 4-6 (0,61 → 0,47 héros par vague, cortege-puissance.mjs).
 */
export const RECUL = { part: 0.4, dist: 1, max: 0.6, chef: 0.5, duree: 0.12 };

export const TIER3 = {
  /** Bastion : un choc lui coûte cette part de ses PV max, et la file tourne au lieu de perdre son meneur. */
  bastionCrash: 0.25,
  /** Vigie : demi-largeur du trait qui traverse l'arène. */
  vigieWidth: 0.55,
  /** Vigie : portée en cases (le trait traverse ensuite toute l'arène). Avant 1.8.1 elle visait
   * partout (99) : une file de 5 tenait jusqu'à la vague 50, +33 contre une Rôdeuse
   * (cortege-ordres.mjs --bloc 7), quand les autres paliers 3 font +2 à +5. */
  vigieRange: 6.5,
  /** Vigie : part des dégâts du palier 3 que porte le trait (il touche toute la ligne). */
  vigieDmg: 0.35,
  /** Flamboyant : dégâts par seconde de la traîne en feu (× bonus de dégâts), appliqués toutes les flameTick s. */
  flameDps: 6,
  flameTick: 0.5,
  /** Saint : un héros tombé revient en queue après saintDelay s, avec saintHp de ses PV. */
  saintDelay: 4,
  saintHp: 0.5,
  /** Grand prêtre : relève priestPerWave héros par vague, après priestDelay s. */
  priestDelay: 6,
  priestPerWave: 1,
};

/**
 * Super pouvoirs (supers.js). Les monstres lâchent des gemmes : à la vague w, chaque
 * monstre ordinaire en lâche une avec la chance gemsPerWave / (monstres de la vague),
 * × dropWeight de son type ; un chef en lâche bossGems. Un héros à moins de `pickup`
 * case la ramasse ; au sol plus de gemLife s, elle s'éteint ; la fin de vague ramasse
 * le reste. Jauge commune de `gauge` gemmes. Dégâts en « unités » : les PV d'un slime
 * à la vague en cours. Un chef perd une PART de ses PV max (…Boss). Banc : robot,
 * environ un pouvoir par vague (cortege-simulation.mjs le compte).
 */
export const SUPER = {
  gauge: 8, gemsPerWave: 10, bossGems: 3, maxGems: 14, pickup: 0.75, gemLife: 12,
  dropWeight: { slime: 1, bat: 1, wisp: 1.3, frog: 1.3, torche: 1.2, orc: 2 },
  // Chevalier : Rempart (plus aucun coup reçu), Charge (la file fonce et écrase), Forteresse (onde + rempart).
  shield: 3, charge: 2, chargeSpeed: 2.5, chargeReach: 0.8, chargeBoss: 0.15,
  fortShield: 4, fortPush: 3, fortDmg: 2, fortBoss: 0.05,
  // Archère : Volée (les plus proches), Pluie (tout l'écran), Tempête (pluie qui dure et ralentit).
  volley: 6, volleyDmg: 2.2, rainDmg: 2.2, arrowBoss: 0.04, arrowDelay: 0.3, rainSpread: 1.2,
  storm: 4, stormTick: 0.4, stormDmg: 0.6, stormBoss: 0.02, stormSlow: 0.35,
  // Mage : Boule de feu (le groupe le plus serré), Embrasement (tout brûle), Météores.
  fireballR: 2, fireballDmg: 4, fireballBoss: 0.1, fireballTime: 0.5,
  blazeDmg: 2.2, blazeBoss: 0.2, blazeTime: 1.2, blazeSpeed: 6, scorch: 3,
  meteors: 7, meteorR: 1.6, meteorDmg: 4, meteorBoss: 0.1, meteorTime: 1.1, meteorGap: 0.2,
  // Clerc : Soin (toute la file), Résurrection (un tombé revient), Sanctuaire (jusqu'à 3, et rempart).
  sanctuary: 3, reviveDelay: 0.8, fallenMax: 12,
};

/**
 * Réactions en chaîne (1.7.0, tranche 4 du spectacle). Ouvertes quand la tuile d'une classe
 * est cerclée de cuivre (un héros de palier 2 ou plus) : un monstre tué par cette classe
 * déclenche sa chaîne. Sa force suit le monstre qui meurt : poids = vie max / vie d'un slime
 * de la vague, borné à [poidsMin, poidsMax] (un fretin fait une étincelle, un orc une
 * vraie déflagration). Une chaîne s'arrête après `rebonds` rangs (`rebondsP3` avec un
 * palier 3), un monstre n'y compte qu'une fois. `actif` : les bancs comparent avec et sans.
 */
export const CHAINES = {
  actif: true, seuil: 3, palier: 2,
  rebonds: 3, rebondsP3: 4,
  poidsMin: 0.15, poidsMax: 3,
  /** Mage : explosion de rayon r0 + rK × √poids, dégâts `part` × vie max du mort (au moins 1).
   *  Un voisin tué explose `delai` s plus tard : on voit la chaîne courir (tout d'un coup, on
   *  ne voyait qu'un grand flash). */
  mage: { r0: 0.6, rK: 0.8, part: 0.9, delai: 0.09 },
  /** Archère : la flèche qui tue repart vers le plus proche à `portee` cases, dégâts × `garde`. */
  archer: { portee: 4, garde: 1.2 },
  /** Chevalier : onde de rayon r0 + rK × √poids, sonne `sonne` s (un chef moitié moins), repousse. */
  knight: { r0: 0.8, rK: 0.7, sonne: 1, recul: 0.5 },
  /** Clerc : une lueur file à `vitesse` cases/s soigner le plus blessé de soin × poids × bonus. */
  cleric: { vitesse: 14, soin: 2 },
};
