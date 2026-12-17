// Combat : monstres qui chassent, héros qui attaquent seuls, projectiles.
import { CLASSES, COMBAT, CRIT, FROG, POWERS, RECUL, SUPER, TIERS, TIER3, WISP } from './balance.js';
import { queueRevive } from './formation.js';
import { blocked } from './grid.js';
import { emit, EV } from './events.js';
import { synergyMultiplier } from './synergies.js';
import { dropGem, remember } from './supers.js';
import { chaine, chaineOuverte } from './chaines.js';

/** Le monstre vivant le plus proche dans le rayon r (le bord d'un chef compte). */
export function nearest(S, x, y, r, except = null) {
  let b = null, bd = r;
  const E = S.en;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    if (e === except || e.hp <= 0) continue;
    const d = Math.hypot(e.x - x, e.y - y) - (e.sz - 1) * 0.5;
    if (d <= bd) { bd = d; b = e; }
  }
  return b;
}

/**
 * Blesse un monstre. crit : coup critique (déjà multiplié). (ax, ay) : d'où vient le coup ;
 * donné, un gros coup ou un critique repousse le monstre à l'opposé (RECUL), sans dégât.
 */
export function hurt(S, e, d, crit = false, ax = null, ay = null) {
  const part = e.max > 0 ? Math.min(1, d / e.max) : 0;
  e.hp -= d;
  // Qui a frappé (1.7.0) : la chaîne de sa classe partira de lui s'il meurt.
  e.par = S.par; e.parT = S.parT; e.chId = S.chId; e.gen = S.gen; e.lastD = d;
  e.fl = crit ? 0.22 : 0.12;
  e.crit = crit;
  // Un fretin (1.6.0) n'écrit pas de chiffre : une horde fauchée en ferait un mur.
  emit(S, EV.dmg, e.x, e.y - 0.4, Math.max(1, Math.round(d)), crit ? 'crit' : e.sz < 1 ? 'fretin' : '', false, part);
  if (ax === null || e.hp <= 0 || (!crit && part < RECUL.part)) return;
  const dx = e.x - ax, dy = e.y - ay, L = Math.hypot(dx, dy);
  if (L < 1e-6) return;
  // Il ne saute pas : il glisse en RECUL.duree (updateEnemies), sans dégât.
  const r = Math.min(RECUL.max, RECUL.dist * Math.max(part, RECUL.part)) * (e.boss ? RECUL.chef : 1);
  e.kb = Math.max(e.kb || 0, r); e.kbx = dx / L; e.kby = dy / L;
}

/** Un héros de palier 2 ou 3 frappe parfois plus fort (CRIT) : tiré à chaque coup. */
const critique = (S, h) => h.tier >= 2 && S.rng() < (CRIT.chance[h.tier] || 0);

/** Ce que les épines (chevalier ×3) renvoient à un monstre qui frappe. */
export const thornsDamage = (S, e) => Math.max(POWERS.thorns, e.dmg * POWERS.thornsReflect) * S.mods.dmg;

