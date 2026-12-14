// La forme de la file : l'encerclement (la file refermée écrase ce qu'elle enferme)
// et l'ordre (chaque héros aide ses deux voisins). Pur et déterministe.
import { ENCIRCLE, NEIGHBOR, TIER3 } from './balance.js';
import { addTail, makeHero } from './grid.js';
import { countClasses } from './synergies.js';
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
    // Sans chiffre de dégâts : l’éclat suffit. Écrasé par la file, pas par un héros : aucune chaîne (1.7.1).
    else { S.score += e.pts * (ENCIRCLE.ptsBonus - 1); e.hp = 0; e.fl = 0.12; e.par = ''; e.chId = 0; e.gen = 0; }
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

/**
 * Ce que chaque héros reçoit de ses deux voisins : h.nb (bits), h.g, h.r, h.d, h.rg.
 * Un chevalier de palier 2 ou plus protège aussi le deuxième voisin de chaque côté.
 */
export function neighborBuffs(S) {
  const H = S.heroes;
  for (let i = 0; i < H.length; i++) {
    const h = H[i];
    let b = 0;
    if (i > 0) b |= BIT[H[i - 1].cls];
    if (i < H.length - 1) b |= BIT[H[i + 1].cls];
    if ((i > 1 && H[i - 2].cls === 'knight' && H[i - 2].tier >= 2) || (i < H.length - 2 && H[i + 2].cls === 'knight' && H[i + 2].tier >= 2)) b |= GUARD;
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
  for (const k of ['cls', 'tier', 'hp', 'max', 'cd', 'fl']) { const t = a[k]; a[k] = b[k]; b[k] = t; }
  neighborBuffs(S);
  autoFuse(S);
  return true;
}

export const NEIGHBOR_BITS = BIT;

// ---------- Recrue choisie ----------

/**
 * Une recrue CHOISIE entre deux vagues se range à côté des siens (Julie : « j'ai choisi
 * une archère, j'en avais deux, elles n'ont pas fusionné »). Après une paire de pareils
 * au palier 1, elle forme le trio ; sinon après le dernier de sa classe ; sinon en queue.
 * La file garde ses cases : chacun prend la case de son rang, la queue s'allonge.
 * Une recrue RAMASSÉE en jeu se range de même (avant 1.2.1, elle entrait en queue, et
 * trois pareils séparés par un autre héros ne fusionnaient jamais).
 */
export function addRecruit(S, cls) {
  const H = S.heroes, same = (h) => h && h.cls === cls && h.tier === 1;
  let pos = -1;
  for (let i = 0; i + 1 < H.length && pos < 0; i++) if (same(H[i]) && same(H[i + 1])) pos = i + 2;
  if (pos < 0) for (let i = H.length - 1; i >= 0 && pos < 0; i--) if (same(H[i])) pos = i + 1;
  if (pos < 0) pos = H.length;
  const L = H[H.length - 1], cells = H.map((h) => [h.x, h.y, h.px, h.py]);
  cells.push([L.px, L.py, L.px, L.py]);
  const n = makeHero(S, cls, L.px, L.py);
  H.splice(pos, 0, n);
  for (let k = 0; k < H.length; k++) { const c = cells[k]; H[k].x = c[0]; H[k].y = c[1]; H[k].px = c[2]; H[k].py = c[3]; H[k].vx = c[0] + 0.5; H[k].vy = c[1] + 0.5; }
  countClasses(S);
  return n;
}

// ---------- Fusion ----------
/**
 * Le premier rang d'un trio fusionnable (même classe, même palier < 3, côte à côte)
 * qui contient le héros i, ou -1. Le trio le plus en tête l'emporte.
 */
export function fusableAt(S, i) {
  const H = S.heroes;
  for (let s = Math.max(0, i - 2); s <= i && s + 2 < H.length; s++) {
    const a = H[s], b = H[s + 1], c = H[s + 2];
    if (a.tier < 3 && a.cls === b.cls && a.cls === c.cls && a.tier === b.tier && a.tier === c.tier) return s;
  }
  return -1;
}

/**
 * Le trio qui contient le héros i devient UN héros du palier suivant, à la place du
 * premier, PV pleins. La file se resserre : chacun reprend la
 * case du rang qu'il occupe désormais (le chemin reste d'un seul tenant).
 * Renvoie le rang du nouveau héros, ou -1.
 */
export function fuse(S, i) {
  if (S.phase === 'over') return -1;
  const s = fusableAt(S, i);
  if (s < 0) return -1;
  const H = S.heroes, cells = H.map((h) => [h.x, h.y, h.px, h.py]);
  const a = H[s], n = makeHero(S, a.cls, a.x, a.y, a.tier + 1);
  H.splice(s, 3, n);
  for (let k = 0; k < H.length; k++) { const c = cells[k]; H[k].x = c[0]; H[k].y = c[1]; H[k].px = c[2]; H[k].py = c[3]; H[k].vx = c[0] + 0.5; H[k].vy = c[1] + 0.5; }
  countClasses(S);
  neighborBuffs(S);
  S.fusions++;
  emit(S, EV.fuse, n.vx, n.vy, n.tier, n.cls);
  return s;
}

/**
 * La fusion est AUTOMATIQUE (choix de Julie : on fusionne toujours, puisqu'on y gagne) :
 * dès que trois pareils sont côte à côte, en partie comme après un échange. Renvoie le
 * nombre de fusions faites.
 */
export function autoFuse(S) {
  let n = 0;
  for (let guard = 0; guard < 12; guard++) {
    let at = -1;
    for (let i = 0; i < S.heroes.length && at < 0; i++) at = fusableAt(S, i);
    if (at < 0) break;
    fuse(S, at);
    n++;
  }
  return n;
}

// ---------- Paliers 3 hors combat ----------
/** Flamboyant (mage palier 3) en vie : la traîne brûle les monstres qui s'y trouvent. */
export function flameTrail(S, dt) {
  S.flame = false;
  for (const h of S.heroes) if (h.cls === 'mage' && h.tier >= 3) { S.flame = true; break; }
  if (!S.flame || !S.trail.length) return;
  const E = S.en, cols = S.cols, d = TIER3.flameDps * TIER3.flameTick * S.mods.dmg;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    e.burn = (e.burn || 0) + dt;
    if (e.burn < TIER3.flameTick || e.hp <= 0) continue;
    const c = Math.floor(e.y) * cols + Math.floor(e.x);
    if (S.trail.includes(c)) { e.burn = 0; hurt(S, e, d); }
  }
}

