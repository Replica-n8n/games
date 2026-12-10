// Effets visuels : chiffres de dégâts, éclats, entailles, ondes, tremblement.
// Une réserve fixe d'effets, réutilisés : aucune allocation pendant la partie.
import { EV } from '../core/events.js';
import { CLASS_COLORS, ENEMY_COLORS } from './pixels.js';
import { CLASS_TEXT, SUPER_TEXT } from '../ui/texts.js';
import { WORLDS } from '../core/worlds.js';

const MAX = 600;
const K_TXT = 1, K_P = 2, K_RING = 3, K_SLASH = 4, K_AREA = 5, K_LINE = 6, K_FALL = 7, K_FLASH = 8, K_COLUMN = 9;
const pool = [];
for (let i = 0; i < MAX; i++) pool.push({ k: 0, x: 0, y: 0, vx: 0, vy: 0, col: '', txt: '', t: 0, life: 0, size: 1, r: 0, combo: false, cells: [], cols: 1 });
let n = 0;

/** Tremblement de l'écran, en secondes restantes. */
export const view = { shake: 0, reduced: false };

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
  f.k = k; f.x = x; f.y = y; f.col = col; f.t = 0; f.life = life; f.size = 1; f.vx = 0; f.vy = 0; f.combo = false;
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
let clock = 0, lastKill = -9, combo = 0, comboFx = null;
function killCombo(x, y) {
  combo = clock - lastKill < 0.6 ? combo + 1 : 1;
  lastKill = clock;
  if (combo < 3) return;
  if (comboFx && comboFx.k === K_TXT && comboFx.t < comboFx.life && comboFx.combo) {
    comboFx.txt = COMBO[Math.min(99, combo)]; comboFx.t = 0; comboFx.size = Math.min(2, 1 + combo * 0.06);
  } else {
    const f = add(K_TXT, x, y - 0.5, '#ffd84a', 0.9);
    if (f) { f.txt = COMBO[combo]; f.size = 1.1; f.combo = true; comboFx = f; }
  }
}

// Le premier groupe de la partie s'accompagne du conseil (une fonction que rien n'annonce n'existe pas).
let hinted = false;

export function clearFx() { n = 0; view.shake = 0; combo = 0; comboFx = null; hinted = false; }

/** Traduit un événement de la partie en effets. */
export function fxEvent(e, S) {
  switch (e.k) {
    case EV.recruit: text(e.x, e.y, JOIN[e.cls], '#f5c542', 1); break;
    case EV.crash: text(e.x, e.y, 'Aïe !', '#e8574a', 1); burst(e.x, e.y, CLASS_COLORS[e.cls]); shake(0.25); break;
    // Bleu : un chevalier voisin a amorti le coup.
    case EV.heroHit: text(e.x, e.y, num(MINUS, e.n), e.boss ? '#9ec9ff' : '#e8574a', 0.6, 0.8); shake(0.08); break;
    // Plus le coup est fort, plus le chiffre est gros (et doré au-delà de 10).
    case EV.dmg: text(e.x, e.y, num(NUM, e.n), e.n >= 10 ? '#ffd84a' : '#ffffff', 0.5, Math.min(1.5, 0.75 + e.n * 0.03)); break;
    case EV.heal: text(e.x, e.y, num(PLUS, e.n), '#7dff9a', 0.7, 0.8); break;
    case EV.slash: add(K_SLASH, e.x, e.y, e.boss ? '#ffd84a' : '#fff', 0.18); break;
    case EV.ring: { const f = add(K_RING, e.x, e.y, '#b583ff', 0.3); if (f) f.r = e.n; break; }
    case EV.kill:
      burst(e.x, e.y, e.boss ? ENEMY_COLORS.boss : ENEMY_COLORS[e.cls]);
      killCombo(e.x, e.y);
      if (e.boss) text(e.x, e.y, 'Chef vaincu !', '#f5c542', 1.4, 1.2);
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
      if (e.cls === 'mage' && e.n === 2) add(K_FLASH, 0, 0, '#ff9a3c', 0.6);
      else add(K_FLASH, 0, 0, SUPER_COL[e.cls], 0.25);
      if (e.cls === 'cleric') for (const h of S.heroes) { const f = add(K_RING, h.vx, h.vy, '#7dff9a', 0.7); if (f) f.r = 1; }
      if (e.cls === 'knight' && e.n !== 3) for (const h of S.heroes) { const f = add(K_RING, h.vx, h.vy, '#ffd84a', 0.4); if (f) f.r = 0.9; }
      shake(0.15);
      break;
    }
    case EV.shock: { const f = add(K_RING, e.x, e.y, '#9ec9ff', 0.7); if (f) f.r = 14; shake(0.3); break; }
    case EV.arrowRain: { const f = add(K_FALL, e.x, e.y, '#efe2bd', Math.max(0.05, e.n / 1000) + 0.15); if (f) f.r = Math.max(0.05, e.n / 1000); break; }
    case EV.impact: {
      const f = add(K_RING, e.x, e.y, '#ff9a3c', 0.45); if (f) f.r = e.n;
      const g = add(K_RING, e.x, e.y, '#ffe58a', 0.3); if (g) g.r = e.n * 0.6;
      burst(e.x, e.y, '#ffb347'); burst(e.x, e.y, e.cls === 'meteore' ? '#6b4a33' : '#ff7a2a');
      shake(e.cls === 'meteore' ? 0.2 : 0.12);
      break;
    }
    case EV.assist: text(e.x, e.y - 0.4, 'Ouf !', '#f5c542', 1); break;
    case EV.bossArrive: text(S.cols / 2, S.rows / 2, 'Un chef orc arrive !', '#e8574a', 1.6, 1.2); break;
  }
}