/** Les monstres foncent sur le héros le plus proche et frappent au contact. */
export function updateEnemies(S, dt) {
  const H = S.heroes, E = S.en;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    e.fl = Math.max(0, e.fl - dt);
    e.cd -= dt;
    e.age += dt;
    // Sonné par l'onde d'un chevalier (1.7.0) : ni pas, ni coup ; le recul le fait encore glisser.
    if (e.sonne > 0) {
      e.sonne -= dt;
      if (e.kb > 0) { const v = Math.min(e.kb, (RECUL.max / RECUL.duree) * dt); e.x += e.kbx * v; e.y += e.kby * v; e.kb -= v; }
      continue;
    }
    // Recul (RECUL) : poussé en arrière, il n'avance pas pendant ce temps.
    if (e.kb > 0) {
      const v = Math.min(e.kb, (RECUL.max / RECUL.duree) * dt);
      e.x += e.kbx * v; e.y += e.kby * v; e.kb -= v;
    }
    let best = H[0], bd = 1e9;
    for (let j = 0; j < H.length; j++) {
      const h = H[j], d = (h.vx - e.x) ** 2 + (h.vy - e.y) ** 2;
      if (d < bd) { bd = d; best = h; }
    }
    const d = Math.sqrt(bd) || 0.001, reach = e.sz > 1 ? COMBAT.reachBoss : COMBAT.reach;
    if (d > reach * 0.85 && !(e.kb > 0)) {
      let ax = (best.vx - e.x) / d, ay = (best.vy - e.y) / d;
      if (e.type === 'bat' && !e.boss) {
        e.ph += dt * COMBAT.batWobbleFreq;
        const w = Math.sin(e.ph) * COMBAT.batWobble, bx = ax, by = ay;
        ax += -by * w; ay += bx * w;
      }
      let sp = e.slowT > 0 ? e.sp * SUPER.stormSlow : e.sp;
      const enraged = e.age > COMBAT.rageAfter;
      if (enraged) {
        const catchUp = (COMBAT.rageCatchUp * 1000) / S.step; // cases par seconde
        sp = Math.max(e.sp, Math.min(catchUp, e.sp * (1 + (e.age - COMBAT.rageAfter) * COMBAT.rageGain)));
      }
      if (e.type === 'wisp' && !e.boss && !enraged) {
        // Le feu follet garde ses distances : il recule s'il est trop près, attend entre deux.
        if (d < WISP.keepMin) { ax = -ax; ay = -ay; } else if (d < WISP.keepMax) sp = 0;
        e.shootT -= dt;
        if (e.shootT <= 0 && d < WISP.keepMax + 1.5) { orb(S, e, best); e.shootT = WISP.shootEvery; }
      }
      if (e.type === 'frog' && !e.boss) {
        // La grenouille avance lentement, puis bondit droit sur le héros visé.
        if (e.leap > 0) {
          e.leap -= dt;
          ax = e.lx; ay = e.ly; sp = FROG.leapDist / FROG.leapTime;
        } else {
          e.leapT -= dt;
          if (e.leapT <= 0 && d < FROG.leapFrom) { e.leap = FROG.leapTime; e.lx = ax; e.ly = ay; e.leapT = FROG.leapEvery; emit(S, EV.leap, e.x, e.y); }
        }
      }
      const c = contourner(S, e, ax, ay);
      if (c) { ax = c[0]; ay = c[1]; }
      e.x += ax * sp * dt;
      e.y += ay * sp * dt;
    } else if (e.leap > 0) e.leap = 0;
    if (d < reach && e.cd <= 0 && S.shield > 0) {
      // Rempart : le coup ne passe pas, le monstre rebondit.
      e.hx = best.vx; e.hy = best.vy; // pour l'écran : vers qui il a frappé
      e.x -= ((best.vx - e.x) / d) * 0.9; e.y -= ((best.vy - e.y) / d) * 0.9;
      e.cd = COMBAT.enemyHitCooldown;
      emit(S, EV.thorns, best.vx, best.vy);
    } else if (d < reach && e.cd <= 0) {
      const got = e.dmg * best.g;
      best.hp -= got;
      best.fl = 0.15;
      e.cd = COMBAT.enemyHitCooldown;
      e.hx = best.vx; e.hy = best.vy;
      // boss = true : coup amorti par un chevalier voisin (chiffre bleu).
      emit(S, EV.heroHit, best.vx, best.vy - 0.5, Math.max(1, Math.round(got)), best.cls, best.g < 1);
      if (best.cls === 'knight' && best.tier >= 2) { hurt(S, e, thornsDamage(S, e)); emit(S, EV.thorns, e.x, e.y); }
    }
  }
  // Les monstres se poussent entre eux, puis restent dans l'arène.
  for (let i = 0; i < E.length; i++) {
    for (let j = i + 1; j < E.length; j++) {
      const a = E[i], b = E[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = COMBAT.separation * (a.sz + b.sz);
      if (d > 0 && d < m) {
        const p = (m - d) / 2 / d;
        a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p;
      }
    }
  }
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    e.x = Math.min(S.cols - 0.3, Math.max(0.3, e.x));
    e.y = Math.min(S.rows - 0.3, Math.max(0.3, e.y));
    if (S.walls !== null && e.type !== 'bat' && e.type !== 'wisp' && !e.boss) outOfPillar(S, e);
  }
}

