// Les écrans posés sur l'arène (menu, pause, amélioration, fin) et les pastilles.
import { CLASS_KEYS, UPGRADES } from '../core/balance.js';
import { synergyLevel } from '../core/synergies.js';
import { chaineOuverte } from '../core/chaines.js';
import { spriteCanvas, spriteKey } from '../render/sprites.js';
import { NEIGHBOR_BITS } from '../core/formation.js';
import { CLASS_TEXT, SUPER_TEXT, CHAINE_TEXT, heroName, upgradeText } from './texts.js';
import { view } from '../render/fx.js';

export const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
const OVERLAYS = ['menu', 'up', 'go', 'pause'];

/** Montre un écran (ou aucun avec null) et y place le focus clavier. */
export function show(id) {
  for (const o of OVERLAYS) $(o).classList.toggle('show', o === id);
  if (id) $('geste').hidden = true; // un écran posé : le doigt de départ s’efface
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
/** @type {(k: string) => void} */
let onSuper = () => {};
/** Ce que fait une tuile touchée (lancer le super pouvoir de sa classe). */
export function surTuile(fn) { onSuper = fn; }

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
    // Une tuile est un bouton : jauge pleine, elle lance le super pouvoir de sa classe.
    const d = document.createElement('button'), sp = SUPER_TEXT[k][top];
    d.className = 'chip' + (lv >= 3 ? ' on max' : lv >= 2 ? ' on' : n ? '' : ' off');
    d.dataset.k = k;
    d.disabled = !n;
    const label = t.name + ' ×' + n + (n ? ', super pouvoir : ' + sp.name + ' (' + sp.desc + ')' : '');
    // Tuile de cuivre (1.7.0) : la réaction en chaîne de la classe est ouverte.
    const ch = chaineOuverte(S, k) ? ', réaction en chaîne : ' + CHAINE_TEXT[k].toLowerCase() + ' (tué par un héros de palier 2 ou plus)' : '';
    d.title = label + ch;
    d.setAttribute('aria-label', label + ch);
    d.addEventListener('click', () => onSuper(k));
    // Deux noms : la classe, et le pouvoir qu'elle lance, montré seulement jauge pleine (1.8.1,
    // Julie : on ne voyait pas qu'une tuile pouvait se lancer). Le CSS choisit (.syn.pret).
    const nm = document.createElement('b'), pw = document.createElement('b'), s = document.createElement('span');
    nm.className = 'cl'; nm.textContent = t.name;
    pw.className = 'pw'; pw.textContent = n ? sp.name : '';
    s.append(spriteCanvas(spriteKey(k, top)), '×' + n);
    d.append(nm, pw, s);
    box.appendChild(d);
  }
}

// ---------- Choix d'amélioration ----------

/**
 * L’aide reçue d’un voisin, en symbole plutôt qu’en carré de couleur (une couleur ne
 * dit pas « protège » ou « soigne ») : bouclier, chevrons de vitesse, épée, cœur,
 * Grilles de 7 sur 7 : « # » première couleur, « + » seconde.
 * Une couleur par EFFET, pas par classe (une flamme violette ne se lisait pas, le
 * violet est déjà le fond des cases ; puis Julie a voulu une épée et un cœur rouge) : chacune ressort d’au moins 3:1 sur TOUS les fonds
 * de case, la case choisie comprise (banc cortege-cercle-voir).
 */
