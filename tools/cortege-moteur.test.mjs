// Cortège : tests du cœur (pur, sans DOM).
//   node --test tools/cortege-moteur.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, tick, chooseUpgrade, applyChoice, resumeWave, queueTurn, topClass } from '../cortege/src/core/game.js';
import { moveStep, addTail, makeHero, touched } from '../cortege/src/core/grid.js';
import { fuse, fusableAt } from '../cortege/src/core/formation.js';
import { countClasses, synergyMultiplier } from '../cortege/src/core/synergies.js';
import { heroesAttack, updateEnemies, thornsDamage } from '../cortege/src/core/combat.js';
import { spawn, pickType, waveCount, isBossWave, stepMs, startWave, dmgScale } from '../cortege/src/core/waves.js';
import { drawChoices, UPGRADE_IDS } from '../cortege/src/core/upgrades.js';
import { mulberry32 } from '../cortege/src/core/rng.js';
import { BOSS, CLASSES, COYOTE, SYNERGY, STEP, POWERS, TICK, TIERS, TIER3, WAVES } from '../cortege/src/core/balance.js';
import { WORLDS, CARTE, rangCarte, worldOf, loopOf, entryPath } from '../cortege/src/core/worlds.js';
import { updateOrbs } from '../cortege/src/core/combat.js';
import { FROG, WISP } from '../cortege/src/core/balance.js';
import { normalize, SCHEMA } from '../cortege/src/storage/storage.js';
import { EV } from '../cortege/src/core/events.js';
import { createBot } from './cortege-bot.mjs';

/** Une partie sans monstres ni bannières, cortège posé à la main (tête en premier). */
function calme(cells, classes) {
  const S = createGame({ seed: 1 });
  S.toSpawn = 1; S.spT = 1e9; S.en.length = 0; S.tokT = 1e9; S.ev.n = 0; // un monstre « à venir » : la vague ne finit pas
  S.heroes = cells.map(([x, y], i) => makeHero(S, classes ? classes[i] : 'knight', x, y));
  for (const h of S.heroes) h.cd = 99;
  countClasses(S);
  return S;
}
const events = (S, k) => S.ev.list.slice(0, S.ev.n).filter((e) => e.k === k);

// ---------- Hasard ----------
test('hasard : même graine, même suite', () => {
  const a = mulberry32(42), b = mulberry32(42);
  for (let i = 0; i < 100; i++) assert.equal(a(), b());
  assert.notEqual(mulberry32(42)(), mulberry32(43)());
});

// ---------- File de virages ----------
test('virages : file de 2, demi-tour et même direction ignorés', () => {
  const S = calme([[6, 10], [6, 11], [6, 12]]);
  assert.deepEqual(S.dir, { x: 0, y: -1 });
  assert.equal(queueTurn(S, 0, 1), false, 'demi-tour refusé');
  assert.equal(queueTurn(S, 0, -1), false, 'même direction refusée');
  assert.equal(queueTurn(S, 1, 0), true);
  assert.equal(queueTurn(S, 1, 0), false, 'même que le dernier virage demandé');
  assert.equal(queueTurn(S, -1, 0), false, 'demi-tour du dernier virage');
  assert.equal(queueTurn(S, 0, 1), true, 'droite puis bas : un virage serré en deux pas');
  assert.equal(queueTurn(S, 1, 0), false, 'file pleine');
  assert.equal(S.q.length, 2);
  moveStep(S);
  assert.deepEqual([S.heroes[0].x, S.heroes[0].y], [7, 10]);
  moveStep(S);
  assert.deepEqual([S.heroes[0].x, S.heroes[0].y], [7, 11]);
  assert.equal(S.q.length, 0);
});

test('virages : refusés hors partie (amélioration, fin)', () => {
  const S = calme([[6, 10]]);
  S.phase = 'upgrade';
  assert.equal(queueTurn(S, 1, 0), false);
});

// ---------- Déplacement ----------
test('déplacement : chaque héros prend la case de celui qui le précède', () => {
  const S = calme([[6, 10], [6, 11], [6, 12]]);
  moveStep(S);
  assert.deepEqual(S.heroes.map((h) => [h.x, h.y]), [[6, 9], [6, 10], [6, 11]]);
  assert.deepEqual(S.heroes.map((h) => [h.px, h.py]), [[6, 10], [6, 11], [6, 12]]);
});

test('déplacement : le pas de grille suit le temps de jeu, à 60 Hz', () => {
  const S = calme([[6, 10], [6, 11]]);
  S.step = 200; S.acc = 0;
  const y0 = S.heroes[0].y;
  for (let i = 0; i < 11; i++) tick(S, TICK); // 183 ms
  assert.equal(S.heroes[0].y, y0);
  tick(S, TICK); tick(S, TICK); // 200 ms, plus un pas pour l'arrondi des 1/60 s
  assert.equal(S.heroes[0].y, y0 - 1);
  for (let i = 0; i < 12; i++) tick(S, TICK);
  assert.equal(S.heroes[0].y, y0 - 2, 'un seul pas de grille par 200 ms');
});

// ---------- Collisions et tolérance ----------
test('mur : le meneur tombe, le suivant prend la tête et tourne vers une case libre', () => {
  const S = calme([[6, 0], [6, 1], [6, 2]], ['knight', 'archer', 'mage']);
  moveStep(S); moveStep(S); // le 1er pas est la tolérance au mur
  assert.equal(S.heroes.length, 2);
  assert.equal(S.heroes[0].cls, 'archer');
  assert.equal(events(S, EV.crash).length, 1);
  assert.notDeepEqual(S.dir, { x: 0, y: -1 }, 'il ne repart pas dans le mur');
  assert.equal(S.dir.y, 0, 'il tourne sur le côté');
  assert.ok(S.acc < 0, 'délai de grâce avant le pas suivant');
  assert.equal(S.acc, -S.step * STEP.crashGrace);
  assert.equal(S.q.length, 0, 'les virages en attente sont oubliés');
});

test('mur : contre un coin, il tourne du seul côté libre', () => {
  const S = calme([[0, 0], [0, 1], [0, 2]]);
  moveStep(S); moveStep(S);
  assert.deepEqual(S.dir, { x: 1, y: 0 });
});

test('corps : entrer dans son propre cortège fait tomber le meneur', () => {
  // Un U : la tête en (5,5) allant vers la gauche, le corps en (4,5) ? Non : on boucle.
  const S = calme([[5, 5], [5, 6], [4, 6], [4, 5], [4, 4]]);
  S.dir = { x: -1, y: 0 };
  moveStep(S); moveStep(S);
  assert.equal(S.heroes.length, 4, 'la case (4,5) est occupée par le 4e héros');
});

test('corps : la case de la queue est libre (elle avance en même temps)', () => {
  const S = calme([[5, 5], [5, 6], [4, 6], [4, 5]]);
  S.dir = { x: -1, y: 0 };
  moveStep(S);
  assert.equal(S.heroes.length, 4);
  assert.deepEqual([S.heroes[0].x, S.heroes[0].y], [4, 5]);
});

test('le dernier héros qui tombe termine la partie', () => {
  const S = calme([[6, 0]]);
  S.acc = S.step;
  for (let i = 0; i < 20 && S.phase !== 'over'; i++) tick(S, TICK);
  assert.equal(S.phase, 'over');
  assert.equal(events(S, EV.over).length, 1);
});

test('fusion : trois pareils côte à côte deviennent un héros du palier suivant, la file se resserre', () => {
  const S = calme([[6, 10], [6, 11], [6, 12], [6, 13], [6, 14]], ['archer', 'knight', 'knight', 'knight', 'mage']);
  assert.equal(fusableAt(S, 0), -1);
  assert.equal(fusableAt(S, 3), 1);
  assert.equal(fuse(S, 3), 1);
  assert.deepEqual(S.heroes.map((h) => h.cls + h.tier), ['archer1', 'knight2', 'mage1']);
  assert.deepEqual(S.heroes.map((h) => [h.x, h.y]), [[6, 10], [6, 11], [6, 12]], 'chacun reprend la case de son rang');
  const p = S.heroes[1];
  assert.equal(p.max, Math.round(CLASSES.knight.hp * TIERS[2].hp));
  assert.equal(p.hp, p.max);
  assert.equal(S.cnt.knight, 3, 'un paladin compte pour 3 chevaliers');
  assert.equal(S.top.knight, 2);
  const ev = events(S, EV.fuse);
  assert.equal(ev.length, 1); assert.equal(ev[0].cls, 'knight'); assert.equal(ev[0].n, 2);
});

test('fusion automatique : une recrue qui forme un trio en queue fusionne en pleine partie', () => {
  const S = calme([[6, 10], [6, 11], [6, 12], [6, 13]], ['archer', 'mage', 'cleric', 'cleric']);
  S.dir = { x: 0, y: -1 };
  moveStep(S);
  addTail(S, 'cleric');
  tick(S, TICK);
  assert.deepEqual(S.heroes.map((h) => h.cls + h.tier), ['archer1', 'mage1', 'cleric2']);
  assert.equal(events(S, EV.fuse).length, 1);
});

test('fusion automatique : un échange entre deux vagues qui forme un trio fusionne', () => {
  const S = calme([[6, 10], [6, 11], [6, 12], [6, 13]], ['knight', 'knight', 'archer', 'knight']);
  S.phase = 'upgrade';
  swapHeroes(S, 2, 3);
  assert.deepEqual(S.heroes.map((h) => h.cls + h.tier), ['knight2', 'archer1']);
});

test('recrue choisie : elle rejoint la paire de sa classe et fusionne avant la reprise', () => {
  const S = calme([[6, 10], [6, 11], [6, 12], [6, 13], [6, 14]], ['knight', 'archer', 'archer', 'mage', 'cleric']);
  const cases = S.heroes.map((h) => h.x + ',' + h.y);
  S.phase = 'upgrade'; S.choices = ['recruit:archer', 'damage', 'rate'];
  assert.equal(applyChoice(S, 0), true);
  assert.equal(S.phase, 'upgrade', "l'écran reste ouvert : la vague attend");
  assert.deepEqual(S.heroes.map((h) => h.cls + h.tier), ['knight1', 'archer2', 'mage1', 'cleric1']);
  assert.deepEqual(S.heroes.map((h) => h.x + ',' + h.y), cases.slice(0, 4), 'chacun garde la case de son rang');
  assert.equal(resumeWave(S), true);
  assert.equal(S.phase, 'play');
});