/**
 * Un monstre au sol qui a un mur juste devant lui le longe (1.8.2) : il part sur le côté le plus
 * court pour en sortir et garde ce côté (e.cont) tant que le mur est devant. Avant, il fonçait
 * tout droit et le mur le repoussait : contre une maison de 2×2 placée entre lui et la file, il
 * restait collé, et les maisons servaient d'abri (robot « rond », vagues 4-6 : 0,97 → 0,48 héros
 * perdus par vague). Renvoie la direction à suivre, ou null si la voie est libre.
 */
function contourner(S, e, ax, ay) {
  if (S.walls === null || e.type === 'bat' || e.type === 'wisp' || e.boss) { e.cont = 0; return null; }
  const mur = (x, y) => { const cx = Math.floor(x), cy = Math.floor(y); return cx >= 0 && cy >= 0 && cx < S.cols && cy < S.rows && S.walls[cy * S.cols + cx] === 1; };
  if (!mur(e.x + ax * 0.7, e.y + ay * 0.7)) { e.cont = 0; return null; }
  if (!e.cont) {
    let cote = 1, court = 99;
    for (const sg of [1, -1]) {
      const px = -ay * sg, py = ax * sg;
      for (let k = 1; k <= 8; k++) {
        const x = e.x + px * k * 0.5, y = e.y + py * k * 0.5;
        if (mur(x, y) || x < 0.3 || y < 0.3 || x > S.cols - 0.3 || y > S.rows - 0.3) break;
        if (!mur(x + ax * 0.7, y + ay * 0.7)) { if (k < court) { court = k; cote = sg; } break; }
      }
    }
    e.cont = cote;
  }
  return [-ay * e.cont, ax * e.cont];
}

/** Un monstre au sol ne traverse pas un pilier : il en sort par le côté le plus proche. */
function outOfPillar(S, e) {
  const cx = Math.floor(e.x), cy = Math.floor(e.y);
  if (cx < 0 || cy < 0 || cx >= S.cols || cy >= S.rows || S.walls[cy * S.cols + cx] !== 1) return;
  const fx = e.x - cx, fy = e.y - cy;
  const m = 0.02, opts = [[fx, -fx - m, 0, -1, 0], [1 - fx, 1 - fx + m, 0, 1, 0], [fy, 0, -fy - m, 0, -1], [1 - fy, 0, 1 - fy + m, 0, 1]];
  let best = null;
  for (const o of opts) {
    const nx = cx + o[3], ny = cy + o[4];
    const free = nx >= 0 && ny >= 0 && nx < S.cols && ny < S.rows && S.walls[ny * S.cols + nx] !== 1;
    if (free && (!best || o[0] < best[0])) best = o;
  }
  if (best) { e.x += best[1]; e.y += best[2]; }
}

/**
 * Vigie (archère palier 3) : un trait part vers le monstre le plus proche, où qu'il soit,
 * et traverse l'arène : tout monstre à moins de vigieWidth de la ligne est touché.
 */
function beam(S, h, i, tg, dm, crit) {
  const dx = tg.x - h.vx, dy = tg.y - h.vy, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const E = S.en;
  for (let j = 0; j < E.length; j++) {
    const e = E[j];
    if (e.hp <= 0) continue;
    const px = e.x - h.vx, py = e.y - h.vy, along = px * ux + py * uy;
    if (along < 0) continue;
    if (Math.abs(px * uy - py * ux) <= TIER3.vigieWidth + (e.sz - 1) * 0.5) hurt(S, e, dm, crit, h.vx, h.vy);
  }
  emit(S, EV.beam, tg.x, tg.y, i);
  emit(S, EV.hitSound);
}

export function fire(S, k, x, y, tg, dm, pierce, r, gold = false, crit = false, rebond = false) {
  const s = S.shotPool.length ? S.shotPool.pop() : {};
  s.k = k; s.x = x; s.y = y; s.sx = x; s.sy = y;
  s.tg = tg; s.tgId = tg.id; s.tx = tg.x; s.ty = tg.y;
  s.sp = k === 'mage' ? COMBAT.mageShotSpeed : COMBAT.shotSpeed;
  s.dm = dm; s.pierce = pierce; s.r = r; s.a = 0; s.dead = false; s.gold = gold; s.crit = crit; s.rebond = rebond; s.recul = gold;
  s.chId = 0; s.gen = 0; s.trait = false; s.t = S.parT;
  S.shots.push(s);
  return s;
}

