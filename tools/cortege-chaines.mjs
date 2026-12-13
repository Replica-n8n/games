// Cortège : les réactions en chaîne (1.7.0) rapportent-elles, et à qui ?
// Le robot moyen (il fusionne, lance ses pouvoirs, n'esquive pas : le robot qui esquive
// atteint trop souvent le plafond pour mesurer un écart) joue les mêmes graines avec et
// sans chaînes (CHAINES.actif).
//   node tools/cortege-chaines.mjs [--parties 60] [--controle] [--WAVES.x v] [--CHAINES.x v]
// --controle échoue si les chaînes rapportent moins de GAIN vagues en moyenne : se
// ranger pour atteindre la tuile de cuivre doit se sentir.
import { createGame, tick, chooseUpgrade } from '../cortege/src/core/game.js';
import { TICK, WAVES, CHAINES, CLASS_KEYS } from '../cortege/src/core/balance.js';
import { EV } from '../cortege/src/core/events.js';
import { createBot } from './cortege-bot.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const N = arg('--parties', 60), PLAF = 40, GAIN = 2;
process.argv.forEach((a, i) => {
  const m = /^--(WAVES|CHAINES)\.([\w.]+)$/.exec(a);
  if (!m) return;
  const k = m[2].split('.');
  let o = m[1] === 'WAVES' ? WAVES : CHAINES;
  while (k.length > 1) o = o[k.shift()];
  o[k[0]] = Number(process.argv[i + 1]);
});

function partie(seed, actif, opts) {
  CHAINES.actif = actif;
  const S = createGame({ seed });
  const bot = createBot(opts);
  const par = Object.fromEntries(CLASS_KEYS.map((k) => [k, 0]));
  let kills = 0, ouverte = 99;
  while (S.phase !== 'over' && S.wave <= PLAF && S.time < 5400) {
    if (S.phase === 'upgrade') { bot.fuseAll(S); chooseUpgrade(S, bot.choose(S)); S.ev.n = 0; }
    if (ouverte === 99 && CLASS_KEYS.some((k) => S.top[k] >= 2)) ouverte = S.wave;
    bot.play(S); bot.super(S);
    tick(S, TICK);
    for (let i = 0; i < S.ev.n; i++) {
      const e = S.ev.list[i];
      if (e.k === EV.chaine) par[e.cls]++;
      else if (e.k === EV.kill) kills++;
    }
    S.ev.n = 0;
  }
  return { wave: S.phase === 'over' ? S.wave : PLAF + 1, par, kills, ouverte };
}

const stats = (L) => { const w = L.map((p) => p.wave).sort((a, b) => a - b); return { moy: w.reduce((a, b) => a + b, 0) / w.length, med: w[w.length >> 1], plaf: w.filter((x) => x > PLAF).length / w.length }; };
const res = {};
for (const [nom, actif] of [['sans chaînes', false], ['avec chaînes', true]]) {
  const L = Array.from({ length: N }, (_, i) => partie(5000 + i, actif, { fuse: true }));
  const s = stats(L); res[nom] = s;
  const tot = L.reduce((a, p) => a + p.kills, 0);
  const ch = CLASS_KEYS.map((k) => `${k} ${(L.reduce((a, p) => a + p.par[k], 0) / N).toFixed(0)}`).join(', ');
  const ouv = L.map((p) => p.ouverte).sort((a, b) => a - b)[N >> 1];
  console.log(`${nom.padEnd(13)} : vague moyenne ${s.moy.toFixed(1)}, médiane ${s.med}, ${(s.plaf * 100).toFixed(0)} % au plafond ${PLAF} ; tués ${(tot / N).toFixed(0)} par partie ; chaînes par partie : ${ch} ; cuivre atteint (médiane) vague ${ouv}`);
}
CHAINES.actif = true;
const g = res['avec chaînes'].moy - res['sans chaînes'].moy;
console.log(`gain des chaînes : ${g >= 0 ? '+' : ''}${g.toFixed(1)} vagues`);
if (process.argv.includes('--controle')) {
  if (g < GAIN) { console.log(`✗ les chaînes rapportent moins de ${GAIN} vagues`); process.exit(1); }
  console.log('✓ les chaînes se sentent');
}