test('recrue choisie : sans paire, elle se range après le dernier de sa classe, sinon en queue', () => {
  const S = calme([[6, 10], [6, 11], [6, 12]], ['archer', 'knight', 'mage']);
  S.phase = 'upgrade'; S.choices = ['recruit:archer', 'damage', 'rate'];
  applyChoice(S, 0);
  assert.deepEqual(S.heroes.map((h) => h.cls), ['archer', 'archer', 'knight', 'mage']);
  const T = calme([[6, 10], [6, 11]], ['knight', 'mage']);
  T.phase = 'upgrade'; T.choices = ['recruit:cleric', 'damage', 'rate'];
  applyChoice(T, 0);
  assert.deepEqual(T.heroes.map((h) => h.cls), ['knight', 'mage', 'cleric']);
  assert.equal(resumeWave(T), true);
});

test('fusion : jamais deux paliers différents, jamais au-delà du palier 3', () => {
  const S = calme([[6, 10], [6, 11], [6, 12]], ['knight', 'knight', 'knight']);
  S.phase = 'upgrade';
  S.heroes[1] = makeHero(S, 'knight', 6, 11, 2);
  assert.equal(fusableAt(S, 1), -1);
  for (let i = 0; i < 3; i++) S.heroes[i] = makeHero(S, 'knight', 6, 10 + i, 3);
  assert.equal(fusableAt(S, 1), -1);
  for (let i = 0; i < 3; i++) S.heroes[i] = makeHero(S, 'mage', 6, 10 + i, 2);
  assert.equal(fuse(S, 0), 0);
  assert.equal(S.heroes[0].tier, 3);
  assert.equal(S.heroes.length, 1);
});
test('vagues : les monstres arrivent par meutes, d\'un même bord', async () => {
  const { packSize, updateSpawns } = await import('../cortege/src/core/waves.js');
  assert.ok(packSize(10) > packSize(1));
  const S = createGame({ seed: 7 });
  S.en.length = 0; S.spT = 0;
  updateSpawns(S, TICK);
  assert.equal(S.en.length, packSize(1));
  const xs = S.en.map((e) => e.x), ys = S.en.map((e) => e.y);
  assert.ok(Math.max(...xs) - Math.min(...xs) <= 2.5 && Math.max(...ys) - Math.min(...ys) <= 2.5, 'groupés');
});

// ---------- Tolérance au mur (« coyote ») ----------
test('coyote : devant un mur, le cortège s\'arrête un instant au lieu de tomber', () => {
  const S = calme([[6, 0], [6, 1], [6, 2]]);
  moveStep(S);
  assert.equal(S.heroes.length, 3, 'personne ne tombe au premier pas');
  assert.ok(S.hold);
  assert.deepEqual(S.heroes.map((h) => [h.x, h.y, h.px, h.py]), [[6, 0, 6, 0], [6, 1, 6, 1], [6, 2, 6, 2]], 'immobile, sans reculer à l\'écran');
  assert.equal(S.step - S.acc, COYOTE.holdMs, 'le pas suivant arrive après holdMs');
});

test('coyote : un virage tardif pendant l\'arrêt sauve le meneur', () => {
  const S = calme([[6, 0], [6, 1], [6, 2]]);
  moveStep(S);
  queueTurn(S, 1, 0);
  moveStep(S);
  assert.equal(S.heroes.length, 3);
  assert.deepEqual([S.heroes[0].x, S.heroes[0].y], [7, 0]);
  assert.equal(S.hold, false);
});

test('coyote : écran touché juste avant, le cortège tourne seul vers le côté dégagé', () => {
  // Contre le mur de droite, en haut : à gauche il y a toute la grille, en haut rien.
  const S = calme([[12, 1], [11, 1], [10, 1]]);
  S.dir = { x: 1, y: 0 };
  S.time = 5; touched(S); S.time = 5.4;
  moveStep(S); moveStep(S);
  assert.equal(S.heroes.length, 3, 'personne ne tombe');
  assert.deepEqual([S.heroes[0].x, S.heroes[0].y], [12, 2], 'il tourne vers le bas, pas vers le coin');
  assert.equal(events(S, EV.assist).length, 1);
});

test('coyote : sans toucher récent, le mur fait tomber le meneur comme avant', () => {
  const S = calme([[12, 1], [11, 1], [10, 1]]);
  S.dir = { x: 1, y: 0 };
  S.time = 5; touched(S); S.time = 5 + COYOTE.touchWindow + 0.1;
  moveStep(S); moveStep(S);
  assert.equal(S.heroes.length, 2);
  assert.equal(events(S, EV.assist).length, 0);
});

// ---------- Recrutement ----------
test('bannière : la recrue ramassée rejoint les siens, et trois pareils fusionnent', () => {
  // La partie de Julie : chevalier et archère au départ, puis deux bannières de chevalier.
  const S = calme([[6, 10], [6, 11]], ['knight', 'archer']);
  S.dir = { x: 0, y: -1 };
  S.tok.push({ x: 6, y: 9, cls: 'knight', t: 0 });
  moveStep(S);
  assert.deepEqual(S.heroes.map((h) => h.cls), ['knight', 'knight', 'archer'], 'la 1re se range à côté du chevalier');
  S.tok.push({ x: 6, y: 8, cls: 'knight', t: 0 });
  moveStep(S);
  tick(S, TICK);
  assert.deepEqual(S.heroes.map((h) => h.cls + h.tier), ['knight2', 'archer1'], 'la 2e fait le trio : un Paladin');
  const T = calme([[6, 10], [6, 11], [6, 12]], ['knight', 'knight', 'archer']);
  T.dir = { x: 0, y: -1 };
  T.tok.push({ x: 6, y: 9, cls: 'knight', t: 0 });
  moveStep(T);
  tick(T, TICK);
  assert.deepEqual(T.heroes.map((h) => h.cls + h.tier), ['knight2', 'archer1'], 'la paire en tête + la recrue = un Paladin');
  // La file reste d'un seul tenant : chaque héros voisin du précédent.
  for (const F of [S, T]) for (let i = 1; i < F.heroes.length; i++) assert.equal(Math.abs(F.heroes[i].x - F.heroes[i - 1].x) + Math.abs(F.heroes[i].y - F.heroes[i - 1].y), 1);
});

test('bannière : passer dessus ajoute le héros en queue, à l’ancienne place de la queue', () => {
  const S = calme([[6, 10], [6, 11]]);
  S.tok.push({ x: 6, y: 9, cls: 'cleric', t: 0 });
  moveStep(S);
  assert.equal(S.heroes.length, 3);
  const q = S.heroes[2];
  assert.equal(q.cls, 'cleric');
  assert.deepEqual([q.x, q.y], [6, 11]);
  assert.equal(S.tok.length, 0);
  assert.equal(S.recruited, 1);
  assert.equal(S.cnt.cleric, 1);
});

test('bannières : jamais sur le cortège ni collées au meneur, au plus 2', () => {
  const S = createGame({ seed: 5 });
  S.toSpawn = 0;
  for (let i = 0; i < 60 * 120; i++) {
    S.en.length = 0;
    tick(S, TICK);
    S.ev.n = 0;
    if (S.phase !== 'play') break;
    assert.ok(S.tok.length <= 2);
  }
});

// ---------- Synergies ----------
test('synergies : ×1, ×1,3 à deux, ×1,6 à trois et plus', () => {
  assert.equal(synergyMultiplier(1), 1);
  assert.equal(synergyMultiplier(2), SYNERGY.two);
  assert.equal(synergyMultiplier(3), SYNERGY.three);
  assert.equal(synergyMultiplier(5), SYNERGY.three);
});

for (const n of [1, 2, 3]) {
  test(`synergies : ${n} chevalier(s) frappent à ${CLASSES.knight.dmg} × ${synergyMultiplier(n)}`, () => {
    const cells = [[6, 10], [6, 11], [6, 12]].slice(0, n);
    const S = calme(cells, cells.map(() => 'knight'));
    const e = spawn(S, 'orc');
    e.x = 6.5; e.y = 9.6; e.hp = e.max = 1000;
    S.heroes[0].cd = 0;
    heroesAttack(S, TICK);
    assert.ok(Math.abs(1000 - e.hp - CLASSES.knight.dmg * synergyMultiplier(n)) < 1e-9, String(1000 - e.hp));
  });
}

test('paladin : les épines renvoient les coups (pas un simple chevalier)', () => {
  for (const tier of [1, 2]) {
    const S = calme([[6, 10]]);
    S.heroes[0] = makeHero(S, 'knight', 6, 10, tier);
    countClasses(S);
    const e = spawn(S, 'slime');
    e.x = S.heroes[0].vx; e.y = S.heroes[0].vy + 0.3; e.hp = e.max = 100; e.cd = 0;
    updateEnemies(S, TICK);
    assert.equal(100 - e.hp, tier >= 2 ? thornsDamage(S, e) : 0);
    if (tier >= 2) assert.ok(thornsDamage(S, e) >= e.dmg * 2, 'au moins le double du coup reçu');
  }
});
test('grand prêtre : le soin touche tout le cortège blessé', () => {
  for (const tier of [1, 2]) {
    const S = calme([[6, 10], [6, 11], [6, 12], [6, 13], [6, 14]], ['knight', 'archer', 'cleric', 'mage', 'knight']);
    S.heroes[2] = makeHero(S, 'cleric', 6, 12, tier);
    for (const h of S.heroes) { h.hp = 1; h.cd = 99; }
    S.heroes[2].cd = 0;
    heroesAttack(S, TICK);
    assert.equal(S.heroes.filter((h) => h.hp > 1).length, tier >= 2 ? 5 : 1);
  }
});
test('rôdeuse : deux flèches, qui rebondissent sur un 2e monstre', () => {
  for (const tier of [1, 2]) {
    const S = calme([[6, 10]]);
    S.heroes[0] = makeHero(S, 'archer', 6, 10, tier);
    const a = spawn(S, 'orc'), b = spawn(S, 'orc');
    a.x = 6.5; a.y = 7; b.x = 9; b.y = 7; a.hp = a.max = b.hp = b.max = 100; a.sp = b.sp = 0;
    S.heroes[0].cd = 0;
    heroesAttack(S, TICK);
    S.heroes[0].cd = 99;
    assert.equal(S.shots.length, tier >= 2 ? 2 : 1);
    for (let i = 0; i < 60; i++) tick(S, TICK);
    assert.equal(b.hp < 100, tier >= 2, `palier ${tier} : le 2e monstre ${b.hp < 100 ? 'touché' : 'épargné'}`);
  }
});

