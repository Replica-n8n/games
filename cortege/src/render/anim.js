// Les monstres animés (1.8.3, version B de la planche docs/cortege/anim/planche.png) : ils marchaient
// d'une seule image, glissaient sur le sol, et leurs coups ne se voyaient pas (Julie,
// 2026-12-16 : « on ne les voit même pas marcher ou faire des attaques »).
// Rien ici ne touche à la partie : la pose se déduit de ce que le cœur sait déjà (position,
// e.cd remis à COMBAT.enemyHitCooldown à chaque coup, e.hx/e.hy la cible du dernier coup).
import { MAPS16 } from './pixels16.js';
import { vignettes } from './sprites.js';
import { COMBAT } from '../core/balance.js';

/** '' : comme avant ; 'a' : marche et élan ; 'b' : en plus, image de coup, griffure, poussière. */
export const ANIM = { variante: 'b' };

/** Un pied levé d'un pixel (gauche ou droite), à partir de la rangée y0 : les jambes. */
const pied = (m, gauche, y0) => m.map((r, y) => (y < y0 ? r : [...r].map((c, x) => ((x < 8) !== gauche ? c : (m[y + 1] ? m[y + 1][x] : '.'))).join('')));
/** Un pied qui descend d'un pixel (la jambe s'allonge) : il faut une rangée vide en bas. */
const bas = (m, gauche, y0) => m.map((r, y) => (y <= y0 ? r : [...r].map((c, x) => ((x < 8) !== gauche ? c : m[y - 1][x])).join('')));
/** Un pas : un pied levé, l'autre posé plus bas (deux pixels d'écart, ça se voit). */
const marche = (m, y0) => [bas(pied(m, true, y0), false, y0), bas(pied(m, false, y0), true, y0)];
/** Remplace des rangées entières : [[y, texte], …]. */
const rangs = (m, l) => m.map((r, y) => { const t = l.find(([py]) => py === y); return t ? t[1] : r; });

/** Les images en plus de chaque monstre : deux pas, et le coup. */
const DESSINS = {
  orc: {
    pas: (m) => marche(m, 12),
    coup: (m) => rangs(m, [
      [0, '.x............x.'], [1, '.Ox..xxxxxx..xO.'], [2, '.OOxxXOOOOXxxOO.'], [3, '..OxXOOOOOOXxO..'],
      [6, '...xXkkkkkkXx...'], [9, '..xlLlllllllLlx.'], [10, '...xlllUUlllx...'], [11, '....lllllll.....'], [12, '.....mmm.mmm....'],
    ]),
  },
  torche: {
    pas: (m) => marche(m, 12),
    // La torche s'abat devant lui.
    coup: (m) => rangs(m, [
      [0, '................'], [1, '................'], [2, '................'], [3, '....xxxx........'],
      [4, '...xOOOOx.....FY'], [5, '..xOkeOekx...FYE'], [6, '..xOOOOOOx..NEFF'], [7, '...xWkkWx..N.Ee.'],
      [8, '....xXXx.ON.....'], [9, '...eeffeeO......'], [10, '..OeeffeeO......'],
    ]),
  },
  pillard: { pas: (m) => [pied(m, true, 13), pied(m, false, 13)] },
  rat: {
    pas: (m) => [m, rangs(m, [[11, 'll.lllllllllll..'], [12, '.....m.mm.m.m...'], [13, '................']])],
    // La gueule ouverte.
    coup: (m) => rangs(m, [[9, '...lLLLllllkoll.'], [10, '..lLlllllllllWEE'], [11, '.l.llllllllllW..']]),
  },
};
/** Ceux qui se tournent : dessinés de profil, ou leur torche d'un côté. */
const TOURNE = new Set(['orc', 'torche', 'pillard', 'rat']);
/** Ceux qui rebondissent (écrasé puis étiré) au lieu de marcher. */
const MOU = { slime: 0.1, mini: 0.12, tetard: 0.08, flammeche: 0.1 };

/** IMG[k] = { pas: [[droite, gauche], [droite, gauche]], coup: [droite, gauche] | null } */
export const IMG = {};
for (const [k, d] of Object.entries(DESSINS)) {
  const m = MAPS16[k], deux = (x) => [vignettes(x, k), vignettes(x, k, true)];
  IMG[k] = { pas: d.pas(m).map(deux), coup: d.coup ? deux(d.coup(m)) : null };
}

/** Ce que l'écran retient de chaque monstre (par numéro : les monstres sont recyclés). */
const VU = new Map();

/**
 * La pose d'un monstre à cet instant, ou null (variante '' : l'image fixe d'avant).
 * dx, dy : décalage en cases ; sx, sy : étirement (pieds posés) ; img : { n, w, nuit } ou
 * null (garder l'image fixe) ; coup : le héros frappé et depuis quand ; pas : un pied
 * vient de toucher le sol (poussière).
 */
