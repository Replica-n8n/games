// Dessin d'une image de la partie. Ne modifie JAMAIS la partie.
import { GEM, SPR, SPW, VUE, VUEW, NUIT, spriteKey } from './sprites.js';
import { lumieres } from './lumieres.js';
import { peindreLumiere } from './lumiere.js';
import { drawFx, drawSol, view, fxLumieres } from './fx.js';
import { paintFloor } from './floor.js';
import { animerDecor, feuxDecor } from './village.js';
import { poseMonstre, griffure, poussiere, dessinerPoussiere, ANIM } from './anim.js';
import { CHEFS, FROG } from '../core/balance.js';
import { CLASS_COLORS } from './pixels.js';

/** @type {HTMLCanvasElement} */
let cv;
/** @type {CanvasRenderingContext2D} */
let ctx;
const floorC = document.createElement('canvas');
let T = 24, dpr = 1, cols = 13, rows = 19, world = -1;

export function initRender(canvas) {
  cv = canvas;
  ctx = cv.getContext('2d');
}

/** Ajuste la toile (w = numéro du monde) à la place disponible ; le sol est repeint seulement si besoin. */
export function layout(box, c, r, w) {
  const nd = Math.min(window.devicePixelRatio || 1, 3);
  const nT = Math.max(10, Math.floor(Math.min((box.width - 16) / c, (box.height - 20) / r)));
  if (nT === T && nd === dpr && c === cols && r === rows && w === world && floorC.width) return;
  T = nT; dpr = nd; cols = c; rows = r; world = w;
  cv.width = Math.round(T * cols * dpr);
  cv.height = Math.round(T * rows * dpr);
  cv.style.width = T * cols + 'px';
  cv.style.height = T * rows + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  paintFloor(floorC, { cols, rows, T, dpr, world });
}

/** Repeint le sol tout de suite (bancs et planches : une variante du décor vient de changer). */
export function repeindreSol() { if (floorC.width) paintFloor(floorC, { cols, rows, T, dpr, world }); }

/** Où regarde chaque héros : gardé ici, l'état du jeu n'en sait rien. */
const REGARD = new WeakMap();

/** Un sprite dont le DESSIN (16 px sur 18) fait sc case. */
function spr(img, cx, cy, sc, c = ctx) {
  const s = T * sc * 18 / 16;
  c.drawImage(img, Math.round(cx * T - s / 2), Math.round(cy * T - s / 2), Math.round(s), Math.round(s));
}
/** Comme spr, étiré de sx × sy, les pieds restant posés. */
function sprEtire(img, cx, cy, sc, sx, sy) {
  if (sx === 1 && sy === 1) { spr(img, cx, cy, sc); return; }
  const s = T * sc * 18 / 16, w = s * sx, h = s * sy;
  ctx.drawImage(img, Math.round(cx * T - w / 2), Math.round(cy * T + s / 2 - h), Math.round(w), Math.round(h));
}
function shadow(cx, cy, w) {
  ctx.fillStyle = '#0007';
  ctx.beginPath();
  ctx.ellipse(cx * T, (cy + 0.36 * w) * T, T * 0.32 * w, T * 0.09 * w, 0, 0, 7);
  ctx.fill();
}
/** Deux étoiles jaunes qui tournent (immobiles en animations réduites) : un monstre sonné. */
function etoiles(cx, cy, now, ph) {
  const a = view.reduced ? 0 : now * 7 + ph, s = Math.max(2, Math.round(T * 0.13));
  for (let k = 0; k < 2; k++) {
    const x = cx + Math.cos(a + k * Math.PI) * 0.28, y = cy + Math.sin(a + k * Math.PI) * 0.08;
    ctx.fillStyle = '#0c0918'; ctx.fillRect(Math.round(x * T - s / 2) - 1, Math.round(y * T - s / 2) - 1, s + 2, s + 2);
    ctx.fillStyle = '#ffe27a'; ctx.fillRect(Math.round(x * T - s / 2), Math.round(y * T - s / 2), s, s);
  }
}
/** Une case qui brûle (le pillard) : braises au sol et trois flammes ; elles faiblissent à la fin. */
function braise(b, now) {
  const x = b.x * T, y = b.y * T, f = Math.min(1, b.t / 1.2), r = view.reduced;
  ctx.fillStyle = '#2a1408cc'; ctx.fillRect(x + T * 0.06, y + T * 0.06, T * 0.88, T * 0.88);
  ctx.fillStyle = '#e8401f'; ctx.fillRect(x + T * 0.15, y + T * 0.6, T * 0.7, T * 0.22);
  for (let k = 0; k < 3; k++) {
    const fx = x + T * (0.22 + k * 0.28), h = T * f * (0.42 + (r ? 0.1 : 0.14 * Math.sin(now * 14 + k * 2.1 + b.x)) + (k === 1 ? 0.18 : 0));
    ctx.fillStyle = '#ff9a3c'; ctx.fillRect(fx - T * 0.09, y + T * 0.78 - h, T * 0.18, h);
    ctx.fillStyle = '#ffe58a'; ctx.fillRect(fx - T * 0.04, y + T * 0.78 - h * 0.6, T * 0.08, h * 0.6);
  }
}
/** La torche du pillard en vol : un manche et sa flamme, qui tournent. */
function torcheVol(x, y, a) {
  ctx.save();
  ctx.translate(x * T, y * T); ctx.rotate(a);
  ctx.fillStyle = '#1b1424'; ctx.fillRect(-T * 0.08, -T * 0.05, T * 0.16, T * 0.5);
  ctx.fillStyle = '#8a5a38'; ctx.fillRect(-T * 0.05, -T * 0.02, T * 0.1, T * 0.45);
  ctx.fillStyle = '#e8401f'; ctx.fillRect(-T * 0.14, -T * 0.32, T * 0.28, T * 0.3);
  ctx.fillStyle = '#ffb347'; ctx.fillRect(-T * 0.09, -T * 0.28, T * 0.18, T * 0.2);
  ctx.fillStyle = '#ffe58a'; ctx.fillRect(-T * 0.04, -T * 0.22, T * 0.08, T * 0.1);
  ctx.restore();
}
function bar(cx, cy, f, col) {
  const w = T * 0.7, h = Math.max(2, T * 0.09);
  ctx.fillStyle = '#000b';
  ctx.fillRect(cx * T - w / 2 - 1, cy * T - 1, w + 2, h + 2);
  ctx.fillStyle = col;
  ctx.fillRect(cx * T - w / 2, cy * T, w * Math.max(0, f), h);
}

