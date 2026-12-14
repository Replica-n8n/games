// Les gestes des chefs (1.8.0, spec du voyage) : chaque lieu a son chef, et chaque chef
// UN geste à lui. Pur et déterministe, comme le reste du cœur.
import { CHEFS } from './balance.js';
import { emit, EV } from './events.js';
import { blocked } from './grid.js';
import { dmgScale } from './waves.js';

/** Case visée par le pillard : avance cases devant le meneur, sinon sous lui. */
function caseVisee(S) {
  const h = S.heroes[0], k = CHEFS.pillard.avance;
  for (let n = k; n > 0; n--) {
    const x = h.x + S.dir.x * n, y = h.y + S.dir.y * n;
    if (!blocked(S, x, y)) return [x, y];
  }
  return [h.x, h.y];
}

/** Le pillard lance sa torche : elle vole, puis la case brûle. */
function pillard(S, e, dt) {
  e.feuT -= dt;
  if (e.feuT > 0 || !S.heroes.length) return;
  const P = CHEFS.pillard, [cx, cy] = caseVisee(S);
  S.torches.push({ x0: e.x, y0: e.y - 0.6, cx, cy, t: 0 });
  emit(S, EV.torche, e.x, e.y - 0.6, cx, '', false, cy);
  e.feuT = P.feuEvery;
}

/** Les gestes des chefs vivants, les torches en vol, les cases qui brûlent. */
export function updateChefs(S, dt) {
  for (let i = 0; i < S.en.length; i++) {
    const e = S.en[i];
    if (!e.boss || e.sonne > 0 || e.hp <= 0) continue;
    if (e.type === 'pillard') pillard(S, e, dt);
  }
  const P = CHEFS.pillard;
  for (let i = S.torches.length - 1; i >= 0; i--) {
    const t = S.torches[i];
    t.t += dt;
    if (t.t < P.vol) continue;
    S.torches.splice(i, 1);
    const b = S.braises.find((o) => o.x === t.cx && o.y === t.cy);
    if (b) b.t = P.dure;
    else S.braises.push({ x: t.cx, y: t.cy, t: P.dure, tic: 0 });
    emit(S, EV.braise, t.cx + 0.5, t.cy + 0.5);
  }
  for (let i = S.braises.length - 1; i >= 0; i--) {
    const b = S.braises[i];
    b.t -= dt;
    if (b.t <= 0) { S.braises.splice(i, 1); continue; }
    b.tic -= dt;
    if (b.tic > 0) continue;
    b.tic = P.tic;
    if (S.shield > 0) continue; // le Rempart protège aussi du feu
    for (const h of S.heroes) {
      if (h.x !== b.x || h.y !== b.y) continue;
      const got = P.degats * dmgScale(S.wave) * h.g;
      h.hp -= got;
      h.fl = 0.15;
      emit(S, EV.heroHit, h.x + 0.5, h.y, Math.max(1, Math.round(got)), h.cls, h.g < 1);
    }
  }
}

/** Fin de vague : plus rien ne vole ni ne brûle. */
export function finChefs(S) {
  S.torches.length = 0;
  S.braises.length = 0;
}
