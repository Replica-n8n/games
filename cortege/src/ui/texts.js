// Tous les mots du jeu. Univers et personnages originaux.

export const CLASS_TEXT = {
  knight: { name: 'Chevalier', power: 'Épines', desc: 'renvoie les coups reçus' },
  archer: { name: 'Archère', power: 'Ricochet', desc: 'flèches qui rebondissent' },
  mage: { name: 'Mage', power: 'Déflagration', desc: 'explosions plus larges' },
  cleric: { name: 'Clerc', power: 'Bénédiction', desc: 'soigne tout le cortège' },
};

export const UPGRADE_TEXT = {
  damage: { icon: '+', title: 'Lames affûtées', desc: '+20 % de dégâts pour tout le cortège' },
  rate: { icon: '»', title: 'Cadence', desc: '+15 % de vitesse d’attaque' },
  hp: { icon: 'PV', title: 'Robustesse', desc: '+4 PV max pour tous et soin complet' },
  camp: { icon: '✚', title: 'Feu de camp', desc: 'Soigne entièrement le cortège' },
  banner: { icon: '⚑', title: 'Bannière', desc: 'Les recrues apparaissent 40 % plus souvent' },
  slow: { icon: '–', title: 'Pas mesuré', desc: 'Le cortège avance un peu moins vite' },
};

export function upgradeText(id) {
  if (id.startsWith('recruit:')) {
    const k = id.slice(8), c = CLASS_TEXT[k];
    return { sprite: k, title: 'Recrue : ' + c.name, desc: 'À 3 : ' + c.desc };
  }
  return UPGRADE_TEXT[id];
}

export const plural = (n, one, many) => n + ' ' + (n > 1 ? many : one);
