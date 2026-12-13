// Réactions en chaîne (1.7.0, tranche 4 du spectacle). PUR comme le reste du cœur : le
// hasard ne sert pas ici, tout suit la position des monstres. Une chaîne s'ouvre quand la
// tuile d'une classe est cerclée de cuivre (synergyLevel 3 : un héros de palier 2 ou plus) ;
// alors un monstre tué par cette classe déclenche la sienne (voir CHAINES).
//
// Qui a tué : hurt() recopie S.par (classe qui frappe en ce moment), S.chId (chaîne en
// cours) et S.gen (rang) dans le monstre. heroesAttack, updateShots et les chaînes posent
// S.par ; tout le reste (pouvoirs, traîne, épines, encerclement) le laisse à '' : pas de chaîne.
import { CHAINES, COMBAT, ENEMIES, RECUL } from './balance.js';
import { emit, EV } from './events.js';
import { synergyLevel, synergyMultiplier } from './synergies.js';
import { hpScale } from './waves.js';
import { fire, hurt } from './combat.js';

/** La chaîne d'une classe est ouverte : sa tuile est cerclée de cuivre. */
export const chaineOuverte = (S, cls) => CHAINES.actif && (S.cnt[cls] || 0) >= CHAINES.seuil && synergyLevel(S.cnt[cls] || 0, Math.max(1, S.top[cls] || 0)) === 3;

/** Nombre de rangs d'une chaîne : un de plus avec un héros de palier 3. */
export const limiteRebonds = (S, cls) => (S.top[cls] >= 3 ? CHAINES.rebondsP3 : CHAINES.rebonds);

/** La force d'une chaîne suit le monstre qui meurt (1 = un slime de la vague). */
export const poids = (S, e) => Math.min(CHAINES.poidsMax, Math.max(CHAINES.poidsMin, e.max / (ENEMIES.slime.hp * hpScale(S.wave))));

/** Frappe au nom d'une chaîne : les morts qu'elle fait continuent la chaîne. */
function frappe(S, v, d, cls, id, gen, ax = null, ay = null) {
  const par = S.par, ch = S.chId, g = S.gen;
  const t = S.parT;
  S.par = cls; S.parT = 9; S.chId = id; S.gen = gen;
  hurt(S, v, d, false, ax, ay);
  S.par = par; S.parT = t; S.chId = ch; S.gen = g;
}

/**
 * Appelé par reap() pour un monstre mort. Rend true si la chaîne a tué quelqu'un (reap
 * refait alors un passage pour ne laisser aucun mort dans l'arène).
 */
export function chaine(S, e) {
  const cls = e.par;
  if (!cls || !chaineOuverte(S, cls)) return false;
  const gen = e.gen || 0;
  // Le premier mort doit venir d'un héros assez fort ; ensuite la chaîne porte seule.
  if (gen === 0 && !e.chId && (e.parT || 1) < CHAINES.palier) return false;
  const id = e.chId || ++S.chaineN;
  const p = poids(S, e), E = S.en;
  let tue = false;
  if (cls === 'mage') {
    if (gen > limiteRebonds(S, cls)) return false;
    if (gen === 0) return explose(S, e.x, e.y, e.max, p, id, 0);
    // Un voisin tué par l'explosion éclate à son tour, un instant plus tard (updateChaines).
    const o = S.echoPool.length ? S.echoPool.pop() : {};
    o.x = e.x; o.y = e.y; o.max = e.max; o.p = p; o.id = id; o.gen = gen; o.t = CHAINES.mage.delai;
    S.echos.push(o);
    return false;
  } else if (cls === 'archer') {
    if (gen >= limiteRebonds(S, cls)) return false;
    const C = CHAINES.archer;
    let b = null, bd = C.portee;
    for (let i = 0; i < E.length; i++) {
      const v = E[i];
      if (v === e || v.hp <= 0 || v.chId === id) continue;
      const dd = Math.hypot(v.x - e.x, v.y - e.y) - (v.sz - 1) * 0.5;
      if (dd <= bd) { bd = dd; b = v; }
    }
    if (!b) return false;
    b.chId = id; // déjà visé : une autre flèche de la même chaîne ira ailleurs
    const s = fire(S, 'archer', e.x, e.y, b, Math.max(1, (e.lastD || 1) * C.garde), 0, 0, true, false, true);
    s.chId = id; s.gen = gen + 1; s.trait = true; s.t = 9;
    emit(S, EV.chaine, e.x, e.y, 6, cls, false, gen);
  } else if (cls === 'knight') {
    if (gen > 0) return false; // une onde ne tue pas : elle ne se propage pas
    const C = CHAINES.knight, r = C.r0 + C.rK * Math.sqrt(p);
    emit(S, EV.chaine, e.x, e.y, Math.round(r * 10), cls, false, 0);
    for (let i = 0; i < E.length; i++) {
      const v = E[i];
      if (v === e || v.hp <= 0) continue;
      const dx = v.x - e.x, dy = v.y - e.y, L = Math.hypot(dx, dy);
      if (L - (v.sz - 1) * 0.5 > r) continue;
      v.sonne = Math.max(v.sonne || 0, C.sonne * (v.boss ? RECUL.chef : 1));
      if (L > 1e-6) { v.kb = Math.max(v.kb || 0, C.recul * (v.boss ? RECUL.chef : 1)); v.kbx = dx / L; v.kby = dy / L; }
    }
  } else if (cls === 'cleric') {
    if (gen > 0 || !S.heroes.length) return false;
    const m = synergyMultiplier(S.cnt.cleric) * S.mods.dmg;
    const l = S.lueurPool.length ? S.lueurPool.pop() : {};
    l.x = e.x; l.y = e.y; l.amt = CHAINES.cleric.soin * COMBAT.healBase / 2 * p * m; l.dead = false; l.h = blesse(S);
    S.lueurs.push(l);
    emit(S, EV.chaine, e.x, e.y, 6, cls, false, 0);
  }
  return tue;
}

