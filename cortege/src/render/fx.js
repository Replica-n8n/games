// Effets visuels : chiffres de dégâts, éclats, entailles, ondes, tremblement.
// Une réserve fixe d'effets, réutilisés : aucune allocation pendant la partie.
import { EV } from '../core/events.js';
import { CLASS_COLORS, ENEMY_COLORS } from './pixels.js';
import { CLASS_TEXT, SUPER_TEXT, CHAINE_TEXT } from '../ui/texts.js';
import { WORLDS } from '../core/worlds.js';
import { SUPER } from '../core/balance.js';

const MAX = 600;
const K_TXT = 1, K_P = 2, K_RING = 3, K_SLASH = 4, K_AREA = 5, K_LINE = 6, K_FALL = 7, K_FLASH = 8, K_COLUMN = 9, K_WAVE = 10, K_EMBER = 11, K_CRATER = 12, K_DIM = 13, K_STAR = 14, K_PIECE = 15;
// Au sol (sous les monstres) : flammes de l'Embrasement, cratères.
const SOL = (k) => k === K_EMBER || k === K_CRATER;
const pool = [];
for (let i = 0; i < MAX; i++) pool.push({ k: 0, x: 0, y: 0, vx: 0, vy: 0, col: '', txt: '', t: 0, life: 0, size: 1, r: 0, combo: false, cells: [], cols: 1, lum: 0 });
let n = 0;

/** Tremblement de l'écran et arrêt sur image (1.5.0), en secondes restantes. */
export const view = { shake: 0, reduced: false, arret: 0 };

// ---------- Arrêt sur image (1.5.0) : la logique attend, le dessin continue ----------
// Réservé aux grands moments (mort d'un chef, critique qui tue un orc, impact d'un pouvoir,
// fauchage de 8 d'un coup), jamais plus d'un toutes les ARRET.ecart secondes : sinon les
// hordes figeraient le jeu. Aucun en animations réduites.
export const ARRET = { chef: 0.08, critOrc: 0.05, pouvoir: 0.06, fauche: 0.04, faucheMin: 8, ecart: 0.4 };
let dernierArret = -9, pasKills = 0;
function arreter(s) {
  if (view.reduced || clock - dernierArret < ARRET.ecart) return;
  dernierArret = clock;
  view.arret = Math.max(view.arret, s);
}
/** Appelé après les événements d'un pas de logique : un fauchage de 8 ou plus marque l'arrêt. */
export function finPas() {
  if (pasKills >= ARRET.faucheMin) arreter(ARRET.fauche);
  pasKills = 0;
}

// Éclats (1.5.0) : un monstre éclate en morceaux de SES couleurs (pixels16.js), plus
// nombreux pour un gros.
const ECLATS = {
  slime: { c: ['#ff7a66', '#d9403a', '#8e2230'], n: 8 },
  bat: { c: ['#d3a8ff', '#9b5fe6', '#6338a8'], n: 7 },
  wisp: { c: ['#d8fbff', '#6fd6f0', '#2e86b8'], n: 8 },
  frog: { c: ['#a6e88a', '#4fb95e', '#2a7a45'], n: 9 },
  orc: { c: ['#c4e070', '#86a83c', '#d99a5a'], n: 16 },
  // Le fretin (1.6.0) : quatre morceaux, un petit éclair ; une horde fauchée reste lisible.
  mini: { c: ['#ff7a66', '#d9403a', '#8e2230'], n: 4, petit: true },
  flammeche: { c: ['#d8fbff', '#6fd6f0', '#2e86b8'], n: 4, petit: true },
  tetard: { c: ['#a6e88a', '#4fb95e', '#2a7a45'], n: 4, petit: true },
};
function eclats(x, y, type, boss) {
  const E = ECLATS[type] || ECLATS.slime, m = boss ? E.n * 2 : E.n;
  // Un éclair blanc bref là où il était : on voit qu'il ÉCLATE, pas qu'il disparaît.
  { const f = add(K_STAR, x, y, '#ffffff', 0.12); if (f) f.size = boss ? 2 : type === 'orc' ? 1.4 : E.petit ? 0.6 : 1; }
  for (let i = 0; i < m; i++) {
    const f = add(K_PIECE, x, y - 0.1, E.c[i % 3], 0.55 + Math.random() * 0.3);
    if (!f) return;
    const a = -Math.PI * (0.1 + 0.8 * Math.random()), s = (2 + Math.random() * 3) * (boss ? 1.4 : 1);
    f.vx = Math.cos(a) * s; f.vy = Math.sin(a) * s; f.r = y + 0.35; // r : le sol, où il rebondit
    f.size = (boss ? 1.6 : E.petit ? 0.7 : 1) * (0.7 + Math.random() * 0.6);
  }
}

