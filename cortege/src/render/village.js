// Le village brûlé PEINT DANS LE PLATEAU (1.8.2, version B). Julie, sur téléphone : « on ne voit
// pas le village en feu, on voit la grille avec des obstacles qui ne font pas de sens ». Tout ce
// qui racontait le lieu vivait dans la bande autour du plateau, presque absente sur le Pixel 9.
// Ici : un sol de village (terre, rue pavée, brûlures), des maisons qui brûlent à la place des
// ruines (les MÊMES cases bloquées), et pour la version B la palissade en feu sur le bord.
// Rien ici ne change le jeu : ce sont des dessins, et des lumières de feu.

/** La version : 'b' (choisie par Julie le 2026-12-16 sur docs/cortege/village-sol/planche.png),
 * 'a' (sans palissade ni cendres) ou '' (le sol de la 1.8.0) ; la planche les compare. */
export const VILLAGE = { variante: 'b' };

/** Feux fixes du décor (en cases) pour la lumière et les flammes animées, remplis par peindreVillage. */
let FEUX = [];
let CENDRES = false;

const at = (m, cols, x, y) => m && x >= 0 && y >= 0 && x < cols && m[y * cols + x];

/**
 * Peint le sol et les maisons du village dans la toile du sol (une fois).
 * @returns {boolean} true si une variante a été peinte (sinon floor.js garde l'ancien sol)
 */
export function peindreVillage(g, id, cols, rows, T, walls, r) {
  FEUX = []; CENDRES = false;
  const V = VILLAGE.variante;
  if (!V || id !== 'village') return false;
  const u = T / 16;
  const px = (X, Y, w, h, c) => { g.fillStyle = c; g.fillRect(X, Y, w * u, h * u); };
  const rue = (x, y) => x === 6 || y === 9;
  // 1. Le sol : terre battue et cendre, une rue pavée en croix. Les cases se devinent à peine.
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const X = x * T, Y = y * T;
    if (rue(x, y)) {
      // Des pavés ronds, bruns et bas en contraste : une rue, pas un mur de briques.
      px(X, Y, 16, 16, '#33292f');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const dx = (j % 2) * 2, w = i === 3 && dx ? 1 : 3, c = ['#4c4046', '#52454a', '#483c42'][Math.floor(r() * 3)];
        const a = X + (i * 4 + dx) * u, b = Y + j * 4 * u;
        px(a, b + u, w, 1, c); if (w > 1) { px(a + u, b, w - 2 || 1, 3, c); px(a + u, b, 1, 1, '#5e5258'); }
      }
      if (r() < 0.25) px(X + (3 + Math.floor(r() * 9)) * u, Y + (3 + Math.floor(r() * 9)) * u, 3, 2, '#3a3040'); // un pavé arraché
    } else {
      px(X, Y, 16, 16, (x + y) % 2 ? '#3b2f3a' : '#382c37');
      for (let k = 0; k < 7; k++) px(X + Math.floor(r() * 15) * u, Y + Math.floor(r() * 15) * u, 1, 1, r() < 0.5 ? '#46384a' : '#2c222e');
      px(X, Y + 15 * u, 16, 1, '#332833'); // la case se devine, sans dessiner de grille
      px(X + 15 * u, Y, 1, 16, '#332833');
      const t = r();
      if (t < 0.18) { for (let k = 0; k < 4; k++) px(X + (2 + Math.floor(r() * 10)) * u, Y + (2 + Math.floor(r() * 11)) * u, 3, 1, r() < 0.5 ? '#c9a24a' : '#9a7a34'); } // paille
      else if (t < 0.24) { px(X + 4 * u, Y + 9 * u, 8, 2, '#4a2f1e'); px(X + 5 * u, Y + 9 * u, 6, 1, '#6b4a33'); } // planche tombée
      else if (t < 0.3) { px(X + 6 * u, Y + 7 * u, 2, 2, '#e8401f'); px(X + 7 * u, Y + 7 * u, 1, 1, '#ffb347'); } // braise
    }
  }
  // 2. Des traces de brûlé, à plat (on y marche), loin des maisons.
  for (let n = 0; n < 7; n++) {
    const x = 1 + Math.floor(r() * (cols - 2)), y = 1 + Math.floor(r() * (rows - 2));
    if (at(walls, cols, x, y) || rue(x, y)) continue;
    const cx = x * T + 8 * u, cy = y * T + 8 * u;
    for (let j = -7; j <= 7; j++) for (let i = -9; i <= 9; i++) {
      const d = (i * i) / 81 + (j * j) / 49 + r() * 0.25;
      // De la suie, pas un trou : à peine plus sombre que la terre, et piquetée.
      if (d < 0.8 && r() < 0.55) px(cx + i * u, cy + j * u, 1, 1, d < 0.45 ? '#2a2029' : '#30252f');
      else if (d < 0.9 && r() < 0.15) px(cx + i * u, cy + j * u, 1, 1, '#e8401f');
    }
  }
  // 3. Les maisons qui brûlent, sur les paires de cases bloquées.
  let n = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!at(walls, cols, x, y) || at(walls, cols, x - 1, y) || at(walls, cols, x, y - 1)) continue;
    if (at(walls, cols, x, y + 1)) { grandeMaison(g, x * T, y * T, u, n++); FEUX.push({ x: x + 1, y: y + 0.55, r: 3, k: 'toit2' }); }
    else { maison(g, x * T, y * T, u, n++); FEUX.push({ x: x + 1, y: y + 0.35, r: 2.6, k: 'toit' }); }
  }
  // 4. Version B : la palissade du village tout autour (le bord, qui arrête déjà la file).
  if (V === 'b') {
    CENDRES = true;
    const pieu = (X, Y, w, h, brule) => { px(X, Y, w, h, '#1b1424'); px(X + u, Y + u, w - 2, h - 2, brule ? '#3a2418' : '#5e3a22'); if (brule) px(X + u, Y + u, w - 2, 1, '#e8401f'); };
    for (let x = 0; x < cols; x++) for (let k = 0; k < 4; k++) {
      const b = (x * 4 + k) % 7 === 0;
      pieu(x * T + k * 4 * u, 0, 4, 4, b); pieu(x * T + k * 4 * u, rows * T - 4 * u, 4, 4, b);
    }
    for (let y = 0; y < rows; y++) for (let k = 0; k < 4; k++) {
      const b = (y * 4 + k) % 6 === 0;
      pieu(0, y * T + k * 4 * u, 4, 4, b); pieu(cols * T - 4 * u, y * T + k * 4 * u, 4, 4, b);
    }
    for (let x = 1; x < cols; x += 4) { FEUX.push({ x: x + 0.5, y: 0.1, r: 1.6, k: 'bord' }); FEUX.push({ x: x + 2.5, y: rows - 0.1, r: 1.6, k: 'bord' }); }
    for (let y = 2; y < rows; y += 4) { FEUX.push({ x: 0.1, y: y + 0.5, r: 1.6, k: 'bord' }); FEUX.push({ x: cols - 0.1, y: y + 2.5, r: 1.6, k: 'bord' }); }
  }
  return true;
}

