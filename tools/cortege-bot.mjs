// Cortège : un robot joueur simple, sans DOM. Il sert à la simulation
// d'équilibrage (cortege-simulation.mjs) et aux bancs du navigateur.
// À chaque nouvelle case du meneur, il choisit parmi les trois directions
// possibles celle qui garde le plus de place libre devant lui, attiré par la
// bannière la plus proche. Par défaut il ne regarde pas les monstres : c'est un
// joueur moyen qui tourne en rond sans esquiver. Avec `dodge`, il fuit les cases
// proches des monstres (un joueur qui esquive). Avec `ring`, il tourne autour du
// monstre le plus proche à la distance qui referme sa file sur lui (un joueur qui
// encercle). `arrange` range la file entre deux vagues (chacun aide ses voisins).
import { blocked } from '../cortege/src/core/grid.js';
import { queueTurn } from '../cortege/src/core/game.js';
import { UPGRADE_IDS } from '../cortege/src/core/upgrades.js';
import { swapHeroes, neighborBuffs, fuse, fusableAt } from '../cortege/src/core/formation.js';
import { ENCIRCLE, SUPER, CLASS_KEYS } from '../cortege/src/core/balance.js';
import { useSuper } from '../cortege/src/core/supers.js';

const DIRS = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];

export function createBot({ reach = 40, greed = 2, dodge = 0, ring = 0, focus = null } = {}) {
  let lastX = -1, lastY = -1, lastLen = -1, grid = null, seen = null, stack = null, lock = null;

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
      // La cible à encercler : le monstre le plus proche du meneur, pas trop loin.
      // Il garde sa cible tant qu'elle vit et reste à portée : en changer à chaque
      // instant le faisait tourner en spirale sur lui-même.
      let tg = null;
      if (ring && h) {
        if (lock && lock.hp > 0 && S.en.includes(lock) && Math.abs(lock.x - h.x) + Math.abs(lock.y - h.y) < 10) tg = lock;
        else {
          let bd = 9;
          for (const e of S.en) {
            if (e.x < 1.5 || e.y < 1.5 || e.x > S.cols - 1.5 || e.y > S.rows - 1.5) continue; // collé au bord : pas d'anneau possible
            const d = Math.abs(e.x - h.x - 0.5) + Math.abs(e.y - h.y - 0.5);
            if (d < bd) { bd = d; tg = e; }
          }
          lock = tg;
        }
      }
      if (!h || (!dodge && !ring && h.x === lastX && h.y === lastY && S.heroes.length === lastLen)) return;
      lastX = h.x; lastY = h.y; lastLen = S.heroes.length;
      let best = null, bs = -1e9;
      for (const d of DIRS) {
        if (d.x === -S.dir.x && d.y === -S.dir.y) continue;
        const nx = h.x + d.x, ny = h.y + d.y;
        if (blocked(S, nx, ny)) continue;
        let onBody = false;
        for (let i = 1; i < S.heroes.length - 1; i++) if (S.heroes[i].x === nx && S.heroes[i].y === ny) { onBody = true; break; }
        if (onBody) continue;
        // En encerclant, la place libre n'est qu'une sécurité : fermer la boucle, c'est
        // justement entrer là où il reste peu de place.
        const sp = space(S, nx, ny);
        let sc = tg ? (sp >= Math.min(8, S.heroes.length + 2) ? 300 : sp * 10) : sp * 10;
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
        if (tg) {
          // Un anneau carré de rayon R a 8R cases : la file et sa traîne doivent en faire le tour.
          const R = Math.max(1, Math.floor((S.heroes.length + ENCIRCLE.trail) / 8));
          const tx = Math.floor(tg.x), ty = Math.floor(tg.y);
          const dc = Math.max(Math.abs(nx - tx), Math.abs(ny - ty));
          // Sur l'anneau, il tourne toujours dans le même sens (sens des aiguilles d'une montre
          // à l'écran) ; dehors, il le rejoint au plus court.
          const px = h.x - tx, py = h.y - ty;
          const cross = px * d.y - py * d.x;
          sc -= Math.abs(dc - R) * 6 * ring;
          if (cross > 0) sc += 3 * ring;
        }
        if (sc > bs) { bs = sc; best = d; }
      }
      if (best && (best.x !== S.dir.x || best.y !== S.dir.y)) queueTurn(S, best.x, best.y);
    },
    /** Range la file : échanges deux à deux tant que des héros gagnent des aides différentes. */
    arrange(S) {
      const val = () => { neighborBuffs(S); let v = 0; for (const h of S.heroes) { let b = h.nb; while (b) { v += b & 1; b >>= 1; } } return v; };
      let cur = val();
      for (let pass = 0; pass < 4; pass++) {
        let better = false;
        for (let i = 0; i < S.heroes.length; i++) for (let j = i + 1; j < S.heroes.length; j++) {
          if (S.heroes[i].cls === S.heroes[j].cls) continue;
          swapHeroes(S, i, j);
          const v = val();
          if (v > cur) { cur = v; better = true; } else swapHeroes(S, i, j);
        }
        if (!better) break;
      }
    },
    /** Regroupe les héros pareils (classe puis palier) : les trios formés fusionnent seuls. */
    fuseAll(S) {
      for (let guard = 0; guard < 20; guard++) {
        const H = S.heroes, key = (h) => h.cls + h.tier;
        // Tri par sélection : les plus nombreux d'abord, pour former des trios.
        const n = {};
        for (const h of H) n[key(h)] = (n[key(h)] || 0) + 1;
        for (let i = 0; i < H.length; i++) {
          let b = i;
          for (let j = i + 1; j < H.length; j++) {
            const a = key(H[j]), c = key(H[b]);
            if (n[a] > n[c] || (n[a] === n[c] && a < c)) b = j;
          }
          if (b !== i) swapHeroes(S, i, b);
        }
        let done = false;
        for (let i = 0; i < H.length && !done; i++) if (fusableAt(S, i) >= 0) { fuse(S, i); done = true; }
        if (!done) return;
      }
    },
    /**
     * Jauge pleine : le clerc si la file souffre (un tombé à relever ou un héros à moins
     * de la moitié), sinon la classe au plus haut palier (à égalité : mage, archère,
     * chevalier). Il lance dès que c'est possible : un joueur moyen n'économise pas.
     */
    super(S) {
      if (S.phase !== 'play' || S.gauge < SUPER.gauge || !S.en.length) return false;
      const souffre = S.heroes.some((h) => h.hp < h.max / 2) || (S.top.cleric >= 2 && S.fallen.length);
      if (souffre && S.cnt.cleric) return useSuper(S, 'cleric');
      let best = null;
      for (const k of ['mage', 'archer', 'knight']) if (S.cnt[k] && (!best || S.top[k] > S.top[best])) best = k;
      return best ? useSuper(S, best) : useSuper(S, 'cleric');
    },
    /** Choisit une amélioration : une recrue s'il en reste la place, sinon les dégâts. */
    choose(S) {
      const c = S.choices;
      // `focus` : il mise sur une classe (pour mesurer ses paliers).
      const pref = [...(focus ? ['recruit:' + focus] : []), 'recruit:cleric', 'recruit:knight', 'recruit:archer', 'recruit:mage', 'hp', 'damage', 'rate', 'camp', 'banner', 'slow'];
      let bi = 0, br = 1e9;
      c.forEach((id, i) => { const r = pref.indexOf(id); if (r < br) { br = r; bi = i; } });
      return bi;
    },
  };
}

export { UPGRADE_IDS };