test('bastion : il encaisse le choc contre un mur, la file tourne sans perdre son meneur', () => {
  for (const tier of [2, 3]) {
    const S = calme([[6, 0], [6, 1], [6, 2]], ['archer', 'mage', 'knight']);
    S.heroes[2] = makeHero(S, 'knight', 6, 2, tier);
    S.dir = { x: 0, y: -1 };
    const hp = S.heroes[2].hp;
    moveStep(S); moveStep(S);
    if (tier === 3) {
      assert.equal(S.heroes.length, 3, 'personne ne tombe');
      assert.equal(S.heroes[0].cls, 'archer');
      assert.equal(hp - S.heroes[2].hp, S.heroes[2].max * TIER3.bastionCrash);
      assert.equal(events(S, EV.bastion).length, 1);
    } else assert.equal(S.heroes.length, 2, 'sans bastion, le meneur tombe');
  }
});

test('vigie : son trait traverse l\'arène et touche tout ce qui est sur la ligne', () => {
  const S = calme([[6, 18]]);
  S.heroes[0] = makeHero(S, 'archer', 6, 18, 3);
  // Le plus proche est à 5,5 cases (portée TIER3.vigieRange) : le trait part vers lui et
  // continue à travers l'arène, jusqu'au monstre à 16 cases.
  const L = [2, 8, 13].map((y) => { const e = spawn(S, 'orc'); e.x = 6.5; e.y = y; e.hp = e.max = 999; e.sp = 0; return e; });
  const cote = spawn(S, 'orc'); cote.x = 11.5; cote.y = 10; cote.hp = cote.max = 999; cote.sp = 0;
  S.heroes[0].cd = 0;
  heroesAttack(S, TICK);
  assert.ok(L.every((e) => e.hp < 999), 'les trois monstres de la ligne, même à 16 cases');
  assert.equal(cote.hp, 999);
  assert.equal(events(S, EV.beam).length, 1);
});

test('vigie : elle ne vise plus partout (1.8.1) ; rien à portée, pas de trait', () => {
  const S = calme([[6, 18]]);
  S.heroes[0] = makeHero(S, 'archer', 6, 18, 3);
  const loin = spawn(S, 'orc'); loin.x = 6.5; loin.y = 18.5 - TIER3.vigieRange - 1.5; loin.hp = loin.max = 999; loin.sp = 0;
  S.heroes[0].cd = 0;
  heroesAttack(S, TICK);
  assert.equal(loin.hp, 999);
  assert.equal(events(S, EV.beam).length, 0);
});

test('flamboyant : la traîne brûle le monstre qui s\'y trouve', () => {
  for (const tier of [2, 3]) {
    const S = calme([[6, 10], [6, 11]]);
    S.heroes[1] = makeHero(S, 'mage', 6, 11, tier);
    S.trail = [12 * S.cols + 6];
    const e = spawn(S, 'orc'); e.x = 6.5; e.y = 12.5; e.hp = e.max = 999; e.sp = 0; e.cd = 99;
    for (const h of S.heroes) h.cd = 99;
    for (let i = 0; i < 70; i++) { tick(S, TICK); for (const h of S.heroes) h.cd = 99; }
    assert.equal(e.hp < 999, tier === 3);
  }
});

test('saint : un héros tombé revient en queue ; le grand prêtre, une fois par vague', () => {
  for (const [tier, attendu] of [[3, 2], [2, 1], [1, 0]]) {
    const S = calme([[6, 10], [6, 11], [6, 12], [6, 13]], ['knight', 'archer', 'mage', 'cleric']);
    S.heroes[3] = makeHero(S, 'cleric', 6, 13, tier);
    for (const h of S.heroes) h.cd = 99;
    let revenus = 0;
    for (const k of [1, 1]) {
      S.heroes[k].hp = 0;
      for (let i = 0; i < 60 * 8; i++) {
        tick(S, TICK);
        revenus += events(S, EV.revive).length;
        S.ev.n = 0;
        for (const h of S.heroes) h.cd = 99;
        // Le cortège doit pouvoir avancer : on le ramène au centre de temps en temps.
        if (S.heroes[0].y < 3) for (let j = 0; j < S.heroes.length; j++) { S.heroes[j].x = S.heroes[j].px = 6; S.heroes[j].y = S.heroes[j].py = 10 + j; }
      }
    }
    assert.equal(revenus, attendu, `palier ${tier}`);
  }
});
test('acharnement : un monstre qui traîne accélère, sinon une vague pouvait ne jamais finir', () => {
  const S = calme([[0, 0]]);
  const e = spawn(S, 'bat');
  e.x = 10; e.y = 15;
  const pas = (age) => { e.age = age; e.x = 10; e.y = 15; e.ph = 0; updateEnemies(S, 0.1); return Math.hypot(e.x - 10, e.y - 15); };
  const frais = pas(0), vieux = pas(40);
  assert.ok(vieux > frais * 2, `${frais} puis ${vieux}`);
});

// ---------- Vagues ----------
test('vagues : nombre de monstres, chef toutes les 5 vagues, pas qui accélère', () => {
  assert.equal(waveCount(1), WAVES.countBase + WAVES.countPerWave);
  assert.ok(waveCount(10) > waveCount(1));
  assert.deepEqual([1, 4, 5, 9, 10].map(isBossWave), [false, false, true, false, true]);
  const S = createGame({ seed: 1 });
  const s1 = S.step;
  for (let w = 0; w < 20; w++) startWave(S);
  assert.ok(S.step < s1);
  assert.ok(S.step >= STEP.minMs);
  assert.equal(stepMs({ ...S, slowOption: true }), S.step * STEP.slowOption);
});

test('vagues : pas d’orc avant la vague 3, PV et vitesse qui montent', () => {
  const S = createGame({ seed: 3 });
  for (let i = 0; i < 500; i++) assert.notEqual(pickType(S), 'orc');
  const s1 = spawn(S, 'slime');
  S.wave = 12;
  const s12 = spawn(S, 'slime');
  assert.ok(s12.max > s1.max && s12.sp > s1.sp);
});

test('vagues : la vague du chef se termine par le chef, plus gros et plus solide', () => {
  const S = createGame({ seed: 9 });
  S.wave = BOSS.every - 1;
  startWave(S);
  S.toSpawn = 1; S.spT = 0;
  tick(S, TICK);
  assert.equal(S.en.filter((e) => e.boss).length, 1);
  assert.equal(events(S, EV.bossArrive).length, 1);
});

test('vague vidée : 3 améliorations différentes, puis la vague suivante', () => {
  const S = createGame({ seed: 4 });
  S.toSpawn = 0; S.en.length = 0;
  tick(S, TICK);
  assert.equal(S.phase, 'upgrade');
  assert.equal(new Set(S.choices).size, 3);
  for (const c of S.choices) assert.ok(UPGRADE_IDS.includes(c));
  assert.equal(chooseUpgrade(S, 1), true);
  assert.equal(S.phase, 'play');
  assert.equal(S.wave, 2);
  assert.ok(S.acc < 0, 'un temps pour se préparer');
  assert.equal(chooseUpgrade(S, 0), false, 'on ne choisit pas deux fois');
});

test('amélioration « Recrue » : le héros rejoint la queue', () => {
  const S = createGame({ seed: 4 });
  S.phase = 'upgrade';
  S.choices = ['recruit:mage', 'damage', 'rate'];
  const n = S.heroes.length;
  chooseUpgrade(S, 0);
  assert.equal(S.heroes.length, n + 1);
  assert.equal(S.heroes.at(-1).cls, 'mage');
});

test('tirage des améliorations : toujours 3, toujours différentes', () => {
  const S = createGame({ seed: 8 });
  for (let i = 0; i < 300; i++) assert.equal(new Set(drawChoices(S)).size, 3);
});

// ---------- Déterminisme ----------
function joue(seed, parties = {}) {
  const S = createGame({ seed, ...parties });
  const bot = createBot();
  let t = 0;
  while (S.phase !== 'over' && t < 60 * 240) {
    if (S.phase === 'upgrade') chooseUpgrade(S, bot.choose(S));
    bot.play(S);
    tick(S, TICK);
    S.ev.n = 0;
    t++;
  }
  return { score: S.score, wave: S.wave, kills: S.kills, ticks: t, heroes: S.heroes.map((h) => h.cls + h.x + ',' + h.y).join(' ') };
}

test('déterminisme : même graine et mêmes entrées = même partie, au point près', () => {
  for (const seed of [1, 2, 3, 77, 123456789]) assert.deepEqual(joue(seed), joue(seed));
  assert.notDeepEqual(joue(1), joue(2));
});

// ---------- Statistiques ----------
test('stats : classe la plus présente', () => {
  const S = calme([[6, 10]], ['knight']);
  addTail(S, 'mage'); addTail(S, 'mage');
  for (const k in S.cnt) S.peak[k] = S.cnt[k];
  assert.equal(topClass(S), 'mage');
});

// ---------- Sauvegarde ----------
test('sauvegarde : une fiche abîmée ou absente repart propre, avec son numéro de schéma', () => {
  for (const raw of [null, 'x', 42, { best: -3, daily: 'oui' }, { best: NaN }]) {
    const d = normalize(raw);
    assert.equal(d.schema, SCHEMA);
    assert.equal(d.best, 0);
    assert.ok(!('daily' in d)); // le défi du jour est retiré : une ancienne fiche le perd
    assert.equal(d.prefs.sound, true);
  }
});

test('sauvegarde : arrondit le record, garde les préférences', () => {
  const d = normalize({ best: 120.7, daily: { '2026-11-01': 9 }, prefs: { sound: false, slow: true } });
  assert.equal(d.best, 120);
  assert.deepEqual(d.prefs, { sound: false, slow: true });
});

test('sauvegarde : le lieu le plus loin (1.8.0), entre 0 et 6, 0 sur une ancienne fiche', () => {
  assert.equal(normalize({ best: 3 }).loin, 0);
  assert.equal(normalize({ loin: 4 }).loin, 4);
  assert.equal(normalize({ loin: 99 }).loin, 6);
  assert.equal(normalize({ loin: -2 }).loin, 0);
});

// ---------- Mondes ----------
test('mondes : 5 vagues chacun, dans l’ordre, puis la boucle reprend', () => {
  assert.deepEqual([1, 5, 6, 10, 11, 15, 16, 20, 21, 41].map(worldOf), [0, 0, 1, 1, 2, 2, 3, 3, 0, 0]);
  assert.deepEqual([1, 20, 21, 40, 41].map(loopOf), [0, 0, 1, 1, 2]);
});

const lieu = (id) => WORLDS.findIndex((W) => W.id === id);

test('voyage : la route part du village, le marais avant la crypte, chaque lieu sur la carte', () => {
  assert.deepEqual(WORLDS.map((W) => W.id), ['village', 'plaine', 'marais', 'crypte']);
  assert.equal(CARTE[0], 'village');
  assert.equal(CARTE.at(-1), 'forteresse');
  // Les lieux construits suivent l'ordre de la carte.
  const r = WORLDS.map((_, w) => rangCarte(w));
  assert.ok(r.every((v, i) => v >= 0 && (i === 0 || v > r[i - 1])), r.join());
  for (const W of WORLDS) assert.ok(ENEMIES[W.chef], `${W.id} : chef ${W.chef}`);
  assert.equal(WORLDS[0].chef, 'pillard');
});

