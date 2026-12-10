// Cortège : est-ce qu'on se sent plus fort, et est-ce qu'esquiver compte ?
// Deux robots jouent les mêmes graines : « rond » tourne sans regarder les monstres
// (ce que Julie a fait jusqu'à la vague 6), « esquive » fuit les cases proches d'eux.
//   node tools/cortege-puissance.mjs [--parties 60] [--controle] [--robots rond,encercle]
// Par tranche de vagues : héros perdus par vague, monstres tués par seconde, taille
// du cortège. --controle échoue si tourner en rond reste sans risque.
import { createGame, tick, chooseUpgrade } from '../cortege/src/core/game.js';
import { TICK } from '../cortege/src/core/balance.js';
import { EV } from '../cortege/src/core/events.js';
import { createBot } from './cortege-bot.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const N = arg('--parties', 60), PLAF = 30;

function partie(seed, opts) {
  const S = createGame({ seed });
  const bot = createBot(opts);
  const parVague = [];
  let cur = null;
  while (S.phase !== 'over' && S.wave <= PLAF && S.time < 3600) {
    if (S.phase === 'upgrade') { if (opts.range) bot.arrange(S); chooseUpgrade(S, bot.choose(S)); }
    if (!cur || cur.w !== S.wave) { cur = { w: S.wave, perdus: 0, tues: 0, t: 0, taille: S.heroes.length, cercles: 0, ecrases: 0 }; parVague.push(cur); }
    bot.play(S);
    tick(S, TICK);
    cur.t += TICK;
    for (let i = 0; i < S.ev.n; i++) {
      const e = S.ev.list[i];
      if (e.k === EV.heroDie || e.k === EV.crash) cur.perdus++;
      else if (e.k === EV.kill) cur.tues++;
      else if (e.k === EV.encircle) { cur.cercles++; cur.ecrases += e.n; }
    }
    S.ev.n = 0;
  }
  return { wave: S.phase === 'over' ? S.wave : PLAF + 1, parVague };
}

const TR = [[1, 3], [4, 6], [7, 10], [11, 15], [16, 20]];
const res = {};
const ROBOTS = [['rond', {}], ['esquive', { dodge: 6 }], ['encercle', { ring: 1 }], ['rond rangé', { range: true }], ['encercle rangé', { ring: 1, range: true }], ['encercle esquive', { ring: 1, dodge: 3 }], ['encercle esquive rangé', { ring: 1, dodge: 3, range: true }]];
const choix = process.argv.includes('--robots') ? process.argv[process.argv.indexOf('--robots') + 1].split(',') : null;
for (const [nom, opts] of ROBOTS) {
  if (choix && !choix.includes(nom)) continue;
  const parties = Array.from({ length: N }, (_, i) => partie(2000 + i, opts));
  const w = parties.map((p) => p.wave).sort((a, b) => a - b);
  const moy = w.reduce((a, b) => a + b, 0) / N;
  res[nom] = { moy, med: w[N >> 1], avant7: w.filter((x) => x < 7).length / N };
  console.log(`\n${nom} : vague moyenne ${moy.toFixed(1)}, médiane ${w[N >> 1]}, morts avant la vague 7 : ${(res[nom].avant7 * 100).toFixed(0)} %`);
  for (const [a, b] of TR) {
    const v = parties.flatMap((p) => p.parVague.filter((x) => x.w >= a && x.w <= b));
    if (!v.length) continue;
    const perdus = v.reduce((s, x) => s + x.perdus, 0) / v.length;
    const kps = v.reduce((s, x) => s + x.tues, 0) / v.reduce((s, x) => s + x.t, 0);
    const taille = v.reduce((s, x) => s + x.taille, 0) / v.length;
    res[nom]['p' + a] = perdus;
    const ecr = v.reduce((s, x) => s + x.ecrases, 0) / Math.max(1, v.reduce((s, x) => s + x.tues, 0));
    console.log(`  vagues ${String(a).padStart(2)}-${String(b).padEnd(2)} : ${perdus.toFixed(2)} héros perdus par vague, ${kps.toFixed(2)} monstres tués/s, cortège de ${taille.toFixed(1)}, ${(ecr * 100).toFixed(0)} % écrasés par encerclement`);
  }
}
if (process.argv.includes('--controle')) {
  const ko = [];
  if (res.rond.p4 < 0.5) ko.push(`tourner en rond ne coûte presque rien aux vagues 4-6 (${res.rond.p4.toFixed(2)} héros par vague)`);
  if (res.esquive.moy < res.rond.moy + 3) ko.push(`esquiver ne rapporte pas assez (${res.esquive.moy.toFixed(1)} contre ${res.rond.moy.toFixed(1)})`);
  if (ko.length) { console.log('\n✗ ' + ko.join('\n✗ ')); process.exit(1); }
  console.log('\n✓ esquiver compte');
}
