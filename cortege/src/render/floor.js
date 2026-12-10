// Le sol de l'arène, dessiné UNE fois à chaque changement de taille ou d'arène.
import { mulberry32 } from '../core/rng.js';

/**
 * @param {HTMLCanvasElement} c toile hors écran, à la taille en pixels réels
 * @param {{cols:number, rows:number, T:number, dpr:number, walls:Uint8Array|null}} v
 */
export function paintFloor(c, v) {
  const { cols, rows, T, dpr, walls } = v;
  c.width = Math.round(cols * T * dpr);
  c.height = Math.round(rows * T * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = mulberry32(7);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      g.fillStyle = (x + y) % 2 ? '#241d3b' : '#211a35';
      g.fillRect(x * T, y * T, T, T);
      g.fillStyle = '#2d2549';
      g.fillRect(x * T, y * T, T, Math.max(1, T / 12));
      if (r() < 0.14) {
        g.fillStyle = '#1a142b';
        g.fillRect(x * T + r() * T * 0.6, y * T + r() * T * 0.6, T * 0.28, Math.max(1, T / 14));
      }
    }
  }
  if (walls) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (walls[y * cols + x]) pillar(g, x * T, y * T, T);
}

/** Un pilier de pierre vu de haut, avec son ombre portée. */
function pillar(g, x, y, T) {
  const u = T / 8;
  g.fillStyle = '#0c0918aa';
  g.fillRect(x + u, y + u * 2, T, T - u);
  g.fillStyle = '#4a3f6e';
  g.fillRect(x + u * 0.5, y + u * 0.5, T - u, T - u);
  g.fillStyle = '#6a5c96';
  g.fillRect(x + u * 0.5, y + u * 0.5, T - u, u * 1.5);
  g.fillStyle = '#352c52';
  g.fillRect(x + u * 0.5, y + T - u * 2, T - u, u * 1.5);
  g.fillStyle = '#7d6fae';
  g.fillRect(x + u * 1.5, y + u, u * 2, u * 0.6);
}