test('mondes : le chemin d’entrée est continu et libre partout', () => {
  const P = entryPath();
  assert.ok(P.length >= 50);
  for (let i = 1; i < P.length; i++) assert.equal(Math.abs(P[i][0] - P[i - 1][0]) + Math.abs(P[i][1] - P[i - 1][1]), 1, `saut en ${i}`);
  for (const W of WORLDS) if (W.walls) for (const [x, y] of P) assert.equal(W.walls[y * 13 + x], 0, `${W.id} : (${x},${y}) bouché`);
  // La tête part vers le haut : la case au-dessus est libre partout.
  for (const W of WORLDS) if (W.walls) assert.equal(W.walls[8 * 13 + 6], 0);
});

function versVague(S, n) {
  while (S.wave < n) { S.phase = 'upgrade'; S.choices = ['damage', 'rate', 'hp']; chooseUpgrade(S, 0); }
}

test('changement de monde : décor, cortège reposé hors des murs, bannières effacées', () => {
  const S = createGame({ seed: 3 });
  for (const c of ['mage', 'cleric', 'knight', 'archer', 'mage', 'knight']) addTail(S, c);
  S.tok.push({ x: 3, y: 4, cls: 'mage', t: 0 });
  versVague(S, 11);
  assert.equal(S.world, lieu('marais'));
  assert.equal(S.walls, WORLDS[lieu('marais')].walls);
  assert.equal(S.tok.length, 0);
  for (const h of S.heroes) assert.equal(S.walls[h.y * S.cols + h.x], 0);
  assert.deepEqual([S.heroes[0].x, S.heroes[0].y], [6, 9]);
  assert.deepEqual(S.dir, { x: 0, y: -1 });
  const ev = events(S, EV.world);
  assert.equal(ev.at(-1).cls, 'marais');
  versVague(S, 21);
  assert.equal(S.world, 0);
  assert.equal(S.walls, WORLDS[0].walls);
  assert.equal(S.loop, 1);
});

test('marais : la boue fait attendre le pas suivant', () => {
  const S = createGame({ seed: 3 });
  versVague(S, 11);
  assert.equal(S.world, 2);
  S.heroes.length = 1;
  const h = S.heroes[0];
  h.x = 6; h.y = 9; S.dir = { x: 0, y: -1 }; S.acc = 0;
  moveStep(S); // (6,8) : pas de boue
  assert.equal(S.acc, 0);
  moveStep(S); // (6,7) : boue
  assert.ok(S.acc < 0);
});

test('feu follet : garde ses distances, tire, et un pilier arrête son orbe', () => {
  const S = calme([[6, 10]]);
  S.walls = WORLDS[lieu('crypte')].walls;
  const w = spawn(S, 'wisp');
  w.x = 6.5; w.y = 8.5; w.shootT = 0;
  const d0 = Math.hypot(w.x - 6.5, w.y - 10.5);
  updateEnemies(S, 0.1);
  assert.ok(Math.hypot(w.x - 6.5, w.y - 10.5) > d0, 'il recule');
  assert.equal(S.orbs.length, 1, 'il tire');
  // Un orbe lancé vers un pilier s'y arrête.
  S.orbs.length = 0;
  S.orbs.push({ x: 2.5, y: 4.5, vx: 4, vy: 0, t: 0, dmg: 2, dead: false });
  updateOrbs(S, 0.2);
  assert.equal(S.orbs.length, 0);
  // Un orbe qui atteint un héros le blesse.
  const h = S.heroes[0], hp = h.hp;
  S.orbs.push({ x: h.vx - 0.3, y: h.vy, vx: WISP.orbSpeed, vy: 0, t: 0, dmg: 2, dead: false });
  updateOrbs(S, 0.05);
  assert.equal(h.hp, hp - 2);
});

test('grenouille : elle bondit, bien plus vite qu’elle ne marche', () => {
  const S = calme([[6, 10]]);
  const f = spawn(S, 'frog');
  f.x = 6.5; f.y = 14.5; f.leapT = 0;
  updateEnemies(S, 0.01);
  assert.ok(f.leap > 0, 'le bond part');
  const y0 = f.y;
  updateEnemies(S, 0.1);
  assert.ok(y0 - f.y > 0.5, `bond de ${(y0 - f.y).toFixed(2)} en 0,1 s`);
  assert.ok(FROG.leapDist / FROG.leapTime > 5 * f.sp);
});

test('crypte : jamais de bannière dans un pilier, les monstres au sol en sortent', () => {
  const S = createGame({ seed: 6 });
  versVague(S, 16);
  assert.equal(S.world, lieu('crypte'));
  const walls = S.walls, bot = createBot();
  for (let i = 0; i < 60 * 90 && S.phase !== 'over' && S.world === lieu('crypte'); i++) {
    if (S.phase === 'upgrade') chooseUpgrade(S, 0);
    bot.play(S);
    tick(S, TICK);
    S.ev.n = 0;
    for (const t of S.tok) assert.equal(walls[t.y * S.cols + t.x], 0, 'bannière sur un pilier');
    for (const e of S.en) if (e.type !== 'bat' && e.type !== 'wisp' && !e.boss) assert.equal(walls[Math.floor(e.y) * S.cols + Math.floor(e.x)], 0, `${e.type} dans un pilier`);
  }
});

test('mondes : chacun fait apparaître son monstre', () => {
  for (const [w, type] of [[lieu('crypte'), 'wisp'], [lieu('marais'), 'frog'], [lieu('village'), 'torche']]) {
    const S = createGame({ seed: 11 });
    S.world = w;
    let n = 0;
    for (let i = 0; i < 400; i++) if (pickType(S) === type) n++;
    assert.ok(n > 40, `${type} : ${n} sur 400`);
    S.world = lieu('plaine');
    for (let i = 0; i < 400; i++) assert.notEqual(pickType(S), type);
  }
});

test('vitesse réduite : le pas de grille est plus long', () => {
  const a = createGame({ seed: 1 }), b = createGame({ seed: 1, slow: true });
  assert.ok(Math.abs(b.step - a.step * STEP.slowOption) < 1e-9);
});

test('courbe : douce jusqu’à la vague 10, puis elle monte plus vite', async () => {
  const { hpScale, dmgScale } = await import('../cortege/src/core/waves.js');
  assert.ok(dmgScale(11) - dmgScale(10) > dmgScale(10) - dmgScale(9), 'les coups montent plus vite après la vague 10');
  const pente = (w) => hpScale(w + 1) - hpScale(w);
  assert.ok(Math.abs(pente(3) - pente(8)) < 1e-9, 'linéaire au début');
  assert.ok(pente(15) > pente(11) && pente(11) > pente(8), 'puis de plus en plus raide');
});

// ---------- Forme de la file : encerclement et voisins ----------
import { encircle, neighborBuffs, swapHeroes } from '../cortege/src/core/formation.js';
import { ENCIRCLE, NEIGHBOR } from '../cortege/src/core/balance.js';

/** Un anneau de 8 cases autour de (6, 8), tête en (5, 7), qui se referme contre le dernier. */
const ANNEAU = [[5, 7], [6, 7], [7, 7], [7, 8], [7, 9], [6, 9], [5, 9], [5, 8]];

test('encerclement : la file refermée écrase le monstre enfermé, pas celui du dehors', () => {
  const S = calme(ANNEAU);
  const dedans = spawn(S, 'orc'); dedans.x = 6.5; dedans.y = 8.5; dedans.hp = dedans.max = 999;
  const dehors = spawn(S, 'slime'); dehors.x = 2.5; dehors.y = 2.5;
  const score = S.score;
  assert.equal(encircle(S), 1);
  assert.ok(dedans.hp <= 0, 'écrasé quels que soient ses PV');
  assert.ok(dehors.hp > 0);
  assert.equal(S.score - score, dedans.pts * (ENCIRCLE.ptsBonus - 1), 'bonus de points (les points normaux viennent à la récolte)');
  assert.equal(events(S, EV.encircle).length, 1);
  assert.deepEqual(S.ringIn, [8 * S.cols + 6]);
});

test('encerclement : un chef y perd un quart de ses PV, puis une pause avant le suivant', () => {
  const S = calme(ANNEAU);
  const b = spawn(S, 'orc', true); b.x = 6.5; b.y = 8.5;
  const max = b.max;
  encircle(S);
  assert.equal(b.hp, max - max * ENCIRCLE.bossShare);
  assert.equal(encircle(S), 0, 'en pause');
  S.ringCd = 0;
  assert.equal(encircle(S), 1);
});

test('encerclement : la traîne ferme la boucle d\'un cortège de 2', () => {
  const S = calme(ANNEAU.slice(0, 2));
  S.trail = ANNEAU.slice(2).map(([x, y]) => y * S.cols + x);
  const e = spawn(S, 'slime'); e.x = 6.5; e.y = 8.5;
  assert.equal(encircle(S), 1);
});

test('encerclement : une file ouverte ou une boucle vide n\'écrase rien', () => {
  const S = calme([[5, 7], [6, 7], [7, 7], [7, 8], [7, 9], [6, 9]]);
  const e = spawn(S, 'slime'); e.x = 6.5; e.y = 8.5;
  assert.equal(encircle(S), 0, 'ouverte');
  const S2 = calme([[5, 5], [6, 5], [6, 6], [5, 6]]);
  const e2 = spawn(S2, 'slime'); e2.x = 5.5; e2.y = 5.5;
  assert.equal(encircle(S2), 0, 'un carré de 4 n\'enferme aucune case');
});

test('encerclement : en jouant, la traîne suit la queue et la boucle se ferme au pas', () => {
  const S = calme([[6, 10], [6, 11]]);
  const e = spawn(S, 'slime'); e.x = 5.5; e.y = 9.5; e.sp = 0; e.cd = 99;
  // Tour de la case (5, 9) : haut, haut, gauche, gauche, bas, bas, droite.
  const tours = [[0, -1], [0, -1], [-1, 0], [-1, 0], [0, 1], [0, 1], [1, 0]];
  let n = 0;
  for (const [x, y] of tours) { S.dir = { x, y }; moveStep(S); n += encircle(S); }
  assert.equal(n, 1);
  assert.ok(S.trail.length <= ENCIRCLE.trail);
});

