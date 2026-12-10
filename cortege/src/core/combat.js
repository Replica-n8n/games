// Combat : monstres qui chassent, héros qui attaquent seuls, projectiles.
import { CLASSES, COMBAT, POWERS } from './balance.js';
import { emit, EV } from './events.js';
import { synergyMultiplier } from './synergies.js';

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

export function hurt(S, e, d) {
  e.hp -= d;
  e.fl = 0.12;
  emit(S, EV.dmg, e.x, e.y - 0.4, Math.max(1, Math.round(d)));
}

/** Les monstres foncent sur le héros le plus proche et frappent au contact. */
export function updateEnemies(S, dt) {
  const H = S.heroes, E = S.en;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    e.fl = Math.max(0, e.fl - dt);
    e.cd -= dt;
    e.age += dt;
    let best = H[0], bd = 1e9;
    for (let j = 0; j < H.length; j++) {
      const h = H[j], d = (h.vx - e.x) ** 2 + (h.vy - e.y) ** 2;
      if (d < bd) { bd = d; best = h; }
    }
    const d = Math.sqrt(bd) || 0.001, reach = e.sz > 1 ? COMBAT.reachBoss : COMBAT.reach;
    if (d > reach * 0.85) {
      let ax = (best.vx - e.x) / d, ay = (best.vy - e.y) / d;
      if (e.type === 'bat' && !e.boss) {
        e.ph += dt * COMBAT.batWobbleFreq;
        const w = Math.sin(e.ph) * COMBAT.batWobble, bx = ax, by = ay;
        ax += -by * w; ay += bx * w;
      }
      const rage = e.age > COMBAT.rageAfter ? Math.min(COMBAT.rageMax, 1 + (e.age - COMBAT.rageAfter) * COMBAT.rageGain) : 1;
      e.x += ax * e.sp * rage * dt;
      e.y += ay * e.sp * rage * dt;
    }
    if (d < reach && e.cd <= 0) {
      best.hp -= e.dmg;
      best.fl = 0.15;
      e.cd = COMBAT.enemyHitCooldown;
      emit(S, EV.heroHit, best.vx, best.vy - 0.5, e.dmg, best.cls);
      if (best.cls === 'knight' && S.cnt.knight >= 3) hurt(S, e, POWERS.thorns);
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
  }
}

function fire(S, k, x, y, tg, dm, pierce, r) {
  const s = S.shotPool.length ? S.shotPool.pop() : {};
  s.k = k; s.x = x; s.y = y;
  s.tg = tg; s.tgId = tg.id; s.tx = tg.x; s.ty = tg.y;
  s.sp = k === 'mage' ? COMBAT.mageShotSpeed : COMBAT.shotSpeed;
  s.dm = dm; s.pierce = pierce; s.r = r; s.a = 0; s.dead = false;
  S.shots.push(s);
}

/** Chaque héros attaque seul la cible la plus proche à sa portée ; le clerc soigne d'abord. */
export function heroesAttack(S, dt) {
  const H = S.heroes, cnt = S.cnt;
  for (let i = 0; i < H.length; i++) {
    const h = H[i], c = CLASSES[h.cls];
    h.cd -= dt * S.mods.rate;
    if (h.cd > 0) continue;
    const m = synergyMultiplier(cnt[h.cls]) * S.mods.dmg, dm = c.dmg * m;
    if (h.cls === 'cleric') {
      let low = null;
      for (let j = 0; j < H.length; j++) {
        const o = H[j];
        if (o.hp < o.max && (low === null || o.hp / o.max < low.hp / low.max)) low = o;
      }
      if (low) {
        const amt = COMBAT.healBase * m;
        if (cnt.cleric >= 3) {
          for (let j = 0; j < H.length; j++) { const o = H[j]; if (o.hp < o.max) heal(S, o, amt); }
        } else heal(S, low, amt);
        h.cd = c.cd;
        continue;
      }
    }
    const tg = nearest(S, h.vx, h.vy, c.rng);
    if (!tg) { h.cd = COMBAT.retarget; continue; }
    h.cd = c.cd;
    if (h.cls === 'knight') {
      hurt(S, tg, dm);
      emit(S, EV.slash, tg.x, tg.y);
      emit(S, EV.hitSound);
    } else {
      fire(S, h.cls, h.vx, h.vy, tg, dm, h.cls === 'archer' && cnt.archer >= 3 ? 1 : 0, cnt.mage >= 3 ? POWERS.mageRadiusBig : COMBAT.mageRadius);
    }
  }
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
    if (alive(s)) { s.tx = s.tg.x; s.ty = s.tg.y; }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), st = s.sp * dt;
    s.a = Math.atan2(dy, dx);
    if (d <= st + 0.15) {
      s.dead = true;
      if (s.k === 'mage') {
        const E = S.en;
        for (let j = 0; j < E.length; j++) { const e = E[j]; if (Math.hypot(e.x - s.tx, e.y - s.ty) < s.r) hurt(S, e, s.dm); }
        emit(S, EV.ring, s.tx, s.ty, s.r);
      } else if (alive(s)) {
        hurt(S, s.tg, s.dm);
        emit(S, EV.hitSound);
        if (s.pierce) {
          const o = nearest(S, s.tx, s.ty, POWERS.bounceRange, s.tg);
          if (o) fire(S, s.k, s.tx, s.ty, o, s.dm * POWERS.bounceDamage, 0, s.r);
        }
      }
    } else {
      s.x += (dx / d) * st;
      s.y += (dy / d) * st;
    }
  }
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
  let w = 0;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    if (e.hp <= 0) {
      S.kills++;
      S.score += e.pts;
      emit(S, EV.kill, e.x, e.y, 0, e.type, e.boss);
      S.enPool.push(e);
    } else E[w++] = e;
  }
  E.length = w;
  const H = S.heroes;
  let lost = false;
  for (let i = H.length - 1; i >= 0; i--) {
    const h = H[i];
    if (h.hp <= 0) {
      emit(S, EV.heroDie, h.vx, h.vy - 0.4, 0, h.cls);
      H.splice(i, 1);
      lost = true;
    }
  }
  return lost;
}
