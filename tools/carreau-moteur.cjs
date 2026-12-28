// node tools/carreau-moteur.cjs : un robot joue, chaque main est revérifiée par un second
// solveur, écrit autrement. Rend un code d'erreur dès qu'une main ou un niveau est injouable.
const E = require('../carreau/engine.js');
let fautes = 0;

// Vérificateur indépendant : tableau simple, sans bits, rejoue la solution annoncée
function verify(cells, ids, sol) {
  const g = cells.slice(), used = new Set();
  for (const m of sol) {
    if (used.has(m.i)) return false; used.add(m.i);
    for (const [x, y] of E.SHAPES[ids[m.i]].cells) {
      const X = m.x + x, Y = m.y + y;
      if (X > 7 || Y > 7 || g[Y * 8 + X]) return false;
      g[Y * 8 + X] = 1;
    }
    const kill = [];
    for (let k = 0; k < 8; k++) {
      const r = [], c = [];
      for (let j = 0; j < 8; j++) { r.push(k * 8 + j); c.push(j * 8 + k); }
      if (r.every(i => g[i])) kill.push(...r);
      if (c.every(i => g[i])) kill.push(...c);
    }
    kill.forEach(i => g[i] = 0);
  }
  return used.size === 3;
}
const toCells = (lo, hi) => Array.from({ length: 64 }, (_, i) => i < 32 ? (lo >>> i) & 1 : (hi >>> (i - 32)) & 1);
function rough(lo, hi) { // périmètre : plus c'est bas, plus le plateau est propre
  const g = toCells(lo, hi); let s = 0;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = g[y * 8 + x]; if (x < 7 && v !== g[y * 8 + x + 1]) s++; if (y < 7 && v !== g[y * 8 + x + 8]) s++; if (v) s += 0.6;
  }
  return s;
}
// Joueur « moyen » : pose gloutonne, sans anticiper le reste de la main
function play(seed, fair, max) {
  const st = { seed }, bot = { seed: seed ^ 99 }; let lo = 0, hi = 0, hands = 0, bad = 0, unk = 0, recent = [], ms = 0, built = 0;
  while (hands < max) {
    let ids;
    if (fair) {
      const t = process.hrtime.bigint(), d = E.deal(lo, hi, st, hands, recent);
      ms = Math.max(ms, Number(process.hrtime.bigint() - t) / 1e6);
      if (!verify(toCells(lo, hi), d.ids, d.sol)) bad++;
      if (d.built) built++;
      ids = d.ids; recent = ids;
    } else {
      ids = [E.pick(st), E.pick(st), E.pick(st)];
      if (!E.solve(lo, hi, ids, 3e6)) bad++;
    }
    hands++;
    const left = ids.slice();
    while (left.length) {
      let b = null;
      left.forEach((id, i) => E.SHAPES[id].pos.forEach(p => {
        if (!E.fits(lo, hi, p)) return;
        const c = E.clear(lo | p.lo, hi | p.hi), v = rough(c.lo, c.hi) - c.n * 4 - E.SHAPES[id].n * 1.5 + E.random(bot) * 2;
        if (!b || v < b.v) b = { v, i, c };
      }));
      if (!b) return { hands, bad, ms, built };
      lo = b.c.lo; hi = b.c.hi; left.splice(b.i, 1);
    }
  }
  return { hands, bad, ms, built };
}
for (const fair of [true, false]) {
  const N = fair ? 60 : 20;
  const r = Array.from({ length: N }, (_, i) => play(i * 1237 + 5, fair, 400));
  const h = r.map(x => x.hands).sort((a, b) => a - b), sum = k => r.reduce((a, x) => a + x[k], 0);
  if (fair) fautes += sum('bad');
  console.log(fair ? 'EQUITABLE' : 'HASARD PUR', '| mains', sum('hands'), '| injouables', sum('bad'), '| secours', sum('built'),
    '| mains/partie : mediane', h[N >> 1], 'min', h[0], 'max', h[N - 1], '| parties finies sur main injouable', r.filter(x => x.bad).length, '| pire tirage ms', Math.max(...r.map(x => x.ms)).toFixed(1));
}
for (let n = 1; n <= 200; n++) { const L = E.level(n), [lo, hi] = E.bits(L.cells); if (E.clear(lo, hi).n) { fautes++; console.log('niveau', n, 'a une ligne pleine'); } if (!E.solve(lo, hi, E.deal(lo, hi, { seed: n }, 0).ids)) { fautes++; console.log('niveau', n, 'injouable'); } }
console.log(fautes ? '✗ ' + fautes + ' faute(s)' : '✓ mains et niveaux 1 à 200 jouables');
process.exit(fautes ? 1 : 0);
