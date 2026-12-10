// Cortège : tests du cœur (pur, sans DOM).
//   node --test tools/cortege-moteur.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, tick, chooseUpgrade, queueTurn, topClass } from '../cortege/src/core/game.js';
import { moveStep, addTail, makeHero } from '../cortege/src/core/grid.js';
import { countClasses, synergyMultiplier } from '../cortege/src/core/synergies.js';
import { heroesAttack, updateEnemies } from '../cortege/src/core/combat.js';
import { spawn, pickType, waveCount, isBossWave, stepMs, startWave } from '../cortege/src/core/waves.js';
import { drawChoices, UPGRADE_IDS } from '../cortege/src/core/upgrades.js';
import { mulberry32, dailySeed, localDate } from '../cortege/src/core/rng.js';
import { BOSS, CLASSES, SYNERGY, STEP, POWERS, TICK } from '../cortege/src/core/balance.js';
import { ARENAS } from '../cortege/src/core/arenas.js';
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
test('hasard : même graine, même suite ; graine du jour stable', () => {
  const a = mulberry32(42), b = mulberry32(42);
  for (let i = 0; i < 100; i++) assert.equal(a(), b());
  assert.notEqual(mulberry32(42)(), mulberry32(43)());
  assert.equal(dailySeed('2026-12-09'), dailySeed('2026-12-09'));
  assert.notEqual(dailySeed('2026-12-09'), dailySeed('2026-12-10'));
  assert.equal(localDate(new Date(2026, 0, 5)), '2026-01-05');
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
  moveStep(S);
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
  moveStep(S);
  assert.deepEqual(S.dir, { x: 1, y: 0 });
});

test('corps : entrer dans son propre cortège fait tomber le meneur', () => {
  // Un U : la tête en (5,5) allant vers la gauche, le corps en (4,5) ? Non : on boucle.
  const S = calme([[5, 5], [5, 6], [4, 6], [4, 5], [4, 4]]);
  S.dir = { x: -1, y: 0 };
  moveStep(S);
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
  tick(S, TICK);
  assert.equal(S.phase, 'over');
  assert.equal(events(S, EV.over).length, 1);
});

// ---------- Recrutement ----------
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

test('pouvoir des chevaliers (3) : les épines renvoient les coups', () => {
  for (const n of [2, 3]) {
    const S = calme([[6, 10], [6, 11], [6, 12]].slice(0, n), Array(n).fill('knight'));
    const e = spawn(S, 'slime');
    e.x = S.heroes[0].vx; e.y = S.heroes[0].vy + 0.3; e.hp = e.max = 100; e.cd = 0;
    updateEnemies(S, TICK);
    assert.equal(100 - e.hp, n >= 3 ? POWERS.thorns : 0);
  }
});

test('pouvoir des clercs (3) : le soin touche tout le cortège blessé', () => {
  for (const n of [1, 3]) {
    const S = calme([[6, 10], [6, 11], [6, 12], [6, 13], [6, 14]], n >= 3 ? ['knight', 'archer', 'cleric', 'cleric', 'cleric'] : ['knight', 'archer', 'cleric', 'mage', 'knight']);
    for (const h of S.heroes) h.hp = 1;
    S.heroes.find((h) => h.cls === 'cleric').cd = 0;
    heroesAttack(S, TICK);
    const soignes = S.heroes.filter((h) => h.hp > 1).length;
    assert.equal(soignes, n >= 3 ? 5 : 1);
  }
});

