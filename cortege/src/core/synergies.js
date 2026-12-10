import { CLASS_KEYS, SYNERGY, TIERS } from './balance.js';

/**
 * Recompte les classes dans S.cnt, en équivalent héros (un paladin compte pour 3
 * chevaliers : fusionner ne fait pas perdre la synergie), et le plus haut palier de
 * chaque classe dans S.top. Sans allocation.
 */
export function countClasses(S) {
  const c = S.cnt, t = S.top;
  for (let i = 0; i < CLASS_KEYS.length; i++) { c[CLASS_KEYS[i]] = 0; t[CLASS_KEYS[i]] = 0; }
  const H = S.heroes;
  for (let i = 0; i < H.length; i++) {
    const h = H[i];
    c[h.cls] += TIERS[h.tier].weight;
    if (h.tier > t[h.cls]) t[h.cls] = h.tier;
  }
}

/** Multiplicateur de dégâts (et de soin) d'une classe présente n fois. */
export const synergyMultiplier = (n) => (n >= 3 ? SYNERGY.three : n >= 2 ? SYNERGY.two : 1);

/** Niveau d'une classe pour les pastilles : 0 absent, 1 seul, 2 synergie, 3 palier 2 ou plus. */
export const synergyLevel = (n, top = 1) => (top >= 2 ? 3 : Math.min(2, n));
