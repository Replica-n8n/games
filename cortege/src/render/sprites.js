// Sprites pré-rendus une fois, en 16 bits (18 × 18 avec le contour) : normal et
// blanc (flash quand on est touché).
import { MAPS, shade16 } from './pixels.js';
import { MAPS16, HEROS16, PAL16, pas16, trace16 } from './pixels16.js';

/** Côté d'un sprite en pixels, contour compris ; le dessin fait 16 de ces 18. */
export const SPRITE_PX = 18;

function make(map, white, miroir = false) {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_PX;
  const g = c.getContext('2d'), px = typeof map === 'string' ? trace16(MAPS16[map], white) : Array.isArray(map[0]) ? map : map.length === 16 ? trace16(map, white) : shade16(map, white);
  if (miroir) { g.translate(SPRITE_PX, 0); g.scale(-1, 1); }
  for (let y = 0; y < SPRITE_PX; y++) for (let x = 0; x < SPRITE_PX; x++) {
    if (px[y][x]) { g.fillStyle = px[y][x]; g.fillRect(x, y, 1, 1); }
  }
  return c;
}

/** La gemme des super pouvoirs (6 × 5, contour compris : 8 × 7). */
const GEMME = ['..cW..', '.cddb.', 'cddddb', '.bddb.', '..bb..'];
const GEM_COL = { c: '#9ef0ff', W: '#ffffff', d: '#4fc3e8', b: '#2a7fb0' };
export const GEM = document.createElement('canvas');
{
  const h = GEMME.length, w = GEMME[0].length, g = GEM.getContext('2d'), at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && GEMME[j][i] !== '.';
  GEM.width = w + 2; GEM.height = h + 2;
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    const col = at(i, j) ? GEM_COL[GEMME[j][i]] : (at(i + 1, j) || at(i - 1, j) || at(i, j + 1) || at(i, j - 1)) ? '#10202a' : null;
    if (col) { g.fillStyle = col; g.fillRect(i + 1, j + 1, 1, 1); }
  }
}

/** @type {Record<string, HTMLCanvasElement>} */
export const SPR = {};
/** @type {Record<string, HTMLCanvasElement>} */
export const SPW = {};
// Un personnage dessiné en 16×16 (pixels16.js) remplace son ancien 8×8 agrandi.
// Les monstres nés en 16 bits (le village, 1.8.0) n'ont pas d'ancien 8×8.
for (const k of new Set([...Object.keys(MAPS), ...Object.keys(MAPS16)])) { const m = MAPS16[k] ? k : MAPS[k]; SPR[k] = make(m, false); SPW[k] = make(m, true); }

/**
 * Les héros en marche : VUE[clé][vue][pas] (et VUEW, blancs), vue = face, dos, cote
 * (vers la droite) ou coteG (le profil retourné).
 * @type {Record<string, Record<string, HTMLCanvasElement[]>>}
 */
export const VUE = {};
/** @type {Record<string, Record<string, HTMLCanvasElement[]>>} */
export const VUEW = {};
for (const k of HEROS16) {
  VUE[k] = {}; VUEW[k] = {};
  for (const [v, src, mir] of [['face', 'face', false], ['dos', 'dos', false], ['cote', 'cote', false], ['coteG', 'cote', true]]) {
    VUE[k][v] = pas16(k, src).map((m) => make(trace16(m), false, mir));
    VUEW[k][v] = pas16(k, src).map((m) => make(trace16(m, true), true, mir));
  }
}

/** La clé du sprite d'un héros : sa classe, suivie de son palier à partir de 2 (« knight2 »). */
export const spriteKey = (cls, tier = 1) => (tier > 1 ? cls + tier : cls);

/** Une petite toile du sprite, pour l'interface (pastilles, cartes). */
export function spriteCanvas(k) {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_PX;
  c.getContext('2d').drawImage(SPR[k], 0, 0);
  return c;
}

