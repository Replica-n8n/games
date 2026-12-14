// Ce que la partie raconte à l'écran et au son : le cœur ne dessine rien et ne
// joue rien, il pose des événements. Les fiches sont préparées une fois pour
// toutes et réutilisées (aucune allocation pendant la partie).

export const EV = {
  recruit: 1, // x, y, cls
  crash: 2, // x, y, cls
  heroHit: 3, // x, y, n (dégâts reçus)
  dmg: 4, // x, y, n (dégâts infligés), f (part de la vie max ôtée), cls 'crit' pour un critique
  hitSound: 5,
  slash: 6, // x, y
  ring: 7, // x, y, n (rayon)
  heal: 8, // x, y, n
  kill: 9, // x, y, cls (type), boss, n = 1 si le dernier coup était un critique
  heroDie: 10, // x, y, cls
  wave: 11, // n (vague), boss
  bossArrive: 12,
  cleared: 13, // n (vague)
  over: 14,
  world: 15, // n (numéro du monde), cls (son id)
  orb: 16, // x, y : un feu follet tire
  leap: 17, // x, y : une grenouille bondit
  thorns: 21, // x, y : les épines renvoient un coup
  bless: 22, // x, y : la bénédiction soigne tout le cortège
  pack: 19, // x, y, n : une meute entre par un bord
  beam: 24, // x, y : point visé par la Vigie ; n : son rang dans la file
  bastion: 25, // x, y, n : le Bastion encaisse un choc (n PV)
  revive: 26, // x, y, cls : un héros tombé revient en queue
  fuse: 27, // x, y, cls, n (palier atteint) : trois héros fusionnent
  encircle: 23, // x, y, n : la file refermée écrase n monstres (cases dans S.ringIn)
  assist: 18, // x, y : le meneur a tourné seul devant un mur (écran touché juste avant)
  gem: 28, // x, y, n (jauge après coup) : une gemme ramassée
  super: 29, // x, y (meneur), cls, n (palier) : un super pouvoir part
  shock: 30, // x, y : l'onde de la Forteresse
  arrowRain: 31, // x, y, n (ms avant l'impact) : une flèche tombe du ciel
  fireball: 32, // x, y (départ), n (ms de vol) : la boule de feu part (cible dans S.blasts)
  impact: 33, // x, y, n (rayon), cls ('boule' | 'meteore') : explosion
  chaine: 34, // x, y, n (rayon ×10), cls (classe), f (rang) : une réaction en chaîne part de là (1.7.0)
  trait: 35, // x, y (départ), n, f (arrivée x, y), cls (classe) : un trait lumineux, un rebond qui se voit (1.7.0)
  torche: 36, // x, y (départ), n, f (case visée) : le pillard lance sa torche (1.8.0)
  braise: 37, // x, y : la torche tombe, la case brûle (1.8.0)
};

const SIZE = 1024;

export function createEvents() {
  const list = [];
  for (let i = 0; i < SIZE; i++) list.push({ k: 0, x: 0, y: 0, n: 0, cls: '', boss: false, f: 0 });
  return { list, n: 0 };
}

/** Pose un événement. Au-delà de SIZE dans la même image, les suivants sont perdus (sans effet sur la partie). */
export function emit(S, k, x = 0, y = 0, n = 0, cls = '', boss = false, f = 0) {
  const E = S.ev;
  if (E.n >= SIZE) return;
  const e = E.list[E.n++];
  e.k = k; e.x = x; e.y = y; e.n = n; e.cls = cls; e.boss = boss; e.f = f;
}
