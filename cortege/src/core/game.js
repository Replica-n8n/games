// La partie : création, pas de logique, choix d'amélioration. Pur et déterministe :
// même graine et mêmes virages aux mêmes pas = même partie, au point près.
import { CLASS_KEYS, GRID, START, SUPER, TOKENS, WAVES } from './balance.js';
import { mulberry32 } from './rng.js';
import { createEvents, emit, EV } from './events.js';
import { makeHero, moveStep, queueTurn, touched } from './grid.js';
import { countClasses } from './synergies.js';
import { startWave, updateSpawns, updateTokens } from './waves.js';
import { heroesAttack, reap, updateEnemies, updateOrbs, updateShots } from './combat.js';
import { updateChaines } from './chaines.js';
import { finChefs, updateChefs } from './chefs.js';
import { applyUpgrade, drawChoices } from './upgrades.js';
import { updateSupers, sweepGems, useSuper, canSuper } from './supers.js';
import { autoFuse, encircle, flameTrail, fuse, fusableAt, neighborBuffs, neighborRegen, swapHeroes, updateRevive } from './formation.js';

export { steer } from './grid.js';
export { queueTurn, touched, swapHeroes, fuse, fusableAt, useSuper, canSuper };
export { EV } from './events.js';

/**
 * @param {{seed:number, slow?:boolean}} opts
 */
export function createGame({ seed, slow = false }) {
  const S = {
    seed, rng: mulberry32(seed),
    cols: GRID.cols, rows: GRID.rows, walls: null, mud: null, world: 0, loop: 0, slowOption: slow,
    heroes: [], dir: { x: 0, y: -1 }, q: [], step: 200, acc: 0, hold: false, touchAt: -99,
    en: [], enPool: [], shots: [], shotPool: [], orbs: [], orbPool: [], tok: [], nextId: 0,
    wave: 0, toSpawn: 0, boss: false, spT: 1, tokT: TOKENS.firstDelay,
    score: 0, kills: 0, recruited: 0, ticks: 0, time: 0,
    /** 'play' | 'upgrade' | 'over' */
    phase: 'play', choices: null,
    mods: { dmg: 1, rate: 1, hp: 0, tok: 1, slow: 0 },
    cnt: Object.fromEntries(CLASS_KEYS.map((k) => [k, 0])),
    /** Plus grand nombre de héros d'une même classe atteint, par classe (stats de fin). */
    peak: Object.fromEntries(CLASS_KEYS.map((k) => [k, 0])),
    /** Plus haut palier présent, par classe. */
    top: Object.fromEntries(CLASS_KEYS.map((k) => [k, 0])),
    /** Héros tombés qui reviendront (Saint, Grand prêtre) ; relevés cette vague ; fusions ; traîne en feu. */
    revive: [], priestUsed: 0, fusions: 0, flame: false,
    /** Traîne (cases quittées par la queue) et encerclement (voir formation.js). */
    trail: [], ringLoop: [], ringIn: [], ringMap: null, ringStack: null, ringCd: 0, rings: 0, loops: 0,
    /** Super pouvoirs : gemmes au sol, jauge, effets en cours (voir supers.js). */
    gems: [], gauge: 0, gemsTaken: 0, supers: 0, fallen: [], shield: 0, charge: 0, chargeHit: null,
    storm: 0, stormT: 0, hits: [], blasts: [],
    /** Réactions en chaîne (1.7.0, chaines.js) : classe qui frappe, chaîne et rang en cours ; lueurs du clerc. */
    par: '', parT: 1, chId: 0, gen: 0, chaineN: 0, lueurs: [], lueurPool: [], echos: [], echoPool: [],
    /** Gestes des chefs (1.8.0, chefs.js) : torches du pillard en vol, cases qui brûlent. */
    torches: [], braises: [],
    ev: createEvents(),
  };
  const cx = S.cols >> 1, cy = S.rows - 5;
  START.forEach((cls, i) => S.heroes.push(makeHero(S, cls, cx, cy + i)));
  countClasses(S);
  neighborBuffs(S);
  startWave(S);
  return S;
}

