// La grille : file de virages, déplacement du cortège, collisions et recrues.
import { CLASSES, COYOTE, MUD, STEP, TIERS, TIER3 } from './balance.js';
import { entryPath } from './worlds.js';
import { emit, EV } from './events.js';
import { countClasses } from './synergies.js';
import { pushTrail, addRecruit } from './formation.js';
import { remember } from './supers.js';

export const inside = (S, x, y) => x >= 0 && y >= 0 && x < S.cols && y < S.rows;

/** Pilier de l'arène (aucun dans la première). */
export const isWall = (S, x, y) => S.walls !== null && S.walls[y * S.cols + x] === 1;

/** Une case où le meneur ne peut pas entrer : hors grille ou pilier. */
export const blocked = (S, x, y) => !inside(S, x, y) || isWall(S, x, y);

/** Le corps du cortège, sans le meneur ni la queue (qui libère sa case en avançant). */
export function onBody(S, x, y) {
  const H = S.heroes;
  for (let i = 1; i < H.length - 1; i++) if (H[i].x === x && H[i].y === y) return true;
  return false;
}

/**
 * Demande un virage. Il attend dans une file de 2 ; un demi-tour ou la même
 * direction que le dernier virage demandé sont ignorés. Renvoie true si retenu.
 */
export function queueTurn(S, dx, dy) {
  if (S.phase !== 'play') return false;
  const l = S.q.length ? S.q[S.q.length - 1] : S.dir;
  if ((l.x === dx && l.y === dy) || (l.x === -dx && l.y === -dy)) return false;
  if (S.q.length >= 2) return false;
  S.q.push({ x: dx, y: dy });
  return true;
}

/**
 * Le manche (joystick) TENU vers (dx, dy) : appelé à chaque pas de logique tant que le
 * pouce le tient. Le virage part dès qu'il est possible ; vers l'ARRIÈRE (un demi-tour,
 * que queueTurn refuse), la file tourne d'abord vers le côté le plus dégagé, puis, le
 * manche toujours tenu, revient dans le sens voulu : un demi-tour en deux virages.
 * Un enfant n'a pas le réflexe du balayage au bon moment (Julie, 2026-12-10).
 */
export function steer(S, dx, dy) {
  if (S.phase !== 'play' || S.q.length || !S.heroes.length) return false;
  const d = S.dir;
  if (d.x === dx && d.y === dy) return false;
  if (d.x === -dx && d.y === -dy) {
    const s = bestSide(S) || { x: -d.y, y: d.x };
    return queueTurn(S, s.x, s.y);
  }
  return queueTurn(S, dx, dy);
}

export function makeHero(S, cls, x, y, tier = 1) {
  const m = Math.round(CLASSES[cls].hp * TIERS[tier].hp) + S.mods.hp;
  return { cls, tier, x, y, px: x, py: y, vx: x + 0.5, vy: y + 0.5, hp: m, max: m, cd: 0.3 + S.rng() * CLASSES[cls].cd, fl: 0, nb: 0, g: 1, r: 1, d: 1, rg: 0, rgAcc: 0 };
}

/** Ajoute un héros en queue, là où la queue se trouvait avant le dernier pas. */
export function addTail(S, cls, tier = 1) {
  const L = S.heroes[S.heroes.length - 1];
  const h = makeHero(S, cls, L.px, L.py, tier);
  S.heroes.push(h);
  countClasses(S);
  return h;
}

/** Repose le cortège le long du chemin d'entrée (au changement de monde), en route vers le haut. */
export function placeCortege(S) {
  const P = entryPath(), H = S.heroes;
  for (let i = 0; i < H.length; i++) {
    const [x, y] = P[Math.min(i, P.length - 1)];
    H[i].x = H[i].px = x; H[i].y = H[i].py = y;
    H[i].vx = x + 0.5; H[i].vy = y + 0.5;
  }
  S.dir = { x: 0, y: -1 };
  S.q.length = 0;
  S.hold = false;
  S.trail.length = 0;
}

/** Le joueur vient de toucher l'écran (même sans balayage reconnu). */
export function touched(S) { S.touchAt = S.time; }

const free = (S, x, y) => !blocked(S, x, y) && !onBody(S, x, y);

/** Cases libres atteignables depuis (sx, sy), au plus `max` (remplissage). */
export function freeSpace(S, sx, sy, max = 40) {
  if (!free(S, sx, sy)) return 0;
  const seen = new Set([sy * S.cols + sx]), stack = [[sx, sy]];
  let n = 0;
  while (stack.length && n < max) {
    const [x, y] = stack.pop();
    n++;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ax = x + dx, ay = y + dy, k = ay * S.cols + ax;
      if (!seen.has(k) && free(S, ax, ay)) { seen.add(k); stack.push([ax, ay]); }
    }
  }
  return n;
}