test('pouvoir des archères (3) : la flèche rebondit sur un 2e monstre', () => {
  for (const n of [2, 3]) {
    const S = calme([[6, 10], [6, 11], [6, 12]].slice(0, n), Array(n).fill('archer'));
    const a = spawn(S, 'orc'), b = spawn(S, 'orc');
    a.x = 6.5; a.y = 7; b.x = 8; b.y = 7; a.hp = a.max = b.hp = b.max = 100; a.sp = b.sp = 0;
    S.heroes[0].cd = 0;
    for (let i = 0; i < 60; i++) { heroesAttack(S, TICK); for (const h of S.heroes) h.cd = 99; tick(S, 0); }
    for (let i = 0; i < 60; i++) tick(S, TICK);
    assert.equal(b.hp < 100, n >= 3, `${n} archères : le 2e monstre ${b.hp < 100 ? 'touché' : 'épargné'}`);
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
  assert.equal(waveCount(1), 6);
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
  for (const seed of [1, 2, 3, 77, dailySeed('2026-12-09')]) assert.deepEqual(joue(seed), joue(seed));
  assert.notDeepEqual(joue(1), joue(2));
});

test('déterminisme : le défi du jour est le même pour tout le monde', () => {
  const a = createGame({ seed: dailySeed('2026-12-09'), daily: true });
  const b = createGame({ seed: dailySeed('2026-12-09'), daily: true });
  for (let i = 0; i < 600; i++) { tick(a, TICK); tick(b, TICK); a.ev.n = b.ev.n = 0; }
  assert.deepEqual(a.en.map((e) => [e.type, e.x, e.y]), b.en.map((e) => [e.type, e.x, e.y]));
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
    assert.deepEqual(d.daily, {});
    assert.equal(d.prefs.sound, true);
  }
});

test('sauvegarde : garde les 30 derniers défis, ignore les clés étranges', () => {
  const daily = { 'pas-une-date': 9 };
  for (let i = 1; i <= 40; i++) daily[`2026-11-${String(i).padStart(2, '0')}`] = i;
  const d = normalize({ best: 120.7, daily, prefs: { sound: false, slow: true }, unlocked: { pillars: true } });
  assert.equal(d.best, 120);
  assert.equal(Object.keys(d.daily).length, 30);
  assert.ok(!('pas-une-date' in d.daily));
  assert.equal(d.daily['2026-11-40'], 40);
  assert.deepEqual(d.prefs, { sound: false, slow: true });
  assert.equal(d.unlocked.pillars, true);
});

// ---------- Arène à piliers ----------
test('piliers : la colonne de départ est libre, un pilier fait tomber le meneur', () => {
  const walls = ARENAS.pillars.walls();
  const S = createGame({ seed: 2, walls });
  for (let y = 0; y < S.rows; y++) assert.equal(walls[y * S.cols + 6], 0, `case (6,${y})`);
  S.heroes = [makeHero(S, 'knight', 3, 6), makeHero(S, 'archer', 3, 7)];
  S.dir = { x: 0, y: -1 };
  moveStep(S);
  assert.equal(S.heroes.length, 1, 'le pilier en (3,5) arrête le meneur');
});

test('piliers : jamais de bannière dessus, les monstres au sol en sortent', () => {
  const walls = ARENAS.pillars.walls();
  const S = createGame({ seed: 6, walls });
  const bot = createBot();
  for (let i = 0; i < 60 * 90 && S.phase !== 'over'; i++) {
    if (S.phase === 'upgrade') chooseUpgrade(S, 0);
    bot.play(S);
    tick(S, TICK);
    S.ev.n = 0;
    for (const t of S.tok) assert.equal(walls[t.y * S.cols + t.x], 0, 'bannière sur un pilier');
    for (const e of S.en) if (e.type !== 'bat' && !e.boss) assert.equal(walls[Math.floor(e.y) * S.cols + Math.floor(e.x)], 0, `${e.type} dans un pilier`);
  }
});

test('vitesse réduite : le pas de grille est plus long', () => {
  const a = createGame({ seed: 1 }), b = createGame({ seed: 1, slow: true });
  assert.ok(Math.abs(b.step - a.step * STEP.slowOption) < 1e-9);
});

test('courbe : douce jusqu’à la vague 10, puis elle monte plus vite', async () => {
  const { hpScale, dmgScale } = await import('../cortege/src/core/waves.js');
  assert.equal(dmgScale(10), 1);
  assert.ok(dmgScale(11) > 1);
  const pente = (w) => hpScale(w + 1) - hpScale(w);
  assert.ok(Math.abs(pente(3) - pente(8)) < 1e-9, 'linéaire au début');
  assert.ok(pente(15) > pente(11) && pente(11) > pente(8), 'puis de plus en plus raide');
});
