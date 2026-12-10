// Ce que la partie raconte à l'écran et au son : le cœur ne dessine rien et ne
// joue rien, il pose des événements. Les fiches sont préparées une fois pour
// toutes et réutilisées (aucune allocation pendant la partie).

export const EV = {
  recruit: 1, // x, y, cls
  crash: 2, // x, y, cls
  heroHit: 3, // x, y, n (dégâts reçus)
  dmg: 4, // x, y, n (dégâts infligés)
  hitSound: 5,
  slash: 6, // x, y
  ring: 7, // x, y, n (rayon)
  heal: 8, // x, y, n
  kill: 9, // x, y, cls (type), boss
  heroDie: 10, // x, y, cls
  wave: 11, // n (vague), boss
  bossArrive: 12,
  cleared: 13, // n (vague)
  over: 14,
  world: 15, // n (numéro du monde), cls (son id)
  orb: 16, // x, y : un feu follet tire
  leap: 17, // x, y : une grenouille bondit
};

const SIZE = 1024;

export function createEvents() {
  const list = [];
  for (let i = 0; i < SIZE; i++) list.push({ k: 0, x: 0, y: 0, n: 0, cls: '', boss: false });
  return { list, n: 0 };
}

/** Pose un événement. Au-delà de SIZE dans la même image, les suivants sont perdus (sans effet sur la partie). */
export function emit(S, k, x = 0, y = 0, n = 0, cls = '', boss = false) {
  const E = S.ev;
  if (E.n >= SIZE) return;
  const e = E.list[E.n++];
  e.k = k; e.x = x; e.y = y; e.n = n; e.cls = cls; e.boss = boss;
}
