// Super pouvoirs : les monstres lâchent des gemmes, un héros qui passe dessus la
// ramasse, une jauge commune se remplit ; pleine, une classe présente dans la file
// lance son pouvoir, dont la force dépend de son meilleur palier (S.top).
// Pur et déterministe, comme le reste du cœur : le hasard passe par S.rng.
import { ENEMIES, SUPER, TOKENS, WAVES } from './balance.js';
import { emit, EV } from './events.js';
import { essaim, hpScale, waveCount } from './waves.js';
import { hurt } from './combat.js';

/** Les pouvoirs, par classe puis par palier (1 à 3). Les noms sont dans texts.js. */
export const SUPER_KEYS = { knight: ['rempart', 'charge', 'forteresse'], archer: ['volee', 'pluie', 'tempete'], mage: ['boule', 'embrasement', 'meteores'], cleric: ['soin', 'resurrection', 'sanctuaire'] };

/** L'unité de dégâts : les PV d'un slime à la vague en cours (les pouvoirs suivent la courbe). */
const unit = (S) => ENEMIES.slime.hp * hpScale(S.wave);

/** Un coup de pouvoir ; un chef perd une PART de ses PV max à la place. */
function blow(S, e, d, bossShare) {
  if (e.hp <= 0) return;
  hurt(S, e, e.boss ? e.max * bossShare : d);
}

// ---------- Gemmes ----------
/** Un monstre vient de tomber : peut-être une gemme (un chef en lâche plusieurs). */
export function dropGem(S, e) {
  let n = 0;
  if (e.boss) n = SUPER.bossGems;
  else {
    // Un fretin vaut sa part de l'essaim : les gemmes d'une vague ne changent pas (1.6.0).
    const poids = ENEMIES[e.type].fretin ? WAVES.fretinCout / essaim(S.wave) : SUPER.dropWeight[e.type] || 1;
    if (S.rng() < Math.min(1, (SUPER.gemsPerWave / waveCount(S.wave)) * poids)) n = 1;
  }
  for (let i = 0; i < n && S.gems.length < SUPER.maxGems; i++) {
    S.gems.push({ x: e.x + (n > 1 ? (i - (n - 1) / 2) * 0.6 : 0), y: e.y, t: 0 });
  }
}

/** Une gemme rejoint la jauge (n = la jauge après coup). */
function collect(S, g) {
  if (S.gauge < SUPER.gauge) S.gauge++;
  S.gemsTaken++;
  emit(S, EV.gem, g.x, g.y, S.gauge);
}

/** À la fin d'une vague, les gemmes restées au sol rejoignent la jauge (la dernière tuerie ne se perd pas). */
export function sweepGems(S) {
  for (const g of S.gems) collect(S, g);
  S.gems.length = 0;
}

// ---------- Lancer ----------
/** La classe peut-elle lancer ? (jauge pleine, au moins un héros d'elle dans la file) */
export const canSuper = (S, cls) => S.phase === 'play' && S.gauge >= SUPER.gauge && S.cnt[cls] > 0;

