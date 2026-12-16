// Le sol du monde, dessiné UNE fois à chaque changement de taille ou de monde.
import { mulberry32 } from '../core/rng.js';
import { WORLDS } from '../core/worlds.js';
import { PAL16 } from './pixels16.js';
import { peindreVillage } from './village.js';

/**
 * Les détails du sol, dessinés comme les personnages : 1 = clair du monde, 2 = moyen,
 * 3 = joint, une autre lettre = une couleur de pixels16. [dessin, part des cases].
 */
const touffe = ['.1..1.', '.21.12', '2.22.2'];
const DETAILS = {
  // Le village brûlé (1.8.0) : paille éparse, cendres, braises, cailloux.
  village: [[['.Y..Y', 'U.YU.', '.U..U'], 0.22], [['3.3.', '.33.', '3..3'], 0.16], [['.F.', 'FeF', '.e.'], 0.06], [['.J.', 'JIK', '.K.'], 0.08], [touffe, 0.1]],
  plaine: [[touffe, 0.38], [['1.1', '212', '.2.'], 0.2], [['.E.', 'EYE', '.E.', '.2.'], 0.05], [['.W.', 'WYW', '.W.', '.2.'], 0.04], [['.II.', 'IJJK', '.KK.'], 0.04]],
  crypte: [[['3...', '.3..', '.33.', '...3'], 0.18], [['.gh', 'ghh', '.h.'], 0.08], [['.J.J', 'J.J.'], 0.1], [['W..W', '.WW.', 'W..W'], 0.03], [['.ww.', 'wkkw', '.ww.', '.v.v'], 0.015]],
  marais: [[['.1..1', '.2.12', '.2.2.', '2..2.'], 0.28], [['.cdd.', 'dbbbd', '.ddd.'], 0.07], [['.EE.', 'EoEe', '.ww.'], 0.035], [touffe, 0.12]],
};

/**
 * Sol de chaque monde, façon borne 16 bits : dalle claire, dalle sombre, joint sombre
 * (bas et droite), arête claire (haut), puis le détail (touffes, fissures, roseaux) et
 * ses deux couleurs, les petites taches (fleurs, os, lucioles), et la lueur.
 */
const SOLS = {
  village: { a: '#463a4a', b: '#403446', joint: '#2a2032', arete: '#57485a', d1: '#2a2032', d2: '#8a7a6a', taches: ['#ff9a3c', '#e8401f'], lueur: '#ff9a3c24', detail: 'cendre' },
  plaine: { a: '#215466', b: '#1d4a5a', joint: '#17394a', arete: '#2b6a78', d1: '#3f8c7e', d2: '#6cc7a0', taches: ['#ff8fb8', '#ffe27a'], lueur: '#9ef0ff30', detail: 'touffe' },
  crypte: { a: '#30365a', b: '#2a2f50', joint: '#1c1f38', arete: '#414a78', d1: '#1c1f38', d2: '#5a6496', taches: ['#d9d2bf', '#8a93c8'], lueur: '#b583ff26', detail: 'fissure' },
  marais: { a: '#24473a', b: '#1f3f33', joint: '#163026', arete: '#2f5c48', d1: '#4f8f5a', d2: '#b5e06a', taches: ['#e8f59a', '#9ef0ff'], lueur: '#b5e06a22', detail: 'roseau' },
};

/**
 * @param {HTMLCanvasElement} c toile hors écran, à la taille en pixels réels
 * @param {{cols:number, rows:number, T:number, dpr:number, world:number}} v
 */
