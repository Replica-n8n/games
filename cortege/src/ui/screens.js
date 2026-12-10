// Les écrans posés sur l'arène (menu, pause, amélioration, fin) et les pastilles.
import { CLASS_KEYS, UPGRADES } from '../core/balance.js';
import { synergyLevel } from '../core/synergies.js';
import { spriteCanvas, spriteKey } from '../render/sprites.js';
import { CLASS_COLORS } from '../render/pixels.js';
import { NEIGHBOR_BITS } from '../core/formation.js';
import { CLASS_TEXT, heroName, upgradeText } from './texts.js';

export const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const OVERLAYS = ['menu', 'up', 'go', 'pause'];

/** Montre un écran (ou aucun avec null) et y place le focus clavier. */
export function show(id) {
  for (const o of OVERLAYS) $(o).classList.toggle('show', o === id);
  // Hors partie (menu, fin), les compteurs et les pastilles cèdent leur place à l'écran.
  document.body.classList.toggle('hors-partie', id === 'menu' || id === 'go');
  if (id) {
    const first = /** @type {HTMLElement|null} */ ($(id).querySelector('.upc') || $(id).querySelector('button:not([hidden])'));
    first?.focus({ preventScroll: true });
  } else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

// ---------- Barre du haut ----------
let hw = -1, hs = -1;
export function hud(wave, score) {
  if (wave !== hw) { hw = wave; $('hw').textContent = String(wave); }
  if (score !== hs) { hs = score; $('hs').textContent = String(score); }
}

// ---------- Pastilles de synergie ----------
const last = Object.fromEntries(CLASS_KEYS.map((k) => [k, -1]));
/** Ne reconstruit les pastilles que si un compte a changé. */
export function synergies(S) {
  let same = true;
  const key = (k) => (S ? S.cnt[k] * 10 + S.top[k] : -2);
  for (const k of CLASS_KEYS) if (key(k) !== last[k]) { same = false; break; }
  if (same) return;
  const box = $('syn');
  box.textContent = '';
  for (const k of CLASS_KEYS) last[k] = key(k);
  if (!S) return;
  for (const k of CLASS_KEYS) {
    const n = S.cnt[k], top = Math.max(1, S.top[k]), lv = synergyLevel(n, top), t = CLASS_TEXT[k].tiers[top];
    const d = document.createElement('div');
    d.className = 'chip' + (lv >= 3 ? ' on max' : lv >= 2 ? ' on' : n ? '' : ' off');
    const label = t.name + ' ×' + n + (t.power ? ' : ' + t.power : '');
    d.title = label;
    d.setAttribute('role', 'img');
    d.setAttribute('aria-label', label);
    const nm = document.createElement('b'), s = document.createElement('span');
    nm.textContent = t.name;
    s.append(spriteCanvas(spriteKey(k, top)), '×' + n);
    d.append(nm, s);
    box.appendChild(d);
  }
}

// ---------- Choix d'amélioration ----------
const AIDE_FILE = 'Touche deux héros pour les échanger. Trois pareils côte à côte fusionnent.';
let sel = -1;

/**
 * La file en boutons : le sprite du héros (selon son palier), une pastille par aide
 * reçue de ses voisins. Touche un héros : ce qu'il apporte ; touche-en un autre :
 * échange (et un trio formé fusionne aussitôt).
 */
function showFile(S, onSwap) {
  const box = $('upF');
  box.textContent = '';
  S.heroes.forEach((h, i) => {
    const b = document.createElement('button');
    b.className = 'fh' + (i === 0 ? ' tete' : '') + (i === sel ? ' sel' : '') + (h.tier > 1 ? ' p' + h.tier : '');
    b.setAttribute('aria-label', (i + 1) + ' : ' + heroName(h) + (i === 0 ? ', en tête' : ''));
    b.setAttribute('aria-pressed', String(i === sel));
    b.appendChild(spriteCanvas(spriteKey(h.cls, h.tier)));
    const pips = document.createElement('span');
    pips.className = 'pips';
    for (const k of CLASS_KEYS) if (h.nb & NEIGHBOR_BITS[k]) { const p = document.createElement('i'); p.style.background = CLASS_COLORS[k]; pips.appendChild(p); }
    b.appendChild(pips);
    b.addEventListener('click', () => {
      if (sel < 0) sel = i;
      else if (sel === i) sel = -1;
      else { onSwap(sel, i); sel = -1; }
      showFile(S, onSwap);
      /** @type {HTMLElement} */ (box.children[i])?.focus({ preventScroll: true });
    });
    box.appendChild(b);
  });
  const h = S.heroes[sel], A = $('upA');
  if (h) {
    const t = CLASS_TEXT[h.cls].tiers[h.tier];
    // Le paladin dit déjà sa protection : on ne la répète pas.
    const aide = h.cls === 'knight' && h.tier >= 2 ? '' : (t.power ? ' ; ' : '') + CLASS_TEXT[h.cls].aide;
    A.textContent = heroName(h) + ' : ' + t.power + aide + '. Touche un autre héros pour l’échanger.';
  } else A.textContent = AIDE_FILE;
}

/** @param {(i:number) => void} onPick @param {(i:number, j:number) => void} onSwap */
export function showUpgrades(S, onPick, onSwap) {
  sel = -1;
  showFile(S, onSwap);
  $('upT').textContent = 'Vague ' + S.wave + ' terminée';
  const box = $('upL');
  box.textContent = '';
  S.choices.forEach((id, i) => {
    const p = upgradeText(id, S, UPGRADES);
    const b = document.createElement('button');
    b.className = 'upc';
    const ic = document.createElement('i');
    if (p.sprite) { ic.appendChild(spriteCanvas(p.sprite)); ic.className = 'spr'; } else ic.textContent = p.icon;
    const t = document.createElement('div'), bb = document.createElement('b'), sp = document.createElement('span');
    bb.textContent = p.title;
    sp.textContent = p.desc;
    t.append(bb, sp);
    b.append(ic, t);
    b.addEventListener('click', () => onPick(i));
    box.appendChild(b);
  });
  show('up');
}