/**
 * Pour qu'un monstre se lise dans la nuit (1.4.0), deux calques posés APRÈS elle :
 * REFLET[k], ses yeux dans leur couleur (le feu follet, lui, brille tout entier de son
 * corps pâle : ses yeux sont sombres) ; CONTOUR[k], son liseré, en bleu de lune.
 * @type {Record<string, HTMLCanvasElement>}
 */
export const REFLET = {};
/** @type {Record<string, HTMLCanvasElement>} */
export const CONTOUR = {};
/** Les lettres qui brillent dans la nuit (pixels16.js) : les yeux ; pour la chauve-souris,
 *  violette sur la nuit bleue, aussi le bord clair des ailes (sinon elle s'y perdait). */
export const YEUX = { slime: 'o', bat: 'EP', wisp: 'c', frog: 'W', orc: 'e', mini: 'o', flammeche: 'c', tetard: 'W', torche: 'eFY', rat: 'oE', pillard: 'eFY' };
for (const [k, oeil] of Object.entries(YEUX)) {
  const m = MAPS16[k], t = trace16(m), lettre = (x, y) => (m[y - 1] && m[y - 1][x - 1]) || '.';
  REFLET[k] = make(t.map((r, y) => r.map((_, x) => (oeil.includes(lettre(x, y)) && lettre(x, y) !== '.' ? PAL16[lettre(x, y)] : null))), false);
  CONTOUR[k] = make(t.map((r, y) => r.map((c, x) => (c && lettre(x, y) === '.' ? '#9ec9ff' : null))), false);
}

/**
 * Ce qu'un monstre garde dans la nuit, en UNE vignette (1.6.0) : une part de sa couleur de
 * jour (RAPPEL), son liseré de lune (LISERE) et ses yeux. Avant, trois images par monstre
 * après la nuit : au plafond de 110 monstres, une image coûtait 13 ms.
 * Le fretin reste petit et SOMBRE : les orcs et les chefs se lisent avant lui.
 */
export const RAPPEL = { bat: 0.6, mini: 0.35, flammeche: 0.35, tetard: 0.35, rat: 0.35, autre: 0.5 };
export const LISERE = { bat: 1, mini: 0.45, flammeche: 0.45, tetard: 0.45, rat: 0.45, autre: 0.7 };
/** La vignette de nuit d'un dessin 16×16 du monstre k (miroir : retourné). */
function nuitDe(m, k, miroir = false) {
  const oeil = YEUX[k], t = trace16(m), lettre = (x, y) => (m[y - 1] && m[y - 1][x - 1]) || '.';
  const reflet = make(t.map((r, y) => r.map((_, x) => (oeil.includes(lettre(x, y)) && lettre(x, y) !== '.' ? PAL16[lettre(x, y)] : null))), false, miroir);
  const contour = make(t.map((r, y) => r.map((c, x) => (c && lettre(x, y) === '.' ? '#9ec9ff' : null))), false, miroir);
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_PX;
  const g = c.getContext('2d');
  g.globalAlpha = RAPPEL[k] || RAPPEL.autre; g.drawImage(make(m, false, miroir), 0, 0);
  g.globalAlpha = LISERE[k] || LISERE.autre; g.drawImage(contour, 0, 0);
  g.globalAlpha = 1; g.drawImage(reflet, 0, 0);
  return c;
}
/** @type {Record<string, HTMLCanvasElement>} */
export const NUIT = {};
for (const k of Object.keys(YEUX)) NUIT[k] = nuitDe(MAPS16[k], k);

/**
 * Une image d'un monstre animé (render/anim.js) : normale, blanche (touché) et de nuit,
 * dessinée depuis une carte 16×16 ; miroir = tourné vers la gauche.
 * @param {string[]} m @param {string} k @param {boolean} [miroir]
 */
export function vignettes(m, k, miroir = false) {
  return { n: make(m, false, miroir), w: make(m, true, miroir), nuit: YEUX[k] ? nuitDe(m, k, miroir) : null };
}
