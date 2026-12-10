// Sprites pré-rendus une fois, en 16 bits (18 × 18 avec le contour) : normal et
// blanc (flash quand on est touché).
import { MAPS, shade16 } from './pixels.js';

/** Côté d'un sprite en pixels, contour compris ; le dessin fait 16 de ces 18. */
export const SPRITE_PX = 18;

function make(map, white) {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_PX;
  const g = c.getContext('2d'), px = shade16(map, white);
  for (let y = 0; y < SPRITE_PX; y++) for (let x = 0; x < SPRITE_PX; x++) {
    if (px[y][x]) { g.fillStyle = px[y][x]; g.fillRect(x, y, 1, 1); }
  }
  return c;
}

/** @type {Record<string, HTMLCanvasElement>} */
export const SPR = {};
/** @type {Record<string, HTMLCanvasElement>} */
export const SPW = {};
for (const k in MAPS) { SPR[k] = make(MAPS[k], false); SPW[k] = make(MAPS[k], true); }

/** La clé du sprite d'un héros : sa classe, suivie de son palier à partir de 2 (« knight2 »). */
export const spriteKey = (cls, tier = 1) => (tier > 1 ? cls + tier : cls);

/** Une petite toile du sprite, pour l'interface (pastilles, cartes). */
export function spriteCanvas(k) {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_PX;
  c.getContext('2d').drawImage(SPR[k], 0, 0);
  return c;
}