export function paintFloor(c, v) {
  const { cols, rows, T, dpr } = v;
  const W = WORLDS[v.world] || WORLDS[0], P = SOLS[W.id];
  c.width = Math.round(cols * T * dpr);
  c.height = Math.round(rows * T * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const r = mulberry32(7 + v.world), u = T / 16;
  if (peindreVillage(g, W.id, cols, rows, T, W.walls, r)) return;
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w * u, h * u); };
  const lettre = (ch) => (ch === '1' ? P.d2 : ch === '2' ? P.d1 : ch === '3' ? P.joint : PAL16[ch]);
  const mini = (X, Y, m) => m.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') px(X + i * u, Y + j * u, 1, 1, lettre(ch)); }));
  const choix = DETAILS[W.id] || DETAILS.plaine;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const X = x * T, Y = y * T;
      g.fillStyle = (x + y) % 2 ? P.a : P.b;
      g.fillRect(X, Y, T, T);
      // Une dalle a du relief : arête claire en haut et à gauche, joint sombre en bas et à droite.
      px(X, Y + 15 * u, 16, 1, P.joint);
      px(X + 15 * u, Y, 1, 16, P.joint);
      px(X, Y, 15, 1, P.arete);
      if (W.id === 'crypte') {
        px(X, Y, 1, 15, P.arete);
        if (r() < 0.3) { px(X + 7 * u, Y + u, 1, 14, P.joint); px(X + 8 * u, Y + u, 1, 14, P.arete); } // dalle fendue en deux
      }
      // Un détail dessiné, posé au hasard dans la case (jamais sur ses bords).
      let t = r();
      for (const [m, p] of choix) {
        if (t < p) { const w = m[0].length, h = m.length; mini(X + (2 + Math.floor(r() * (12 - w))) * u, Y + (2 + Math.floor(r() * (12 - h))) * u, m); break; }
        t -= p;
      }
    }
  }
  const at = (m, x, y) => m && m[y * cols + x];
  if (W.mud) mudPools(g, W.mud, cols, rows, T, r);
  // La crypte : chaque paire de cases bloquées devient un objet différent (sarcophage, colonne
  // brisée, piliers), sur les MÊMES cases. Julie : « juste des colonnes », c'était monotone.
  let n = 0;
  if (W.walls) for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!at(W.walls, x, y)) continue;
    if (W.id === 'marais') { stump(g, x * T, y * T, T); continue; }
    // Le village : chaque paire de cases côte à côte est un pan de mur en ruine.
    if (W.id === 'village') { if (!at(W.walls, x - 1, y)) ruine(g, x * T, y * T, T, n++); continue; }
    const paire = at(W.walls, x, y + 1) && !at(W.walls, x, y - 1), dessous = at(W.walls, x, y - 1) && !at(W.walls, x, y - 2);
    if (dessous) continue; // dessiné avec sa paire
    if (!paire) { pillar(g, x * T, y * T, T); continue; }
    const k = n++ % 3;
    if (k === 0) sarcophage(g, x * T, y * T, T);
    else if (k === 1) { brisee(g, x * T, y * T, T); pillar(g, x * T, (y + 1) * T, T); }
    else { pillar(g, x * T, y * T, T); pillar(g, x * T, (y + 1) * T, T); }
  }
  // La lueur du monde (lune, bougies, brume), en haut à droite.
  const L = g.createRadialGradient(cols * T * 0.75, rows * T * 0.15, 4, cols * T * 0.75, rows * T * 0.15, rows * T * 0.6);
  L.addColorStop(0, P.lueur); L.addColorStop(1, P.lueur.slice(0, 7) + '00');
  g.fillStyle = L;
  g.fillRect(0, 0, cols * T, rows * T);
}

/**
 * Un pan de mur en ruine sur deux cases (le village, 1.8.0) : pierres sombres cernées de
 * noir, haut cassé en dents, une poutre calcinée, des braises au pied. Debout et plein, comme
 * la souche : on doit voir qu'on ne passe pas.
 */
function ruine(g, x, y, T, k) {
  const u = T / 16, px = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a * u, y + b * u, w * u, h * u); };
  g.fillStyle = '#0c0918aa';
  g.fillRect(x + 3 * u, y + 6 * u, 31 * u, 11 * u);
  // Le haut cassé : chaque colonne de pierres a sa hauteur.
  const haut = k % 2 ? [3, 2, 2, 4, 6, 5, 3, 3] : [5, 3, 2, 2, 3, 5, 6, 4];
  for (let i = 0; i < 8; i++) {
    const h0 = haut[i];
    px(i * 4, h0, 4, 15 - h0, '#120a24');
    px(i * 4 + 1, h0 + 1, i === 7 ? 2 : 3, 13 - h0, i % 2 ? '#9a90a8' : '#8a8098');
    px(i * 4 + 1, h0 + 1, i === 7 ? 2 : 3, 2, '#c8bed6');
    px(i * 4 + 1, 9, i === 7 ? 2 : 3, 1, '#4a4058'); // un joint de pierres
  }
  px(1, 12, 30, 2, '#5a5068');
  // La poutre calcinée posée en travers, et ses braises.
  for (let i = 0; i < 9; i++) px(6 + i * 2 + (k % 2) * 6, 3 + Math.floor(i * 0.7), 3, 2, '#1b1424');
  for (let i = 0; i < 8; i++) px(7 + i * 2 + (k % 2) * 6, 3 + Math.floor(i * 0.7), 2, 1, '#4a2f1e');
  px(4, 14, 2, 1, '#e8401f'); px(5, 13, 1, 1, '#ff9a3c'); px(24, 14, 3, 1, '#e8401f'); px(25, 13, 1, 1, '#ffb347');
}