/** Une explosion de mage au rang gen : rend true si elle a tué. */
function explose(S, x, y, max, p, id, gen) {
  const C = CHAINES.mage, r = C.r0 + C.rK * Math.sqrt(p), d = Math.max(1, C.part * max), E = S.en;
  emit(S, EV.chaine, x, y, Math.round(r * 10), 'mage', false, gen);
  if (gen >= limiteRebonds(S, 'mage')) return false; // le dernier rang éclate sans rien toucher
  let tue = false;
  for (let i = 0; i < E.length; i++) {
    const v = E[i];
    if (v.hp <= 0 || v.chId === id) continue;
    if (Math.hypot(v.x - x, v.y - y) - (v.sz - 1) * 0.5 > r) continue;
    frappe(S, v, d, 'mage', id, gen + 1, x, y);
    if (v.hp <= 0) tue = true;
  }
  return tue;
}

/** Le héros le plus blessé (en part de sa vie), ou le meneur. */
function blesse(S) {
  let low = S.heroes[0];
  for (const o of S.heroes) if (o.hp / o.max < low.hp / low.max) low = o;
  return low;
}

/** Les lueurs du clerc filent vers leur héros et le soignent en arrivant. */
export function updateChaines(S, dt) {
  // Les explosions en attente (mage) : chacune éclate à son tour ; reap ramasse ses morts.
  const O = S.echos;
  for (let i = 0; i < O.length; i++) { const o = O[i]; o.t -= dt; if (o.t <= 0) { o.dead = true; explose(S, o.x, o.y, o.max, o.p, o.id, o.gen); } else o.dead = false; }
  let k = 0;
  for (let i = 0; i < O.length; i++) { const o = O[i]; if (o.dead) S.echoPool.push(o); else O[k++] = o; }
  O.length = k;
  const L = S.lueurs, H = S.heroes;
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    if (!H.includes(l.h)) { if (!H.length) { l.dead = true; continue; } l.h = blesse(S); }
    const dx = l.h.vx - l.x, dy = l.h.vy - l.y, d = Math.hypot(dx, dy), st = CHAINES.cleric.vitesse * dt;
    if (d <= st + 0.2) {
      l.dead = true;
      l.h.hp = Math.min(l.h.max, l.h.hp + l.amt);
      emit(S, EV.heal, l.h.vx, l.h.vy - 0.5, Math.max(1, Math.round(l.amt)));
    } else { l.x += (dx / d) * st; l.y += (dy / d) * st; }
  }
  let w = 0;
  for (let i = 0; i < L.length; i++) { const l = L[i]; if (l.dead) { l.h = null; S.lueurPool.push(l); } else L[w++] = l; }
  L.length = w;
}