function shake(v) { if (!view.reduced) view.shake = Math.max(view.shake, v); }

export function tickFx(dt) {
  clock += dt;
  let w = 0;
  for (let i = 0; i < n; i++) {
    const f = pool[i];
    f.t += dt;
    if (f.k === K_P) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.9; f.vy *= 0.9; }
    if (f.t < f.life) {
      if (w !== i) { pool[i] = pool[w]; pool[w] = f; }
      w++;
    }
  }
  n = w;
  view.shake = Math.max(0, view.shake - dt);
}

const FONTS = {};
const font = (px) => FONTS[px] || (FONTS[px] = `${px}px "Tiny5",monospace`);

/** @param {CanvasRenderingContext2D} ctx */
export function drawFx(ctx, T) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {
    const f = pool[i], k = f.t / f.life;
    ctx.globalAlpha = 1 - k;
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
      // Une flèche qui tombe du ciel jusqu'à sa cible (f.r : durée de la chute), puis un éclat.
      if (f.t < f.r) {
        const g = f.t / f.r, y = (f.y - 4 * (1 - g)) * T;
        ctx.globalAlpha = 1;
        ctx.fillStyle = f.col; ctx.fillRect(f.x * T - T * 0.04, y - T * 0.5, T * 0.08, T * 0.5);
        ctx.fillStyle = '#4fb95e'; ctx.fillRect(f.x * T - T * 0.09, y - T * 0.58, T * 0.18, T * 0.12);
        ctx.fillStyle = '#e8ecf5'; ctx.fillRect(f.x * T - T * 0.06, y - T * 0.04, T * 0.12, T * 0.1);
      } else { ctx.globalAlpha = 1 - (f.t - f.r) / (f.life - f.r); ctx.fillStyle = '#d99a5a'; ctx.fillRect(f.x * T - T * 0.15, f.y * T - T * 0.04, T * 0.3, T * 0.08); }
    } else if (f.k === K_FLASH) {
      if (!view.reduced) { ctx.globalAlpha = 0.45 * (1 - k); ctx.fillStyle = f.col; ctx.fillRect(-T, -T, T * 60, T * 60); }
    } else if (f.k === K_COLUMN) {
      // Colonne de lumière : un héros revient.
      const a = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7;
      ctx.globalAlpha = 0.55 * a; ctx.fillStyle = f.col; ctx.fillRect(f.x * T - T * 0.4, 0, T * 0.8, (f.y + 0.3) * T);
      ctx.globalAlpha = 0.85 * a; ctx.fillStyle = '#ffffff'; ctx.fillRect(f.x * T - T * 0.12, 0, T * 0.24, (f.y + 0.3) * T);
    } else if (f.k === K_SLASH) {
      ctx.strokeStyle = f.col; ctx.lineWidth = Math.max(2, T / 10);
      ctx.beginPath(); ctx.arc(f.x * T, f.y * T, T * 0.4, -1 + k * 2, 0.4 + k * 2); ctx.stroke();
    } else {
      ctx.font = font(Math.round(T * 0.5 * f.size));
      const y = (f.y - k * 0.7) * T;
      ctx.lineWidth = 3; ctx.strokeStyle = '#0c0918';
      ctx.strokeText(f.txt, f.x * T, y);
      ctx.fillStyle = f.col;
      ctx.fillText(f.txt, f.x * T, y);
    }
  }
  ctx.globalAlpha = 1;
}