/** Un pilier de pierre vu de haut, avec son ombre portée. */
function pillar(g, x, y, T) {
  const u = T / 8;
  g.fillStyle = '#0c0918aa';
  g.fillRect(x + u, y + u * 2, T, T - u);
  g.fillStyle = '#120a24';
  g.fillRect(x, y, T, T);
  g.fillStyle = '#4a4f6e';
  g.fillRect(x + u * 0.5, y + u * 0.5, T - u, T - u);
  g.fillStyle = '#6a7096';
  g.fillRect(x + u * 0.5, y + u * 0.5, T - u, u * 1.5);
  g.fillStyle = '#353a52';
  g.fillRect(x + u * 0.5, y + T - u * 2, T - u, u * 1.5);
  g.fillStyle = '#8d93be';
  g.fillRect(x + u * 1.5, y + u, u * 2, u * 0.6);
}

/** Un sarcophage de pierre sur deux cases : couvercle à croix, ombre portée. */
function sarcophage(g, x, y, T) {
  const u = T / 16, px = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a * u, y + b * u, w * u, h * u); };
  g.fillStyle = '#0c0918aa';
  g.fillRect(x + 3 * u, y + 3 * u, 15 * u, 31 * u);
  px(0, 0, 16, 32, '#120a24');
  px(1, 1, 14, 30, '#4a4f6e'); // la cuve
  px(2, 2, 12, 26, '#6a7096'); // le couvercle
  px(2, 2, 12, 2, '#8d93be');
  px(2, 26, 12, 2, '#353a52');
  px(7, 6, 2, 16, '#3a3f5a'); px(4, 10, 8, 2, '#3a3f5a'); // la croix gravée
  px(7, 6, 1, 16, '#8d93be'); px(4, 10, 8, 1, '#8d93be');
  px(1, 29, 14, 2, '#353a52');
}

/** Le tronçon d'une colonne brisée : base fendue, morceaux tombés autour. */
function brisee(g, x, y, T) {
  const u = T / 16, px = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a * u, y + b * u, w * u, h * u); };
  g.fillStyle = '#0c0918aa';
  g.fillRect(x + 3 * u, y + 6 * u, 13 * u, 10 * u);
  px(1, 4, 14, 12, '#120a24');
  px(2, 5, 12, 10, '#4a4f6e');
  px(2, 5, 5, 2, '#8d93be'); px(7, 6, 4, 2, '#6a7096'); px(11, 5, 3, 3, '#8d93be'); // cassure en dents
  px(7, 8, 1, 5, '#120a24'); px(8, 12, 1, 3, '#120a24'); // la fente
  px(2, 13, 12, 2, '#353a52');
  px(0, 1, 4, 3, '#120a24'); px(1, 1, 2, 2, '#6a7096'); // éclats tombés
  px(12, 0, 4, 3, '#120a24'); px(13, 1, 2, 1, '#8d93be');
}

/**
 * Une souche DEBOUT qui remplit sa case : ombre portée, écorce sombre cernée de noir,
 * coupe claire au sommet, mousse. Avant, un petit cerne brun à plat, de la couleur de
 * la boue : Julie croyait pouvoir passer dessus.
 */
