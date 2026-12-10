// Sprites pré-rendus une fois : normal et blanc (flash quand on est touché).
import { MAPS, paintSprite } from './pixels.js';

function make(map, white) {
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  paintSprite(c.getContext('2d'), map, 0, 0, 1, white);
  return c;
}

/** @type {Record<string, HTMLCanvasElement>} */
export const SPR = {};
/** @type {Record<string, HTMLCanvasElement>} */
export const SPW = {};
for (const k in MAPS) { SPR[k] = make(MAPS[k], false); SPW[k] = make(MAPS[k], true); }

/** Une petite toile 8×8 du sprite, pour l'interface (pastilles, cartes). */
export function spriteCanvas(k) {
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  c.getContext('2d').drawImage(SPR[k], 0, 0);
  return c;
}
