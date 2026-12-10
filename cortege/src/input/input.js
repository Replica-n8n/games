// Commandes : flèches, ZQSD, WASD, et balayage déclenché PENDANT le geste.
// La file de virages et le refus du demi-tour vivent dans le cœur (queueTurn).

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  z: [0, -1], w: [0, -1], s: [0, 1], q: [-1, 0], a: [-1, 0], d: [1, 0],
};

/** Distance du doigt, en px CSS, qui déclenche un virage pendant le geste. */
export const SWIPE_PX = 20;
/** Au lever du doigt, un geste plus court que SWIPE_PX compte quand même à partir d'ici. */
export const SWIPE_MIN_PX = 8;

/**
 * @param {{surface: HTMLElement, canTurn: () => boolean, onTurn: (dx:number, dy:number) => void, onTouch?: () => void, onPause: () => boolean}} o
 *   onPause renvoie true si la touche a servi.
 */
export function attachInput({ surface, canTurn, onTurn, onTouch, onPause }) {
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

  let sx = 0, sy = 0, down = false, id = -1, turned = false;
  surface.addEventListener('pointerdown', (e) => {
    if (down) return;
    down = true; id = e.pointerId; sx = e.clientX; sy = e.clientY; turned = false;
    onTouch?.();
  });
  surface.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== id) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > SWIPE_PX) {
      if (Math.abs(dx) > Math.abs(dy)) onTurn(Math.sign(dx), 0); else onTurn(0, Math.sign(dy));
      sx = e.clientX; sy = e.clientY; turned = true;
    }
  });
  const up = (e) => {
    if (e.pointerId !== id) return;
    // Un balayage trop court (doigt hésitant, écran sale) compte quand même au lever.
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!turned && e.type === 'pointerup' && Math.max(Math.abs(dx), Math.abs(dy)) >= SWIPE_MIN_PX) {
      if (Math.abs(dx) > Math.abs(dy)) onTurn(Math.sign(dx), 0); else onTurn(0, Math.sign(dy));
    }
    down = false; id = -1;
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}