// Les chiffres d'un critique : « 12! ».
const CRITS = [];
for (let i = 0; i < 1000; i++) CRITS.push(i + '!');

/** Couleur du nom d'un super pouvoir, par classe. */
const SUPER_COL = { knight: '#9ec9ff', archer: '#a6e88a', mage: '#ffb347', cleric: '#fff6c4' };

// Textes préparés une fois (les chiffres jusqu'à 999).
const NUM = [], MINUS = [], PLUS = [];
for (let i = 0; i < 1000; i++) { NUM.push(String(i)); MINUS.push('-' + i); PLUS.push('+' + i); }
const num = (a, i) => a[Math.min(999, Math.max(0, i))];
const JOIN = {}, FALL = {};
for (const k in CLASS_TEXT) { JOIN[k] = CLASS_TEXT[k].name + ' rejoint !'; FALL[k] = CLASS_TEXT[k].name + ' tombe'; }
const BACK = {};
for (const k in CLASS_TEXT) BACK[k] = CLASS_TEXT[k].name + ' revient !';
const TIER_NAME = {};
for (const k in CLASS_TEXT) TIER_NAME[k] = CLASS_TEXT[k].tiers.map((t) => (t ? t.name : ""));
const COMBO = [];
for (let i = 0; i < 100; i++) COMBO.push('×' + i + ' !');
const RING = [];
for (let i = 0; i < 100; i++) RING.push(i > 1 ? 'Encerclés ×' + i + ' !' : 'Encerclé !');
const WAVE = [], WAVE_BOSS = [];
for (let i = 0; i < 200; i++) { WAVE.push('Vague ' + i); WAVE_BOSS.push('Vague ' + i + ' · boss'); }

// Le nom du monde, et son tour de boucle (« La crypte · 2e tour »).
const worldText = (w, loop) => WORLDS[w].name + (loop ? ' · ' + (loop + 1) + 'e tour' : '');

function add(k, x, y, col, life) {
  if (n >= MAX) return null;
  const f = pool[n++];
  f.k = k; f.x = x; f.y = y; f.col = col; f.t = 0; f.life = life; f.size = 1; f.vx = 0; f.vy = 0; f.combo = false; f.lum = 0;
  return f;
}
function text(x, y, txt, col, life = 0.8, size = 1) { const f = add(K_TXT, x, y, col, life); if (f) { f.txt = txt; f.size = size; } }
function burst(x, y, col) {
  for (let i = 0; i < 10; i++) {
    const f = add(K_P, x, y, col, 0.45);
    if (!f) return;
    const a = Math.random() * 7, s = 1.5 + Math.random() * 3;
    f.vx = Math.cos(a) * s; f.vy = Math.sin(a) * s;
  }
}

// Fauchage : des monstres tués coup sur coup font monter un compteur (« ×6 ! »).
// La vedette des hordes (1.6.0) : posé en haut de l'arène (il ne saute plus d'un monstre à
// l'autre), il grossit et change de couleur à chaque palier de FAUCHE, avec un éclair au
// passage. Avant, un petit texte doré qui suivait le dernier mort.
export const FAUCHE = [[50, '#ff9ef0', 2.9], [25, '#ff6b5a', 2.5], [10, '#ffb347', 2.1], [3, '#ffd84a', 1.6]];
const palier = (c) => FAUCHE.find((p) => c >= p[0]);
let clock = 0, lastKill = -9, combo = 0, comboFx = null;
/** Où se tient le compteur : en haut, au milieu de l'arène (cases). */
export const COMPTEUR = { y: 1.4 };
function killCombo(x, y, S) {
  combo = clock - lastKill < 0.6 ? combo + 1 : 1;
  lastKill = clock;
  if (combo < 3) return;
  const p = palier(combo), cx = S ? S.cols / 2 : x, cy = S ? COMPTEUR.y : y - 0.5;
  if (!(comboFx && comboFx.k === K_TXT && comboFx.t < comboFx.life && comboFx.combo)) {
    comboFx = add(K_TXT, cx, cy, p[1], 0.9);
    if (!comboFx) return;
    comboFx.combo = true;
  }
  comboFx.txt = COMBO[Math.min(99, combo)]; comboFx.t = 0; comboFx.col = p[1];
  comboFx.x = cx; comboFx.y = cy;
  comboFx.size = p[2];
  // Un palier franchi : le chiffre jaillit plus gros, blanc un instant (une onde autour le
  // traversait : on ne lisait plus le chiffre).
  comboFx.r = combo === p[0] && p[0] >= 10 ? 1 : 0;
}

