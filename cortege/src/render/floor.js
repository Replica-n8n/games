// Le sol du monde, dessiné UNE fois à chaque changement de taille ou de monde.
import { mulberry32 } from '../core/rng.js';
import { WORLDS } from '../core/worlds.js';

/** Couleurs du sol de chaque monde : case claire, case sombre, liseré, rayure. */
const SOLS = {
  plaine: ['#241d3b', '#211a35', '#2d2549', '#1a142b'],
  crypte: ['#1d2333', '#1a1f2e', '#283047', '#12161f'],
  marais: ['#1a2a24', '#172520', '#223a30', '#101c17'],
};

/**
 * @param {HTMLCanvasElement} c toile hors écran, à la taille en pixels réels
 * @param {{cols:number, rows:number, T:number, dpr:number, world:number}} v
 */
export function paintFloor(c, v) {
  const { cols, rows, T, dpr } = v;
  const W = WORLDS[v.world] || WORLDS[0], [a, b, liseré, rayure] = SOLS[W.id];
  c.width = Math.round(cols * T * dpr);
  c.height = Math.round(rows * T * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = mulberry32(7 + v.world);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      g.fillStyle = (x + y) % 2 ? a : b;
      g.fillRect(x * T, y * T, T, T);
      g.fillStyle = liseré;
      g.fillRect(x * T, y * T, T, Math.max(1, T / 12));
      if (r() < 0.14) {
        g.fillStyle = rayure;
        g.fillRect(x * T + r() * T * 0.6, y * T + r() * T * 0.6, T * 0.28, Math.max(1, T / 14));
      }
    }
  }
  const at = (m, x, y) => m && m[y * cols + x];
  if (W.mud) mudPools(g, W.mud, cols, rows, T, r);
  if (W.walls) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!at(W.walls, x, y)) continue;
    if (W.id === 'marais') stump(g, x * T, y * T, T);
    else pillar(g, x * T, y * T, T);
  }
}

/** Un pilier de pierre vu de haut, avec son ombre portée. */
function pillar(g, x, y, T) {
  const u = T / 8;
  g.fillStyle = '#0c0918aa';
  g.fillRect(x + u, y + u * 2, T, T - u);
  g.fillStyle = '#4a4f6e';
  g.fillRect(x + u * 0.5, y + u * 0.5, T - u, T - u);
  g.fillStyle = '#6a7096';
  g.fillRect(x + u * 0.5, y + u * 0.5, T - u, u * 1.5);
  g.fillStyle = '#353a52';
  g.fillRect(x + u * 0.5, y + T - u * 2, T - u, u * 1.5);
  g.fillStyle = '#8d93be';
  g.fillRect(x + u * 1.5, y + u, u * 2, u * 0.6);
}

/** Une souche vue de haut : cernes du bois, écorce, ombre. */
function stump(g, x, y, T) {
  const cx = x + T / 2, cy = y + T / 2;
  g.fillStyle = '#0a120daa';
  g.beginPath(); g.ellipse(cx + T * 0.08, cy + T * 0.12, T * 0.44, T * 0.4, 0, 0, 7); g.fill();
  g.fillStyle = '#4a3322';
  g.beginPath(); g.arc(cx, cy, T * 0.42, 0, 7); g.fill();
  g.fillStyle = '#a07a4e';
  g.beginPath(); g.arc(cx, cy, T * 0.32, 0, 7); g.fill();
  g.strokeStyle = '#7a5a38';
  g.lineWidth = Math.max(1, T / 20);
  for (const k of [0.22, 0.12]) { g.beginPath(); g.arc(cx, cy, T * k, 0, 7); g.stroke(); }
}

/**
 * Les flaques de boue : des taches ARRONDIES qui se fondent entre cases voisines
 * (des carrés à bord net se lisaient comme des caisses, donc des obstacles).
 * Trois passes sur toutes les flaques : bord sombre, boue, reflets.
 */
function mudPools(g, m, cols, rows, T, r) {
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (m[y * cols + x]) cells.push([x, y]);
  const has = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && m[y * cols + x];
  const blob = (k, col) => {
    g.fillStyle = col;
    for (const [x, y] of cells) {
      const cx = (x + 0.5) * T, cy = (y + 0.5) * T;
      g.beginPath(); g.arc(cx, cy, T * k, 0, 7); g.fill();
      // Pont vers la voisine de droite et celle du dessous : les taches se rejoignent.
      if (has(x + 1, y)) g.fillRect(cx, cy - T * k, T, T * 2 * k);
      if (has(x, y + 1)) g.fillRect(cx - T * k, cy, T * 2 * k, T);
      // Quatre cases en carré : le milieu aussi.
      if (has(x + 1, y) && has(x, y + 1) && has(x + 1, y + 1)) g.fillRect(cx, cy, T, T);
    }
  };
  blob(0.62, '#21190f');
  blob(0.52, '#3b2e1d');
  blob(0.36, '#45361f');
  g.fillStyle = '#6b5a3c';
  for (const [x, y] of cells) {
    const u = Math.max(1, T / 12);
    g.fillRect((x + 0.25 + r() * 0.3) * T, (y + 0.3 + r() * 0.3) * T, T * 0.2, u);
    if (r() < 0.5) { g.beginPath(); g.arc((x + 0.3 + r() * 0.4) * T, (y + 0.3 + r() * 0.4) * T, T * 0.05, 0, 7); g.fill(); }
  }
}
