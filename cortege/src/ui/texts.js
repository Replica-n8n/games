// Tous les mots du jeu. Univers et personnages originaux.

/**
 * Chaque classe et ses paliers (tiers[1] à tiers[3]) : nom et ce que le palier apporte.
 * Le palier 2 a l'ancien pouvoir « ×3 », le palier 3 change une règle du jeu.
 */
export const CLASS_TEXT = {
  knight: { name: 'Chevalier', aide: 'protège ses voisins : -20 % de dégâts reçus', tiers: [null,
    { name: 'Chevalier', power: '' },
    { name: 'Paladin', power: 'renvoie les coups reçus, et protège jusqu’à deux voisins de chaque côté (-20 % de dégâts)' },
    { name: 'Bastion', power: 'encaisse les chocs : un mur ne fait plus tomber ton meneur' }] },
  archer: { name: 'Archère', aide: 'presse ses voisins : +15 % de vitesse d’attaque', tiers: [null,
    { name: 'Archère', power: '' },
    { name: 'Rôdeuse', power: 'deux flèches qui rebondissent' },
    { name: 'Vigie', power: 'tire d’un bout à l’autre de l’arène, à travers tous les monstres' }] },
  mage: { name: 'Mage', aide: 'renforce ses voisins : +15 % de dégâts', tiers: [null,
    { name: 'Mage', power: '' },
    { name: 'Archimage', power: 'explosions plus larges' },
    { name: 'Flamboyant', power: 'ta traîne brûle les monstres qui la traversent' }] },
  cleric: { name: 'Clerc', aide: 'soigne ses voisins : 1 PV toutes les 4 s', tiers: [null,
    { name: 'Clerc', power: '' },
    { name: 'Grand prêtre', power: 'soigne toute la file et relève un héros tombé par vague' },
    { name: 'Saint', power: 'chaque héros tombé revient en queue' }] },
};

/** Nom d'un héros selon son palier. */
/** Les réactions en chaîne (1.7.0), annoncées la première fois et sur la tuile de cuivre. */
export const CHAINE_TEXT = {
  knight: 'Une onde sonne les voisins',
  archer: 'La flèche qui tue repart',
  mage: 'Les victimes explosent',
  cleric: 'Une lueur soigne un héros',
};

export const heroName = (h) => CLASS_TEXT[h.cls].tiers[h.tier].name;

export const UPGRADE_TEXT = {
  damage: { icon: '+', title: 'Lames affûtées', desc: '+20 % de dégâts pour tout le cortège' },
  rate: { icon: '»', title: 'Cadence', desc: '+15 % de vitesse d’attaque' },
  hp: { icon: 'PV', title: 'Robustesse', desc: '+4 PV max pour tous et soin complet' },
  camp: { icon: '✚', title: 'Feu de camp', desc: 'Soigne entièrement le cortège' },
  banner: { icon: '⚑', title: 'Bannière', desc: 'Les recrues apparaissent 40 % plus souvent' },
  slow: { icon: '–', title: 'Pas mesuré', desc: 'Le cortège avance un peu moins vite' },
};

const pct = (m) => Math.round((m - 1) * 100) + ' %';

/** Texte d'une carte. Avec la partie S, la carte dit aussi où on en est, avant → après :
 * c'est l'accumulation qui doit se sentir, pas seulement le +20 %. */
export function upgradeText(id, S = null, U = null) {
  if (id.startsWith('recruit:')) {
    const k = id.slice(8), c = CLASS_TEXT[k];
    if (!S) return { sprite: k, title: 'Recrue : ' + c.name, desc: '' };
    const n = S.cnt[k];
    // La fusion ne se dit pas : elle se voit quand elle arrive.
    const next = n + 1 === 2 ? ' · +30 % de dégâts' : '';
    return { sprite: k, title: 'Recrue : ' + c.name, desc: '×' + n + ' → ×' + (n + 1) + next };
  }
  const t = UPGRADE_TEXT[id];
  if (!S || !U) return t;
  const m = S.mods;
  if (id === 'damage') return { ...t, desc: 'Dégâts du cortège : +' + pct(m.dmg) + ' → +' + pct(m.dmg * U.damage) };
  if (id === 'rate') return { ...t, desc: 'Vitesse d’attaque : +' + pct(m.rate) + ' → +' + pct(m.rate * U.rate) };
  if (id === 'hp') return { ...t, desc: 'PV en plus : +' + m.hp + ' → +' + (m.hp + U.hp) + ', et soin complet' };
  return t;
}

/** Les super pouvoirs, par classe puis palier (1 à 3) : nom et ce qu'il fait. */
export const SUPER_TEXT = {
  knight: [null, { name: 'Rempart', desc: 'plus aucun coup reçu pendant 3 s' }, { name: 'Charge', desc: 'la file fonce et écrase tout ce qu’elle touche' }, { name: 'Forteresse', desc: 'une onde repousse tout l’écran, et 4 s sans coup reçu' }],
  archer: [null, { name: 'Volée', desc: 'six flèches sur les monstres les plus proches' }, { name: 'Pluie de flèches', desc: 'une flèche sur chaque monstre' }, { name: 'Tempête', desc: '4 s de flèches sur tout l’écran, les monstres ralentissent' }],
  mage: [null, { name: 'Boule de feu', desc: 'explose sur le groupe le plus serré' }, { name: 'Embrasement', desc: 'tout brûle : les petits meurent, les gros sont roussis' }, { name: 'Météores', desc: 'sept météores, annoncés par leur ombre' }],
  cleric: [null, { name: 'Soin', desc: 'toute la file à pleine vie' }, { name: 'Résurrection', desc: 'soin, et le dernier héros tombé revient' }, { name: 'Sanctuaire', desc: 'soin, trois héros tombés reviennent, 3 s sans coup reçu' }],
};

export const plural = (n, one, many) => n + ' ' + (n > 1 ? many : one);