/**
 * @param S la partie, ou null (menu : le sol seul)
 * @param lead millisecondes de jeu écoulées depuis le dernier pas de logique,
 *   pour que le cortège glisse aussi entre deux pas de logique
 */
export function drawFrame(S, lead, now) {
  const W = cols * T, Hh = rows * T;
  ctx.save();
  ctx.clearRect(0, 0, W, Hh);
  if (view.shake > 0) ctx.translate((Math.random() - 0.5) * T * view.shake * 1.2, (Math.random() - 0.5) * T * view.shake * 1.2);
  ctx.drawImage(floorC, 0, 0, W, Hh);
  animerDecor(ctx, T, now, view.reduced, cols, rows);
  if (!S) { drawFx(ctx, T); ctx.restore(); return; }
  // Ce qui se dessine APRÈS la nuit, pour rester lisible : barres, couronne, flèche, yeux.
  const apres = [];
  const H = S.heroes, playing = S.phase === 'play';
  const tt = playing ? Math.min(1, Math.max(0, (S.acc + lead) / S.step)) : Math.min(1, Math.max(0, S.acc / S.step));

  for (const t of S.tok) {
    const p = 0.5 + 0.5 * Math.sin(t.t * 5);
    ctx.strokeStyle = '#f5c542';
    ctx.globalAlpha = 0.35 + 0.5 * p;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc((t.x + 0.5) * T, (t.y + 0.5) * T, T * 0.47, 0, 7); ctx.stroke();
    ctx.globalAlpha = 0.18; ctx.fillStyle = '#f5c542'; ctx.fill();
    ctx.globalAlpha = 1;
    spr(SPR[t.cls], t.x + 0.5, t.y + 0.5 - 0.06 * p, 0.72);
  }

  // Les gemmes au sol : elles sautillent, et clignotent avant de s'éteindre.
  for (const g of S.gems) {
    if (g.t > 9 && Math.floor(g.t * 6) % 2) continue;
    const pop = Math.min(1, g.t / 0.25), b = Math.sin(g.t * 5) * 0.05 - (1 - pop) * 0.4, u = Math.max(2, Math.round(T / 9));
    ctx.fillStyle = '#0006'; ctx.fillRect(g.x * T - 3 * u, g.y * T + 2.5 * u, 6 * u, u);
    ctx.drawImage(GEM, Math.round(g.x * T - 4 * u), Math.round((g.y + b) * T - 4.5 * u), 8 * u, 7 * u);
  }
  drawSol(ctx, T);
  // Météores : l'ombre grandit avant l'impact.
  for (const b of S.blasts) {
    if (b.k !== 'meteore') continue;
    const f = 1 - Math.max(0, b.t) / b.t0;
    ctx.fillStyle = 'rgba(0,0,0,' + (0.15 + f * 0.4) + ')';
    ctx.beginPath(); ctx.ellipse(b.x * T, b.y * T, T * b.r * (0.3 + f * 0.7), T * b.r * (0.15 + f * 0.35), 0, 0, 7); ctx.fill();
  }

  // Le pillard (1.8.0) : les cases qui brûlent, au sol ; la case visée par une torche en vol.
  for (const br of S.braises) braise(br, now);
  for (const t of S.torches) {
    const f = Math.min(1, t.t / CHEFS.pillard.vol), cx = (t.cx + 0.5) * T, cy = (t.cy + 0.5) * T;
    ctx.strokeStyle = '#ff7a2a'; ctx.lineWidth = Math.max(2, T / 10);
    ctx.globalAlpha = 0.5 + 0.5 * f;
    ctx.strokeRect(t.cx * T + T * 0.1, t.cy * T + T * 0.1, T * 0.8, T * 0.8);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e8401f44'; ctx.beginPath(); ctx.ellipse(cx, cy + T * 0.2, T * 0.35 * f, T * 0.15 * f, 0, 0, 7); ctx.fill();
    // La torche tourne en l'air, au-dessus de tout (après la nuit).
    const x = t.x0 + (t.cx + 0.5 - t.x0) * f, y = t.y0 + (t.cy + 0.5 - t.y0) * f - Math.sin(f * Math.PI) * 1.6, a = view.reduced ? 0.6 : f * 9;
    apres.push(() => torcheVol(x, y, a));
  }

  // Flèche de la prochaine direction, devant le meneur.
  if (H.length && playing) {
    const L = H[0], d = S.q[0] || S.dir;
    const lx = L.px + (L.x - L.px) * tt + 0.5, ly = L.py + (L.y - L.py) * tt + 0.5;
    const ax = lx + d.x * 0.72, ay = ly + d.y * 0.72;
    apres.push(() => {
      ctx.fillStyle = '#f5c54288';
      ctx.beginPath();
      ctx.moveTo((ax + d.x * 0.16) * T, (ay + d.y * 0.16) * T);
      ctx.lineTo((ax - d.y * 0.14) * T, (ay + d.x * 0.14) * T);
      ctx.lineTo((ax + d.y * 0.14) * T, (ay - d.x * 0.14) * T);
      ctx.fill();
    });
  }

  // La traîne : les dernières cases quittées par la queue, qui ferment aussi la boucle.
  for (let k = 0; k < S.trail.length; k++) {
    const n = S.trail.length, c = S.trail[k], x = (c % S.cols + 0.5) * T, y = (Math.floor(c / S.cols) + 0.5) * T;
    const s = T * (0.2 - (k / n) * 0.09) * (S.flame ? 1.4 + 0.3 * Math.sin(now * 12 + k) : 1);
    ctx.globalAlpha = 0.6 - (k / n) * 0.4;
    // Flamboyant : la traîne est un ruban de feu.
    ctx.fillStyle = S.flame ? (k % 2 ? '#ff9a3c' : '#ffd84a') : '#ffe27a';
    ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (let i = H.length - 1; i >= 0; i--) {
    const h = H[i], x = h.px + (h.x - h.px) * tt + 0.5, y = h.py + (h.y - h.py) * tt + 0.5;
    // La force se voit : synergie (2 d'une classe) = socle de sa couleur ; palier 2 = halo
    // d'or qui bat ; palier 3 = grand halo de sa couleur cerclé d'or.
    const n = S.cnt[h.cls], tier = h.tier;
    if (n >= 2 || tier > 1) {
      const p = tier > 1 ? 0.5 + 0.5 * Math.sin(now * 5 + i * 0.7) : 0, big = tier >= 3 ? 1.25 : 1;
      ctx.fillStyle = tier === 2 ? '#ffd84a' : CLASS_COLORS[h.cls];
      ctx.globalAlpha = tier > 1 ? 0.3 + 0.22 * p : 0.3;
      ctx.beginPath(); ctx.ellipse(x * T, (y + 0.3) * T, T * (0.44 + 0.06 * p) * big, T * (0.2 + 0.03 * p) * big, 0, 0, 7); ctx.fill();
      if (tier >= 3) { ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = Math.max(1.5, T / 14); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    shadow(x, y, tier >= 3 ? 1.15 : 1);
    const bob = Math.sin(now * 8 + i) * 0.03, key = spriteKey(h.cls, tier);
    // Il regarde où il va (le dernier sens reste quand il ne bouge pas) et change de pied à chaque case.
    const dx = h.x - h.px, dy = h.y - h.py;
    if (dx || dy) REGARD.set(h, dx > 0 ? 'cote' : dx < 0 ? 'coteG' : dy < 0 ? 'dos' : 'face');
    const vues = (h.fl > 0 ? VUEW : VUE)[key];
    spr(vues ? vues[REGARD.get(h) || 'face'][(h.x + h.y) & 1] : h.fl > 0 ? SPW[key] : SPR[key], x, y - 0.06 + bob, tier >= 3 ? 1.02 : tier === 2 ? 0.94 : 0.86);
    if (i === 0) apres.push(() => {
      // La couronne du meneur.
      const c = x * T, top = (y - 0.52 + bob) * T, u = T / 16;
      ctx.fillStyle = '#f5c542';
      ctx.fillRect(c - 3 * u, top, 6 * u, 1.6 * u);
      ctx.fillRect(c - 3 * u, top - 1.6 * u, 1.4 * u, 1.6 * u);
      ctx.fillRect(c - 0.7 * u, top - 2 * u, 1.4 * u, 2 * u);
      ctx.fillRect(c + 1.6 * u, top - 1.6 * u, 1.4 * u, 1.6 * u);
    });
    if (h.hp < h.max) apres.push(() => bar(x, y + 0.44, h.hp / h.max, '#7dff9a'));
    // Rempart : un bouclier d'or sur chaque héros (il clignote quand il va tomber).
    if (S.shield > 0 && (S.shield > 0.7 || Math.floor(now * 8) % 2)) {
      ctx.strokeStyle = '#ffd84a'; ctx.globalAlpha = 0.55 + 0.25 * Math.sin(now * 12); ctx.lineWidth = Math.max(2, T / 10);
      ctx.beginPath(); ctx.arc(x * T, y * T, T * 0.55, 0, 7); ctx.stroke();
      ctx.globalAlpha = 0.12; ctx.fillStyle = '#ffd84a'; ctx.fill(); ctx.globalAlpha = 1;
    }
    // Charge : des traits de vitesse derrière chaque héros.
    if (S.charge > 0) {
      const ddx = h.x - h.px, ddy = h.y - h.py;
      ctx.strokeStyle = '#e8ecf5aa'; ctx.lineWidth = Math.max(1.5, T / 14);
      for (const o of [-0.25, 0, 0.25]) { ctx.beginPath(); ctx.moveTo((x - ddx * 0.3 - ddy * o) * T, (y - ddy * 0.3 + ddx * o) * T); ctx.lineTo((x - ddx * 0.9 - ddy * o) * T, (y - ddy * 0.9 + ddx * o) * T); ctx.stroke(); }
    }
  }

  if (ANIM.variante === 'b') dessinerPoussiere(ctx, T, now);
  for (const e of S.en) {
    const sc = e.sz > 1 ? 1.7 : e.type === 'bat' || e.type === 'wisp' ? 0.7 : e.type === 'orc' || e.type === 'torche' ? 0.95 : 0.78;
    shadow(e.x, e.y + (e.sz < 1 ? 0.1 : 0), e.sz > 1 ? 1.8 : e.sz < 1 ? 0.5 : 0.9);
    if (e.boss) {
      ctx.fillStyle = '#e8574a33';
      ctx.beginPath(); ctx.arc(e.x * T, e.y * T, T * (1 + 0.08 * Math.sin(now * 6)), 0, 7); ctx.fill();
    }
    // Chauve-souris et feu follet flottent ; la grenouille en plein bond s'élève.
    const fly = e.type === 'bat' ? Math.sin(now * 14 + e.ph) * 0.06 : e.type === 'wisp' ? Math.sin(now * 4 + e.ph) * 0.1 - 0.12 : e.leap > 0 ? -0.45 * Math.sin(Math.PI * (1 - e.leap / FROG.leapTime)) : 0;
    if (e.type === 'wisp') { ctx.fillStyle = '#9ef0ff22'; ctx.beginPath(); ctx.arc(e.x * T, (e.y - 0.15) * T, T * 0.5, 0, 7); ctx.fill(); }
    // Ralenti par la Tempête : un cercle de givre au sol.
    if (e.slowT > 0) { ctx.fillStyle = '#9ef0ff44'; ctx.beginPath(); ctx.ellipse(e.x * T, (e.y + 0.3) * T, T * 0.45 * sc, T * 0.18 * sc, 0, 0, 7); ctx.fill(); }
    // Marche, élan du coup (render/anim.js, essai) : rien quand ANIM.variante est vide.
    const po = poseMonstre(e, now, view.reduced);
    if (po) {
      const ex = e.x + po.dx, ey = e.y - 0.05 + fly + po.dy, im = po.img;
      if (po.leve) { const l = po.leve; apres.push(() => { ctx.fillStyle = `rgba(255,190,80,${(0.55 * l).toFixed(2)})`; ctx.beginPath(); ctx.arc((ex + 0.3 * sc) * T, (ey - 0.42 * sc) * T, T * (0.2 + 0.25 * l) * sc, 0, 7); ctx.fill(); }); }
      sprEtire(e.fl > 0 ? (im ? im.w : SPW[e.type]) : im ? im.n : SPR[e.type], ex, ey, sc, po.sx, po.sy);
      const nu = im ? im.nuit : NUIT[e.type];
      if (nu && !(e.fl > 0)) apres.push(() => sprEtire(nu, ex, ey, sc, po.sx, po.sy));
      if (po.coup) { const c = po.coup; apres.push(() => griffure(ctx, T, c, e.ph)); }
      if (po.pas && ANIM.variante === 'b' && !view.reduced && !fly && e.sz <= 1) poussiere(e.x, e.y + 0.32 * sc, po.g, now);
    } else {
      spr(e.fl > 0 ? SPW[e.type] : SPR[e.type], e.x, e.y - 0.05 + fly, sc);
      // Dans la nuit, un monstre garde un peu de sa couleur de jour (RAPPEL), un liseré de
      // lune et ses yeux qui brillent : mesuré par tools/cortege-lumiere-voir.mjs.
      if (NUIT[e.type] && !(e.fl > 0)) apres.push(() => spr(NUIT[e.type], e.x, e.y - 0.05 + fly, sc));
    }
    // Embrasement : les flammes ; après, roussi (une ombre brune qui s'efface).
    if (e.fire > 0 && !(e.fireWait > 0)) {
      ctx.fillStyle = '#ff7a2a55'; ctx.beginPath(); ctx.arc(e.x * T, (e.y - 0.15) * T, T * 0.55 * sc, 0, 7); ctx.fill();
      for (let k = 0; k < 5; k++) {
        const fx = e.x + (k - 2) * 0.17 * sc, fh = (0.35 + 0.18 * Math.sin(now * 16 + k * 2 + e.ph)) * (k === 2 ? 1.4 : 1) * sc;
        ctx.fillStyle = k === 2 ? '#ffe58a' : k % 2 ? '#ff9a3c' : '#e8401f';
        ctx.fillRect(fx * T - T * 0.08, (e.y + 0.1 * sc - fh) * T, T * 0.16, fh * T);
      }
    } else if (e.scorch > 0) {
      ctx.globalAlpha = Math.min(0.5, e.scorch * 0.2); ctx.fillStyle = '#2a1408';
      ctx.beginPath(); ctx.arc(e.x * T, (e.y - 0.05) * T, T * 0.36 * sc, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
    if ((e.type === 'orc' || e.type === 'torche' || e.boss) && e.hp < e.max) apres.push(() => bar(e.x, e.y + sc * 0.5, e.hp / e.max, '#e8574a'));
    // Sonné par l'onde d'un chevalier (1.7.0) : deux étoiles tournent au-dessus de sa tête.
    if (e.sonne > 0) apres.push(() => etoiles(e.x, e.y - 0.55 * sc - 0.15, now, e.ph));
  }

  for (const s of S.shots) {
    const x = s.x * T, y = s.y * T;
    if (s.k === 'archer') {
      ctx.strokeStyle = s.trait ? '#a6ff7a' : s.gold ? '#ffd84a' : '#efe2bd'; ctx.lineWidth = Math.max(2, T / 12);
      ctx.beginPath(); ctx.moveTo(x - Math.cos(s.a) * T * 0.35, y - Math.sin(s.a) * T * 0.35); ctx.lineTo(x, y); ctx.stroke();
    } else if (s.k === 'mage') {
      ctx.fillStyle = '#8a4fd855'; ctx.beginPath(); ctx.arc(x, y, T * 0.26, 0, 7); ctx.fill();
      ctx.fillStyle = '#d9b8ff'; ctx.beginPath(); ctx.arc(x, y, T * 0.12, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = '#ffe27a'; ctx.fillRect(x - T * 0.07, y - T * 0.07, T * 0.14, T * 0.14);
    }
  }
  // Les orbes des feux follets : halo, cœur clair.
  for (const o of S.orbs) {
    const x = o.x * T, y = o.y * T;
    ctx.fillStyle = '#3fa6c866'; ctx.beginPath(); ctx.arc(x, y, T * 0.24, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.arc(x, y, T * 0.11, 0, 7); ctx.fill();
  }
  // La lueur du clerc (1.7.0) file vers son héros : par-dessus la nuit, elle éclaire.
  if (S.lueurs.length) apres.push(() => {
    for (const l of S.lueurs) {
      // Une traînée de trois points derrière elle (à l'opposé du héros visé), puis la lueur.
      const h = l.h, dx = h ? h.vx - l.x : 0, dy = h ? h.vy - l.y : 1, d = Math.hypot(dx, dy) || 1;
      for (let j = 3; j >= 1; j--) {
        const s = T * (0.22 - j * 0.04), x = (l.x - (dx / d) * j * 0.32) * T, y = (l.y - (dy / d) * j * 0.32) * T;
        ctx.fillStyle = j === 3 ? '#ffe27a55' : j === 2 ? '#ffe27a99' : '#ffe27acc';
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
      ctx.fillStyle = '#ffe27a77'; ctx.beginPath(); ctx.arc(l.x * T, l.y * T, T * 0.45, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff6c4'; ctx.fillRect(l.x * T - T * 0.14, l.y * T - T * 0.14, T * 0.28, T * 0.28);
    }
  });
  // Boule de feu en vol, météores qui tombent.
  for (const b of S.blasts) {
    const f = 1 - Math.max(0, b.t) / b.t0;
    if (b.k === 'boule') {
      const x = b.sx + (b.x - b.sx) * f, y = b.sy + (b.y - b.sy) * f - Math.sin(f * Math.PI) * 1.5;
      ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.arc(x * T, y * T, T * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe58a'; ctx.beginPath(); ctx.arc(x * T, y * T, T * 0.15, 0, 7); ctx.fill();
    } else if (f > 0.15) {
      // Un gros rocher en feu qui tombe en biais, avec sa traîne de flammes.
      const g = (f - 0.15) / 0.85, gg = g * g, x = (b.x + 4 * (1 - gg)) * T, y = (b.y - 9 * (1 - gg)) * T, R = T * 0.62;
      for (let j = 14; j >= 1; j--) {
        const tx = x + j * 0.27 * T * 0.41, ty = y - j * 0.27 * T * 0.91, r = R * (1 - j * 0.06);
        ctx.fillStyle = j > 9 ? '#e8401f66' : j > 4 ? '#ff7a2aaa' : j > 1 ? '#ff9a3c' : '#ffe58a';
        ctx.beginPath(); ctx.arc(tx + Math.sin(now * 30 + j) * T * 0.06, ty, r, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(x, y, R * 1.15, 0, 7); ctx.fill();
      ctx.fillStyle = '#4a2f1e'; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
      ctx.fillStyle = '#6b4a33'; ctx.beginPath(); ctx.arc(x - R * 0.2, y - R * 0.2, R * 0.65, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff9a3c'; ctx.fillRect(x + R * 0.1, y + R * 0.15, R * 0.3, R * 0.3);
      ctx.fillStyle = '#ffe58a'; ctx.fillRect(x - R * 0.45, y - R * 0.1, R * 0.22, R * 0.22);
    }
  }
  drawFx(ctx, T, false);
  // La nuit (1.4.0) : tout ce qui précède est dans la pénombre, percée par les lumières.
  peindreLumiere(ctx, lumieres(S, tt, now, view.reduced, fxLumieres(feuxDecor(now, view.reduced))), S.world, T, cols, rows);
  for (const f of apres) f();
  drawFx(ctx, T, true);
  ctx.restore();
}