/**
 * Un héros vient de tomber : le Saint (clerc palier 3) le relèvera, sinon le Grand
 * prêtre (palier 2), une fois par vague. Le releveur lui-même ne se relève pas.
 */
export function queueRevive(S, dead) {
  let saint = false, priest = false;
  for (const h of S.heroes) {
    if (h === dead || h.cls !== 'cleric' || h.hp <= 0) continue;
    if (h.tier >= 3) saint = true; else if (h.tier === 2) priest = true;
  }
  if (saint) S.revive.push({ cls: dead.cls, tier: dead.tier, t: TIER3.saintDelay });
  else if (priest && S.priestUsed < TIER3.priestPerWave) { S.priestUsed++; S.revive.push({ cls: dead.cls, tier: dead.tier, t: TIER3.priestDelay }); }
}

/** Les héros relevés reviennent en queue quand leur délai est écoulé (s'il reste une file). */
export function updateRevive(S, dt) {
  const R = S.revive;
  for (let i = R.length - 1; i >= 0; i--) {
    const r = R[i];
    r.t -= dt;
    if (r.t > 0 || !S.heroes.length) continue;
    R.splice(i, 1);
    const tail = S.heroes[S.heroes.length - 1];
    if (tail.x === tail.px && tail.y === tail.py) { r.t = 0.1; R.push(r); continue; } // pas encore de case libre derrière
    const h = addTailHero(S, r);
    emit(S, EV.revive, h.x + 0.5, h.y + 0.5, 0, h.cls);
  }
}

/** Un héros relevé rejoint la queue avec une part de ses PV. */
function addTailHero(S, r) {
  const h = addTail(S, r.cls, r.tier);
  h.hp = r.full ? h.max : Math.max(1, Math.round(h.max * TIER3.saintHp));
  neighborBuffs(S);
  return h;
}