/** Lance le pouvoir de la classe au palier de son meilleur héros. Renvoie true s'il part. */
export function useSuper(S, cls) {
  if (!canSuper(S, cls)) return false;
  const tier = Math.max(1, Math.min(3, S.top[cls] || 1)), U = unit(S), P = SUPER, H = S.heroes, L = H[0];
  S.gauge = 0;
  S.supers++;
  emit(S, EV.super, L.vx, L.vy, tier, cls);
  const alive = S.en.filter((e) => e.hp > 0);
  if (cls === 'knight') {
    S.shield = Math.max(S.shield, tier === 3 ? P.fortShield : P.shield);
    if (tier === 2) { S.charge = P.charge; S.chargeHit = new Set(); }
    if (tier === 3) {
      for (const e of alive) {
        const dx = e.x - L.vx, dy = e.y - L.vy, d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d) * P.fortPush; e.y += (dy / d) * P.fortPush;
        e.x = Math.min(S.cols - 0.3, Math.max(0.3, e.x)); e.y = Math.min(S.rows - 0.3, Math.max(0.3, e.y));
        blow(S, e, P.fortDmg * U, P.fortBoss);
      }
      emit(S, EV.shock, L.vx, L.vy);
    }
  } else if (cls === 'archer') {
    if (tier === 1) {
      alive.sort((a, b) => Math.hypot(a.x - L.vx, a.y - L.vy) - Math.hypot(b.x - L.vx, b.y - L.vy));
      alive.slice(0, P.volley).forEach((e, i) => arrow(S, e, P.volleyDmg * U, P.arrowBoss, P.arrowDelay + i * 0.05));
    } else if (tier === 2) {
      for (const e of alive) arrow(S, e, P.rainDmg * U, P.arrowBoss, P.arrowDelay + S.rng() * P.rainSpread);
    } else { S.storm = P.storm; S.stormT = 0; }
  } else if (cls === 'mage') {
    if (tier === 1) {
      const tg = densest(S, alive, P.fireballR);
      if (tg) { blast(S, 'boule', tg.x, tg.y, P.fireballTime, P.fireballR, P.fireballDmg * U, P.fireballBoss, L.vx, L.vy); emit(S, EV.fireball, L.vx, L.vy, Math.round(P.fireballTime * 1000)); }
    } else if (tier === 2) {
      // Une vague de feu part du meneur : chaque monstre s'embrase quand elle l'atteint.
      for (const e of alive) { e.fireWait = Math.hypot(e.x - L.vx, e.y - L.vy) / P.blazeSpeed; e.fire = P.blazeTime; e.fireDps = (e.boss ? e.max * P.blazeBoss : P.blazeDmg * U) / P.blazeTime; }
    } else {
      // Les météores tombent sur les monstres (les plus gros groupes d'abord), puis au hasard.
      const pts = [], pool = alive.slice();
      for (let i = 0; i < P.meteors && pool.length; i++) {
        const tg = densest(S, pool, P.meteorR);
        pts.push([tg.x, tg.y]);
        for (let j = pool.length - 1; j >= 0; j--) if (Math.hypot(pool[j].x - tg.x, pool[j].y - tg.y) < P.meteorR) pool.splice(j, 1);
      }
      while (pts.length < P.meteors) pts.push([1 + S.rng() * (S.cols - 2), 1 + S.rng() * (S.rows - 2)]);
      pts.forEach(([x, y], i) => blast(S, 'meteore', x, y, P.meteorTime + i * P.meteorGap, P.meteorR, P.meteorDmg * U, P.meteorBoss));
    }
  } else {
    healAll(S);
    if (tier >= 2) {
      const n = tier === 2 ? 1 : P.sanctuary;
      for (let i = 0; i < n && S.fallen.length && H.length + S.revive.length < TOKENS.maxHeroes; i++) {
        const f = S.fallen.pop();
        S.revive.push({ cls: f.cls, tier: f.tier, t: P.reviveDelay + i * 0.3, full: true });
      }
    }
    if (tier === 3) S.shield = Math.max(S.shield, P.shield);
  }
  return true;
}

function arrow(S, e, d, bossShare, t) {
  S.hits.push({ e, id: e.id, d, boss: bossShare, t });
  emit(S, EV.arrowRain, e.x, e.y, Math.round(t * 1000));
}

function blast(S, k, x, y, t, r, d, boss, sx = x, sy = y) {
  S.blasts.push({ k, x, y, t, t0: t, r, d, boss, sx, sy });
}

/** Le monstre qui a le plus de voisins dans le rayon r (le chef compte triple). */
function densest(S, list, r) {
  let best = null, bn = -1;
  for (const a of list) {
    let n = 0;
    for (const b of list) if (Math.hypot(a.x - b.x, a.y - b.y) < r) n += b.boss ? 3 : 1;
    if (n > bn) { bn = n; best = a; }
  }
  return best;
}