/** Chaque héros attaque seul la cible la plus proche à sa portée ; le clerc soigne d'abord. */
export function heroesAttack(S, dt) {
  const H = S.heroes, cnt = S.cnt;
  for (let i = 0; i < H.length; i++) {
    const h = H[i], c = CLASSES[h.cls];
    h.cd -= dt * S.mods.rate * h.r;
    if (h.cd > 0) continue;
    S.par = h.cls; S.parT = h.tier; S.chId = 0; S.gen = 0;
    const m = synergyMultiplier(cnt[h.cls]) * S.mods.dmg * h.d * TIERS[h.tier].dmg, dm = c.dmg * m;
    if (h.cls === 'cleric') {
      let low = null;
      for (let j = 0; j < H.length; j++) {
        const o = H[j];
        if (o.hp < o.max && (low === null || o.hp / o.max < low.hp / low.max)) low = o;
      }
      if (low) {
        const amt = COMBAT.healBase * m;
        if (h.tier >= 2) {
          for (let j = 0; j < H.length; j++) { const o = H[j]; if (o.hp < o.max) heal(S, o, amt); }
          emit(S, EV.bless, h.vx, h.vy);
        } else heal(S, low, amt);
        h.cd = c.cd;
        continue;
      }
    }
    const vigie = h.cls === 'archer' && h.tier >= 3;
    const tg = nearest(S, h.vx, h.vy, vigie ? TIER3.vigieRange : c.rng);
    if (!tg) { h.cd = COMBAT.retarget; continue; }
    h.cd = c.cd;
    const crit = critique(S, h), dc = crit ? dm * CRIT.mult : dm;
    if (h.cls === 'knight') {
      // Le recul se mérite (palier 2 et plus) : (ax, ay) seulement alors.
      hurt(S, tg, dc, crit, h.tier >= 2 ? h.vx : null, h.vy);
      emit(S, EV.slash, tg.x, tg.y, 0, '', h.tier >= 2);
      emit(S, EV.hitSound);
    } else if (vigie) {
      beam(S, h, i, tg, dc * TIER3.vigieDmg, crit);
    } else {
      const t2 = h.tier >= 2;
      fire(S, h.cls, h.vx, h.vy, tg, dc, h.cls === 'archer' && t2 ? POWERS.bounces : 0, h.cls === 'mage' && t2 ? POWERS.mageRadiusBig : COMBAT.mageRadius, t2, crit);
      S.shots[S.shots.length - 1].recul = t2;
      // Rôdeuse : une deuxième flèche, vers un autre monstre si possible.
      if (h.cls === 'archer' && t2) { fire(S, 'archer', h.vx, h.vy, nearest(S, h.vx, h.vy, c.rng, tg) || tg, dc, POWERS.bounces, 0, true, crit); S.shots[S.shots.length - 1].recul = true; }
    }
  }
  S.par = '';
}

function heal(S, o, amt) {
  o.hp = Math.min(o.max, o.hp + amt);
  emit(S, EV.heal, o.vx, o.vy - 0.5, Math.round(amt));
}

const alive = (s) => s.tg !== null && s.tg.id === s.tgId && s.tg.hp > 0;

export function updateShots(S, dt) {
  const L = S.shots;
  // Boucle sur la longueur VIVANTE : un rebond ajouté avance dès cette image.
  for (let i = 0; i < L.length; i++) {
    const s = L[i];
    S.par = s.k; S.parT = s.t; S.chId = s.chId; S.gen = s.gen;
    if (alive(s)) { s.tx = s.tg.x; s.ty = s.tg.y; }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), st = s.sp * dt;
    s.a = Math.atan2(dy, dx);
    if (d <= st + 0.15) {
      s.dead = true;
      if (s.k === 'mage') {
        const E = S.en;
        for (let j = 0; j < E.length; j++) { const e = E[j]; if (Math.hypot(e.x - s.tx, e.y - s.ty) < s.r) hurt(S, e, s.dm, s.crit, s.recul ? s.tx : null, s.ty); }
        emit(S, EV.ring, s.tx, s.ty, s.r);
      } else if (alive(s)) {
        hurt(S, s.tg, s.dm, s.crit, s.recul ? s.x - (s.tx - s.x) : null, s.y - (s.ty - s.y));
        emit(S, EV.hitSound);
        if (s.pierce) {
          // Un rebond repart du coup de base : il ne critique jamais à son tour.
          const o = nearest(S, s.tx, s.ty, POWERS.bounceRange, s.tg);
          if (o) {
            fire(S, s.k, s.tx, s.ty, o, (s.crit ? s.dm / CRIT.mult : s.dm) * POWERS.bounceDamage, s.pierce - 1, s.r, s.gold, false, true);
            // Chaîne ouverte (1.7.0) : les rebonds existants se voient.
            if (chaineOuverte(S, 'archer')) emit(S, EV.trait, s.tx, s.ty, o.x, 'archer', false, o.y);
          }
        }
      }
      // Une flèche de chaîne se montre : un trait de là où elle part jusqu'au coup.
      if (s.trait) emit(S, EV.trait, s.sx, s.sy, s.tx, 'archer', false, s.ty);
    } else {
      s.x += (dx / d) * st;
      s.y += (dy / d) * st;
    }
  }
  S.par = '';
  // Compactage sur place : les projectiles finis retournent à la réserve.
  let w = 0;
  for (let i = 0; i < L.length; i++) {
    const s = L[i];
    if (s.dead) { s.tg = null; S.shotPool.push(s); } else L[w++] = s;
  }
  L.length = w;
}