test('voisins : chacun aide ses deux voisins, sans cumul d\'une même classe', () => {
  const S = calme([[6, 10], [6, 11], [6, 12], [6, 13], [6, 14]], ['knight', 'archer', 'cleric', 'mage', 'knight']);
  neighborBuffs(S);
  const [k, a, c, m, k2] = S.heroes;
  assert.equal(k.r, NEIGHBOR.rate); assert.equal(k.g, 1);
  assert.equal(a.g, NEIGHBOR.guard); assert.equal(a.rg, NEIGHBOR.regen);
  assert.equal(c.r, NEIGHBOR.rate); assert.equal(c.d, NEIGHBOR.dmg);
  assert.equal(m.rg, NEIGHBOR.regen); assert.equal(m.g, NEIGHBOR.guard);
  assert.equal(k2.d, NEIGHBOR.dmg);
  const S2 = calme([[6, 10], [6, 11], [6, 12]], ['knight', 'archer', 'knight']);
  neighborBuffs(S2);
  assert.equal(S2.heroes[1].g, NEIGHBOR.guard, 'deux chevaliers autour : la même garde');
});

test('voisins : un chevalier voisin amortit le coup reçu', () => {
  for (const [cls, f] of [['archer', 1], ['knight', NEIGHBOR.guard]]) {
    const S = calme([[6, 10], [6, 11]], ['archer', cls]);
    neighborBuffs(S);
    const e = spawn(S, 'slime');
    e.x = S.heroes[0].vx; e.y = S.heroes[0].vy - 0.3; e.cd = 0;
    const hp = S.heroes[0].hp;
    updateEnemies(S, TICK);
    assert.ok(Math.abs(hp - S.heroes[0].hp - e.dmg * f) < 1e-9);
  }
});

test('ordre : entre deux vagues, échanger deux héros garde les cases et refait les voisins', () => {
  const S = calme([[6, 10], [6, 11], [6, 12]], ['knight', 'archer', 'mage']);
  assert.equal(swapHeroes(S, 0, 2), false, 'pas pendant la vague');
  S.phase = 'upgrade';
  S.heroes[2].hp = 3;
  assert.equal(swapHeroes(S, 0, 2), true);
  assert.deepEqual(S.heroes.map((h) => h.cls), ['mage', 'archer', 'knight']);
  assert.deepEqual([S.heroes[0].x, S.heroes[0].y, S.heroes[0].hp], [6, 10, 3]);
  assert.equal(S.heroes[1].d, NEIGHBOR.dmg);
});

// ---------- Super pouvoirs ----------
import { useSuper, canSuper, updateSupers, dropGem, sweepGems } from '../cortege/src/core/supers.js';
import { SUPER, ENEMIES } from '../cortege/src/core/balance.js';
import { reap } from '../cortege/src/core/combat.js';

/** Une partie calme, jauge pleine, avec ces héros (classe, palier) en colonne. */
function plein(spec) {
  const S = calme(spec.map((_, i) => [6, 8 + i]), spec.map((s) => s[0]));
  spec.forEach(([, t], i) => { if (t > 1) { const h = makeHero(S, spec[i][0], 6, 8 + i, t); S.heroes[i] = h; h.cd = 99; } });
  countClasses(S);
  S.gauge = SUPER.gauge;
  return S;
}
const courir = (S, s) => { for (let i = 0; i < s * 60; i++) { updateSupers(S, TICK); reap(S); } };

test('supers : refusé tant que la jauge n’est pas pleine, ou sans héros de la classe', () => {
  const S = plein([['knight', 1]]);
  S.gauge = SUPER.gauge - 1;
  assert.equal(useSuper(S, 'knight'), false);
  S.gauge = SUPER.gauge;
  assert.equal(canSuper(S, 'mage'), false, 'aucun mage dans la file');
  assert.equal(useSuper(S, 'mage'), false);
  assert.equal(useSuper(S, 'knight'), true);
  assert.equal(S.gauge, 0, 'la jauge se vide');
  assert.equal(events(S, EV.super).length, 1);
});

test('supers : gemme ramassée par N’IMPORTE QUEL héros de la file, puis la jauge monte', () => {
  const S = plein([['knight', 1], ['archer', 1], ['mage', 1]]);
  S.gauge = 0;
  S.gems.push({ x: S.heroes[2].vx, y: S.heroes[2].vy, t: 0 }, { x: 1.5, y: 1.5, t: 0 });
  updateSupers(S, TICK);
  assert.equal(S.gauge, 1, 'la gemme sous le 3e héros est prise');
  assert.equal(S.gems.length, 1, 'celle au loin reste');
  courir(S, SUPER.gemLife + 0.1);
  assert.equal(S.gems.length, 0, 'trop vieille, elle s’éteint');
  S.gems.push({ x: 1.5, y: 1.5, t: 0 });
  sweepGems(S);
  assert.equal(S.gauge, 2, 'la fin de vague ramasse ce qui reste');
});

test('supers : un chef lâche plusieurs gemmes, la jauge ne déborde pas', () => {
  const S = plein([['knight', 1]]);
  const b = spawn(S, 'orc', true);
  dropGem(S, b);
  assert.equal(S.gems.length, SUPER.bossGems);
  S.gauge = SUPER.gauge;
  sweepGems(S);
  assert.equal(S.gauge, SUPER.gauge);
});

test('supers : Rempart, plus aucun coup reçu ; sans lui, le coup passe', () => {
  for (const bouclier of [true, false]) {
    const S = plein([['knight', 1]]);
    if (bouclier) useSuper(S, 'knight');
    const h = S.heroes[0], hp = h.hp, e = spawn(S, 'orc');
    e.x = h.vx + 0.3; e.y = h.vy; e.cd = 0;
    updateEnemies(S, TICK);
    assert.equal(h.hp < hp, !bouclier);
  }
});

test('supers : Embrasement, les petits meurent, l’orc survit roussi, le chef perd une part', () => {
  const S = plein([['mage', 2]]);
  const sl = spawn(S, 'slime'), bat = spawn(S, 'bat'), orc = spawn(S, 'orc'), boss = spawn(S, 'orc', true);
  for (const e of [sl, bat, orc, boss]) { e.x = 2; e.y = 2; }
  useSuper(S, 'mage');
  courir(S, TICK);
  assert.ok(sl.hp === sl.max, 'pas encore : la vague de feu n’est pas arrivée');
  // La vague de feu part du meneur : elle met un moment à les atteindre.
  const L0 = S.heroes[0];
  courir(S, Math.hypot(2 - L0.vx, 2 - L0.vy) / SUPER.blazeSpeed + SUPER.blazeTime + 0.1);
  assert.ok(!S.en.includes(sl) && !S.en.includes(bat), 'slime et chauve-souris brûlés');
  assert.ok(S.en.includes(orc) && orc.hp > 0 && orc.scorch > 0, 'l’orc survit, roussi');
  assert.ok(Math.abs(boss.max - boss.hp - boss.max * SUPER.blazeBoss) < 1, 'le chef perd sa part');
});

test('supers : Météores, l’ombre d’abord, puis l’impact là où sont les monstres', () => {
  const S = plein([['mage', 3]]);
  const e = spawn(S, 'orc'); e.x = 3; e.y = 3;
  useSuper(S, 'mage');
  assert.equal(S.blasts.length, SUPER.meteors);
  courir(S, SUPER.meteorTime / 2);
  assert.ok(S.en.includes(e), 'rien avant la chute');
  courir(S, SUPER.meteorTime);
  assert.ok(!S.en.includes(e), 'un météore est tombé sur lui');
});

test('supers : Volée, Pluie et Tempête touchent ce qu’elles annoncent', () => {
  const S = plein([['archer', 1]]);
  const L = [];
  for (let i = 0; i < 9; i++) { const e = spawn(S, 'slime'); e.x = 6; e.y = 1 + i * 0.1 + (i > 5 ? 8 : 0); L.push(e); }
  // Les 6 plus proches du meneur (6, 8) : ceux du bas.
  useSuper(S, 'archer');
  courir(S, 1);
  assert.equal(S.en.length, 3, 'six flèches, six slimes');
  const P = plein([['archer', 2]]);
  for (let i = 0; i < 10; i++) { const e = spawn(P, 'slime'); e.x = 1 + i; e.y = 1; }
  useSuper(P, 'archer');
  courir(P, SUPER.arrowDelay + SUPER.rainSpread + 0.1);
  assert.equal(P.en.length, 0, 'la pluie touche tout l’écran');
  const T3 = plein([['archer', 3]]);
  const o = spawn(T3, 'orc'); o.x = 2; o.y = 2;
  useSuper(T3, 'archer');
  courir(T3, 0.5);
  assert.ok(o.slowT > 0, 'la tempête ralentit');
});

test('supers : Charge, la file va plus vite et écrase ce qu’elle touche', () => {
  const S = plein([['knight', 2], ['archer', 1]]);
  const e = spawn(S, 'orc'); e.x = S.heroes[1].vx; e.y = S.heroes[1].vy + 0.3;
  useSuper(S, 'knight');
  assert.ok(S.charge > 0 && S.shield > 0);
  courir(S, TICK);
  assert.ok(!S.en.includes(e), 'écrasé');
});

test('supers : Résurrection relève le dernier tombé, PV pleins ; Sanctuaire jusqu’à trois', () => {
  const S = plein([['cleric', 2], ['knight', 1]]);
  S.fallen.push({ cls: 'mage', tier: 1 }, { cls: 'archer', tier: 2 });
  S.heroes[1].hp = 1;
  useSuper(S, 'cleric');
  assert.equal(S.heroes[1].hp, S.heroes[1].max, 'soin de toute la file');
  assert.deepEqual(S.revive.map((r) => [r.cls, r.tier, r.full]), [['archer', 2, true]]);
  const T = plein([['cleric', 3]]);
  T.fallen.push(...['a', 'b', 'c', 'd'].map(() => ({ cls: 'knight', tier: 1 })));
  useSuper(T, 'cleric');
  assert.equal(T.revive.length, SUPER.sanctuary);
  assert.ok(T.shield > 0);
});

test('supers : un héros tombé (combat ou mur) est retenu ; relevé par le Saint, non', () => {
  const S = plein([['knight', 1], ['archer', 1]]);
  S.heroes[1].hp = 0;
  reap(S);
  assert.deepEqual(S.fallen.map((f) => f.cls), ['archer']);
  const T = plein([['cleric', 3], ['archer', 1]]);
  T.heroes[1].hp = 0;
  reap(T);
  assert.equal(T.fallen.length, 0, 'le Saint s’en charge déjà');
});

