// Améliorations proposées entre deux vagues. Les textes vivent dans src/ui/texts.js.
import { CLASS_KEYS, TOKENS, UPGRADES } from './balance.js';
import { addRecruit } from './formation.js';

/** L'ordre compte : le tirage à graine en dépend. */
export const UPGRADE_IDS = ['damage', 'rate', 'hp', 'camp', 'banner', 'slow', ...CLASS_KEYS.map((k) => 'recruit:' + k)];

const healAll = (S) => { for (const h of S.heroes) h.hp = h.max; };

const APPLY = {
  damage: (S) => { S.mods.dmg *= UPGRADES.damage; },
  rate: (S) => { S.mods.rate *= UPGRADES.rate; },
  hp: (S) => { S.mods.hp += UPGRADES.hp; for (const h of S.heroes) { h.max += UPGRADES.hp; h.hp = h.max; } },
  camp: healAll,
  banner: (S) => { S.mods.tok *= UPGRADES.banner; },
  slow: (S) => { S.mods.slow += UPGRADES.slowMs; },
};

/** Tire `UPGRADES.choices` améliorations différentes (pas de recrue si le cortège est complet). */
export function drawChoices(S) {
  const pick = [], full = S.heroes.length >= TOKENS.maxHeroes;
  while (pick.length < UPGRADES.choices) {
    const p = UPGRADE_IDS[Math.floor(S.rng() * UPGRADE_IDS.length)];
    if (full && p.startsWith('recruit:')) continue;
    if (!pick.includes(p)) pick.push(p);
  }
  return pick;
}

export function applyUpgrade(S, id) {
  if (id.startsWith('recruit:')) { addRecruit(S, id.slice(8)); S.recruited++; return; }
  APPLY[id](S);
}
