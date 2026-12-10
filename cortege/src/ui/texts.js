// Tous les mots du jeu. Univers et personnages originaux.

export const CLASS_TEXT = {
  knight: { name: 'Chevalier', power: 'Épines', desc: 'renvoie les coups reçus', aide: 'protège ses voisins : -35 % de dégâts reçus' },
  archer: { name: 'Archère', power: 'Ricochet', desc: 'flèches qui rebondissent', aide: 'presse ses voisins : +25 % de vitesse d’attaque' },
  mage: { name: 'Mage', power: 'Déflagration', desc: 'explosions plus larges', aide: 'enflamme ses voisins : +25 % de dégâts' },
  cleric: { name: 'Clerc', power: 'Bénédiction', desc: 'soigne tout le cortège', aide: 'soigne ses voisins : 1 PV toutes les 2 s' },
};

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
    if (!S) return { sprite: k, title: 'Recrue : ' + c.name, desc: 'À 3 : ' + c.desc };
    const n = S.cnt[k];
    const next = n + 1 >= 3 ? (n >= 3 ? c.power + ' déjà éveillé' : 'éveille ' + c.power + ' : ' + c.desc) : n + 1 === 2 ? '+30 % de dégâts pour ses ' + c.name.toLowerCase() + 's' : 'à 3 : ' + c.desc;
    return { sprite: k, title: 'Recrue : ' + c.name, desc: '×' + n + ' → ×' + (n + 1) + ' · ' + next };
  }
  const t = UPGRADE_TEXT[id];
  if (!S || !U) return t;
  const m = S.mods;
  if (id === 'damage') return { ...t, desc: 'Dégâts du cortège : +' + pct(m.dmg) + ' → +' + pct(m.dmg * U.damage) };
  if (id === 'rate') return { ...t, desc: 'Vitesse d’attaque : +' + pct(m.rate) + ' → +' + pct(m.rate * U.rate) };
  if (id === 'hp') return { ...t, desc: 'PV en plus : +' + m.hp + ' → +' + (m.hp + U.hp) + ', et soin complet' };
  return t;
}

export const plural = (n, one, many) => n + ' ' + (n > 1 ? many : one);
