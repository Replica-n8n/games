// Le sol du monde, dessiné UNE fois à chaque changement de taille ou de monde.
import { mulberry32 } from '../core/rng.js';
import { WORLDS } from '../core/worlds.js';

/**
 * Sol de chaque monde, façon borne 16 bits : dalle claire, dalle sombre, joint sombre
 * (bas et droite), arête claire (haut), puis le détail (touffes, fissures, roseaux) et
 * ses deux couleurs, les petites taches (fleurs, os, lucioles), et la lueur.
 */
const SOLS = {
  plaine: { a: '#215466', b: '#1d4a5a', joint: '#17394a', arete: '#2b6a78', d1: '#3f8c7e', d2: '#6cc7a0', taches: ['#ff8fb8', '#ffe27a'], lueur: '#9ef0ff30', detail: 'touffe' },
  crypte: { a: '#30365a', b: '#2a2f50', joint: '#1c1f38', arete: '#414a78', d1: '#1c1f38', d2: '#5a6496', taches: ['#d9d2bf', '#8a93c8'], lueur: '#b583ff26', detail: 'fissure' },
  marais: { a: '#24473a', b: '#1f3f33', joint: '#163026', arete: '#2f5c48', d1: '#4f8f5a', d2: '#b5e06a', taches: ['#e8f59a', '#9ef0ff'], lueur: '#b5e06a22', detail: 'roseau' },
};

/**
 * @param {HTMLCanvasElement} c toile hors écran, à la taille en pixels réels
 * @param {{cols:number, rows:number, T:number, dpr:number, world:number}} v
 */
export function paintFloor(c, v) {
  const { cols, rows, T, dpr } = v;
  const W = WORLDS[v.world] || WORLDS[0], P = SOLS[W.id];
  c.width = Math.round(cols * T * dpr);
  c.height = Math.round(rows * T * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = mulberry32(7 + v.world), u = T / 16;
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w * u, h * u); };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const X = x * T, Y = y * T;
      g.fillStyle = (x + y) % 2 ? P.a : P.b;
      g.fillRect(X, Y, T, T);
      px(X, Y + 15 * u, 16, 1, P.joint);
      px(X + 15 * u, Y, 1, 16, P.joint);
      px(X, Y, 15, 1, P.arete);
      if (r() < 0.45) {
        const dx = X + (2 + Math.floor(r() * 10)) * u, dy = Y + (4 + Math.floor(r() * 8)) * u;
        if (P.detail === 'touffe') {
          px(dx, dy, 1, 3, P.d1); px(dx + 2 * u, dy - u, 1, 4, P.d1); px(dx + 4 * u, dy + u, 1, 2, P.d1); px(dx + 2 * u, dy - u, 1, 1, P.d2);
        } else if (P.detail === 'fissure') {
          px(dx, dy, 2, 1, P.d1); px(dx + 2 * u, dy + u, 2, 1, P.d1); px(dx + 4 * u, dy + u, 1, 2, P.d1); px(dx, dy - u, 2, 1, P.d2);
        } else {
          px(dx, dy - u, 1, 4, P.d1); px(dx + 2 * u, dy - 2 * u, 1, 5, P.d1); px(dx + 2 * u, dy - 3 * u, 1, 2, '#7a5236'); px(dx, dy - 2 * u, 1, 1, P.d2);
        }
      }
      if (r() < 0.08) {
        const fx = X + (4 + Math.floor(r() * 8)) * u, fy = Y + (4 + Math.floor(r() * 8)) * u;
        px(fx, fy, 2, 2, P.taches[r() < 0.5 ? 0 : 1]); px(fx, fy, 1, 1, '#ffffff');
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
  // La lueur du monde (lune, bougies, brume), en haut à droite.
  const L = g.createRadialGradient(cols * T * 0.75, rows * T * 0.15, 4, cols * T * 0.75, rows * T * 0.15, rows * T * 0.6);
  L.addColorStop(0, P.lueur); L.addColorStop(1, P.lueur.slice(0, 7) + '00');
  g.fillStyle = L;
  g.fillRect(0, 0, cols * T, rows * T);
}

/** Un pilier de pierre vu de haut, avec son ombre portée. */
function pillar(g, x, y, T) {
  const u = T / 8;
  g.fillStyle = '#0c0918aa';
  g.fillRect(x + u, y + u * 2, T, T - u);
  g.fillStyle = '#120a24';
  g.fillRect(x, y, T, T);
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
