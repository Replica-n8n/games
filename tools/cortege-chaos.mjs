// Cortège : chasse aux bugs. Un joueur au hasard (virages, touchers, pouvoirs, choix,
// échanges, fusions n'importe quand) joue des parties entières ; à chaque pas de logique,
// on vérifie que la partie reste cohérente. Rejoue aussi chaque partie pour vérifier
// qu'elle est déterministe (même graine, mêmes gestes = même partie).
//   node tools/cortege-chaos.mjs [--parties 200]
import { createGame, tick, applyChoice, resumeWave, queueTurn, touched, swapHeroes, fuse, fusableAt, useSuper, canSuper } from '../cortege/src/core/game.js';
import { TICK, SUPER, CLASS_KEYS, CLASSES, TIERS } from '../cortege/src/core/balance.js';
import { mulberry32 } from '../cortege/src/core/rng.js';
import { createBot } from './cortege-bot.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const N = arg('--parties', 200), MAXT = 60 * 60 * 25;
const fautes = new Map();
const faute = (seed, t, msg) => { if (!fautes.has(msg)) fautes.set(msg, `graine ${seed}, pas ${t}`); };
const fini = (v) => typeof v === 'number' && Number.isFinite(v);

function verifier(S, seed, t) {
  const f = (m) => faute(seed, t, m);
  for (const e of S.en) {
    if (!fini(e.x) || !fini(e.y) || !fini(e.hp) || !fini(e.max)) f(`monstre ${e.type} : valeur non finie`);
    if (e.hp <= 0) f('un monstre mort reste dans l’arène après reap');
    if (e.x < 0 || e.y < 0 || e.x > S.cols || e.y > S.rows) f(`monstre hors de l’arène (${e.type})`);
  }
  const cases = new Set();
  for (const h of S.heroes) {
    if (!fini(h.hp) || !fini(h.max) || !fini(h.vx) || !fini(h.vy)) f(`héros ${h.cls} : valeur non finie`);
    if (h.hp > h.max + 1e-6) f(`héros ${h.cls} au-dessus de sa vie max (${h.hp} / ${h.max})`);
    if (h.hp <= 0) f('un héros mort reste dans la file');
    if (h.x < 0 || h.y < 0 || h.x >= S.cols || h.y >= S.rows) f('héros hors de l’arène');
    if (!CLASSES[h.cls] || !TIERS[h.tier]) f(`héros invalide ${h.cls} ${h.tier}`);
    cases.add(h.y * S.cols + h.x);
  }
  if (S.heroes.length > 1 && cases.size < S.heroes.length - 1) f('deux héros (hors meneur qui fonce) sur la même case');
  if (S.gauge < 0 || S.gauge > SUPER.gauge + 1e-6 || !fini(S.gauge)) f(`jauge hors bornes (${S.gauge})`);
  if (!fini(S.score) || S.score < 0) f('score invalide');
  // Une fiche réutilisée alors qu'elle sert encore.
  for (const [vivants, reserve, nom] of [[S.en, S.enPool, 'monstre'], [S.shots, S.shotPool, 'tir'], [S.orbs, S.orbPool, 'orbe'], [S.lueurs, S.lueurPool, 'lueur'], [S.echos, S.echoPool, 'explosion en attente']]) {
    const r = new Set(reserve);
    if (vivants.some((x) => r.has(x))) f(`${nom} à la fois actif et dans la réserve`);
    if (new Set(vivants).size !== vivants.length) f(`${nom} en double dans la liste`);
  }
  for (const s of S.shots) if (!fini(s.x) || !fini(s.y) || !fini(s.dm)) f(`tir ${s.k} : valeur non finie`);
  if (S.par !== '') f('S.par n’est pas remis à zéro entre deux pas');
  // Le pillard (1.8.0) : ses torches et ses feux restent dans l'arène, jamais dans un mur.
  const mur = (x, y) => x < 0 || y < 0 || x >= S.cols || y >= S.rows || (S.walls && S.walls[y * S.cols + x]);
  for (const t of S.torches) if (mur(t.cx, t.cy)) f('une torche vise un mur ou le dehors');
  for (const b of S.braises) if (mur(b.x, b.y) || !(b.t > 0)) f('une case brûle dans un mur, ou sans fin');
  if (new Set(S.braises.map((b) => b.y * S.cols + b.x)).size !== S.braises.length) f('deux feux sur la même case');
  if (S.phase === 'upgrade' && (S.torches.length || S.braises.length)) f('du feu reste entre deux vagues');
}

/** Une partie ; rend sa trace (score, vague, pas) pour la comparer au rejeu. */
function partie(seed, check) {
  const S = createGame({ seed });
  const r = mulberry32(seed * 7 + 1);
  // Le robot pilote (sinon le hasard fonce dans un mur dès la vague 1) ; le hasard s'ajoute.
  const bot = createBot({ dodge: seed % 3 ? 6 : 0, ring: seed % 4 === 0 ? 1 : 0 });
  let t = 0, maxEv = 0;
  while (S.phase !== 'over' && t < MAXT) {
    if (S.phase === 'upgrade') {
      // Échanges et fusions au hasard avant de choisir.
      for (let k = 0; k < 3; k++) if (r() < 0.3 && S.heroes.length > 1) swapHeroes(S, Math.floor(r() * S.heroes.length), Math.floor(r() * S.heroes.length));
      for (let i = 0; i < S.heroes.length; i++) if (r() < 0.5 && fusableAt(S, i) >= 0) fuse(S, i);
      applyChoice(S, Math.floor(r() * S.choices.length));
      if (r() < 0.2 && S.heroes.length > 1) swapHeroes(S, 0, S.heroes.length - 1);
      resumeWave(S);
      if (check) verifier(S, seed, t);
      S.ev.n = 0;
      continue;
    }
    bot.play(S);
    const x = r();
    if (x < 0.004) { const d = [[0, 1], [1, 0], [0, -1], [-1, 0]][Math.floor(r() * 4)]; queueTurn(S, d[0], d[1]); }
    else if (x < 0.01) touched(S);
    else if (x < 0.03) { const k = CLASS_KEYS[Math.floor(r() * 4)]; if (canSuper(S, k)) useSuper(S, k); }
    tick(S, TICK);
    t++;
    maxEv = Math.max(maxEv, S.ev.n);
    if (check) verifier(S, seed, t);
    S.ev.n = 0;
  }
  return { cle: `${S.score}/${S.wave}/${S.kills}/${t}`, wave: S.wave, maxEv, t };
}

let vagues = 0, evMax = 0, longues = 0;
for (let i = 0; i < N; i++) {
  const seed = 900 + i;
  const a = partie(seed, true), b = partie(seed, false);
  if (a.cle !== b.cle) faute(seed, 0, `partie non déterministe (${a.cle} contre ${b.cle})`);
  vagues += a.wave; evMax = Math.max(evMax, a.maxEv);
  if (a.t >= MAXT) longues++;
}
console.log(`${N} parties au hasard, vague moyenne ${(vagues / N).toFixed(1)}, au plus ${evMax} événements en un pas (réserve 1024), ${longues} parties coupées à 25 min`);
if (evMax >= 1024) faute(0, 0, 'la réserve d’événements a débordé (effets perdus)');
if (fautes.size) { for (const [m, o] of fautes) console.log(`✗ ${m} (${o})`); process.exit(1); }
console.log('✓ aucune incohérence');