function healAll(S) {
  for (const h of S.heroes) if (h.hp < h.max) { const a = h.max - h.hp; h.hp = h.max; emit(S, EV.heal, h.vx, h.vy - 0.5, Math.round(a)); }
}

// ---------- Chaque pas de logique ----------
export function updateSupers(S, dt) {
  const P = SUPER, H = S.heroes;
  S.shield = Math.max(0, S.shield - dt);
  S.charge = Math.max(0, S.charge - dt);

  // Gemmes : un héros passe dessus, elle file dans la jauge ; trop vieille, elle s'éteint.
  for (let i = S.gems.length - 1; i >= 0; i--) {
    const g = S.gems[i];
    g.t += dt;
    let taken = false;
    for (let j = 0; j < H.length && !taken; j++) if (Math.abs(H[j].vx - g.x) < P.pickup && Math.abs(H[j].vy - g.y) < P.pickup) taken = true;
    if (taken) { collect(S, g); S.gems.splice(i, 1); } else if (g.t > P.gemLife) S.gems.splice(i, 1);
  }

  // Charge : tout monstre touché par la file est écrasé (un chef perd une part, une fois).
  if (S.charge > 0) {
    for (const e of S.en) {
      if (e.hp <= 0) continue;
      for (const h of H) {
        if (Math.hypot(h.vx - e.x, h.vy - e.y) > P.chargeReach + (e.sz - 1) * 0.5) continue;
        if (!e.boss) hurt(S, e, e.hp);
        else if (!S.chargeHit.has(e.id)) { S.chargeHit.add(e.id); hurt(S, e, e.max * P.chargeBoss); }
        break;
      }
    }
  }

  // Flèches en vol.
  for (let i = S.hits.length - 1; i >= 0; i--) {
    const a = S.hits[i];
    a.t -= dt;
    if (a.t > 0) continue;
    S.hits.splice(i, 1);
    if (a.e.id === a.id) blow(S, a.e, a.d, a.boss);
  }

  // Tempête : il pleut des flèches sur tout le monde, et tout le monde ralentit.
  if (S.storm > 0) {
    S.storm -= dt;
    S.stormT -= dt;
    if (S.stormT <= 0) {
      S.stormT = P.stormTick;
      for (const e of S.en) if (e.hp > 0) { e.slowT = P.stormTick + 0.2; arrow(S, e, P.stormDmg * unit(S), P.stormBoss, S.rng() * 0.2); }
    }
  }

  // Boule de feu et météores : l'impact, après l'ombre.
  for (let i = S.blasts.length - 1; i >= 0; i--) {
    const b = S.blasts[i];
    b.t -= dt;
    if (b.t > 0) continue;
    S.blasts.splice(i, 1);
    for (const e of S.en) if (e.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) < b.r + (e.sz - 1) * 0.5) blow(S, e, b.d, b.boss);
    emit(S, EV.impact, b.x, b.y, b.r, b.k);
  }

  // Embrasement : la brûlure.
  for (const e of S.en) {
    if (e.slowT > 0) e.slowT -= dt;
    if (e.scorch > 0) e.scorch -= dt;
    if (!(e.fire > 0) || e.hp <= 0) continue;
    if (e.fireWait > 0) { e.fireWait -= dt; continue; }
    const d = Math.min(e.fire, dt);
    e.fire -= d;
    e.hp -= e.fireDps * d;
    e.burnAcc = (e.burnAcc || 0) + e.fireDps * d;
    if (e.burnAcc >= 1 || e.hp <= 0 || e.fire <= 0) { const n = e.burnAcc; e.burnAcc = 0; e.fl = 0.08; emit(S, EV.dmg, e.x, e.y - 0.4, Math.max(1, Math.round(n))); }
    if (e.fire <= 0 && e.hp > 0) e.scorch = P.scorch;
  }
}

/** Un héros tombe (au combat ou contre un mur) : le clerc pourra le relever. */
export function remember(S, h) {
  S.fallen.push({ cls: h.cls, tier: h.tier });
  if (S.fallen.length > SUPER.fallenMax) S.fallen.shift();
}