export function poseMonstre(e, now, reduit) {
  const v = ANIM.variante;
  if (!v) return null;
  if (VU.size > 600) VU.clear();
  let m = VU.get(e.id);
  if (!m) { m = { x: e.x, y: e.y, d: 0, g: false, pas: 0 }; VU.set(e.id, m); }
  const mx = e.x - m.x, my = e.y - m.y, dep = Math.hypot(mx, my);
  if (dep < 0.5) m.d += dep; // au-delà : un saut (recyclé, rejoué), pas une marche
  if (Math.abs(mx) > 0.004) m.g = mx < 0;
  m.x = e.x; m.y = e.y;
  const p = { img: null, dx: 0, dy: 0, sx: 1, sy: 1, coup: null, pas: false, g: m.g };
  const k = e.type, pas = Math.floor(m.d / 0.32) & 1;
  if (pas !== m.pas) { m.pas = pas; p.pas = true; }
  const I = IMG[k], cote = TOURNE.has(k) && m.g ? 1 : 0;
  if (I) { p.img = I.pas[pas][cote]; if (!reduit) p.dy = pas ? -0.03 : 0; }
  if (MOU[k] && !reduit) { const s = Math.sin(m.d * 9) * MOU[k]; p.sx = 1 + s; p.sy = 1 - s; }
  // Le coup : e.cd vient d'être remis à COMBAT.enemyHitCooldown.
  const t = COMBAT.enemyHitCooldown - e.cd;
  if (t >= 0 && t < 0.3 && e.hx !== undefined) {
    const ax = e.hx - e.x, ay = e.hy - e.y, d = Math.hypot(ax, ay) || 1;
    const el = Math.sin(Math.PI * Math.min(1, t / 0.2)) * (reduit ? 0.08 : 0.22);
    p.dx += (ax / d) * el; p.dy += (ay / d) * el;
    if (v === 'b') {
      if (I && I.coup && t < 0.22) p.img = I.coup[TOURNE.has(k) && ax < 0 ? 1 : 0];
      if (MOU[k] && !reduit) { const s = Math.sin(Math.PI * Math.min(1, t / 0.2)); p.sx = 1 - 0.18 * s; p.sy = 1 + 0.28 * s; }
      p.coup = { x: e.hx, y: e.hy, t, ax: ax / d, ay: ay / d };
    }
  }
  // Le pillard lève sa torche avant de la lancer : on le voit venir.
  if (k === 'pillard' && v === 'b' && e.feuT > 0 && e.feuT < 0.5 && !(e.sonne > 0)) { p.leve = 1 - e.feuT / 0.5; if (!reduit) { p.dy -= 0.08 * p.leve; p.sy = 1 + 0.06 * p.leve; } }
  return p;
}

/** Une griffure blanche sur le héros frappé : trois traits qui se tracent puis s'effacent. */
export function griffure(ctx, T, c, ph) {
  if (c.t > 0.25) return;
  const a = 1 - c.t / 0.25, l = Math.min(1, c.t / 0.08), u = Math.max(2, Math.round(T / 14));
  ctx.save();
  ctx.globalAlpha = a; ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = u; ctx.lineCap = 'square';
  // Perpendiculaires au coup, un peu de biais.
  const px = -c.ay, py = c.ax, r = 0.32 * T;
  for (let i = -1; i <= 1; i++) {
    const ox = (c.x + c.ax * i * 0.14) * T, oy = (c.y - 0.15 + c.ay * i * 0.14) * T;
    const bx = px * 0.8 + c.ax * 0.5, by = py * 0.8 + c.ay * 0.5;
    ctx.beginPath(); ctx.moveTo(ox - bx * r, oy - by * r); ctx.lineTo(ox - bx * r + bx * 2 * r * l, oy - by * r + by * 2 * r * l); ctx.stroke();
  }
  ctx.restore();
}

/** La poussière d'un pas : deux petits carrés qui montent et s'effacent (FX de draw.js). */
export const POUSSIERE = [];
export function poussiere(x, y, g, now) {
  if (POUSSIERE.length > 60) POUSSIERE.shift();
  POUSSIERE.push({ x: x + (g ? 0.18 : -0.18), y, t0: now });
}
export function dessinerPoussiere(ctx, T, now) {
  const u = Math.max(2, Math.round(T / 12));
  for (let i = POUSSIERE.length - 1; i >= 0; i--) {
    const p = POUSSIERE[i], t = now - p.t0;
    if (t > 0.35 || t < 0) { POUSSIERE.splice(i, 1); continue; }
    ctx.fillStyle = `rgba(190,170,150,${(0.55 * (1 - t / 0.35)).toFixed(2)})`;
    ctx.fillRect(Math.round((p.x - 0.06) * T), Math.round((p.y - t * 0.4) * T), u, u);
    ctx.fillRect(Math.round((p.x + 0.06) * T), Math.round((p.y - t * 0.3 + 0.03) * T), u, u);
  }
}