/** Une maison incendiée sur deux cases, vue de haut et de face : toit éventré, façade, fenêtres. */
function maison(g, X, Y, u, k) {
  const px = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(X + a * u, Y + b * u, w * u, h * u); };
  px(3, 13, 31, 4, '#0c0918aa'); // ombre portée
  // La façade (bas) : pierres claires cernées de noir, deux fenêtres qui rougeoient, la porte.
  px(0, 7, 32, 9, '#120a18');
  px(1, 8, 30, 7, '#6e6478');
  for (let i = 0; i < 8; i++) px(1 + i * 4, 11, 1, 1, '#4a4058');
  px(1, 8, 30, 1, '#9a90a8');
  const fen = (a) => { px(a, 9, 5, 4, '#120a18'); px(a + 1, 10, 3, 2, '#ff9a3c'); px(a + 2, 10, 1, 1, '#ffe08a'); };
  fen(k % 2 ? 4 : 21); fen(k % 2 ? 23 : 5);
  px(13, 10, 5, 5, '#120a18'); px(14, 11, 3, 4, '#2a1a12'); // la porte, noire
  // Le toit (haut) : effondré, poutres calcinées, le feu dedans.
  px(0, 0, 32, 8, '#120a18');
  px(1, 1, 30, 6, '#e8401f');
  px(3, 2, 26, 4, '#ff9a3c');
  px(8, 3, 16, 2, '#ffe08a');
  for (let i = 0; i < 6; i++) { px(1 + i * 5 + (k % 2), 1, 2, 6, '#1b1424'); px(2 + i * 5 + (k % 2), 1, 1, 6, '#3a2418'); }
  px(1, 1, 30, 1, '#2a1a12');
}

/**
 * Une maison incendiée sur 2×2 cases (32 × 32) : en haut le toit à deux pentes, crevé, qui
 * brûle, avec sa cheminée ; en bas la façade à colombages, deux fenêtres rouges, la porte.
 */
