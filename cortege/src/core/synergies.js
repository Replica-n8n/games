import { CLASS_KEYS, SYNERGY } from './balance.js';

/** Recompte les héros de chaque classe dans S.cnt (sans allocation). */
export function countClasses(S) {
  const c = S.cnt;
  for (let i = 0; i < CLASS_KEYS.length; i++) c[CLASS_KEYS[i]] = 0;
  const H = S.heroes;
  for (let i = 0; i < H.length; i++) c[H[i].cls]++;
}

/** Multiplicateur de dégâts (et de soin) d'une classe présente n fois. */
export const synergyMultiplier = (n) => (n >= 3 ? SYNERGY.three : n >= 2 ? SYNERGY.two : 1);

/** Le pouvoir spécial s'éveille à 3 héros de la même classe. */
export const hasPower = (S, cls) => S.cnt[cls] >= 3;

/** Niveau d'une classe pour les pastilles : 0 absent, 1 seul, 2 synergie, 3 pouvoir. */
export const synergyLevel = (n) => (n >= 3 ? 3 : n);