// Le premier groupe de la partie s'accompagne du conseil (une fonction que rien n'annonce n'existe pas).
let hinted = false;

export function clearFx() { n = 0; view.shake = 0; view.arret = 0; pasKills = 0; dernierArret = -9; combo = 0; comboFx = null; hinted = false; annoncees.clear(); }

// ---------- Réactions en chaîne (1.7.0) ----------
/** Couleur de chaque chaîne : flammes, anneau bleu, traits verts, lueurs dorées (la spec). */
export const CHAINE_COL = { mage: '#ff9a3c', knight: '#9ec9ff', archer: '#a6ff7a', cleric: '#ffe27a' };
/** Une classe n'est annoncée qu'une fois par partie (une fonction que rien n'annonce n'existe pas). */
const annoncees = new Set();
function chaineFx(e, S) {
  const c = CHAINE_COL[e.cls], r = e.n / 10;
  if (!annoncees.has(e.cls)) {
    annoncees.add(e.cls);
    text(S.cols / 2, S.rows / 2 + 1.2, 'Réaction en chaîne !', c, 2.6, 1.3);
    text(S.cols / 2, S.rows / 2 + 2.3, CHAINE_TEXT[e.cls], '#ffffff', 2.6, 0.95);
  }
  if (e.cls === 'mage') {
    // Une boule de flammes : anneau orange qui s'ouvre, cœur jaune, étoile ; plus grosse pour un gros mort.
    const f = add(K_RING, e.x, e.y, c, 0.35); if (f) { f.r = r; f.lum = r * 1.6; }
    const g = add(K_RING, e.x, e.y, '#ffe58a', 0.25); if (g) g.r = r * 0.6;
    const s = add(K_STAR, e.x, e.y, '#ffb347', 0.2); if (s) s.size = Math.min(2, 0.5 + r * 0.6);
    if (r >= 1.2) { burst(e.x, e.y, '#ff7a2a'); shake(0.06); }
  } else if (e.cls === 'knight') {
    const f = add(K_RING, e.x, e.y, c, 0.45); if (f) { f.r = r; f.lum = r * 1.4; }
    const g = add(K_RING, e.x, e.y, '#ffffff', 0.25); if (g) g.r = r * 0.7;
  } else {
    const s = add(K_STAR, e.x, e.y, c, 0.18); if (s) { s.size = 0.6; s.lum = 0.9; }
  }
}

/** Les lumières des chaînes en cours (rayons en cases) : chaque chaîne éclaire le plateau. */
export function fxLumieres(L) {
  for (let i = 0; i < n; i++) {
    const f = pool[i];
    if (f.lum > 0) L.push({ x: f.x, y: f.y, r: f.lum * (1 - 0.5 * f.t / f.life), col: f.col, a: 0.9 * (1 - f.t / f.life) });
  }
  return L;
}

