// Cortège : l'ordre de la file compte-t-il ? Et mélanger les classes, les paliers ?
// Une file FIGÉE (aucune recrue, aucun échange, aucune bannière) part de la vague 1 ;
// le robot « esquive » joue jusqu'à la défaite, sur les mêmes graines pour chaque file
// (comparaison appariée : seule la file change). Améliorations : PV, dégâts, cadence.
//   node tools/cortege-ordres.mjs [--parties 200] [--bloc 1..9] [--tous]
// Notation d'une file, de la tête à la queue : K chevalier, A archère, M mage, C clerc,
// suivi du palier (« K2 A A M M C C »). Sans espace : une lettre par héros, palier 1.
// --tous : les 2 520 ordres de KKAAMMCC, rangés par nombre d'aides de voisin.
import { createGame, tick, chooseUpgrade } from '../cortege/src/core/game.js';
import { TICK, TIERS, TIER3 } from '../cortege/src/core/balance.js';
import { makeHero, placeCortege } from '../cortege/src/core/grid.js';
import { countClasses } from '../cortege/src/core/synergies.js';
import { neighborBuffs } from '../cortege/src/core/formation.js';
import { createBot } from './cortege-bot.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const N = arg('--parties', 200), PLAF = 70;
// --vigie R : essaie une autre portée de Vigie (réglage au robot).
if (process.argv.includes('--vigie')) TIER3.vigieRange = arg('--vigie', 99);
if (process.argv.includes('--vigieDmg')) TIER3.vigieDmg = arg('--vigieDmg', 1);
const CLS = { K: 'knight', A: 'archer', M: 'mage', C: 'cleric' };

const lire = (f) => (f.includes(' ') ? f.split(/\s+/) : [...f]).map((t) => ({ cls: CLS[t[0]], tier: Number(t[1] || 1) }));

const poids = (H) => H.reduce((s, h) => s + TIERS[h.tier].weight, 0);

function partie(seed, file) {
  const S = createGame({ seed });
  S.heroes = lire(file).map((h) => makeHero(S, h.cls, 0, 0, h.tier));
  placeCortege(S);
  countClasses(S);
  neighborBuffs(S);
  const depart = [...S.heroes];
  const bot = createBot({ dodge: 6 });
  const PREF = ['damage', 'hp', 'rate'];
  while (S.phase !== 'over' && S.wave <= PLAF && S.time < 12000) {
    if (S.phase === 'upgrade') {
      // Jamais de recrue ni de bannière : la file reste celle qu'on mesure.
      // Si les trois choix sont des recrues, l'une entrait quand même (8 → 11 héros) :
      // une recrue ou une bannière proposée devient « soigner tout le monde » (camp).
      S.choices = S.choices.map((id) => (id.startsWith('recruit:') || id === 'banner' ? 'camp' : id));
      let bi = 0, br = 99;
      S.choices.forEach((id, i) => { const r = PREF.indexOf(id) < 0 ? 50 : PREF.indexOf(id); if (r < br) { br = r; bi = i; } });
      chooseUpgrade(S, bi);
    }
    S.tok.length = 0; S.tokT = 99;
    bot.play(S);
    tick(S, TICK);
    S.ev.n = 0;
    // Garde-fou : la file ne fait que perdre des héros (ou fusionner, quand des morts
    // laissent trois pareils côte à côte : règle du jeu) ; jamais de poids en plus.
    if (S.heroes.length > depart.length || poids(S.heroes) > poids(depart)) throw new Error(`file changée : ${file} → ${S.heroes.map((h) => h.cls[0] + h.tier).join(' ')}`);
  }
  return S.phase === 'over' ? S.wave : PLAF + 1;
}

/** Aides reçues (nombre de bits de voisinage), comme `arrange` du robot. */
function aides(file) {
  const S = createGame({ seed: 1 });
  S.heroes = lire(file).map((h) => makeHero(S, h.cls, 0, 0, h.tier));
  neighborBuffs(S);
  let v = 0;
  for (const h of S.heroes) { let b = h.nb; while (b) { v += b & 1; b >>= 1; } }
  return v;
}

function mesure(file, n = N) {
  const w = Array.from({ length: n }, (_, i) => partie(5000 + i, file));
  const moy = w.reduce((a, b) => a + b, 0) / n;
  return { file, moy, w };
}

/** Écart apparié à une référence : moyenne des différences et son erreur type. */
function ecart(a, ref) {
  const d = a.w.map((x, i) => x - ref.w[i]);
  const m = d.reduce((s, x) => s + x, 0) / d.length;
  const v = d.reduce((s, x) => s + (x - m) ** 2, 0) / (d.length - 1);
  return { m, se: Math.sqrt(v / d.length) };
}

function bloc(titre, files, refIdx = 0) {
  console.log(`\n${titre}`);
  const R = files.map(([nom, f]) => ({ nom, ...mesure(f) }));
  const ref = R[refIdx];
  for (const r of R) {
    const e = ecart(r, ref);
    const sig = r === ref ? 'référence' : `${e.m >= 0 ? '+' : ''}${e.m.toFixed(2)} ± ${(1.96 * e.se).toFixed(2)}${Math.abs(e.m) > 1.96 * e.se ? ' *' : ''}`;
    console.log(`  ${r.nom.padEnd(34)} ${r.file.padEnd(22)} aides ${String(aides(r.file)).padStart(2)}  vague ${r.moy.toFixed(2)}  ${sig}`);
  }
  return R;
}