test('supers : la partie reste déterministe avec gemmes et pouvoirs', () => {
  const run = () => {
    const S = createGame({ seed: 77 }), bot = createBot();
    while (S.phase !== 'over' && S.wave < 6) {
      if (S.phase === 'upgrade') chooseUpgrade(S, 0);
      bot.play(S);
      if (S.gauge >= SUPER.gauge) useSuper(S, S.heroes[0].cls);
      tick(S, TICK); S.ev.n = 0;
    }
    return [S.wave, S.score, S.supers, S.gemsTaken, S.time.toFixed(3)].join();
  };
  assert.equal(run(), run());
});

// ---------- Manche (joystick) ----------
import { steer } from '../cortege/src/core/grid.js';

test('manche : tenu sur le côté, le virage part au pas suivant ; tenu tout droit, rien', () => {
  const S = calme([[6, 10], [6, 11], [6, 12]]);
  S.dir = { x: 0, y: -1 };
  assert.equal(steer(S, 0, -1), false, 'déjà dans ce sens');
  assert.equal(steer(S, 1, 0), true);
  assert.equal(steer(S, 1, 0), false, 'un virage attend déjà : pas de doublon');
  moveStep(S);
  assert.deepEqual([S.heroes[0].x, S.heroes[0].y], [7, 10]);
});

test('manche : tenu vers l’ARRIÈRE, demi-tour en deux virages, par le côté le plus libre', () => {
  // Meneur collé au bord gauche, en montée : le seul côté libre est la droite.
  const S = calme([[0, 10], [0, 11], [0, 12]]);
  S.dir = { x: 0, y: -1 };
  for (let pas = 0; pas < 3; pas++) { steer(S, 0, 1); moveStep(S); }
  assert.deepEqual(S.dir, { x: 0, y: 1 }, 'il redescend');
  assert.equal(S.heroes[0].x, 1, 'par la droite, la seule place');
  assert.equal(S.heroes.length, 3, 'sans se cogner');
});

test('manche : pas de virage hors partie', () => {
  const S = calme([[6, 10], [6, 11]]);
  S.phase = 'upgrade';
  assert.equal(steer(S, 1, 0), false);
});

test('vagues 3 à 8 : les monstres frappent plus fort, puis la courbe d’avant reprend', async () => {
  const { WAVES } = await import('../cortege/src/core/balance.js');
  const base = (w) => 1 + w * WAVES.dmgEarly + Math.max(0, w - WAVES.gentleUntil) * WAVES.dmgLate;
  assert.equal(dmgScale(2), base(2));
  for (let w = WAVES.earlyFrom; w <= WAVES.earlyTo; w++) assert.equal(dmgScale(w), base(w) + WAVES.earlyDmg);
  assert.equal(dmgScale(WAVES.earlyTo + 1), base(WAVES.earlyTo + 1));
});

// ---------- La lumière (1.4.0) : la liste est pure, le dessin ne fait que la peindre ----------
const scene = (o = {}) => ({ world: 0, heroes: [], en: [], shots: [], gems: [], blasts: [], ...o });
const heros = (x, y, tier = 1) => ({ x, y, px: x, py: y, tier, cls: 'knight' });

test('lumière : un héros éclaire, et plus loin à chaque palier', async () => {
  const { lumieres, LUMIERE } = await import('../cortege/src/render/lumieres.js');
  const L = lumieres(scene({ heroes: [heros(2, 3, 1), heros(4, 3, 2), heros(6, 3, 3)] }), 0, 0, false);
  const r = L.map((l) => l.r);
  assert.equal(L.length, 3);
  assert.equal(r[0], LUMIERE.heros[1]);
  assert.ok(r[0] < r[1] && r[1] < r[2], 'palier 1 < palier 2 < palier 3');
  assert.deepEqual([L[0].x, L[0].y], [2.5, 3.5], 'au centre de la case');
});

test('lumière : le héros qui glisse entre deux cases emporte sa lumière', async () => {
  const { lumieres } = await import('../cortege/src/render/lumieres.js');
  const h = { ...heros(3, 3), px: 2 };
  assert.equal(lumieres(scene({ heroes: [h] }), 0.5, 0, false)[0].x, 3);
});

test('lumière : un monstre ne brûle (et n’éclaire) qu’une fois la vague de feu arrivée', async () => {
  const { lumieres, LUMIERE } = await import('../cortege/src/render/lumieres.js');
  const e = (o) => ({ x: 5, y: 5, hp: 3, fire: 1, fireWait: 0, ...o });
  assert.equal(lumieres(scene({ en: [e({ fireWait: 0.3 })] }), 0, 0, false).length, 0, 'pas encore');
  assert.equal(lumieres(scene({ en: [e({ fire: 0 })] }), 0, 0, false).length, 0, 'pas en feu');
  assert.equal(lumieres(scene({ en: [e({ hp: 0 })] }), 0, 0, false).length, 0, 'mort');
  const L = lumieres(scene({ en: [e()] }), 0, 0, false);
  assert.equal(L.length, 1);
  assert.ok(Math.abs(L[0].r - LUMIERE.feu) < LUMIERE.feu * 0.15);
});

test('lumière : tirs, gemmes, recrue au sol, boule de feu et météore éclairent', async () => {
  const { lumieres } = await import('../cortege/src/render/lumieres.js');
  const L = lumieres(scene({
    shots: [{ x: 1, y: 1, k: 'archer' }],
    gems: [{ x: 2, y: 2, t: 1 }],
    tok: [{ x: 3, y: 3, cls: 'mage', t: 0 }],
    blasts: [{ k: 'boule', x: 5, y: 5, sx: 1, sy: 1, t: 0.5, t0: 1 }, { k: 'meteore', x: 8, y: 8, t: 0.2, t0: 1 }],
  }), 0, 0, false);
  assert.equal(L.length, 5);
});

test('lumière : plafonnée, en gardant d’abord les héros', async () => {
  const { lumieres, LUMIERE } = await import('../cortege/src/render/lumieres.js');
  const shots = Array.from({ length: 300 }, (_, i) => ({ x: i % 13, y: 1, k: 'archer' }));
  const L = lumieres(scene({ heroes: [heros(1, 1), heros(2, 1)], shots }), 0, 0, false);
  assert.equal(L.length, LUMIERE.max);
  assert.equal(L[0].col, LUMIERE.chaud);
});

test('lumière : animations réduites, le feu ne vacille pas', async () => {
  const { lumieres } = await import('../cortege/src/render/lumieres.js');
  const S = scene({ en: [{ x: 5, y: 5, hp: 3, fire: 1, fireWait: 0 }] });
  assert.equal(lumieres(S, 0, 0.1, true)[0].r, lumieres(S, 0, 0.37, true)[0].r);
  assert.notEqual(lumieres(S, 0, 0.1, false)[0].r, lumieres(S, 0, 0.37, false)[0].r, 'sinon il vacille');
});