/** Traduit un événement de la partie en effets. */
export function fxEvent(e, S) {
  switch (e.k) {
    case EV.recruit: text(e.x, e.y, JOIN[e.cls], '#f5c542', 1); break;
    case EV.crash: text(e.x, e.y, 'Aïe !', '#e8574a', 1); burst(e.x, e.y, CLASS_COLORS[e.cls]); shake(0.25); break;
    // Bleu : un chevalier voisin a amorti le coup.
    case EV.heroHit: text(e.x, e.y, num(MINUS, e.n), e.boss ? '#9ec9ff' : '#e8574a', 0.6, 0.8); shake(0.08); break;
    // La taille dit la part de vie ôtée (1.5.0) : un coup qui emporte la moitié d'un orc
    // s'écrit gros et doré, une piqûre sur un chef reste petite. Un critique : « 12! », une étoile.
    case EV.dmg:
      if (e.cls === 'crit') {
        // L'étoile sur le monstre (e.y est déjà au-dessus de lui), le chiffre plus haut.
        text(e.x, e.y - 0.35, num(CRITS, e.n), '#ffffff', 0.75, 1.9);
        add(K_STAR, e.x, e.y + 0.4, '#ffffff', 0.22);
      } else if (e.cls !== 'fretin') text(e.x, e.y, num(NUM, e.n), e.f >= 0.5 ? '#ffd84a' : '#ffffff', 0.5, Math.min(1.7, 0.7 + e.f));
      break;
    case EV.heal: text(e.x, e.y, num(PLUS, e.n), '#7dff9a', 0.7, 0.8); break;
    case EV.slash: add(K_SLASH, e.x, e.y, e.boss ? '#ffd84a' : '#fff', 0.18); break;
    case EV.ring: { const f = add(K_RING, e.x, e.y, '#b583ff', 0.3); if (f) f.r = e.n; break; }
    case EV.kill:
      eclats(e.x, e.y, e.cls, e.boss);
      killCombo(e.x, e.y, S);
      pasKills++;
      if (e.boss) { text(e.x, e.y, 'Chef vaincu !', '#f5c542', 1.4, 1.2); arreter(ARRET.chef); }
      else if (e.n === 1 && e.cls === 'orc') arreter(ARRET.critOrc);
      break;
    case EV.heroDie: burst(e.x, e.y + 0.4, CLASS_COLORS[e.cls]); text(e.x, e.y, FALL[e.cls], '#e8574a', 1.1, 0.8); shake(0.15); break;
    case EV.wave: text(S.cols / 2, S.rows / 2 - 2, (e.boss ? WAVE_BOSS : WAVE)[Math.min(199, e.n)], '#f5c542', 1.8, 1.5); break;
    case EV.world: if (S.wave > 1 || S.loop) text(S.cols / 2, S.rows / 2 - 4, worldText(e.n, S.loop), '#9ef0ff', 2.2, 1.6); break;
    case EV.leap: burst(e.x, e.y + 0.3, '#5a4a32'); break;
    case EV.fuse:
      // Fusion faite sur l’écran d’amélioration : la file la montre déjà, et l’effet
      // resterait figé derrière la carte puis jaillirait par-dessus « Vague n ».
      if (S.phase === "upgrade") break;
      text(e.x, e.y - 0.9, TIER_NAME[e.cls][e.n] + ' !', '#ffd84a', 2.2, 1.4);
      burst(e.x, e.y, CLASS_COLORS[e.cls]); burst(e.x, e.y, '#ffd84a');
      { const f = add(K_RING, e.x, e.y, '#ffd84a', 0.6); if (f) f.r = 3; }
      shake(0.12);
      break;
    case EV.thorns: add(K_SLASH, e.x, e.y, '#ff6b5a', 0.2); break;
    case EV.bless: { const f = add(K_RING, e.x, e.y, '#7dff9a', 0.5); if (f) f.r = 2.5; break; }
    case EV.pack: {
      const f = add(K_RING, e.x, e.y, '#e8574a', 0.5); if (f) f.r = 1.4;
      if (!hinted && S.wave <= 2) { hinted = true; text(S.cols / 2, S.rows / 2 + 2, 'Entoure-les avec ta file !', '#ffe27a', 3.2, 1.05); }
      break;
    }
    case EV.encircle: {
      const f = add(K_AREA, 0, 0, '#ffd84a', 0.55);
      if (f) { f.cells.length = 0; for (const c of S.ringIn) f.cells.push(c); f.cols = S.cols; }
      text(e.x, e.y - 0.6, RING[Math.min(99, e.n)], '#ffd84a', 1.3, 1.25 + Math.min(0.5, e.n * 0.06));
      burst(e.x, e.y, '#ffd84a');
      shake(0.18);
      break;
    }
    case EV.beam: {
      // Le trait de la Vigie, du héros au bord de l'arène, à travers le monstre visé.
      const h = S.heroes[e.n];
      if (!h) break;
      const dx = e.x - h.vx, dy = e.y - h.vy, d = Math.hypot(dx, dy) || 1, L = S.cols + S.rows;
      const f = add(K_LINE, h.vx, h.vy, '#d8ff8a', 0.22);
      if (f) { f.vx = h.vx + (dx / d) * L; f.vy = h.vy + (dy / d) * L; }
      break;
    }
    case EV.bastion:
      text(e.x, e.y - 0.5, 'Bastion !', '#9ec9ff', 1.1, 1.1);
      { const f = add(K_RING, e.x, e.y, '#9ec9ff', 0.45); if (f) f.r = 1.6; }
      shake(0.2);
      break;
    case EV.revive: text(e.x, e.y - 0.4, BACK[e.cls], '#7dff9a', 1.2, 0.9); { const f = add(K_RING, e.x, e.y, '#7dff9a', 0.5); if (f) f.r = 1.2; } add(K_COLUMN, e.x, e.y, '#fff6c4', 0.9); break;
    case EV.gem: burst(e.x, e.y, '#9ef0ff'); break;
    case EV.super: {
      const t = SUPER_TEXT[e.cls][e.n];
      text(S.cols / 2, S.rows / 2 - 1, t.name, SUPER_COL[e.cls], 1.8, 3);
      if (e.cls === 'mage' && e.n === 2) { blaze(S, e.x, e.y); arreter(ARRET.pouvoir); }
      else add(K_FLASH, 0, 0, SUPER_COL[e.cls], 0.25);
      // Pluie de flèches et météores : le ciel s'assombrit le temps du pouvoir.
      if ((e.cls === 'archer' && e.n === 2) || (e.cls === 'mage' && e.n === 3)) add(K_DIM, 0, 0, '#0c0918', e.cls === 'mage' ? 2.6 : 2);
      if (e.cls === 'archer' && e.n === 2) rain(S);
      if (e.cls === 'cleric') for (const h of S.heroes) { const f = add(K_RING, h.vx, h.vy, '#7dff9a', 0.7); if (f) f.r = 1; }
      if (e.cls === 'knight' && e.n !== 3) for (const h of S.heroes) { const f = add(K_RING, h.vx, h.vy, '#ffd84a', 0.4); if (f) f.r = 0.9; }
      shake(0.15);
      break;
    }
    case EV.shock: { const f = add(K_RING, e.x, e.y, '#9ec9ff', 0.7); if (f) f.r = 14; shake(0.3); arreter(ARRET.pouvoir); break; }
    case EV.arrowRain: arrowFx(e.x, e.y, e.n / 1000, e.n >= 300 ? 1.3 : 0.4); break;
    case EV.impact: {
      const big = e.cls === 'meteore';
      const f = add(K_RING, e.x, e.y, '#ff9a3c', 0.5); if (f) f.r = e.n * (big ? 1.4 : 1);
      const g = add(K_RING, e.x, e.y, '#ffe58a', 0.35); if (g) g.r = e.n * 0.8;
      burst(e.x, e.y, '#ffb347'); burst(e.x, e.y, big ? '#6b4a33' : '#ff7a2a'); burst(e.x, e.y, '#ffe58a');
      const c = add(K_CRATER, e.x, e.y, '#2a1408', big ? 3.5 : 2); if (c) c.r = e.n * (big ? 0.75 : 0.5);
      if (big) { const w = add(K_FLASH, 0, 0, '#ffe2b0', 0.18); if (w) w.size = 0.5; }
      shake(big ? 0.35 : 0.15);
      arreter(ARRET.pouvoir);
      break;
    }
    case EV.chaine: chaineFx(e, S); break;
    case EV.trait: {
      // Un trait vert lumineux de là où la flèche part jusqu'au coup : on voit la chaîne courir.
      const f = add(K_LINE, e.x, e.y, CHAINE_COL.archer, 0.3);
      if (f) { f.vx = e.n; f.vy = e.f; f.lum = 0.8; }
      break;
    }
    case EV.assist: text(e.x, e.y - 0.4, 'Ouf !', '#f5c542', 1); break;
    case EV.bossArrive: text(S.cols / 2, S.rows / 2, 'Un chef orc arrive !', '#e8574a', 1.6, 1.2); break;
  }
}

