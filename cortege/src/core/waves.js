// Vagues de monstres et bannières de recrutement.
import { BOSS, CHEFS, CLASS_KEYS, ENEMIES, STEP, TOKENS, WAVES } from './balance.js';
import { emit, EV } from './events.js';
import { blocked, placeCortege } from './grid.js';
import { WORLDS, worldOf, isWorldStart, loopOf } from './worlds.js';

/** Durée d'un pas de grille pour la vague en cours, en ms. */
export function stepMs(S) {
  const ms = Math.max(STEP.minMs, STEP.baseMs - S.wave * STEP.perWaveMs + S.mods.slow);
  return S.slowOption ? ms * STEP.slowOption : ms;
}

/** Nombre de monstres ordinaires d'une vague (le chef vient en plus). */
export const waveCount = (wave) => WAVES.countBase + wave * WAVES.countPerWave;

/** Multiplicateur des PV des monstres à la vague w. */
export function hpScale(w) {
  const late = Math.max(0, w - WAVES.gentleUntil);
  return 1 + w * WAVES.hpGrowth + late * late * WAVES.hpLate;
}

/** Multiplicateur des coups des monstres à la vague w. */
const early = (w) => w >= WAVES.earlyFrom && w <= WAVES.earlyTo;
export const dmgScale = (w) => 1 + w * WAVES.dmgEarly + Math.max(0, w - WAVES.gentleUntil) * WAVES.dmgLate + (early(w) ? WAVES.earlyDmg : 0);

export const isBossWave = (wave) => wave % BOSS.every === 0;

/** Entre dans le monde de la vague en cours : décor, cortège reposé, bannières effacées. */
function enterWorld(S) {
  const w = worldOf(S.wave), W = WORLDS[w];
  S.world = w;
  S.walls = W.walls;
  S.mud = W.mud;
  S.tok.length = 0;
  if (S.wave > 1) placeCortege(S);
  emit(S, EV.world, 0, 0, w, W.id, false);
  S.loop = loopOf(S.wave);
}

export function startWave(S) {
  S.wave++;
  if (isWorldStart(S.wave)) enterWorld(S);
  S.toSpawn = waveCount(S.wave);
  S.boss = isBossWave(S.wave);
  S.spT = WAVES.firstSpawn;
  S.step = stepMs(S);
  emit(S, EV.wave, 0, 0, S.wave, '', S.boss);
}

/** Type d'un monstre ordinaire pour la vague en cours. */
export function pickType(S) {
  let r = S.rng();
  for (const [type, part] of WORLDS[S.world].extra) { if (r < part) return type; r = (r - part) / (1 - part); }
  if (S.wave >= WAVES.orcFromWave && r < WAVES.orcChanceBase + S.wave * WAVES.orcChancePerWave + (early(S.wave) ? WAVES.earlyOrc : 0)) return 'orc';
  return r < WAVES.slimeShare ? 'slime' : 'bat';
}

/** Un point d'entrée sur un bord, loin du meneur si possible (8 essais). */
function edgePoint(S) {
  const h = S.heroes[0];
  let x = 0, y = 0, tries = 0;
  do {
    const s = Math.floor(S.rng() * 4);
    if (s === 0) { x = S.rng() * S.cols; y = 0.4; }
    else if (s === 1) { x = S.rng() * S.cols; y = S.rows - 0.4; }
    else if (s === 2) { x = 0.4; y = S.rng() * S.rows; }
    else { x = S.cols - 0.4; y = S.rng() * S.rows; }
  } while (h && Math.hypot(x - h.x - 0.5, y - h.y - 0.5) < WAVES.safeSpawn && ++tries < 8);
  return { x, y };
}