/** Le côté libre le plus dégagé pour le meneur, ou null. */
function bestSide(S) {
  const h = S.heroes[0], d = S.dir;
  let best = null, bn = 0;
  for (const s of [{ x: -d.y, y: d.x }, { x: d.y, y: -d.x }]) {
    const n = freeSpace(S, h.x + s.x, h.y + s.y);
    if (n > bn) { bn = n; best = s; }
  }
  return best;
}

/**
 * Bastion (chevalier palier 3) : il encaisse le choc à la place du meneur, et la file
 * tourne vers le côté dégagé. Renvoie ce côté, ou null (pas de Bastion assez solide,
 * ou aucun côté libre).
 */
function bastionSave(S) {
  const H = S.heroes;
  for (let i = 0; i < H.length; i++) {
    const b = H[i];
    if (b.cls !== 'knight' || b.tier < 3) continue;
    const cost = b.max * TIER3.bastionCrash;
    if (b.hp <= cost) continue;
    const side = bestSide(S);
    if (!side) return null;
    b.hp -= cost; b.fl = 0.2;
    emit(S, EV.bastion, H[0].x + 0.5, H[0].y + 0.5, Math.round(cost));
    return side;
  }
  return null;
}

/** Un pas de grille. Renvoie true si le cortège a avancé. */
export function moveStep(S) {
  const H = S.heroes;
  if (!H.length) return;
  if (S.q.length) S.dir = S.q.shift();
  const h = H[0];
  let nx = h.x + S.dir.x, ny = h.y + S.dir.y;
  if (!free(S, nx, ny)) {
    if (!S.hold) {
      // Tolérance : le cortège s'arrête un instant au bord, le temps d'un virage tardif.
      S.hold = true;
      for (const c of H) { c.px = c.x; c.py = c.y; }
      S.acc = Math.max(S.acc, S.step - COYOTE.holdMs);
      return;
    }
    const touchedSide = S.time - S.touchAt <= COYOTE.touchWindow ? bestSide(S) : null;
    S.hold = false;
    const side = touchedSide || bastionSave(S);
    if (!side) { crash(S); return; }
    S.dir = side;
    nx = h.x + side.x; ny = h.y + side.y;
    if (touchedSide) emit(S, EV.assist, h.x + 0.5, h.y + 0.5);
  }
  S.hold = false;
  for (let i = H.length - 1; i >= 0; i--) {
    const c = H[i];
    c.px = c.x; c.py = c.y;
    if (i) { c.x = H[i - 1].x; c.y = H[i - 1].y; }
  }
  h.x = nx; h.y = ny;
  const tail = H[H.length - 1];
  pushTrail(S, tail.px, tail.py);
  // Dans la boue, le pas suivant se fait attendre.
  if (S.mud !== null && S.mud[ny * S.cols + nx] === 1) S.acc -= S.step * (MUD.slow - 1);
  for (let i = 0; i < S.tok.length; i++) {
    const t = S.tok[i];
    if (t.x === nx && t.y === ny) {
      S.tok.splice(i, 1);
      // Elle se range près des siens, comme une recrue choisie : trois pareils côte à
      // côte fusionnent aussitôt (Julie, 2026-12-10 : « 3 chevaliers, pas fusionnés »,
      // la file était chevalier, archère, chevalier, chevalier).
      addRecruit(S, t.cls);
      S.recruited++;
      emit(S, EV.recruit, nx + 0.5, ny, 0, t.cls);
      break;
    }
  }
  return true;
}

/**
 * Le meneur heurte un mur, un pilier ou le cortège : il tombe, le suivant prend
 * la tête. Tolérance : il tourne de lui-même vers une case libre (d'abord sur
 * les côtés), et le cortège marque un temps avant le pas suivant.
 */
function crash(S) {
  const H = S.heroes, h = H[0];
  emit(S, EV.crash, h.x + 0.5, h.y + 0.5, h.tier, h.cls);
  H.shift();
  remember(S, h);
  S.q.length = 0;
  countClasses(S);
  if (!H.length) return;
  const n = H[0], d0 = S.dir;
  const tries = [{ x: -d0.y, y: d0.x }, { x: d0.y, y: -d0.x }, d0, { x: -d0.x, y: -d0.y }];
  for (const d of tries) {
    const x = n.x + d.x, y = n.y + d.y;
    if (!blocked(S, x, y) && !onBody(S, x, y) && !(H[1] && H[1].x === x && H[1].y === y)) { S.dir = d; break; }
  }
  S.acc = -S.step * STEP.crashGrace;
}