// Embrasement : une vague de feu part du meneur et traverse le plateau ; derrière elle,
// le sol brûle un moment (f.r : quand la vague arrive à cette flamme).
function blaze(S, x, y) {
  const reach = Math.hypot(Math.max(x, S.cols - x), Math.max(y, S.rows - y));
  const w = add(K_WAVE, x, y, '#ff9a3c', reach / SUPER.blazeSpeed + 0.3); if (w) w.r = reach;
  const g = add(K_FLASH, 0, 0, '#ff9a3c', 0.5); if (g) g.size = 0.3;
  for (let i = 0; i < 70; i++) {
    const ex = Math.random() * S.cols, ey = Math.random() * S.rows, d = Math.hypot(ex - x, ey - y) / SUPER.blazeSpeed;
    const f = add(K_EMBER, ex, ey, '#ff9a3c', d + 1 + Math.random() * 0.8);
    if (!f) return;
    f.r = d; f.vx = Math.random() * 7;
  }
  shake(0.3);
}

// Pluie de flèches : en plus de celles qui visent, le ciel en lâche partout.
function rain(S) {
  for (let i = 0; i < 60; i++) arrowFx(Math.random() * S.cols, Math.random() * S.rows, SUPER.arrowDelay + Math.random() * SUPER.rainSpread, 1.3);
}

