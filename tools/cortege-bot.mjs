// Cortège : un robot joueur simple, sans DOM. Il sert à la simulation
// d'équilibrage (cortege-simulation.mjs) et aux bancs du navigateur.
// À chaque nouvelle case du meneur, il choisit parmi les trois directions
// possibles celle qui garde le plus de place libre devant lui, attiré par la
// bannière la plus proche. Par défaut il ne regarde pas les monstres : c'est un
// joueur moyen qui tourne en rond sans esquiver. Avec `dodge`, il fuit les cases
// proches des monstres (un joueur qui esquive).
import { blocked } from '../cortege/src/core/grid.js';
import { queueTurn } from '../cortege/src/core/game.js';
import { UPGRADE_IDS } from '../cortege/src/core/upgrades.js';

const DIRS = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];

export function createBot({ reach = 40, greed = 2, dodge = 0 } = {}) {
  let lastX = -1, lastY = -1, lastLen = -1, grid = null, seen = null, stack = null;

  function space(S, sx, sy) {
    const n = S.cols * S.rows;
    if (!grid || grid.length !== n) { grid = new Uint8Array(n); seen = new Uint8Array(n); stack = new Int32Array(n); }
    grid.fill(0); seen.fill(0);
    const H = S.heroes;
    for (let i = 0; i < H.length - 1; i++) grid[H[i].y * S.cols + H[i].x] = 1;
    let top = 0, count = 0;
    stack[top++] = sy * S.cols + sx; seen[sy * S.cols + sx] = 1;
    while (top && count < reach) {
      const c = stack[--top], x = c % S.cols, y = (c / S.cols) | 0;
      count++;
      for (const d of DIRS) {
        const ax = x + d.x, ay = y + d.y;
        if (blocked(S, ax, ay)) continue;
        const k = ay * S.cols + ax;
        if (seen[k] || grid[k]) continue;
        seen[k] = 1; stack[top++] = k;
      }
    }
    return count;
  }

  return {
    /** À appeler à chaque pas de logique. */
    play(S) {
      if (S.phase !== 'play' || S.q.length) return;
      const h = S.heroes[0];
      if (!h || (!dodge && h.x === lastX && h.y === lastY && S.heroes.length === lastLen)) return;
      lastX = h.x; lastY = h.y; lastLen = S.heroes.length;
      let best = null, bs = -1e9;
      for (const d of DIRS) {
        if (d.x === -S.dir.x && d.y === -S.dir.y) continue;
        const nx = h.x + d.x, ny = h.y + d.y;
        if (blocked(S, nx, ny)) continue;
        let onBody = false;
        for (let i = 1; i < S.heroes.length - 1; i++) if (S.heroes[i].x === nx && S.heroes[i].y === ny) { onBody = true; break; }
        if (onBody) continue;
        let sc = space(S, nx, ny) * 10;
        let md = 99;
        for (const t of S.tok) md = Math.min(md, Math.abs(t.x - nx) + Math.abs(t.y - ny));
        if (md < 99) sc -= md * greed;
        if (d.x === S.dir.x && d.y === S.dir.y) sc += 1;
        if (dodge) {
          for (const e of S.en) {
            const dd = Math.hypot(e.x - nx - 0.5, e.y - ny - 0.5) - (e.sz - 1) * 0.5;
            if (dd < 3) sc -= (3 - dd) * dodge * (e.boss ? 2 : 1);
          }
        }
        if (sc > bs) { bs = sc; best = d; }
      }
      if (best && (best.x !== S.dir.x || best.y !== S.dir.y)) queueTurn(S, best.x, best.y);
    },
    /** Choisit une amélioration : une recrue s'il en reste la place, sinon les dégâts. */
    choose(S) {
      const c = S.choices;
      const pref = ['recruit:cleric', 'recruit:knight', 'recruit:archer', 'recruit:mage', 'hp', 'damage', 'rate', 'camp', 'banner', 'slow'];
      let bi = 0, br = 1e9;
      c.forEach((id, i) => { const r = pref.indexOf(id); if (r < br) { br = r; bi = i; } });
      return bi;
    },
  };
}

export { UPGRADE_IDS };