/** Retire les monstres et les héros tombés. */
export function reap(S) {
  const E = S.en;
  // Une chaîne (1.7.0) peut tuer pendant le passage : on repasse tant qu'elle tue, pour ne
  // laisser aucun mort dans l'arène (il frapperait encore une image).
  for (let encore = true, garde = 0; encore && garde < 50; garde++) {
    encore = false;
    let w = 0;
    for (let i = 0; i < E.length; i++) {
      const e = E[i];
      if (e.hp <= 0) {
        S.kills++;
        S.score += e.pts;
        emit(S, EV.kill, e.x, e.y, e.crit ? 1 : 0, e.type, e.boss);
        dropGem(S, e);
        if (chaine(S, e)) encore = true;
        S.enPool.push(e);
      } else E[w++] = e;
    }
    E.length = w;
  }
  const H = S.heroes;
  let lost = false;
  for (let i = H.length - 1; i >= 0; i--) {
    const h = H[i];
    if (h.hp <= 0) {
      emit(S, EV.heroDie, h.vx, h.vy - 0.4, h.tier, h.cls);
      const n0 = S.revive.length;
      queueRevive(S, h);
      if (S.revive.length === n0) remember(S, h);
      H.splice(i, 1);
      lost = true;
    }
  }
  return lost;
}

// ---------- Orbes des feux follets ----------
/** Un orbe part vers la place du héros visé (il ne le suit pas : on peut l'esquiver). */
function orb(S, e, h) {
  const o = S.orbPool.length ? S.orbPool.pop() : {};
  const dx = h.vx - e.x, dy = h.vy - e.y, d = Math.hypot(dx, dy) || 1;
  o.x = e.x; o.y = e.y; o.vx = (dx / d) * WISP.orbSpeed; o.vy = (dy / d) * WISP.orbSpeed;
  o.t = 0; o.dmg = e.dmg; o.dead = false;
  S.orbs.push(o);
  emit(S, EV.orb, e.x, e.y);
}

/** Les orbes volent en ligne droite ; un pilier ou un mur les arrête. */
export function updateOrbs(S, dt) {
  const L = S.orbs, H = S.heroes;
  for (let i = 0; i < L.length; i++) {
    const o = L[i];
    o.t += dt;
    o.x += o.vx * dt; o.y += o.vy * dt;
    if (o.t > WISP.orbLife || blocked(S, Math.floor(o.x), Math.floor(o.y))) { o.dead = true; continue; }
    for (let j = 0; j < H.length; j++) {
      const h = H[j];
      if (Math.abs(h.vx - o.x) < WISP.orbHit && Math.abs(h.vy - o.y) < WISP.orbHit) {
        if (S.shield > 0) { o.dead = true; break; }
        const got = o.dmg * h.g;
        h.hp -= got; h.fl = 0.15; o.dead = true;
        emit(S, EV.heroHit, h.vx, h.vy - 0.5, Math.max(1, Math.round(got)), h.cls, h.g < 1);
        break;
      }
    }
  }
  let w = 0;
  for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.dead) S.orbPool.push(o); else L[w++] = o; }
  L.length = w;
}
