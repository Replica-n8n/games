// Les arènes. Une arène = une grille de piliers (1) ou null (aucun).
import { GRID } from './balance.js';

/** Piliers de 1 × 2 cases, symétriques ; la colonne de départ (x = 6) reste libre. */
const PILLARS = [[3, 4], [9, 4], [3, 9], [9, 9], [3, 14], [9, 14]];

function pillarWalls() {
  const w = new Uint8Array(GRID.cols * GRID.rows);
  for (const [x, y] of PILLARS) { w[y * GRID.cols + x] = 1; w[(y + 1) * GRID.cols + x] = 1; }
  return w;
}

export const ARENAS = {
  plain: { id: 'plain', walls: () => null },
  /** Débloquée en atteignant la vague `unlockWave`. */
  pillars: { id: 'pillars', walls: pillarWalls, unlockWave: 10 },
};