// Une flèche tombe (0,4 s de chute visible), touche le sol en d secondes, puis reste plantée.
const FALL_T = 0.4;
function arrowFx(x, y, d, stuck) {
  if (n > MAX - 120 && stuck < 1) return;
  const f = add(K_FALL, x, y, '#efe2bd', Math.max(d, 0.05) + stuck);
  if (f) { f.r = Math.max(d, 0.05); f.vx = Math.max(0, f.r - FALL_T); f.vy = (Math.random() - 0.5) * 0.5; }
}

function shake(v) { if (!view.reduced) view.shake = Math.max(view.shake, v); }

export function tickFx(dt) {
  clock += dt;
  let w = 0;
  for (let i = 0; i < n; i++) {
    const f = pool[i];
    f.t += dt;
    if (f.k === K_P) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.9; f.vy *= 0.9; }
    else if (f.k === K_PIECE) {
      // Un éclat retombe (gravité) et rebondit une fois sur le sol, sous son monstre.
      f.vy += 14 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.97;
      if (f.y > f.r && f.vy > 0) { f.y = f.r; f.vy *= -0.35; f.vx *= 0.6; }
    }
    if (f.t < f.life) {
      if (w !== i) { pool[i] = pool[w]; pool[w] = f; }
      w++;
    }
  }
  n = w;
  view.shake = Math.max(0, view.shake - dt);
}

// Une flèche dessinée en pixels, pointe en bas : empennage vert, bois, pointe d'acier.
// cut : la part enfoncée dans le sol (cachée).
function arrowSpr(ctx, x, y, T, cut) {
  const L = T * 0.95, w = Math.max(2, T * 0.1), vis = L * (1 - cut);
  ctx.fillStyle = '#c7955a'; ctx.fillRect(x - w / 2, y - vis, w, vis - (cut ? 0 : T * 0.12));
  ctx.fillStyle = '#4fb95e'; ctx.fillRect(x - w * 1.6, y - vis, w * 3.2, T * 0.2);
  ctx.fillStyle = '#e8ecf5'; ctx.fillRect(x - w * 0.6, y - vis, w * 1.2, T * 0.2);
  if (!cut) { ctx.fillStyle = '#e8ecf5'; ctx.fillRect(x - w, y - T * 0.14, w * 2, T * 0.14); }
}

