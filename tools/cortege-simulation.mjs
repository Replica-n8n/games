// Cortège : simulation d'équilibrage, sans navigateur. Le robot (cortege-bot.mjs)
// joue N parties à graines fixes ; on lit la vague atteinte.
//   node tools/cortege-simulation.mjs [--parties 200] [--lent] [--controle]
// --controle échoue si la courbe sort des bornes de CIBLE (voir plus bas).
// Rien ne se règle au jugé : après un changement de balance.js, relancer ceci.
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { createGame, tick, chooseUpgrade } from '../cortege/src/core/game.js';
import { TICK, WAVES } from '../cortege/src/core/balance.js';

/** Essais de réglage sans toucher au jeu : --WAVES.hpLate 0.04 (repris dans chaque Worker). */
export const reglages = (argv) => { const r = {}; for (let i = 2; i < argv.length; i++) { const m = /^--WAVES\.(\w+)$/.exec(argv[i]); if (m) r[m[1]] = Number(argv[i + 1]); } return r; };
const appliquer = (r) => Object.assign(WAVES, r);
import { createBot } from './cortege-bot.mjs';

/** Une partie s'arrête au plus tard à cette vague (au-delà, le robot « ne meurt plus »). */
export const PLAFOND = 40;

/**
 * Bornes de la courbe voulue, pour le robot moyen (--controle) :
 * vagues 1 à 10 douces (peu de morts avant la 5), puis une vraie fin de partie.
 */
export const CIBLE = { mortsAvant5: 0.1, moyenneMin: 12, moyenneMax: 24, auPlafondMax: 0.05, supersMin: 0.8, supersMax: 1.3 };

export function jouer(seed, { lent = false, sansSupers = false } = {}) {
  const S = createGame({ seed, slow: lent });
  const bot = createBot();
  // Garde-fou : une partie bloquée (une vague qui ne finit pas) compte comme « au plafond ».
  while (S.phase !== 'over' && S.wave <= PLAFOND && S.time < 3600) {
    // Le robot moyen fusionne : le jeu le propose à chaque vague.
    if (S.phase === 'upgrade') { bot.fuseAll(S); chooseUpgrade(S, bot.choose(S)); }
    bot.play(S);
    if (!sansSupers) bot.super(S);
    tick(S, TICK);
    S.ev.n = 0;
  }
  return { seed, wave: S.phase === 'over' ? S.wave : PLAFOND + 1, score: S.score, time: Math.round(S.time), heroes: S.recruited, supers: S.supers, gems: S.gemsTaken };
}

if (!isMainThread) {
  const { seeds, opts, reg } = workerData;
  appliquer(reg || {});
  parentPort.postMessage(seeds.map((s) => jouer(s, opts)));
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
  const N = arg('--parties', 200);
  const opts = { lent: process.argv.includes('--lent'), sansSupers: process.argv.includes('--sans-supers') };
  const t0 = Date.now();
  const seeds = Array.from({ length: N }, (_, i) => 1000 + i);
  const nW = Math.max(1, Math.min(os.cpus().length - 1, 8));
  const parts = Array.from({ length: nW }, (_, w) => seeds.filter((_, i) => i % nW === w));
  const res = (await Promise.all(parts.map((p) => new Promise((ok, ko) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { seeds: p, opts, reg: reglages(process.argv) } });
    w.on('message', ok); w.on('error', ko);
  })))).flat();

  const waves = res.map((r) => r.wave).sort((a, b) => a - b);
  const moy = waves.reduce((a, b) => a + b, 0) / N;
  const med = waves[N >> 1];
  const mortsAvant5 = waves.filter((w) => w < 5).length / N;
  const auPlafond = waves.filter((w) => w > PLAFOND).length / N;
  const duree = res.reduce((a, r) => a + r.time, 0) / N;
  console.log(`${N} parties${opts.lent ? ', vitesse réduite' : ''} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  console.log(`vague moyenne ${moy.toFixed(1)}, médiane ${med}, mortes avant la vague 5 : ${(mortsAvant5 * 100).toFixed(0)} %, au plafond (${PLAFOND}) : ${(auPlafond * 100).toFixed(0)} %, durée moyenne ${(duree / 60).toFixed(1)} min`);
  const vagues = res.reduce((a, r) => a + Math.min(r.wave, PLAFOND), 0), parVague = res.reduce((a, r) => a + r.supers, 0) / vagues;
  console.log(`super pouvoirs : ${parVague.toFixed(2)} par vague (gemmes ramassées : ${(res.reduce((a, r) => a + r.gems, 0) / vagues).toFixed(1)} par vague)`);
  const hist = {};
  for (const w of waves) { const b = w > PLAFOND ? `${PLAFOND}+` : String(Math.floor((w - 1) / 5) * 5 + 1).padStart(2) + '-' + String(Math.floor((w - 1) / 5) * 5 + 5).padStart(2); hist[b] = (hist[b] || 0) + 1; }
  for (const [b, n] of Object.entries(hist)) console.log(`  vagues ${b} : ${'#'.repeat(Math.round((n / N) * 60))} ${n}`);
  if (process.argv.includes('--controle')) {
    const ko = [];
    if (mortsAvant5 > CIBLE.mortsAvant5) ko.push(`trop de morts avant la vague 5 (${(mortsAvant5 * 100).toFixed(0)} %)`);
    if (moy < CIBLE.moyenneMin || moy > CIBLE.moyenneMax) ko.push(`vague moyenne ${moy.toFixed(1)} hors de [${CIBLE.moyenneMin}, ${CIBLE.moyenneMax}]`);
    if (!opts.sansSupers && (parVague < CIBLE.supersMin || parVague > CIBLE.supersMax)) ko.push(`${parVague.toFixed(2)} super pouvoir par vague, hors de [${CIBLE.supersMin}, ${CIBLE.supersMax}]`);
    if (auPlafond > CIBLE.auPlafondMax) ko.push(`${(auPlafond * 100).toFixed(0)} % des parties ne finissent pas`);
    if (ko.length) { console.log('✗ ' + ko.join('\n✗ ')); process.exit(1); }
    console.log('✓ courbe dans les bornes');
  }
}