const ICONES = {
  knight: ['#######', '#######', '#######', '#######', '#######', '.#####.', '..###..'],
  archer: ['#..#...', '##.##..', '.##.##.', '..##.##', '.##.##.', '##.##..', '#..#...'],
  mage: ['......+', '.....++', '....++.', '.#.++..', '..#+...', '.#.#...', '#......'],
  cleric: ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'],
};
export const AIDE_COULEURS = {
  knight: ['#7fb0ff'], // bouclier acier clair
  archer: ['#5fd07a'], // chevrons vert vif
  mage: ['#ffd84a', '#e8ecf5'], // épée : garde et poignée d’or, lame d’acier
  cleric: ['#ff7060'], // cœur rouge (3:1 juste sur la case choisie)
};
const NOMS_AIDE = { knight: 'protégé', archer: 'pressé', mage: 'renforcé', cleric: 'soigné' };
const SVG = 'http://www.w3.org/2000/svg';
function icone(k) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 7 7');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  svg.dataset.aide = k;
  for (const [c, col] of [['#', AIDE_COULEURS[k][0]], ['+', AIDE_COULEURS[k][1]]]) {
    let d = '';
    ICONES[k].forEach((row, y) => { for (let x = 0; x < 7; x++) if (row[x] === c) d += 'M' + x + ' ' + y + 'h1v1h-1z'; });
    if (!d || !col) continue;
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', col);
    svg.appendChild(p);
  }
  return svg;
}
let sel = -1;
/** Les héros d'avant le choix : ceux qui n'y sont pas sont NOUVEAUX (recrue, fusion). */
let before = null;
let swapFn = null;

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
    b.className = 'fh' + (i === 0 ? ' tete' : '') + (i === sel ? ' sel' : '') + (h.tier > 1 ? ' p' + h.tier : '') + (before && !before.has(h) ? ' neuf' : '');
    const aides = CLASS_KEYS.filter((k) => h.nb & NEIGHBOR_BITS[k]).map((k) => NOMS_AIDE[k]);
    b.setAttribute('aria-label', (i + 1) + ' : ' + heroName(h) + (i === 0 ? ', en tête' : '') + (aides.length ? ', ' + aides.join(', ') : ''));
    b.setAttribute('aria-pressed', String(i === sel));
    b.appendChild(spriteCanvas(spriteKey(h.cls, h.tier)));
    const pips = document.createElement('span');
    pips.className = 'pips';
    for (const k of CLASS_KEYS) if (h.nb & NEIGHBOR_BITS[k]) pips.appendChild(icone(k));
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
    A.textContent = heroName(h) + ' : ' + t.power + aide;
  } else A.textContent = '';
}

/**
 * L’échange se MONTRE au lieu de s’écrire : deux héros de la file changent de place
 * sous les yeux du joueur, puis reviennent (rien ne change dans la partie). Avec les
 * animations réduites, une phrase la remplace.
 */
function montrerEchange() {
  const box = $('upF'), n = box.children.length;
  if (n < 2) return;
  if (view.reduced) { $('upA').textContent = 'Touche deux héros pour les échanger.'; return; }
  const a = /** @type {HTMLElement} */ (box.children[n > 2 ? 1 : 0]), b = /** @type {HTMLElement} */ (box.children[n > 2 ? 2 : 1]);
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
  const dx = rb.left - ra.left, dy = rb.top - ra.top;
  const opts = { duration: 1700, delay: 600, iterations: 2, easing: 'ease-in-out' };
  const anims = [
    a.animate([{ transform: 'none' }, { transform: 'scale(1.12)', offset: 0.12 }, { transform: 'none', offset: 0.22 },
      { transform: `translate(${dx}px, ${dy}px)`, offset: 0.5 }, { transform: `translate(${dx}px, ${dy}px)`, offset: 0.7 }, { transform: 'none' }], opts),
    b.animate([{ transform: 'none' }, { transform: 'none', offset: 0.22 },
      { transform: `translate(${-dx}px, ${-dy}px)`, offset: 0.5 }, { transform: `translate(${-dx}px, ${-dy}px)`, offset: 0.7 }, { transform: 'none' }], opts),
  ];
  a.classList.add('demo'); b.classList.add('demo');
  const fin = () => { for (const x of anims) x.cancel(); a.classList.remove('demo'); b.classList.remove('demo'); };
  anims[0].finished.then(fin, () => {});
  box.addEventListener('pointerdown', fin, { once: true });
}

/** @param {(i:number) => void} onPick @param {(i:number, j:number) => void} onSwap @param {boolean} [demo] montrer l’échange */
export function showUpgrades(S, onPick, onSwap, demo = false) {
  sel = -1;
  before = null;
  swapFn = onSwap;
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
  if (demo) requestAnimationFrame(montrerEchange);
}

/**
 * Après une recrue choisie : la file la montre (et la fusion qu'elle a faite), les
 * cartes laissent place à « Reprendre ». On peut encore échanger des héros.
 * @param {Set<object>} avant les héros d'avant le choix  @param {() => void} onGo
 */
export function showRecruit(S, avant, onGo) {
  sel = -1;
  before = avant;
  showFile(S, swapFn);
  const box = $('upL');
  box.textContent = '';
  const b = document.createElement('button');
  b.className = 'btn';
  b.id = 'upGo';
  b.textContent = 'Reprendre';
  b.addEventListener('click', onGo);
  box.appendChild(b);
  b.focus({ preventScroll: true });
}
