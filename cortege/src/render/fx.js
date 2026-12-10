// Effets visuels : chiffres de dégâts, éclats, entailles, ondes, tremblement.
// Une réserve fixe d'effets, réutilisés : aucune allocation pendant la partie.
import { EV } from '../core/events.js';
import { CLASS_COLORS, ENEMY_COLORS } from './pixels.js';
import { CLASS_TEXT } from '../ui/texts.js';
import { WORLDS } from '../core/worlds.js';

const MAX = 600;
const K_TXT = 1, K_P = 2, K_RING = 3, K_SLASH = 4;
const pool = [];
for (let i = 0; i < MAX; i++) pool.push({ k: 0, x: 0, y: 0, vx: 0, vy: 0, col: '', txt: '', t: 0, life: 0, size: 1, r: 0 });
let n = 0;

/** Tremblement de l'écran, en secondes restantes. */
export const view = { shake: 0, reduced: false };

// Textes préparés une fois (les chiffres jusqu'à 999).
const NUM = [], MINUS = [], PLUS = [];
for (let i = 0; i < 1000; i++) { NUM.push(String(i)); MINUS.push('-' + i); PLUS.push('+' + i); }
const num = (a, i) => a[Math.min(999, Math.max(0, i))];
const JOIN = {}, FALL = {};
for (const k in CLASS_TEXT) { JOIN[k] = CLASS_TEXT[k].name + ' rejoint !'; FALL[k] = CLASS_TEXT[k].name + ' tombe'; }
const WAVE = [], WAVE_BOSS = [];
for (let i = 0; i < 200; i++) { WAVE.push('Vague ' + i); WAVE_BOSS.push('Vague ' + i + ' · boss'); }

// Le nom du monde, et son tour de boucle (« La crypte · 2e tour »).
const worldText = (w, loop) => WORLDS[w].name + (loop ? ' · ' + (loop + 1) + 'e tour' : '');

function add(k, x, y, col, life) {
  if (n >= MAX) return null;
  const f = pool[n++];
  f.k = k; f.x = x; f.y = y; f.col = col; f.t = 0; f.life = life; f.size = 1; f.vx = 0; f.vy = 0;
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

export function clearFx() { n = 0; view.shake = 0; }

/** Traduit un événement de la partie en effets. */
export function fxEvent(e, S) {
  switch (e.k) {
    case EV.recruit: text(e.x, e.y, JOIN[e.cls], '#f5c542', 1); break;
    case EV.crash: text(e.x, e.y, 'Aïe !', '#e8574a', 1); burst(e.x, e.y, CLASS_COLORS[e.cls]); shake(0.25); break;
    case EV.heroHit: text(e.x, e.y, num(MINUS, e.n), '#e8574a', 0.6, 0.8); shake(0.08); break;
    case EV.dmg: text(e.x, e.y, num(NUM, e.n), '#ffffff', 0.5, 0.8); break;
    case EV.heal: text(e.x, e.y, num(PLUS, e.n), '#7dff9a', 0.7, 0.8); break;
    case EV.slash: add(K_SLASH, e.x, e.y, '#fff', 0.18); break;
    case EV.ring: { const f = add(K_RING, e.x, e.y, '#b583ff', 0.3); if (f) f.r = e.n; break; }
    case EV.kill:
      burst(e.x, e.y, e.boss ? ENEMY_COLORS.boss : ENEMY_COLORS[e.cls]);
      if (e.boss) text(e.x, e.y, 'Chef vaincu !', '#f5c542', 1.4, 1.2);
      break;
    case EV.heroDie: burst(e.x, e.y + 0.4, CLASS_COLORS[e.cls]); text(e.x, e.y, FALL[e.cls], '#e8574a', 1.1, 0.8); shake(0.15); break;
    case EV.wave: text(S.cols / 2, S.rows / 2 - 2, (e.boss ? WAVE_BOSS : WAVE)[Math.min(199, e.n)], '#f5c542', 1.8, 1.5); break;
    case EV.world: if (S.wave > 1 || S.loop) text(S.cols / 2, S.rows / 2 - 4, worldText(e.n, S.loop), '#9ef0ff', 2.2, 1.6); break;
    case EV.leap: burst(e.x, e.y + 0.3, '#5a4a32'); break;
    case EV.bossArrive: text(S.cols / 2, S.rows / 2, 'Un chef orc arrive !', '#e8574a', 1.6, 1.2); break;
  }
}

function shake(v) { if (!view.reduced) view.shake = Math.max(view.shake, v); }

export function tickFx(dt) {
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
const font = (px) => FONTS[px] || (FONTS[px] = `700 ${px}px "Pixelify Sans",monospace`);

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
    } else if (f.k === K_SLASH) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, T / 10);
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