/** Un pas de logique de dt secondes (le jeu en fait 60 par seconde). */
export function tick(S, dt) {
  if (S.phase !== 'play') return;
  S.ticks++;
  S.time += dt;
  S.acc += dt * 1000 * (S.charge > 0 ? SUPER.chargeSpeed : 1);
  S.ringCd = Math.max(0, S.ringCd - dt);
  while (S.acc >= S.step && S.phase === 'play') { S.acc -= S.step; if (moveStep(S)) encircle(S); }
  const H = S.heroes;
  if (!H.length) { gameOver(S); return; }

  // Position affichée de chaque héros, entre sa case d'avant et sa case actuelle.
  const tt = Math.min(1, Math.max(0, S.acc / S.step));
  for (let i = 0; i < H.length; i++) {
    const h = H[i];
    h.vx = h.px + (h.x - h.px) * tt + 0.5;
    h.vy = h.py + (h.y - h.py) * tt + 0.5;
    h.fl = Math.max(0, h.fl - dt);
  }
  countClasses(S);
  neighborBuffs(S);
  for (const k of CLASS_KEYS) if (S.cnt[k] > S.peak[k]) S.peak[k] = S.cnt[k];

  updateSpawns(S, dt);
  updateTokens(S, dt);
  updateEnemies(S, dt);
  updateChefs(S, dt);
  heroesAttack(S, dt);
  updateSupers(S, dt);
  neighborRegen(S, dt);
  flameTrail(S, dt);
  updateShots(S, dt);
  updateChaines(S, dt);
  updateOrbs(S, dt);
  reap(S);
  updateRevive(S, dt);
  autoFuse(S);

  if (!H.length) { gameOver(S); return; }
  if (S.toSpawn === 0 && !S.en.length) {
    S.orbs.length = 0;
    sweepGems(S);
    S.hits.length = 0; S.blasts.length = 0; S.storm = 0; S.charge = 0;
    for (const l of S.lueurs) { l.h = null; S.lueurPool.push(l); }
    S.lueurs.length = 0;
    for (const o of S.echos) S.echoPool.push(o);
    S.echos.length = 0;
    finChefs(S);
    S.score += S.wave * WAVES.clearBonusPerWave;
    S.choices = drawChoices(S);
    S.phase = 'upgrade';
    emit(S, EV.cleared, 0, 0, S.wave);
  }
}

/** Le joueur prend l'amélioration n° i parmi S.choices ; la vague suivante commence. */
/**
 * Le choix se fait en deux temps : l'amélioration s'applique (une recrue se range et
 * fusionne SOUS LES YEUX du joueur, l'écran reste ouvert), puis la vague reprend.
 */
export function applyChoice(S, i) {
  if (S.phase !== 'upgrade' || !S.choices || !S.choices[i]) return false;
  applyUpgrade(S, S.choices[i]);
  autoFuse(S);
  S.choices = null;
  countClasses(S);
  neighborBuffs(S);
  return true;
}

/** La vague suivante, une fois le choix fait. */
export function resumeWave(S) {
  if (S.phase !== 'upgrade' || S.choices) return false;
  S.priestUsed = 0;
  startWave(S);
  S.acc = -S.step;
  S.phase = 'play';
  return true;
}

export function chooseUpgrade(S, i) {
  return applyChoice(S, i) && resumeWave(S);
}

function gameOver(S) {
  if (S.phase === 'over') return;
  S.phase = 'over';
  emit(S, EV.over);
}

/** La classe la plus présente de la partie (à égalité, l'ordre des classes). */
export function topClass(S) {
  let best = CLASS_KEYS[0];
  for (const k of CLASS_KEYS) if (S.peak[k] > S.peak[best]) best = k;
  return best;
}