/** Au sol, sous les monstres : flammes de l'Embrasement et cratères. */
export function drawSol(ctx, T) {
  for (let i = 0; i < n; i++) {
    const f = pool[i];
    if (!SOL(f.k)) continue;
    if (f.k === K_CRATER) {
      const k = f.t / f.life, a = Math.min(1, (1 - k) * 3), R = f.r * T * Math.min(1, f.t * 12);
      ctx.globalAlpha = 0.75 * a; ctx.fillStyle = '#1e0f08';
      ctx.beginPath(); ctx.ellipse(f.x * T, f.y * T, R, R * 0.6, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.9 * a; ctx.strokeStyle = '#6b4a33'; ctx.lineWidth = Math.max(2, T * 0.14);
      ctx.beginPath(); ctx.ellipse(f.x * T, f.y * T, R, R * 0.6, 0, 0, 7); ctx.stroke();
      // Le fond rougeoie puis refroidit.
      const h = Math.max(0, 1 - f.t / 1.5);
      if (h > 0) { ctx.globalAlpha = 0.8 * h; ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.ellipse(f.x * T, f.y * T, R * 0.55, R * 0.3, 0, 0, 7); ctx.fill(); }
    } else if (f.t >= f.r) {
      // Une flamme au sol qui danse, puis retombe en braise.
      const u = (f.t - f.r) / (f.life - f.r), h = T * (0.5 + 0.2 * Math.sin(f.t * 18 + f.vx)) * (1 - u);
      const x = f.x * T, y = f.y * T;
      ctx.globalAlpha = 0.5 * (1 - u); ctx.fillStyle = '#3a1a0a';
      ctx.beginPath(); ctx.ellipse(x, y, T * 0.3, T * 0.12, 0, 0, 7); ctx.fill();
      ctx.globalAlpha = 1 - u * 0.5;
      ctx.fillStyle = '#e8401f'; ctx.fillRect(x - T * 0.14, y - h, T * 0.28, h);
      ctx.fillStyle = '#ff9a3c'; ctx.fillRect(x - T * 0.09, y - h * 0.8, T * 0.18, h * 0.8);
      ctx.fillStyle = '#ffe58a'; ctx.fillRect(x - T * 0.04, y - h * 0.45, T * 0.08, h * 0.45);
    }
  }
  ctx.globalAlpha = 1;
}

const FONTS = {};
const font = (px) => FONTS[px] || (FONTS[px] = `${px}px "Tiny5",monospace`);

/** Ce qui ÉMET de la lumière (ou doit rester lisible) se dessine après la nuit (1.4.0) ;
 *  le reste (éclats, flèches, assombrissement) dessous, éclairé par elle. */
const LUMINEUX = new Set([K_TXT, K_RING, K_LINE, K_AREA, K_FLASH, K_WAVE, K_COLUMN, K_SLASH, K_STAR]);

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param apres true : ce qui va au-dessus de la nuit ; false : dessous ; undefined : tout
 */
export function drawFx(ctx, T, apres) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {
    const f = pool[i], k = f.t / f.life;
    if (SOL(f.k)) continue;
    if (apres !== undefined && LUMINEUX.has(f.k) !== apres) continue;
    // Le compteur de fauche reste plein tant que la fauche dure, et ne s'efface qu'à la fin.
    ctx.globalAlpha = f.combo ? Math.min(1, (1 - k) * 3) : 1 - k;
    if (f.k === K_P) {
      ctx.fillStyle = f.col;
      const s = T * 0.14 * (1 - k * 0.5);
      ctx.fillRect(f.x * T - s / 2, f.y * T - s / 2, s, s);
    } else if (f.k === K_RING) {
      ctx.strokeStyle = f.col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x * T, f.y * T, f.r * T * (0.3 + 0.7 * k), 0, 7); ctx.stroke();
    } else if (f.k === K_LINE) {
      ctx.strokeStyle = f.col; ctx.lineWidth = Math.max(2, T / 6) * (1 - k);
      ctx.beginPath(); ctx.moveTo(f.x * T, f.y * T); ctx.lineTo(f.vx * T, f.vy * T); ctx.stroke();
    } else if (f.k === K_AREA) {
      // Les cases enfermées s'illuminent, puis s'éteignent.
      ctx.fillStyle = f.col;
      ctx.globalAlpha = 0.55 * (1 - k);
      for (const c of f.cells) ctx.fillRect((c % f.cols) * T, Math.floor(c / f.cols) * T, T, T);
    } else if (f.k === K_FALL) {
      // Une flèche qui tombe du ciel (f.vx : quand elle apparaît, f.r : quand elle touche),
      // son ombre qui se resserre, puis plantée dans le sol, de biais.
      if (f.t < f.vx) continue;
      const x = f.x * T, y0 = f.y * T;
      if (f.t < f.r) {
        const g = (f.t - f.vx) / (f.r - f.vx), y = y0 - 5 * T * (1 - g) * (1 - g);
        ctx.globalAlpha = 0.25 + 0.35 * g; ctx.fillStyle = '#000';
        ctx.fillRect(x - T * 0.2 * g, y0 - T * 0.03, T * 0.4 * g, T * 0.08);
        ctx.globalAlpha = 1;
        arrowSpr(ctx, x, y, T, 0);
      } else {
        const a = 1 - (f.t - f.r) / (f.life - f.r);
        ctx.globalAlpha = Math.min(1, a * 3);
        if (f.t - f.r < 0.12) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - T * 0.25, y0 - T * 0.03, T * 0.5, T * 0.06); }
        ctx.save(); ctx.translate(x, y0); ctx.rotate(f.vy); arrowSpr(ctx, 0, 0, T, 0.45); ctx.restore();
      }
    } else if (f.k === K_FLASH) {
      if (!view.reduced) { ctx.globalAlpha = 0.45 * f.size * (1 - k); ctx.fillStyle = f.col; ctx.fillRect(-T, -T, T * 60, T * 60); }
    } else if (f.k === K_DIM) {
      // Le plateau s'assombrit, puis la lumière revient.
      ctx.globalAlpha = 0.4 * Math.min(1, k * 8, (1 - k) * 3); ctx.fillStyle = f.col; ctx.fillRect(-T, -T, T * 60, T * 60);
    } else if (f.k === K_WAVE) {
      // Le front de flammes : un anneau épais de langues de feu qui grandit.
      const R = Math.min(f.r, f.t * SUPER.blazeSpeed) * T, a = Math.max(0, 1 - (f.t * SUPER.blazeSpeed - f.r) / 3);
      if (R < 2) continue;
      ctx.globalAlpha = 0.35 * a; ctx.fillStyle = '#ff7a2a';
      // Un tour EXACT : avec 7 (plus d'un tour), l'anneau se refermait de travers entre 0° et 41°
      // et dessinait un coin vers le centre (vu par Julie le 2026-12-14).
      ctx.beginPath(); ctx.arc(f.x * T, f.y * T, R, 0, Math.PI * 2); ctx.arc(f.x * T, f.y * T, Math.max(0, R - T * 1.4), Math.PI * 2, 0, true); ctx.fill();
      const m = Math.max(12, Math.round(R / (T * 0.35)));
      for (let j = 0; j < m; j++) {
        const an = (j / m) * Math.PI * 2, h = T * (0.45 + 0.25 * Math.sin(f.t * 30 + j * 2.3));
        const px = f.x * T + Math.cos(an) * R, py = f.y * T + Math.sin(an) * R;
        ctx.globalAlpha = a; ctx.fillStyle = j % 3 ? '#ff9a3c' : '#ffe58a';
        ctx.fillRect(px - T * 0.11, py - h, T * 0.22, h);
      }
    } else if (f.k === K_COLUMN) {
      // Colonne de lumière : un héros revient.
      const a = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7;
      ctx.globalAlpha = 0.55 * a; ctx.fillStyle = f.col; ctx.fillRect(f.x * T - T * 0.4, 0, T * 0.8, (f.y + 0.3) * T);
      ctx.globalAlpha = 0.85 * a; ctx.fillStyle = '#ffffff'; ctx.fillRect(f.x * T - T * 0.12, 0, T * 0.24, (f.y + 0.3) * T);
    } else if (f.k === K_PIECE) {
      // Éclat : un carré de pixels qui s'éteint seulement à la fin.
      ctx.globalAlpha = Math.min(1, (1 - k) * 4);
      ctx.fillStyle = f.col;
      const s = Math.max(2, Math.round(T * 0.17 * f.size));
      ctx.fillRect(Math.round(f.x * T - s / 2), Math.round(f.y * T - s / 2), s, s);
    } else if (f.k === K_STAR) {
      // L'étoile d'un critique : quatre traits blancs qui jaillissent du point touché.
      const r = T * (0.25 + 0.55 * k) * f.size, w = Math.max(2, T / 9) * (1 - k) * f.size;
      ctx.fillStyle = f.col;
      ctx.fillRect(f.x * T - w / 2, f.y * T - r, w, r * 2);
      ctx.fillRect(f.x * T - r, f.y * T - w / 2, r * 2, w);
    } else if (f.k === K_SLASH) {
      ctx.strokeStyle = f.col; ctx.lineWidth = Math.max(2, T / 10);
      ctx.beginPath(); ctx.arc(f.x * T, f.y * T, T * 0.4, -1 + k * 2, 0.4 + k * 2); ctx.stroke();
    } else {
      // Le compteur de fauche reste en place et gonfle un instant à chaque mort.
      const jaillit = f.combo && f.r === 1;
      ctx.font = font(Math.round(T * 0.5 * f.size * (f.combo && !view.reduced ? 1 + (jaillit ? 0.45 * Math.max(0, 1 - f.t * 3) : 0.15 * Math.max(0, 1 - f.t * 8)) : 1)));
      const y = (f.y - (f.combo ? 0 : k * 0.7)) * T;
      ctx.lineWidth = 3; ctx.strokeStyle = '#0c0918';
      ctx.strokeText(f.txt, f.x * T, y);
      ctx.fillStyle = f.combo && f.r === 1 && f.t < 0.12 ? '#ffffff' : f.col;
      ctx.fillText(f.txt, f.x * T, y);
    }
  }
  ctx.globalAlpha = 1;
}
