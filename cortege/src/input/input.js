// Commandes : flèches, ZQSD, WASD, et le manche (joystick) flottant au doigt.
// La file de virages et le refus du demi-tour vivent dans le cœur (queueTurn).

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  z: [0, -1], w: [0, -1], s: [0, 1], q: [-1, 0], a: [-1, 0], d: [1, 0],
};

/** Le manche : rayon de l'anneau, distance qui donne un cap, et plus petit coup de doigt compté au lever (px CSS). */
export const MANCHE = { rayon: 44, seuil: 12, min: 8 };

/** L'état du manche, lu par main.js à chaque pas : dir = [dx, dy] tant que le pouce le tient. */
export const manche = { actif: false, id: -1, ox: 0, oy: 0, x: 0, y: 0, dir: /** @type {number[]|null} */ (null), tenu: false };

/**
 * @param {{surface: HTMLElement, canTurn: () => boolean, onTurn: (dx:number, dy:number) => void, onSteer: (dx:number, dy:number, tenu:boolean) => void, mancheEl?: HTMLElement|null, onTouch?: () => void, onPause: () => boolean}} o
 *   onPause renvoie true si la touche a servi.
 */
export function attachInput({ surface, canTurn, onTurn, onSteer, mancheEl, onTouch, onPause }) {
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const d = DIRS[k];
    if (d) {
      // Les flèches ne déplacent pas le focus dans un écran : seulement pendant la partie.
      if (canTurn()) { e.preventDefault(); onTurn(d[0], d[1]); }
    } else if (k === ' ' || k === 'p' || k === 'Escape') {
      if (onPause()) e.preventDefault();
    }
  });

  // Le manche (joystick) flotte : il apparaît là où le pouce se pose, n'importe où
  // sur l'arène, comme dans le jeu du chevalier. Sa direction se range sur la plus
  // proche des quatre (le cortège avance sur une grille) et reste TENUE : main.js la
  // redonne au cœur à chaque pas (steer). Au-delà du rayon, le centre suit le pouce :
  // revenir en arrière ne demande jamais de traverser tout l'anneau.
  const M = manche, el = mancheEl, base = el?.firstElementChild, bouton = el?.lastElementChild;
  const montre = () => {
    if (!el) return;
    el.hidden = !M.actif;
    if (!M.actif) return;
    const r = surface.getBoundingClientRect();
    base.style.transform = `translate(${M.ox - r.left}px, ${M.oy - r.top}px)`;
    bouton.style.transform = `translate(${M.x - r.left}px, ${M.y - r.top}px)`;
  };
  surface.addEventListener('pointerdown', (e) => {
    if (M.actif || !canTurn()) return; // un écran posé sur l'arène (menu, choix) : pas de manche
    M.actif = true; M.id = e.pointerId; M.ox = M.x = e.clientX; M.oy = M.y = e.clientY; M.dir = null; M.tenu = false;
    onTouch?.();
    montre();
  });
  addEventListener('pointermove', (e) => {
    if (!M.actif || e.pointerId !== M.id) return;
    M.x = e.clientX; M.y = e.clientY;
    let dx = M.x - M.ox, dy = M.y - M.oy, d = Math.hypot(dx, dy);
    if (d > MANCHE.rayon) { const k = 1 - MANCHE.rayon / d; M.ox += dx * k; M.oy += dy * k; dx = M.x - M.ox; dy = M.y - M.oy; d = MANCHE.rayon; }
    if (d >= MANCHE.seuil) {
      // Un peu d'hystérésis en diagonale : le cap ne saute pas d'un axe à l'autre.
      const ax = Math.abs(dx), ay = Math.abs(dy), horiz = M.dir ? (M.dir[0] !== 0 ? ax * 1.3 >= ay : ax > ay * 1.3) : ax >= ay;
      const nd = horiz ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
      if (!M.dir || nd[0] !== M.dir[0] || nd[1] !== M.dir[1]) { M.dir = nd; M.tenu = true; onSteer(nd[0], nd[1], true); }
    }
    montre();
  });
  const up = (e) => {
    if (!M.actif || e.pointerId !== M.id) return;
    // Un coup de doigt trop court pour avoir donné un cap compte quand même au lever.
    const dx = e.clientX - M.ox, dy = e.clientY - M.oy;
    if (!M.tenu && e.type === 'pointerup' && Math.max(Math.abs(dx), Math.abs(dy)) >= MANCHE.min) {
      if (Math.abs(dx) > Math.abs(dy)) onSteer(Math.sign(dx), 0, false); else onSteer(0, Math.sign(dy), false);
    } else if (M.dir) onSteer(M.dir[0], M.dir[1], false);
    M.actif = false; M.id = -1; M.dir = null;
    montre();
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}
