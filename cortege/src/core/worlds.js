// Les mondes : une partie les traverse dans l'ordre, BOSS.every vagues chacun
// (la dernière avec le chef), puis la boucle reprend, plus dure (la courbe de
// difficulté suit le numéro de vague, pas le monde).
// Une grille de monde : une case par élément, ligne par ligne.
import { BOSS, GRID } from './balance.js';

const { cols: C, rows: R } = GRID;
const grid = (cells) => {
  const g = new Uint8Array(C * R);
  for (const [x, y] of cells) g[y * C + x] = 1;
  return g;
};

/*
 * Le chemin de réentrée : quand on change de monde, le cortège est reposé le long
 * de ce chemin (meneur en tête, en route vers le haut). Ces cases restent LIBRES
 * dans tous les mondes : colonne 6 sous la tête, la rangée du bas, la colonne de
 * droite, la rangée du haut, puis la colonne de gauche.
 */
export function entryPath() {
  const p = [];
  for (let y = 9; y < R; y++) p.push([6, y]);
  for (let x = 7; x < C; x++) p.push([x, R - 1]);
  for (let y = R - 2; y >= 0; y--) p.push([C - 1, y]);
  for (let x = C - 2; x >= 0; x--) p.push([x, 0]);
  for (let y = 1; y < R - 1; y++) p.push([0, y]);
  return p;
}

/** Piliers de 1 × 2 cases, symétriques. */
const PILLARS = [[3, 4], [9, 4], [3, 9], [9, 9], [3, 14], [9, 14]].flatMap(([x, y]) => [[x, y], [x, y + 1]]);

/** Souches du marais, et flaques de boue (qui ralentissent le cortège). */
const STUMPS = [[2, 6], [10, 6], [4, 12], [8, 12], [2, 16], [10, 16]];
const MUD = [[3, 3], [4, 3], [3, 4], [4, 4], [8, 3], [9, 3], [8, 4], [9, 4],
  [5, 7], [6, 7], [7, 7], [5, 8], [7, 8],
  [1, 10], [2, 10], [1, 11], [2, 11], [10, 10], [11, 10], [10, 11], [11, 11],
  [5, 14], [6, 14], [7, 14], [6, 15]];

export const WORLDS = [
  /** extra : monstres propres au monde, [type, part des apparitions] ; fretin : ses essaims. */
  { id: 'plaine', name: 'La plaine', walls: null, mud: null, extra: [], fretin: 'mini' },
  { id: 'crypte', name: 'La crypte', walls: grid(PILLARS), mud: null, extra: [['wisp', 0.28]], fretin: 'flammeche' },
  { id: 'marais', name: 'Le marais', walls: grid(STUMPS), mud: grid(MUD), extra: [['frog', 0.25], ['wisp', 0.1]], fretin: 'tetard' },
];

/** Numéro du monde (0, 1, 2…) où se joue la vague. */
export const worldOf = (wave) => Math.floor((wave - 1) / BOSS.every) % WORLDS.length;

/** Tour de boucle (0 au premier passage). */
export const loopOf = (wave) => Math.floor((wave - 1) / (BOSS.every * WORLDS.length));

/** Première vague d'un monde ? */
export const isWorldStart = (wave) => (wave - 1) % BOSS.every === 0;