function stump(g, x, y, T) {
  const u = T / 16, px = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a * u, y + b * u, w * u, h * u); };
  // Ombre portée vers le bas à droite, comme les piliers.
  g.fillStyle = '#05100aaa';
  g.fillRect(x + 3 * u, y + 5 * u, 14 * u, 12 * u);
  // Contour noir, puis le tronc (écorce) et ses racines.
  px(1, 3, 14, 13, '#120a06');
  px(0, 12, 3, 3, '#120a06'); px(13, 12, 3, 3, '#120a06');
  px(2, 6, 12, 9, '#5b3a22');
  px(1, 12, 2, 2, '#5b3a22'); px(13, 12, 2, 2, '#5b3a22');
  px(4, 7, 1, 7, '#3d2614'); px(8, 7, 1, 6, '#3d2614'); px(11, 8, 1, 6, '#3d2614'); // stries de l'écorce
  px(2, 6, 1, 8, '#7a5233');
  // La coupe : bois clair et ses cernes.
  px(2, 4, 12, 4, '#e8c98e');
  px(3, 3, 10, 1, '#e8c98e');
  px(4, 5, 8, 2, '#c89b5e'); px(6, 5, 4, 1, '#e8c98e');
  px(2, 3, 1, 1, '#120a06'); px(13, 3, 1, 1, '#120a06');
  // Mousse sur le bord.
  px(2, 7, 3, 2, '#8fd14f'); px(10, 7, 4, 1, '#8fd14f'); px(3, 9, 1, 1, '#b5e06a');
}

/**
 * Les flaques de boue, en PIXELS comme le reste (avant : des formes lisses qui juraient) :
 * un masque au pixel près (coins arrondis là où la flaque s'arrête), un bord sombre, la
 * boue en deux tons, des reflets mouillés et des bulles. Les cases voisines se fondent.
 */
function mudPools(g, m, cols, rows, T, r) {
  const W = cols * 16, H = rows * 16, u = T / 16, R = 8;
  const has = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && m[y * cols + x];
  const dans = new Uint8Array(W * H);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!has(x, y)) continue;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      // Un coin s'arrondit quand rien ne continue ni d'un côté ni de l'autre.
      const cx = i < R ? -1 : i >= 16 - R ? 1 : 0, cy = j < R ? -1 : j >= 16 - R ? 1 : 0;
      if (cx && cy && !has(x + cx, y) && !has(x, y + cy)) {
        const ox = cx < 0 ? R - 0.5 : 15.5 - R, oy = cy < 0 ? R - 0.5 : 15.5 - R;
        if ((i - ox) ** 2 + (j - oy) ** 2 > R * R) continue;
      }
      dans[(y * 16 + j) * W + x * 16 + i] = 1;
    }
  }
  const at = (i, j) => i >= 0 && j >= 0 && i < W && j < H && dans[j * W + i];
  const bord = (i, j) => !at(i - 1, j) || !at(i + 1, j) || !at(i, j - 1) || !at(i, j + 1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!at(i, j)) continue;
    let c;
    if (bord(i, j)) c = '#1a130b';
    else if (bord(i - 1, j) || bord(i + 1, j) || bord(i, j - 1) || bord(i, j + 1)) c = !at(i, j - 2) || !at(i - 2, j) ? '#2c2214' : '#5a4628';
    else c = (i * 7 + j * 13) % 11 < 2 ? '#3f311d' : '#4a3a22';
    g.fillStyle = c; g.fillRect(i * u, j * u, Math.ceil(u), Math.ceil(u));
  }
  // Reflets mouillés et bulles, seulement bien à l'intérieur.
  const loin = (i, j) => [-3, 0, 3].every((d) => at(i + d, j - 3) && at(i + d, j + 3) && at(i - 3, j + d) && at(i + 3, j + d));
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!has(x, y)) continue;
    for (let n = 0; n < 2; n++) {
      const i = x * 16 + 3 + Math.floor(r() * 9), j = y * 16 + 3 + Math.floor(r() * 9);
      if (!loin(i, j)) continue;
      if (n === 0) { g.fillStyle = '#8a7650'; g.fillRect(i * u, j * u, 3 * u, u); g.fillStyle = '#c4ad7a'; g.fillRect(i * u, j * u, u, u); }
      else { g.fillStyle = '#6b5a3c'; g.fillRect((i + 1) * u, j * u, u, u); g.fillRect(i * u, (j + 1) * u, u, u); g.fillRect((i + 2) * u, (j + 1) * u, u, u); g.fillRect((i + 1) * u, (j + 2) * u, u, u); g.fillStyle = '#c4ad7a'; g.fillRect((i + 1) * u, (j + 1) * u, u, u); }
    }
  }
}
