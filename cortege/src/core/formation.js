// La forme de la file : l'encerclement (la file refermée écrase ce qu'elle enferme)
// et l'ordre (chaque héros aide ses deux voisins). Pur et déterministe.
import { ENCIRCLE, NEIGHBOR } from './balance.js';
import { emit, EV } from './events.js';
import { hurt } from './combat.js';

/** Après un pas : la queue vient de quitter (x, y), qui entre en tête de la traîne. */
export function pushTrail(S, x, y) {
  const T = S.trail;
  T.unshift(y * S.cols + x);
  if (T.length > ENCIRCLE.trail) T.length = ENCIRCLE.trail;
}

/**
 * La boucle fermée par le meneur, ou 0 : on suit la chaîne file + traîne, et on garde
 * le maillon le plus loin (au moins le 4e) collé au meneur ou sur sa case.
 * Remplit S.ringLoop (cases de la boucle) et renvoie leur nombre.
 */
function closedLoop(S) {
  const H = S.heroes, T = S.trail, C = S.ringLoop, cols = S.cols;
  C.length = 0;
  for (let i = 0; i < H.length; i++) C.push(H[i].y * cols + H[i].x);
  for (let i = 0; i < T.length; i++) C.push(T[i]);
  const hx = H[0].x, hy = H[0].y;
  for (let j = C.length - 1; j >= 3; j--) {
    const x = C[j] % cols, y = (C[j] / cols) | 0;
    if (Math.abs(x - hx) + Math.abs(y - hy) <= 1) { C.length = j + 1; return C.length; }
  }
  C.length = 0;
  return 0;
}

/**
 * Cases enfermées par la boucle S.ringLoop : tout ce que le remplissage depuis les
 * bords n'atteint pas. Résultat dans S.ringIn (indices), renvoie leur nombre.
 */
function enclosed(S) {
  const n = S.cols * S.rows;
  if (!S.ringMap || S.ringMap.length !== n) { S.ringMap = new Uint8Array(n); S.ringStack = new Int32Array(n); }
  const M = S.ringMap, st = S.ringStack, cols = S.cols, rows = S.rows;
  M.fill(0);
  for (const c of S.ringLoop) M[c] = 1; // 1 = boucle, 2 = dehors
  let top = 0;
  const seed = (c) => { if (M[c] === 0) { M[c] = 2; st[top++] = c; } };
  for (let x = 0; x < cols; x++) { seed(x); seed((rows - 1) * cols + x); }
  for (let y = 0; y < rows; y++) { seed(y * cols); seed(y * cols + cols - 1); }
  while (top) {
    const c = st[--top], x = c % cols;
    if (x > 0) seed(c - 1);
    if (x < cols - 1) seed(c + 1);
    if (c >= cols) seed(c - cols);
    if (c < n - cols) seed(c + cols);
  }
  const I = S.ringIn;
  I.length = 0;
  for (let c = 0; c < n; c++) if (M[c] === 0) I.push(c);
  return I.length;
}

/**
 * Le point (x, y) est-il dans le contour qui relie les CENTRES des cases de la boucle ?
 * Un monstre collé à la file, du côté intérieur, compte : les monstres viennent au
 * contact, et par cases enfermées seulement, presque rien n'était jamais écrasé.
 */
function inLoop(L, cols, x, y) {
  let ins = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
    const xi = L[i] % cols + 0.5, yi = ((L[i] / cols) | 0) + 0.5, xj = L[j] % cols + 0.5, yj = ((L[j] / cols) | 0) + 0.5;
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}

/** À appeler après chaque pas réussi du cortège. Renvoie le nombre de monstres écrasés. */
export function encircle(S) {
  if (S.ringCd > 0 || S.heroes.length === 0 || !closedLoop(S) || !enclosed(S)) return 0;
  S.loops++;
  const E = S.en;
  let n = 0, sx = 0, sy = 0;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    if (e.hp <= 0 || !inLoop(S.ringLoop, S.cols, e.x, e.y)) continue;
    if (e.boss) hurt(S, e, e.max * ENCIRCLE.bossShare);
    else { S.score += e.pts * (ENCIRCLE.ptsBonus - 1); e.hp = 0; e.fl = 0.12; } // sans chiffre de dégâts : l’éclat suffit
    n++; sx += e.x; sy += e.y;
  }
  if (!n) return 0;
  const amt = Math.min(ENCIRCLE.healMax, n * ENCIRCLE.heal), H = S.heroes;
  for (let i = 0; i < H.length; i++) {
    const h = H[i];
    if (h.hp < h.max) { h.hp = Math.min(h.max, h.hp + amt); emit(S, EV.heal, h.vx, h.vy - 0.5, amt); }
  }
  S.ringCd = ENCIRCLE.cooldown;
  S.rings++;
  emit(S, EV.encircle, sx / n, sy / n, n);
  return n;
}

const GUARD = 1, RATE = 2, DMG = 4, REGEN = 8;
const BIT = { knight: GUARD, archer: RATE, mage: DMG, cleric: REGEN };

/** Ce que chaque héros reçoit de ses deux voisins : h.nb (bits), h.g, h.r, h.d, h.rg. */
export function neighborBuffs(S) {
  const H = S.heroes;
  for (let i = 0; i < H.length; i++) {
    const h = H[i];
    let b = 0;
    if (i > 0) b |= BIT[H[i - 1].cls];
    if (i < H.length - 1) b |= BIT[H[i + 1].cls];
    h.nb = b;
    h.g = b & GUARD ? NEIGHBOR.guard : 1;
    h.r = b & RATE ? NEIGHBOR.rate : 1;
    h.d = b & DMG ? NEIGHBOR.dmg : 1;
    h.rg = b & REGEN ? NEIGHBOR.regen : 0;
  }
}

/** Le soin des clercs voisins, au fil du temps (un « +1 » à chaque PV rendu). */
export function neighborRegen(S, dt) {
  const H = S.heroes;
  for (let i = 0; i < H.length; i++) {
    const h = H[i];
    if (!h.rg || h.hp >= h.max) { h.rgAcc = 0; continue; }
    h.rgAcc += h.rg * dt;
    if (h.rgAcc >= 1) {
      h.rgAcc -= 1;
      h.hp = Math.min(h.max, h.hp + 1);
      emit(S, EV.heal, h.vx, h.vy - 0.5, 1);
    }
  }
}

/** Entre deux vagues, le joueur échange deux héros de place (la case ne bouge pas). */
export function swapHeroes(S, i, j) {
  const H = S.heroes;
  if (S.phase !== 'upgrade' || i === j || !H[i] || !H[j]) return false;
  const a = H[i], b = H[j];
  for (const k of ['cls', 'hp', 'max', 'cd', 'fl']) { const t = a[k]; a[k] = b[k]; b[k] = t; }
  neighborBuffs(S);
  return true;
}

export const NEIGHBOR_BITS = BIT;
