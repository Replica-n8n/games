// Cortège : est-ce qu'on se sent plus fort, et est-ce qu'esquiver compte ?
// Deux robots jouent les mêmes graines : « rond » tourne sans regarder les monstres
// (ce que Julie a fait jusqu'à la vague 6), « esquive » fuit les cases proches d'eux.
//   node tools/cortege-puissance.mjs [--parties 60] [--controle] [--robots rond,encercle]
// --controle : node tools/cortege-puissance.mjs --robots "rond,rond fusion,esquive fusion" --controle
// Par tranche de vagues : héros perdus par vague, monstres tués par seconde, taille
// du cortège. --controle échoue si tourner en rond reste sans risque.
import { createGame, tick, chooseUpgrade } from '../cortege/src/core/game.js';
import { TICK, TIERS } from '../cortege/src/core/balance.js';
import { EV } from '../cortege/src/core/events.js';
import { createBot } from './cortege-bot.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const N = arg('--parties', 60), PLAF = 30;

function partie(seed, opts) {
  const S = createGame({ seed });
  const bot = createBot(opts);
  const parVague = [];
  let cur = null, palier = 1;
  while (S.phase !== 'over' && S.wave <= PLAF && S.time < 3600) {
    if (S.phase === 'upgrade') { if (opts.fuse) bot.fuseAll(S); if (opts.range) bot.arrange(S); chooseUpgrade(S, bot.choose(S)); S.ev.n = 0; }
    for (const h of S.heroes) if (h.tier > palier) palier = h.tier;
    if (!cur || cur.w !== S.wave) { cur = { w: S.wave, perdus: 0, poids: 0, tues: 0, t: 0, taille: S.heroes.length, cercles: 0, ecrases: 0 }; parVague.push(cur); }
    bot.play(S);
    tick(S, TICK);
    cur.t += TICK;
    for (let i = 0; i < S.ev.n; i++) {
      const e = S.ev.list[i];
      if (e.k === EV.heroDie || e.k === EV.crash) { cur.perdus++; cur.poids += TIERS[e.n || 1].weight; }
      else if (e.k === EV.kill) cur.tues++;
      else if (e.k === EV.encircle) { cur.cercles++; cur.ecrases += e.n; }
    }
    S.ev.n = 0;
  }
  return { wave: S.phase === 'over' ? S.wave : PLAF + 1, parVague, palier };
}

const TR = [[1, 3], [4, 6], [7, 10], [11, 15], [16, 20]];
const res = {};
const ROBOTS = [['rond', {}], ['esquive', { dodge: 6 }], ['encercle', { ring: 1 }], ['rond rangé', { range: true }], ['encercle rangé', { ring: 1, range: true }], ['encercle esquive', { ring: 1, dodge: 3 }], ['encercle esquive rangé', { ring: 1, dodge: 3, range: true }], ['rond fusion', { fuse: true }], ['esquive fusion', { dodge: 6, fuse: true }],  ...['knight', 'archer', 'mage', 'cleric'].map((k) => ['fusion ' + k, { dodge: 6, fuse: true, focus: k }])];
const choix = process.argv.includes('--robots') ? process.argv[process.argv.indexOf('--robots') + 1].split(',') : null;
for (const [nom, opts] of ROBOTS) {
  if (choix && !choix.includes(nom)) continue;
  const parties = Array.from({ length: N }, (_, i) => partie(2000 + i, opts));
  const w = parties.map((p) => p.wave).sort((a, b) => a - b);
  const moy = w.reduce((a, b) => a + b, 0) / N;
  res[nom] = { moy, med: w[N >> 1], avant7: w.filter((x) => x < 7).length / N };
  const pal = (t) => (parties.filter((p) => p.palier >= t).length / N * 100).toFixed(0) + ' %';
  console.log(`\n${nom} : vague moyenne ${moy.toFixed(1)}, médiane ${w[N >> 1]}, morts avant la vague 7 : ${(res[nom].avant7 * 100).toFixed(0)} %, palier 2 atteint ${pal(2)}, palier 3 ${pal(3)}`);
  for (const [a, b] of TR) {
    const v = parties.flatMap((p) => p.parVague.filter((x) => x.w >= a && x.w <= b));
    if (!v.length) continue;
    const perdus = v.reduce((s, x) => s + x.perdus, 0) / v.length;
    const kps = v.reduce((s, x) => s + x.tues, 0) / v.reduce((s, x) => s + x.t, 0);
    const taille = v.reduce((s, x) => s + x.taille, 0) / v.length;
    const poids = v.reduce((s, x) => s + x.poids, 0) / v.length;
    res[nom]['p' + a] = perdus;
    res[nom]['w' + a] = poids;
    const ecr = v.reduce((s, x) => s + x.ecrases, 0) / Math.max(1, v.reduce((s, x) => s + x.tues, 0));
    console.log(`  vagues ${String(a).padStart(2)}-${String(b).padEnd(2)} : ${perdus.toFixed(2)} héros perdus par vague (${poids.toFixed(2)} en héros de palier 1), ${kps.toFixed(2)} monstres tués/s, cortège de ${taille.toFixed(1)}, ${(ecr * 100).toFixed(0)} % écrasés par encerclement`);
  }
}
if (process.argv.includes('--controle')) {
  const ko = [];
  // La fusion est automatique : « rond » et « esquive » fusionnent quand un trio se forme
  // seul ; les robots « … fusion » rangent en plus leur file pour en former.
  const R = res['rond fusion'], E = res['esquive fusion'];
  if (!R || !E) { console.log('\n--controle demande les robots « rond fusion » et « esquive fusion »'); process.exit(1); }
  // Le reproche d'origine vise le joueur qui tourne en rond SANS rien faire d'autre (pas même
  // ranger sa file) : c'est « rond » qui doit perdre des héros.
  if (!res.rond) { console.log('\n--controle demande aussi le robot « rond »'); process.exit(1); }
  if (res.rond.p4 < 0.5) ko.push(`tourner en rond ne coûte presque rien aux vagues 4-6 (${res.rond.p4.toFixed(2)} héros par vague)`);
  if (E.moy < R.moy + 3) ko.push(`esquiver ne rapporte pas assez (${E.moy.toFixed(1)} contre ${R.moy.toFixed(1)})`);
  if (ko.length) { console.log('\n✗ ' + ko.join('\n✗ ')); process.exit(1); }
  console.log('\n✓ esquiver compte');
}
