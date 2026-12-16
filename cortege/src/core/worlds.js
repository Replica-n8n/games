// Les lieux du voyage (1.8.0, spec 2026-12-13-cortege-voyage) : une partie remonte la
// piste des orcs, du village brûlé vers leur forteresse, BOSS.every vagues par lieu (la
// dernière avec le chef du lieu), puis la boucle reprend, plus dure (la courbe de
// difficulté suit le numéro de vague, pas le lieu). WORLDS ne contient que les lieux
// construits ; CARTE donne la route entière, pour la carte et l'horizon.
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

/** Maisons du village : quatre maisons qui brûlent, de 2×2 cases, loin du centre et du chemin
 *  de réentrée. Peu nombreuses : c'est le premier lieu, et un choc coûte le meneur. Jusqu'en
 *  1.8.1, des pans de ruine de 2×1 : sur téléphone on ne voyait que « des obstacles qui ne font
 *  pas de sens » (Julie) ; une maison ne se lit que sur 2×2 (render/village.js). */
const RUINES = [[2, 3], [9, 3], [2, 14], [9, 14]].flatMap(([x, y]) => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]);

export const WORLDS = [
  /** extra : monstres propres au lieu, [type, part des apparitions] ; fretin : ses essaims ;
   *  chef : le type du chef de sa dernière vague. */
  { id: 'village', name: 'Le village', walls: grid(RUINES), mud: null, extra: [['torche', 0.22]], fretin: 'rat', chef: 'pillard' },
  { id: 'plaine', name: 'La plaine', walls: null, mud: null, extra: [], fretin: 'mini', chef: 'orc' },
  { id: 'marais', name: 'Le marais', walls: grid(STUMPS), mud: grid(MUD), extra: [['frog', 0.25], ['wisp', 0.1]], fretin: 'tetard', chef: 'orc' },
  { id: 'crypte', name: 'La crypte', walls: grid(PILLARS), mud: null, extra: [['wisp', 0.28]], fretin: 'flammeche', chef: 'orc' },
];

/** La route entière, du village à la forteresse : la carte et l'horizon la suivent. */
export const CARTE = ['village', 'plaine', 'foret', 'marais', 'crypte', 'montagne', 'forteresse'];

/** Rang d'un lieu construit sur la route (0 = le village, 6 = la forteresse). */
export const rangCarte = (w) => CARTE.indexOf((WORLDS[w] || WORLDS[0]).id);

/** Numéro du monde (0, 1, 2…) où se joue la vague. */
export const worldOf = (wave) => Math.floor((wave - 1) / BOSS.every) % WORLDS.length;

/** Tour de boucle (0 au premier passage). */
export const loopOf = (wave) => Math.floor((wave - 1) / (BOSS.every * WORLDS.length));

/** Première vague d'un monde ? */
export const isWorldStart = (wave) => (wave - 1) % BOSS.every === 0;
