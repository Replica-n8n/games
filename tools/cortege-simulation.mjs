// Cortège : simulation d'équilibrage, sans navigateur. Le robot (cortege-bot.mjs)
// joue N parties à graines fixes ; on lit la vague atteinte.
//   node tools/cortege-simulation.mjs [--parties 200] [--piliers] [--lent] [--controle]
// --controle échoue si la courbe sort des bornes de CIBLE (voir plus bas).
// Rien ne se règle au jugé : après un changement de balance.js, relancer ceci.
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { createGame, tick, chooseUpgrade } from '../cortege/src/core/game.js';
import { TICK } from '../cortege/src/core/balance.js';
import { ARENAS } from '../cortege/src/core/arenas.js';
import { createBot } from './cortege-bot.mjs';

/** Une partie s'arrête au plus tard à cette vague (au-delà, le robot « ne meurt plus »). */
export const PLAFOND = 40;

/**
 * Bornes de la courbe voulue, pour le robot moyen (--controle) :
 * vagues 1 à 10 douces (peu de morts avant la 5), puis une vraie fin de partie.
 */
export const CIBLE = { mortsAvant5: 0.1, moyenneMin: 12, moyenneMax: 24, auPlafondMax: 0.05 };

export function jouer(seed, { piliers = false, lent = false } = {}) {
  const S = createGame({ seed, walls: piliers ? ARENAS.pillars.walls() : null, slow: lent });
  const bot = createBot();
  // Garde-fou : une partie bloquée (une vague qui ne finit pas) compte comme « au plafond ».
  while (S.phase !== 'over' && S.wave <= PLAFOND && S.time < 3600) {
    if (S.phase === 'upgrade') chooseUpgrade(S, bot.choose(S));
    bot.play(S);
    tick(S, TICK);
    S.ev.n = 0;
  }
  return { seed, wave: S.phase === 'over' ? S.wave : PLAFOND + 1, score: S.score, time: Math.round(S.time), heroes: S.recruited };
}

if (!isMainThread) {
  const { seeds, opts } = workerData;
  parentPort.postMessage(seeds.map((s) => jouer(s, opts)));
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
  const N = arg('--parties', 200);
  const opts = { piliers: process.argv.includes('--piliers'), lent: process.argv.includes('--lent') };
  const t0 = Date.now();
  const seeds = Array.from({ length: N }, (_, i) => 1000 + i);
  const nW = Math.max(1, Math.min(os.cpus().length - 1, 8));
  const parts = Array.from({ length: nW }, (_, w) => seeds.filter((_, i) => i % nW === w));
  const res = (await Promise.all(parts.map((p) => new Promise((ok, ko) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { seeds: p, opts } });
    w.on('message', ok); w.on('error', ko);
  })))).flat();

  const waves = res.map((r) => r.wave).sort((a, b) => a - b);
  const moy = waves.reduce((a, b) => a + b, 0) / N;
  const med = waves[N >> 1];
  const mortsAvant5 = waves.filter((w) => w < 5).length / N;
  const auPlafond = waves.filter((w) => w > PLAFOND).length / N;
  const duree = res.reduce((a, r) => a + r.time, 0) / N;
  console.log(`${N} parties${opts.piliers ? ', arène à piliers' : ''}${opts.lent ? ', vitesse réduite' : ''} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  console.log(`vague moyenne ${moy.toFixed(1)}, médiane ${med}, mortes avant la vague 5 : ${(mortsAvant5 * 100).toFixed(0)} %, au plafond (${PLAFOND}) : ${(auPlafond * 100).toFixed(0)} %, durée moyenne ${(duree / 60).toFixed(1)} min`);
  const hist = {};
  for (const w of waves) { const b = w > PLAFOND ? `${PLAFOND}+` : String(Math.floor((w - 1) / 5) * 5 + 1).padStart(2) + '-' + String(Math.floor((w - 1) / 5) * 5 + 5).padStart(2); hist[b] = (hist[b] || 0) + 1; }
  for (const [b, n] of Object.entries(hist)) console.log(`  vagues ${b} : ${'#'.repeat(Math.round((n / N) * 60))} ${n}`);
  if (process.argv.includes('--controle')) {
    const ko = [];
    if (mortsAvant5 > CIBLE.mortsAvant5) ko.push(`trop de morts avant la vague 5 (${(mortsAvant5 * 100).toFixed(0)} %)`);
    if (moy < CIBLE.moyenneMin || moy > CIBLE.moyenneMax) ko.push(`vague moyenne ${moy.toFixed(1)} hors de [${CIBLE.moyenneMin}, ${CIBLE.moyenneMax}]`);
    if (auPlafond > CIBLE.auPlafondMax) ko.push(`${(auPlafond * 100).toFixed(0)} % des parties ne finissent pas`);
    if (ko.length) { console.log('✗ ' + ko.join('\n✗ ')); process.exit(1); }
    console.log('✓ courbe dans les bornes');
  }
}