/** Fait entrer un monstre par un bord ; `at` le place près d'un point (une meute arrive groupée). */
export function spawn(S, type, boss = false, at = null) {
  const b = ENEMIES[type], k = hpScale(S.wave);
  let { x, y } = at || edgePoint(S);
  if (at) {
    x = Math.min(S.cols - 0.3, Math.max(0.3, x + (S.rng() - 0.5) * WAVES.packSpread));
    y = Math.min(S.rows - 0.3, Math.max(0.3, y + (S.rng() - 0.5) * WAVES.packSpread));
  }
  const hp = b.fretin && !boss ? b.hp : Math.round((boss ? BOSS.hpBase + S.wave * BOSS.hpPerWave : b.hp) * k);
  const e = S.enPool.length ? S.enPool.pop() : {};
  e.id = ++S.nextId;
  e.type = type; e.x = x; e.y = y; e.hp = hp; e.max = hp;
  e.sp = boss ? BOSS.sp : b.sp * (1 + S.wave * WAVES.speedGrowth);
  e.dmg = Math.round((boss ? BOSS.dmg : b.dmg) * dmgScale(S.wave));
  e.pts = boss ? BOSS.pts : b.pts;
  e.cd = 0; e.fl = 0; e.crit = false; e.kb = 0; e.sz = boss ? BOSS.size : b.sz || 1; e.boss = boss; e.ph = S.rng() * 6; e.dead = false; e.age = 0;
  e.par = ''; e.parT = 1; e.chId = 0; e.gen = 0; e.lastD = 0; e.sonne = 0; e.cont = 0; e.hx = e.x; e.hy = e.y;
  e.fire = 0; e.fireWait = 0; e.fireDps = 0; e.burnAcc = 0; e.slowT = 0; e.scorch = 0;
  e.shootT = 1 + S.rng(); e.feuT = CHEFS.pillard.premier; e.leapT = 1 + S.rng() * 2; e.leap = 0; e.lx = 0; e.ly = 0;
  S.en.push(e);
  return e;
}

/** Taille d'une meute à la vague w. */
export const packSize = (w) => Math.min(WAVES.packMax, Math.floor(WAVES.packBase + w * WAVES.packPerWave));

/** Chance qu'une meute de la vague w soit un essaim de fretin (0 avant fretinFrom). */
export const fretinPart = (w) => (w < WAVES.fretinFrom ? 0 : Math.min(WAVES.fretinPartMax, WAVES.fretinPartBase + (w - WAVES.fretinFrom) * WAVES.fretinPartPerWave));

/** Nombre de fretins d'un essaim à la vague w. */
export const essaim = (w) => Math.min(WAVES.essaimMax, Math.floor(WAVES.essaimBase + Math.max(0, w - WAVES.fretinFrom) * WAVES.essaimPerWave));

/** Les monstres arrivent par MEUTES, d'un même bord : un cortège fort les fauche d'un coup.
 *  Une meute peut être un ESSAIM de fretin (1.6.0) ; au plafond de vivants, elle attend. */
export function updateSpawns(S, dt) {
  if (S.toSpawn <= 0) return;
  S.spT -= dt;
  if (S.spT > 0 || S.en.length >= WAVES.plafond) return;
  const at = edgePoint(S);
  let n;
  if (S.toSpawn >= WAVES.fretinCout && S.rng() < fretinPart(S.wave)) {
    n = essaim(S.wave);
    const type = WORLDS[S.world].fretin;
    for (let i = 0; i < n; i++) spawn(S, type, false, at);
    S.toSpawn -= WAVES.fretinCout;
  } else {
    n = Math.min(S.toSpawn, packSize(S.wave));
    for (let i = 0; i < n; i++) spawn(S, pickType(S), false, at);
    S.toSpawn -= n;
  }
  emit(S, EV.pack, at.x, at.y, n);
  if (!S.toSpawn && S.boss) { spawn(S, WORLDS[S.world].chef || BOSS.type, true); emit(S, EV.bossArrive); }
  S.spT = Math.max(WAVES.gapMin, WAVES.gapBase - S.wave * WAVES.gapPerWave);
}

/** Pose une bannière sur une case libre, pas trop près du meneur. */
export function placeToken(S) {
  const H = S.heroes;
  for (let i = 0; i < 30; i++) {
    const x = 1 + Math.floor(S.rng() * (S.cols - 2)), y = 1 + Math.floor(S.rng() * (S.rows - 2));
    if (blocked(S, x, y)) continue;
    if (H.some((h) => h.x === x && h.y === y) || S.tok.some((t) => t.x === x && t.y === y)) continue;
    if (H[0] && Math.abs(H[0].x - x) + Math.abs(H[0].y - y) < TOKENS.minDistLeader) continue;
    S.tok.push({ x, y, cls: CLASS_KEYS[Math.floor(S.rng() * CLASS_KEYS.length)], t: 0 });
    return;
  }
}

export function updateTokens(S, dt) {
  S.tokT -= dt;
  if (S.tokT <= 0) {
    if (S.tok.length < TOKENS.maxOnBoard && S.heroes.length < TOKENS.maxHeroes) placeToken(S);
    S.tokT = (TOKENS.delayBase + S.rng() * TOKENS.delayRand) / S.mods.tok;
  }
  for (let i = 0; i < S.tok.length; i++) S.tok[i].t += dt;
}