test('lumière : rien au menu, et une teinte de nuit pour chaque monde', async () => {
  const { lumieres, TEINTES } = await import('../cortege/src/render/lumieres.js');
  const { WORLDS } = await import('../cortege/src/core/worlds.js');
  assert.deepEqual(lumieres(null, 0, 0, false), []);
  for (const w of WORLDS) assert.match(TEINTES[w.id], /^#[0-9a-f]{6}$/);
});

// ---------- Des coups qui claquent (1.5.0) : critiques mérités, recul ----------
/** Un chevalier de palier `tier` seul, face à un orc immobile. */
function duel(tier, hp = 1e6) {
  const S = calme([[6, 10]]);
  S.heroes[0] = makeHero(S, 'knight', 6, 10, tier);
  countClasses(S);
  const e = spawn(S, 'orc');
  e.x = 6.5; e.y = 9.6; e.hp = e.max = hp; e.sp = 0; e.cd = 99;
  return { S, h: S.heroes[0], e };
}
const frappe = (S, h) => { S.ev.n = 0; h.cd = 0; heroesAttack(S, TICK); h.cd = 99; return events(S, EV.dmg).map((e) => ({ ...e })); }; // copies : les fiches sont réutilisées
/** Laisse le recul se faire (les monstres du duel n'avancent pas et ne frappent pas). */
const glisse = (S) => { for (let i = 0; i < 30; i++) updateEnemies(S, TICK); };

test('critiques : jamais au palier 1, à leur fréquence aux paliers 2 et 3', async () => {
  const { CRIT } = await import('../cortege/src/core/balance.js');
  for (const tier of [1, 2, 3]) {
    const { S, h, e } = duel(tier);
    let crits = 0;
    const N = 10000;
    for (let i = 0; i < N; i++) { e.hp = e.max; e.x = 6.5; e.y = 9.6; if (frappe(S, h)[0].cls === 'crit') crits++; }
    const p = crits / N, attendu = CRIT.chance[tier] || 0;
    assert.ok(Math.abs(p - attendu) < 0.02, `palier ${tier} : ${p} au lieu de ${attendu}`);
  }
});

test('critiques : un critique frappe CRIT.mult fois plus fort et dit la part de vie ôtée', async () => {
  const { CRIT } = await import('../cortege/src/core/balance.js');
  const { S, h, e } = duel(3, 1000);
  S.rng = () => 0.99; const [n] = frappe(S, h);
  e.hp = e.max; S.rng = () => 0; const [c] = frappe(S, h);
  assert.equal(n.cls, ''); assert.equal(c.cls, 'crit');
  assert.ok(Math.abs(c.n - n.n * CRIT.mult) <= 1, `${c.n} contre ${n.n} × ${CRIT.mult}`);
  assert.ok(Math.abs(n.f - n.n / 1000) < 0.002, 'la part de vie ôtée');
});

test('critiques : un rebond de flèche ne critique pas', () => {
  const S = calme([[6, 10]]);
  S.heroes[0] = makeHero(S, 'archer', 6, 10, 2);
  const a = spawn(S, 'orc'), b = spawn(S, 'orc');
  a.x = 6.5; a.y = 7; b.x = 8; b.y = 7; a.hp = a.max = b.hp = b.max = 1000; a.sp = b.sp = 0; a.cd = b.cd = 99;
  S.rng = () => 0;
  S.heroes[0].cd = 0; heroesAttack(S, TICK); S.heroes[0].cd = 99;
  for (const s of S.shots) assert.equal(s.crit, true, 'les deux flèches tirées par la rôdeuse');
  S.ev.n = 0;
  let rebonds = 0;
  for (let i = 0; i < 90; i++) { tick(S, TICK); for (const s of S.shots) if (s.rebond) { rebonds++; assert.equal(s.crit, false); } }
  assert.ok(rebonds > 0, 'il y a eu des rebonds');
});

test('recul : un gros coup de palier 2 repousse à l’opposé du héros, un petit ne bouge rien', async () => {
  const { RECUL } = await import('../cortege/src/core/balance.js');
  const sans = (d) => { d.S.rng = () => 0.99; return d; }; // aucun critique
  const ref = sans(duel(2, 1e6)), dm = frappe(ref.S, ref.h)[0].n;
  const g = sans(duel(2, dm * 2)); frappe(g.S, g.h);
  assert.equal(g.e.y, 9.6, 'il ne saute pas : il glisse'); glisse(g.S);
  assert.ok(Math.abs(9.6 - g.e.y - RECUL.dist * 0.5) < 0.03, `recul ${9.6 - g.e.y}`); // vie tirée du chiffre arrondi
  assert.ok(Math.abs(g.e.x - 6.5) < 0.01, 'dans l’axe');
  const p = sans(duel(2, dm * 100)); frappe(p.S, p.h); glisse(p.S);
  assert.equal(p.e.y, 9.6, 'un petit coup ne repousse pas');
  const b = sans(duel(2, dm * 2)); b.e.boss = true; frappe(b.S, b.h); glisse(b.S);
  assert.ok(Math.abs(9.6 - b.e.y - RECUL.dist * 0.5 * RECUL.chef) < 0.02, 'un chef recule moins');
});

test('recul : se mérite, un héros de palier 1 ne repousse jamais', () => {
  const ref = duel(1, 1e6), dm = frappe(ref.S, ref.h)[0].n;
  const g = duel(1, dm * 1.2); frappe(g.S, g.h); glisse(g.S);
  assert.equal(g.e.y, 9.6);
});

test('recul : jamais hors de l’arène', () => {
  const { S, h, e } = duel(2, 10);
  S.rng = () => 0.99;
  const dm = frappe(S, h)[0].n;
  h.vx = 6.5; h.vy = 1.2; e.x = 6.5; e.y = 0.4; e.hp = e.max = dm * 1.5;
  frappe(S, h); glisse(S);
  assert.ok(e.y >= 0.3, `y = ${e.y}`);
});

test('critiques : un critique mortel est annoncé à la mort du monstre', () => {
  const { S, h, e } = duel(3, 1);
  S.rng = () => 0; frappe(S, h);
  S.ev.n = 0; tick(S, TICK);
  const k = events(S, EV.kill);
  assert.equal(k.length, 1); assert.equal(k[0].n, 1);
});

// ---------- Hordes (1.6.0) ----------
import { updateSpawns, essaim, fretinPart, hpScale } from '../cortege/src/core/waves.js';
import { hurt as hurtFx } from '../cortege/src/core/combat.js';

/** Une partie à la vague w, dans le monde de cette vague, prête à faire entrer des meutes. */
function aLaVague(w, seed = 3) {
  const S = createGame({ seed });
  S.wave = w - 1; startWave(S);
  S.en.length = 0; S.ev.n = 0;
  return S;
}

test('hordes : chaque monde a son fretin, qui meurt d’un coup même à la vague 30', () => {
  for (const W of WORLDS) {
    assert.ok(ENEMIES[W.fretin] && ENEMIES[W.fretin].fretin, W.id);
    const S = aLaVague(30);
    const e = spawn(S, W.fretin);
    assert.equal(e.max, 1, `${W.fretin} : 1 PV, jamais multiplié`);
    assert.ok(e.sz < 1, 'petit');
  }
});

test('hordes : aucun essaim aux vagues 1 à 3', () => {
  for (let w = 1; w <= 3; w++) {
    assert.equal(fretinPart(w), 0);
    for (let seed = 1; seed <= 20; seed++) {
      const S = aLaVague(w, seed);
      while (S.toSpawn > 0) { S.spT = 0; updateSpawns(S, TICK); }
      assert.ok(!S.en.some((e) => ENEMIES[e.type].fretin), `vague ${w}, graine ${seed}`);
    }
  }
});

test('hordes : un essaim prend fretinCout places et compte essaim(w) fretins de son monde', () => {
  let vus = 0;
  for (let seed = 1; seed <= 60 && !vus; seed++) {
    const S = aLaVague(12, seed);
    const avant = S.toSpawn;
    S.spT = 0; updateSpawns(S, TICK);
    const f = S.en.filter((e) => ENEMIES[e.type].fretin);
    if (!f.length) continue;
    vus++;
    assert.equal(f.length, S.en.length, 'un essaim ne mélange pas');
    assert.equal(f.length, essaim(12));
    assert.ok(f.every((e) => e.type === WORLDS[S.world].fretin));
    assert.equal(avant - S.toSpawn, WAVES.fretinCout);
  }
  assert.ok(vus, 'au moins un essaim en 60 graines');
  assert.ok(essaim(4) >= 6 && essaim(40) <= 15);
});

test('hordes : au plafond de monstres vivants, la meute suivante attend', () => {
  const S = aLaVague(20);
  for (let i = 0; i < WAVES.plafond; i++) spawn(S, 'slime');
  const reste = S.toSpawn;
  S.spT = 0; updateSpawns(S, TICK);
  assert.equal(S.toSpawn, reste);
  assert.equal(S.en.length, WAVES.plafond);
  S.en.length = 0; S.spT = Math.min(S.spT, 0); updateSpawns(S, TICK);
  assert.ok(S.toSpawn < reste, 'repart dès qu’il y a de la place');
});

test('hordes : les gemmes attendues par vague ne changent pas avec les essaims', () => {
  for (const w of [6, 14, 25]) {
    const S = aLaVague(w);
    const f = spawn(S, WORLDS[S.world].fretin);
    // Un essaim (essaim(w) fretins) vaut ses fretinCout places en gemmes.
    const p = Math.min(1, (SUPER.gemsPerWave / waveCount(w)) * (WAVES.fretinCout / essaim(w)));
    S.rng = () => p - 1e-9;
    S.gems.length = 0; dropGem(S, f);
    assert.equal(S.gems.length, 1, 'tombe juste sous sa chance');
    S.rng = () => p + 1e-9; S.gems.length = 0; dropGem(S, f);
    assert.equal(S.gems.length, 0, 'pas au-dessus');
  }
});

test('hordes : un fretin tué n’écrit pas de chiffre de dégâts (cls fretin)', () => {
  const S = aLaVague(10);
  const e = spawn(S, WORLDS[S.world].fretin);
  S.ev.n = 0;
  hurtFx(S, e, 9);
  const d = events(S, EV.dmg);
  assert.equal(d.length, 1);
  assert.equal(d[0].cls, 'fretin');
});

// ---------- Réactions en chaîne (1.7.0) ----------
import { chaineOuverte, limiteRebonds, updateChaines } from '../cortege/src/core/chaines.js';
import { updateShots } from '../cortege/src/core/combat.js';
import { CHAINES } from '../cortege/src/core/balance.js';

/** Une partie calme à la vague w, un héros de la classe au palier donné en tête. */
function enChaine(cls, tier = 2, w = 12) {
  const S = aLaVague(w);
  S.toSpawn = 1; S.spT = 1e9; S.tokT = 1e9;
  S.heroes = [[10, 20], [10, 21], [10, 22]].map(([x, y], i) => makeHero(S, i ? 'knight' : cls, x, y));
  S.heroes[0].tier = tier;
  for (const h of S.heroes) { h.cd = 99; h.vx = h.x + 0.5; h.vy = h.y + 0.5; }
  countClasses(S);
  return S;
}
/** Laisse courir les chaînes (explosions en attente, lueurs) pendant sec secondes. */
function laisse(S, sec) { for (let i = 0; i < sec * 60; i++) { updateChaines(S, TICK); reap(S); } }
/** Tue e comme si la classe cls l'avait frappé (le dernier coup). */
function tuePar(S, e, cls, palier = 2) {
  S.par = cls; S.parT = palier; S.chId = 0; S.gen = 0;
  hurtFx(S, e, e.hp + 1);
  S.par = '';
  reap(S);
}

test('chaînes : ouvertes seulement à la tuile de cuivre (un héros de palier 2)', () => {
  const S = enChaine('mage', 1);
  S.heroes.push(makeHero(S, 'mage', 11, 20), makeHero(S, 'mage', 12, 20));
  countClasses(S);
  assert.equal(S.cnt.mage, 3, 'trois mages de palier 1');
  assert.equal(chaineOuverte(S, 'mage'), false);
  const e = spawn(S, 'orc', false, { x: 5, y: 5 }), v = spawn(S, 'slime', false, { x: 5, y: 5 });
  e.x = 5; e.y = 5; v.x = 5.6; v.y = 5; v.hp = 1;
  tuePar(S, e, 'mage');
  assert.ok(S.en.includes(v) && v.hp === 1, 'pas de cuivre, pas d’explosion');
  S.heroes[3].tier = 2; countClasses(S);
  assert.equal(chaineOuverte(S, 'mage'), true);
  assert.equal(limiteRebonds(S, 'mage'), CHAINES.rebonds);
  S.heroes[3].tier = 3; countClasses(S);
  assert.equal(limiteRebonds(S, 'mage'), CHAINES.rebondsP3);
});

test('chaînes : la mort d’un orc tué par un mage fait exploser ses voisins, qui explosent à leur tour', () => {
  const S = enChaine('mage');
  const e = spawn(S, 'orc', false, { x: 5, y: 5 });
  e.x = 5; e.y = 5;
  const v1 = spawn(S, 'slime'); v1.x = 5.8; v1.y = 5; v1.hp = 1;
  const r1 = CHAINES.mage.r0 + CHAINES.mage.rK * Math.sqrt(CHAINES.poidsMin);
  const v2 = spawn(S, 'slime'); v2.x = 5.8 + r1 * 0.9; v2.y = 5; v2.hp = 1; // trop loin de l’orc, assez près de v1 ?
  const loin = spawn(S, 'slime'); loin.x = 15; loin.y = 15;
  S.ev.n = 0;
  tuePar(S, e, 'mage');
  assert.ok(!S.en.includes(v1), 'le voisin meurt');
  assert.equal(events(S, EV.chaine).length, 1, 'son explosion attend un instant');
  laisse(S, 0.5);
  assert.ok(S.en.includes(loin), 'le lointain reste');
  assert.ok(events(S, EV.chaine).length >= 2, 'deux explosions : l’orc puis son voisin');
  assert.ok(!S.en.some((x) => x.hp <= 0), 'aucun mort ne reste dans l’arène');
});

test('chaînes : un fretin fait une étincelle, un orc une vraie déflagration', () => {
  const S = enChaine('mage');
  const f = spawn(S, WORLDS[S.world].fretin), o = spawn(S, 'orc');
  S.ev.n = 0;
  tuePar(S, f, 'mage'); tuePar(S, o, 'mage');
  const ch = events(S, EV.chaine);
  assert.equal(ch.length, 2);
  assert.ok(ch[1].n > ch[0].n * 1.8, `rayon orc ${ch[1].n} contre fretin ${ch[0].n}`);
});

test('chaînes : au plus CHAINES.rebonds rangs, et chaque monstre une fois par chaîne', () => {
  const S = enChaine('mage');
  // Une file de slimes à 1 PV, espacés juste sous le rayon d’un fretin : sans limite, tout sauterait.
  const e = spawn(S, 'slime'); e.x = 2; e.y = 5;
  const file = [];
  for (let i = 1; i <= 10; i++) { const v = spawn(S, 'slime'); v.x = 2 + i * 0.7; v.y = 5; v.hp = 0.5; v.max = 0.0001; file.push(v); }
  S.ev.n = 0;
  tuePar(S, e, 'mage');
  laisse(S, 2);
  const morts = file.filter((v) => !S.en.includes(v)).length;
  assert.ok(morts >= 1 && morts <= CHAINES.rebonds * 3, `morts ${morts}`);
  const rangs = events(S, EV.chaine).map((c) => c.f);
  assert.ok(Math.max(...rangs) <= CHAINES.rebonds, `rang max ${Math.max(...rangs)}`);
});

test('chaînes : la flèche qui tue repart vers un autre monstre', () => {
  const S = enChaine('archer');
  const e = spawn(S, 'slime'); e.x = 5; e.y = 5;
  const v = spawn(S, 'slime'); v.x = 7; v.y = 5;
  S.shots.length = 0; S.ev.n = 0;
  e.lastD = 6;
  tuePar(S, e, 'archer');
  assert.equal(S.shots.length, 1, 'une flèche repart');
  assert.equal(S.shots[0].tg, v);
  assert.equal(S.shots[0].gen, 1);
  for (let i = 0; i < 60 && S.shots.length; i++) updateShots(S, TICK);
  assert.ok(events(S, EV.trait).length >= 1, 'un trait la montre à l’arrivée');
  assert.ok(v.hp < v.max, 'elle a touché');
});

test('chaînes : l’onde du chevalier sonne ses voisins, qui ne bougent ni ne frappent', () => {
  const S = enChaine('knight');
  const e = spawn(S, 'orc'); e.x = 10.5; e.y = 18;
  const v = spawn(S, 'slime'); v.x = 10.5; v.y = 18.8;
  tuePar(S, e, 'knight');
  assert.ok(v.sonne > 0, 'sonné');
  const y0 = v.y;
  for (let i = 0; i < 10; i++) updateEnemies(S, TICK);
  assert.ok(Math.abs(v.y - y0) < 0.6, 'il ne fonce pas (il peut glisser du recul)');
  const hp = S.heroes.map((h) => h.hp);
  v.x = S.heroes[0].vx; v.y = S.heroes[0].vy - 0.3; v.cd = 0;
  updateEnemies(S, TICK);
  assert.deepEqual(S.heroes.map((h) => h.hp), hp, 'il ne frappe pas');
});

test('chaînes : la lueur du clerc file soigner le héros le plus blessé, à l’arrivée', () => {
  const S = enChaine('cleric');
  S.heroes[2].hp = 2; S.heroes[1].hp = S.heroes[1].max - 1;
  const e = spawn(S, 'orc'); e.x = 3; e.y = 3;
  tuePar(S, e, 'cleric');
  assert.equal(S.lueurs.length, 1);
  assert.equal(S.heroes[2].hp, 2, 'pas encore arrivée');
  for (let i = 0; i < 400 && S.lueurs.length; i++) updateChaines(S, TICK);
  assert.equal(S.lueurs.length, 0);
  assert.ok(S.heroes[2].hp > 2, 'le plus blessé est soigné');
});

test('chaînes : un monstre tué par un pouvoir ou la traîne ne déclenche rien', () => {
  const S = enChaine('mage');
  const e = spawn(S, 'orc'); e.x = 5; e.y = 5;
  const v = spawn(S, 'slime'); v.x = 5.5; v.y = 5; v.hp = 1;
  S.par = '';
  hurtFx(S, e, e.hp + 1);
  reap(S);
  assert.ok(S.en.includes(v));
  assert.equal(events(S, EV.chaine).length, 0);
});

test('chaînes : heroesAttack et les tirs retiennent la classe du dernier coup', () => {
  const S = enChaine('mage');
  const e = spawn(S, 'orc'); e.x = S.heroes[1].vx + 0.5; e.y = S.heroes[1].vy;
  S.heroes[1].cd = 0;
  heroesAttack(S, TICK);
  assert.equal(e.par, 'knight');
  assert.equal(S.par, '', 'remis à zéro après les attaques');
});

test('chaînes : seul un héros de palier 2 ou plus lance une chaîne, elle porte ensuite seule', () => {
  const S = enChaine('mage');
  const e = spawn(S, 'orc'); e.x = 5; e.y = 5;
  const v = spawn(S, 'slime'); v.x = 5.6; v.y = 5; v.hp = 1;
  S.ev.n = 0;
  tuePar(S, e, 'mage', 1);
  assert.ok(S.en.includes(v), 'un mage de palier 1 ne fait rien exploser');
  assert.equal(events(S, EV.chaine).length, 0);
});

test('chaînes : un monstre touché par un mage puis achevé par la brûlure ne lance rien', () => {
  const S = enChaine('mage');
  const e = spawn(S, 'orc'); e.x = 5; e.y = 5;
  const v = spawn(S, 'slime'); v.x = 5.6; v.y = 5; v.hp = 1;
  S.par = 'mage'; S.parT = 2; hurtFx(S, e, 1); S.par = '';
  e.fire = 1; e.fireWait = 0; e.fireDps = e.hp * 10;
  S.ev.n = 0;
  updateSupers(S, 0.5);
  reap(S);
  assert.ok(!S.en.includes(e), 'la brûlure l’a tué');
  assert.ok(S.en.includes(v), 'pas d’explosion');
  assert.equal(events(S, EV.chaine).length, 0);
});

test('chaînes : un monstre touché par un mage puis écrasé par l’encerclement ne lance rien', () => {
  // L'anneau : un Archimage en tête, le monstre enfermé au milieu, un voisin à 1 PV dehors tout près.
  const S = calme(ANNEAU, ANNEAU.map((_, i) => (i ? 'knight' : 'mage')));
  S.heroes[0].tier = 2; countClasses(S);
  const e = spawn(S, 'orc'); e.x = 6.5; e.y = 8.5;
  const v = spawn(S, 'slime'); v.x = 6.5; v.y = 10.4; v.hp = 1; // juste sous l'anneau, à portée d'explosion
  S.par = 'mage'; S.parT = 2; hurtFx(S, e, 1); S.par = '';
  assert.equal(encircle(S), 1);
  S.ev.n = 0;
  reap(S);
  assert.ok(!S.en.includes(e), 'écrasé');
  assert.ok(S.en.includes(v), 'pas d’explosion');
  assert.equal(events(S, EV.chaine).length, 0);
});

// ---------- Le voyage (1.8.0) : le chef pillard du village ----------
import { updateChefs } from '../cortege/src/core/chefs.js';
import { CHEFS } from '../cortege/src/core/balance.js';

test('village : son chef est le pillard', () => {
  const S = createGame({ seed: 4 });
  versVague(S, 5);
  assert.equal(S.world, 0);
  S.toSpawn = 1; S.spT = 0; S.en.length = 0;
  updateSpawns(S, 0.01);
  const chef = S.en.find((e) => e.boss);
  assert.ok(chef, 'le chef arrive');
  assert.equal(chef.type, 'pillard');
});

test('pillard : sa torche vole devant le meneur, la case brûle et blesse qui y passe', () => {
  const S = calme([[6, 10], [6, 11]]);
  S.dir = { x: 0, y: -1 };
  const e = spawn(S, 'pillard', true);
  e.x = 10.5; e.y = 3.5; e.feuT = 0;
  updateChefs(S, 0.01);
  assert.equal(S.torches.length, 1, 'la torche part');
  assert.deepEqual([S.torches[0].cx, S.torches[0].cy], [6, 10 - CHEFS.pillard.avance]);
  assert.equal(events(S, EV.torche).length, 1);
  updateChefs(S, CHEFS.pillard.vol);
  assert.equal(S.torches.length, 0);
  assert.equal(S.braises.length, 1, 'la case brûle');
  // Le meneur entre dans la case qui brûle : il perd des PV.
  const h = S.heroes[0], hp = h.hp;
  h.x = 6; h.y = 10 - CHEFS.pillard.avance;
  S.braises[0].tic = 0;
  updateChefs(S, 0.01);
  assert.ok(h.hp < hp, 'brûlé');
  // Le Rempart protège.
  const hp2 = h.hp; S.shield = 1; S.braises[0].tic = 0;
  updateChefs(S, 0.01);
  assert.equal(h.hp, hp2);
  // Elle s'éteint d'elle-même.
  S.shield = 0;
  updateChefs(S, CHEFS.pillard.dure);
  assert.equal(S.braises.length, 0);
});

test('pillard : jamais de torche dans un mur, rien quand il est sonné', () => {
  const S = calme([[2, 6]]);
  S.walls = WORLDS[0].walls; // une maison de (2,3) à (3,4) : la case visée (2,3) en est
  S.dir = { x: 0, y: -1 };
  const e = spawn(S, 'pillard', true);
  e.feuT = 0;
  updateChefs(S, 0.01);
  const t = S.torches[0];
  assert.equal(S.walls[t.cy * S.cols + t.cx], 0);
  S.torches.length = 0; e.feuT = 0; e.sonne = 1;
  updateChefs(S, 0.01);
  assert.equal(S.torches.length, 0);
});

test('pillard : la fin de vague éteint tout', () => {
  const S = calme([[6, 10]]);
  S.braises.push({ x: 1, y: 1, t: 3, tic: 0 });
  S.torches.push({ x0: 1, y0: 1, cx: 2, cy: 2, t: 0 });
  S.toSpawn = 0; S.en.length = 0;
  tick(S, TICK);
  assert.equal(S.phase, 'upgrade');
  assert.equal(S.braises.length + S.torches.length, 0);
});

test('monstres : une maison de 2×2 ne les arrête plus, ils la contournent (1.8.2)', () => {
  const S = calme([[3, 8]]);
  S.walls = WORLDS[0].walls; // une maison de (2,3) à (3,4), juste entre le monstre et le héros
  const e = spawn(S, 'rat', false);
  e.x = 3; e.y = 1.5; e.cd = 99;
  for (let i = 0; i < 600 && e.y < 5.5; i++) updateEnemies(S, 1 / 60);
  assert.ok(e.y >= 5.5, `il est passé derrière la maison (y = ${e.y.toFixed(2)})`);
});