const t0 = Date.now();
if (process.argv.includes('--tous')) {
  // Toutes les permutations de KKAAMMCC, peu de parties chacune : la tendance par nombre d'aides.
  const perms = new Set();
  const rec = (p, reste) => { if (!reste.length) { perms.add(p); return; } for (let i = 0; i < reste.length; i++) rec(p + reste[i], reste.slice(0, i) + reste.slice(i + 1)); };
  rec('', 'KKAAMMCC');
  // --pas k : un ordre sur k (rangés par ordre alphabétique) ; --part i --nparts m : la
  // i-ème tranche, pour lancer plusieurs processus. Une ligne brute par ordre (« = »).
  const pas = arg('--pas', 1), part = arg('--part', 0), np = arg('--nparts', 1);
  const liste = [...perms].sort().filter((_, i) => i % pas === 0).filter((_, i) => i % np === part);
  const n = arg('--parties', 30), parAides = {};
  const tous = [];
  for (const f of liste) {
    const r = mesure(f, n), a = aides(f);
    (parAides[a] ||= []).push(r.moy);
    tous.push({ f, a, moy: r.moy });
    console.log(`= ${f} ${a} ${r.moy.toFixed(3)}`);
  }
  console.log(`${liste.length} ordres de KKAAMMCC, ${n} parties chacun`);
  for (const a of Object.keys(parAides).sort((x, y) => x - y)) {
    const v = parAides[a];
    console.log(`  ${a.padStart(2)} aides : ${String(v.length).padStart(4)} ordres, vague moyenne ${(v.reduce((s, x) => s + x, 0) / v.length).toFixed(2)}`);
  }
  tous.sort((x, y) => y.moy - x.moy);
  console.log('  les 8 meilleurs : ' + tous.slice(0, 8).map((x) => `${x.f} (${x.moy.toFixed(1)})`).join(', '));
  console.log('  les 8 pires     : ' + tous.slice(-8).map((x) => `${x.f} (${x.moy.toFixed(1)})`).join(', '));
} else {
  const B = arg('--bloc', 0), voir = (k) => !B || B === k;
  if (voir(1)) bloc('1. Même équipe (2 de chaque), ordres différents', [
    ['groupés par classe', 'KKAAMMCC'],
    ['alternés', 'KAMCKAMC'],
    ['chevaliers devant, clercs derrière', 'KKMMAACC'],
    ['clercs devant', 'CCKKAAMM'],
    ['clercs au milieu', 'KAMCCMAK'],
    ['chevaliers au milieu', 'AMCKKCMA'],
    ['mélangé sans règle', 'KAKMCMCA'],
  ]);
  if (voir(2)) bloc('2. Mélanger les classes (8 héros de palier 1)', [
    ['4 classes, 2 de chaque', 'KAMCKAMC'],
    ['3 classes sans clerc', 'KAMKAMKA'],
    ['3 classes sans chevalier', 'AMCAMCAM'],
    ['3 classes sans mage', 'KACKACKA'],
    ['3 classes sans archère', 'KMCKMCKM'],
    ['2 classes : chevaliers et archères', 'KAKAKAKA'],
    ['2 classes : chevaliers et mages', 'KMKMKMKM'],
    ['2 classes : archères et mages', 'AMAMAMAM'],
  ]);
  if (voir(3)) bloc('3. Même poids, où mettre le palier 2 ? (chevalier palier 2 + 6)', [
    ['chevalier 2 en tête', 'K2 A M C A M C'],
    ['chevalier 2 au milieu', 'A M C K2 A M C'],
    ['chevalier 2 en queue', 'A M C A M C K2'],
  ]);
  if (voir(4)) bloc('4. Le mage palier 2', [
    ['mage 2 en tête', 'M2 K A C K A C'],
    ['mage 2 au milieu', 'K A C M2 K A C'],
    ['mage 2 en queue', 'K A C K A C M2'],
  ]);
  if (voir(5)) bloc('5. Un palier 2 ou trois paliers 1 ? (même poids)', [
    ['trois archères palier 1 (séparées)', 'K A M A C A K M'],
    ['une archère palier 2', 'K A2 M C K M'],
    ['trois mages palier 1 (séparés)', 'K M A M C M K A'],
    ['un mage palier 2', 'K M2 A C K A'],
  ]);
  // 6 à 9 : un palier 3 (poids 9) contre trois paliers 2 gardés SÉPARÉS (même poids,
  // trois corps) et contre un seul palier 2, au milieu d'une file d'un de chaque.
  const NOMS = { K: ['un Bastion', 'trois Paladins séparés', 'un Paladin'], A: ['une Vigie', 'trois Rôdeuses séparées', 'une Rôdeuse'], M: ['un Flamboyant', 'trois Archimages séparés', 'un Archimage'], C: ['un Saint', 'trois Grands prêtres séparés', 'un Grand prêtre'] };
  [...'KAMC'].forEach((x, i) => {
    const [n3, n2s, n2] = NOMS[x];
    if (voir(6 + i)) bloc(`${6 + i}. Le palier 3 : ${n3.split(' ')[1]}`, [
      [`${n2} (palier 2)`, `K A ${x}2 M C`],
      [`${n3} (palier 3)`, `K A ${x}3 M C`],
      [n2s, `K ${x}2 A ${x}2 M ${x}2 C`],
    ]);
  });
}
console.log(`\n(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
