// Cortège : la foule et la place, vague par vague (retour de Julie, 2026-12-13 : « tellement de
// mobs et peu d'espace qu'on est obligé de foncer dans le tas, on perd sa vie en peu de temps
// même avec des persos de palier 3 »). Le robot « esquive fusion » (le meilleur joueur) joue
// les mêmes graines que cortege-puissance.mjs.
//   node tools/cortege-foule.mjs [--parties 60] [--robot "esquive fusion"]
// Par vague : monstres à l'écran (moyenne et pointe), part de l'arène LIBRE (cases à plus de
// 1,5 case de tout monstre), dégâts encaissés par seconde rapportés aux PV du cortège, PV des
// monstres d'une vague rapportés aux dégâts par seconde du cortège (secondes pour tout tuer),
// durée de la vague, héros perdus.
import { createGame, tick, chooseUpgrade } from '../cortege/src/core/game.js';
import { TICK, CLASSES, TIERS, WAVES } from '../cortege/src/core/balance.js';
import { EV } from '../cortege/src/core/events.js';
import { createBot } from './cortege-bot.mjs';
import { synergyMultiplier } from '../cortege/src/core/synergies.js';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const N = Number(arg('--parties', 60)), PLAF = 30;
const ROBOTS = { 'esquive fusion': { dodge: 6, fuse: true }, 'rond fusion': { fuse: true } };
const nomRobot = arg('--robot', 'esquive fusion'), opts = ROBOTS[nomRobot];
// Essais de réglage sans toucher au jeu : --WAVES.hpLate 0.03
for (let i = 2; i < process.argv.length; i++) { const m = /^--WAVES\.(\w+)$/.exec(process.argv[i]); if (m) WAVES[m[1]] = Number(process.argv[i + 1]); }

/** Dégâts par seconde du cortège (sans critiques ni pouvoirs) : ce qu'il PEUT retirer. */
function dps(S) {
  let d = 0;
  for (const h of S.heroes) {
    if (h.cls === 'cleric') continue;
    const c = CLASSES[h.cls];
    d += (c.dmg * synergyMultiplier(S.cnt[h.cls]) * S.mods.dmg * h.d * TIERS[h.tier].dmg) / (c.cd / (S.mods.rate * h.r));
  }
  return d;
}

function partie(seed) {
  const S = createGame({ seed });
  const bot = createBot(opts);
  const V = new Map();
  let prevHp = null;
  while (S.phase !== 'over' && S.wave <= PLAF && S.time < 3600) {
    if (S.phase === 'upgrade') { bot.fuseAll(S); chooseUpgrade(S, bot.choose(S)); S.ev.n = 0; }
    const w = S.wave;
    if (!V.has(w)) V.set(w, { t: 0, en: 0, pic: 0, libre: 0, n: 0, recu: 0, pvC: 0, pvM: 0, dps: 0, perdus: 0, gele: 0 });
    const v = V.get(w);
    bot.play(S);
    const avant = S.heroes.reduce((s, h) => s + h.hp, 0);
    tick(S, TICK);
    const apres = S.heroes.reduce((s, h) => s + Math.max(0, h.hp), 0);
    for (let i = 0; i < S.ev.n; i++) { const e = S.ev.list[i]; if (e.k === EV.heroDie || e.k === EV.crash) v.perdus++; if (e.k === EV.heroHit) v.recu += e.n; }
    S.ev.n = 0;
    if (S.phase !== 'play') continue;
    v.t += TICK;
    // Un échantillon toutes les 0,25 s.
    if (Math.round(v.t / TICK) % 15 === 0) {
      const E = S.en.filter((e) => e.hp > 0);
      v.n++; v.en += E.length; v.pic = Math.max(v.pic, E.length);
      let libres = 0;
      for (let y = 0; y < S.rows; y++) for (let x = 0; x < S.cols; x++) {
        if (S.walls && S.walls[y * S.cols + x] === 1) continue;
        if (!E.some((e) => Math.hypot(e.x - x - 0.5, e.y - y - 0.5) < 1.5 + (e.sz - 1) * 0.5)) libres++;
      }
      v.libre += libres / (S.cols * S.rows);
      v.pvC += S.heroes.reduce((s, h) => s + h.max, 0);
      v.pvM += E.reduce((s, e) => s + e.hp, 0);
      v.dps += dps(S);
    }
  }
  return V;
}

const tout = Array.from({ length: N }, (_, i) => partie(2000 + i));
const fins = tout.map((V) => Math.max(...V.keys())).sort((a, b) => a - b);
console.log(`vague atteinte : moyenne ${(fins.reduce((a, b) => a + b, 0) / N).toFixed(1)}, médiane ${fins[N >> 1]} (plafond ${PLAF})`);
console.log(`${nomRobot}, ${N} parties. Par vague (moyenne des parties qui l'atteignent) :`);
console.log('vague  joueurs  à l’écran (pointe)  arène libre  encaissé/s (% PV du cortège)  s pour tout tuer  durée  héros perdus');
for (let w = 1; w <= PLAF; w++) {
  const L = tout.map((V) => V.get(w)).filter((v) => v && v.n > 0);
  if (L.length < 5) break;
  const m = (f) => L.reduce((s, v) => s + f(v), 0) / L.length;
  const enc = m((v) => (v.recu / v.t) / (v.pvC / v.n) * 100);
  console.log(`${String(w).padStart(5)}  ${String(L.length).padStart(7)}  ${m((v) => v.en / v.n).toFixed(1).padStart(9)} (${m((v) => v.pic).toFixed(0).padStart(3)})  ${(m((v) => v.libre / v.n) * 100).toFixed(0).padStart(9)} %  ${enc.toFixed(1).padStart(14)} %  ${m((v) => (v.pvM / v.n) / (v.dps / v.n)).toFixed(1).padStart(16)}  ${m((v) => v.t).toFixed(0).padStart(4)} s  ${m((v) => v.perdus).toFixed(1).padStart(6)}`);
}