function grandeMaison(g, X, Y, u, k) {
  const px = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(X + a * u, Y + b * u, w * u, h * u); };
  const m = k % 2; // une maison sur deux, en miroir
  const sx = (a, w) => (m ? 32 - a - w : a);
  const P = (a, b, w, h, c) => px(sx(a, w), b, w, h, c);
  px(3, 29, 31, 4, '#0c0918aa'); // ombre portée
  // Façade (rangées 16 à 31) : contour, pierres, colombages, fenêtres, porte.
  px(0, 15, 32, 17, '#120a18');
  px(1, 16, 30, 15, '#7a6e7e');
  for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) px(1 + i * 4 + (j % 2) * 2, 19 + j * 4, 1, 1, '#5a5060');
  for (const a of [1, 10, 21, 30]) px(a, 16, 1, 15, '#2a1a12'); // poteaux
  px(1, 16, 30, 2, '#2a1a12'); px(1, 23, 30, 1, '#2a1a12'); // sablières
  const fen = (a) => { P(a, 18, 6, 5, '#120a18'); P(a + 1, 19, 4, 3, '#ff9a3c'); P(a + 2, 19, 2, 2, '#ffe08a'); P(a + 1, 21, 4, 1, '#e8401f'); };
  fen(3); fen(23);
  P(13, 22, 6, 9, '#120a18'); P(14, 23, 4, 8, '#3a2418'); P(14, 25, 2, 1, '#5e3a22'); P(16, 28, 2, 1, '#5e3a22'); // porte enfoncée
  // Toit (rangées 0 à 15) : deux pentes vues de haut, tuiles sombres, faîtage, trous de feu.
  px(0, 1, 32, 15, '#120a18');
  for (let j = 0; j < 14; j++) {
    const c = j % 3 === 2 ? '#3a1c1a' : j < 7 ? '#5a2a24' : '#4a2420';
    px(1, 2 + j, 30, 1, c);
    for (let i = (j % 2) * 2; i < 30; i += 4) px(1 + i, 2 + j, 1, 1, '#2a1416');
  }
  px(1, 8, 30, 1, '#7a3a30'); // le faîtage
  const trou = (a, b, w, h) => { P(a, b, w, h, '#1b1424'); P(a + 1, b + 1, w - 2, h - 2, '#e8401f'); P(a + 2, b + 1, w - 4, h - 3, '#ff9a3c'); P(a + 3, b + 2, Math.max(1, w - 6), 1, '#ffe08a'); };
  trou(4, 3, 9, 6); trou(17, 9, 8, 5);
  for (let i = 0; i < 4; i++) P(5 + i * 2, 3 + (i % 2), 1, 6, '#1b1424'); // chevrons calcinés dans le trou
  P(24, 0, 4, 6, '#120a18'); P(25, 1, 2, 5, '#6e6478'); P(25, 1, 2, 1, '#9a90a8'); // cheminée
}

/** Les lumières du décor (feux des maisons, de la palissade), en cases. */
export function feuxDecor(now, reduit) {
  return FEUX.map((f, i) => ({ x: f.x, y: f.y, r: f.r * (1 + (reduit ? 0 : 0.08 * Math.sin(now * 9 + i * 1.7))), col: '#ffb070', a: f.k === 'bord' ? 0.55 : 0.9 }));
}

/** Ce qui bouge : flammes au-dessus des toits et de la palissade, cendres qui tombent. */
export function animerDecor(ctx, T, now, reduit, cols, rows) {
  if (!FEUX.length) return;
  const u = T / 16;
  const px = (X, Y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(X), Math.round(Y), w * u, h * u); };
  for (let i = 0; i < FEUX.length; i++) {
    const f = FEUX[i];
    if (f.k === 'toit2') {
      const X0 = (f.x - 1) * T, Y0 = (f.y - 0.55) * T;
      for (const [a, b] of [[5, 4], [8, 4], [11, 5], [18, 10], [21, 10]]) {
        const h = 2 + Math.round((reduit ? 0.5 : 0.5 + 0.5 * Math.sin(now * 8 + a + b + i)) * 4);
        px(X0 + a * u, Y0 + (b + 2 - h) * u, 2, h, '#e8401f');
        px(X0 + a * u, Y0 + (b + 3 - h) * u, 1, Math.max(1, h - 2), '#ffb347');
      }
      continue;
    }
    if (f.k !== 'toit') continue;
    const X0 = (f.x - 1) * T, Y0 = (f.y - 0.35) * T;
    for (let j = 0; j < 5; j++) {
      const h = 3 + Math.round((reduit ? 0.5 : 0.5 + 0.5 * Math.sin(now * 8 + j * 2.1 + i)) * 4);
      const a = 3 + j * 6;
      px(X0 + a * u, Y0 + (2 - h) * u, 3, h, '#e8401f');
      px(X0 + (a + 1) * u, Y0 + (3 - h) * u, 1, h - 1, '#ffb347');
    }
  }
  if (!CENDRES || reduit) return;
  for (let i = 0; i < 26; i++) {
    const s = (i * 7919) % 1000 / 1000, v = 0.25 + ((i * 131) % 100) / 400;
    const y = ((now * v + s * rows) % rows) * T, x = ((s * cols + Math.sin(now * 0.7 + i) * 0.6 + cols) % cols) * T;
    px(x, y, 1, 1, i % 3 ? '#9a90a8' : '#ff9a3c');
  }
}
