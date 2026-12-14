// Le dehors : ce qui entoure le plateau (Julie : « sinon c'est monotone »). Peint UNE fois
// par taille et par monde, comme le sol ; rien ne s'y joue, rien n'y bouge.
import { mulberry32 } from '../core/rng.js';
import { WORLDS, CARTE, rangCarte } from '../core/worlds.js';
import { DECOR16, paintDecor } from './decor16.js';

/** Couleurs du dehors, un ton sous le plateau pour qu'il reste au premier plan. */
const DEHORS = {
  village: { sol: '#2c2432', sol2: '#352b3c', herbe: '#5a4a52', trait: '#100a14', choix: [['maisonBrulee', 3], ['arbreMort', 2], ['maison', 1], ['feu', 2], ['puits', 1], ['charrette', 1], ['cloture', 2], ['buisson', 1]], petits: [['feu', 2], ['cloture', 2], ['buisson', 2]] },
  plaine: { sol: '#173c48', sol2: '#1d4855', herbe: '#3f8c7e', trait: '#0b1d24', choix: [['arbre', 5], ['maison', 2], ['buisson', 3], ['fleurs', 2], ['cloture', 1]], petits: [['buisson', 3], ['fleurs', 3], ['cloture', 1]] },
  crypte: { sol: '#22264a', sol2: '#2a2f58', herbe: '#3a4170', trait: '#0c0d1e', choix: [['tombe', 5], ['croix', 3], ['arbreMort', 2], ['bougies', 2], ['grille', 1]], petits: [['tombe', 2], ['croix', 3], ['bougies', 3], ['grille', 1]] },
  marais: { sol: '#173328', sol2: '#1d3d31', herbe: '#4f8f5a', trait: '#08140f', choix: [['roseaux', 5], ['saule', 3], ['cabane', 2], ['nenuphars', 3], ['lucioles', 2]], petits: [['roseaux', 3], ['nenuphars', 3], ['lucioles', 2]] },
};

/**
 * @param {HTMLCanvasElement} c toile du dehors, à la taille de l'arène
 * @param {{w:number, h:number, box:{x:number,y:number,w:number,h:number}, world:number, dpr:number}} v
 *   box = la borne (le plateau et son cadre), en pixels de l'arène : rien ne s'y pose.
 */
export function paintOutside(c, v) {
  const { w, h, box, dpr } = v, zone = v.zone || { x: 0, y: 0, w, h }, col = v.col || zone;
  const W = WORLDS[v.world] || WORLDS[0], P = DEHORS[W.id] || DEHORS.plaine;
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingEnabled = false;
  // Sur un téléphone, il ne reste qu'une bande autour de la borne : des choses plus petites.
  const marge = Math.max(box.y - zone.y, zone.y + zone.h - box.y - box.h, box.x - zone.x, zone.x + zone.w - box.x - box.w, col.x, w - col.x - col.w);
  const u = marge >= 90 ? 3 : 2, u0 = u, r = mulberry32(31 + v.world);
  const pxA = (uu) => (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), ww * uu, hh * uu); };
  const px = pxA(u);

  // Le sol, et son grain.
  g.fillStyle = P.sol;
  g.fillRect(0, 0, w, h);
  for (let i = 0, n = Math.round(w * h / 260); i < n; i++) px(Math.floor(r() * w / u) * u, Math.floor(r() * h / u) * u, 1 + (r() < 0.3 ? 1 : 0), 1, r() < 0.7 ? P.sol2 : P.herbe);

  // L'horizon (1.8.0) : la forteresse des orcs, au bout de la route, de plus en plus grande.
  const fort = horizon(g, v, box, zone, col, w, h);
  const horsFort = (x, y, ww, hh) => !fort || x + ww < fort.x - 2 || x > fort.x + fort.w + 2 || y + hh < fort.y - 2 || y > fort.y + fort.h + 2;
  // Les choses, posées sur une grille lâche, jamais sur la borne ; dessinées du haut vers le bas.
  const libre = (x, y, ww, hh) => horsFort(x, y, ww, hh) && (x + ww < box.x - 4 || x > box.x + box.w + 4 || y + hh < box.y - 4 || y > box.y + box.h + 4);
  const total = P.choix.reduce((s, [, p]) => s + p, 0);
  const tire = () => { let t = r() * total; for (const [k, p] of P.choix) { t -= p; if (t <= 0) return k; } return P.choix[0][0]; };
  const items = [];
  // Une chose n'est posée que si elle tient ENTIÈRE dans le dehors : coupée par un bord, elle se lit mal.
  // Visible : dans l'arène, ou hors de la colonne du jeu (les côtés d'un PC) ; jamais sous l'en-tête ni les compteurs.
  const dans = (R, x, y, ww, hh) => x >= R.x + 2 && y >= R.y + 2 && x + ww <= R.x + R.w - 2 && y + hh <= R.y + R.h - 2;
  const dedans = (x, y, ww, hh) => dans({ x: 0, y: 0, w, h }, x, y, ww, hh) && (dans(zone, x, y, ww, hh) || x + ww < col.x - 2 || x > col.x + col.w + 2);
  const pasY = 11 * u, pasX = 13 * u;
  for (let y = 4 * u, l = 0; y < h + pasY; y += pasY, l++) {
    for (let x = 6 * u + (l % 2) * pasX / 2; x < w; x += pasX) {
      if (r() > 0.42) continue;
      for (let essai = 0; essai < 4; essai++) {
        const k = tire(), [ww, hh] = TAILLE[k], X = x + (r() - 0.5) * 4 * u, Y = y + (r() - 0.5) * 3 * u;
        const bx = X - ww * u / 2, by = Y - hh * u;
        if (!dedans(bx, by, ww * u, hh * u) || !libre(bx, by, ww * u, hh * u)) continue;
        if (items.some((o) => Math.abs(o.X - X) < (ww + TAILLE[o.k][0]) * u / 2 - u && Math.abs(o.Y - Y) < 2 * u)) continue;
        items.push({ k, X, Y, s: r() });
        break;
      }
    }
  }
  // Sur un téléphone, l'arène colle presque au plateau : il ne reste qu'une bande en haut
  // et en bas, trop mince pour un arbre. On y aligne les PETITES choses du monde
  // (buissons, fleurs, croix, bougies, roseaux…), toujours entières et jamais sur la borne.
  const bandes = [{ y: zone.y, h: box.y - zone.y }, { y: box.y + box.h, h: zone.y + zone.h - box.y - box.h }];
  const petits = P.petits || P.choix, totalP = petits.reduce((t, [, p]) => t + p, 0);
  const tireP = () => { let t = r() * totalP; for (const [k, p] of petits) { t -= p; if (t <= 0) return k; } return petits[0][0]; };
  // Une bande trop mince pour le pixel de 2 (le Pixel 9 n'en laisse que 21 px) : les petites
  // choses s'y dessinent au pixel de 1,5 (≈ 4 pixels d'écran à sa densité, net).
  for (const b of bandes) {
    if (b.h < 12) continue;
    const u = b.h >= 30 ? u0 : 1.5;
    for (let x = zone.x + 4 + r() * 10; x < zone.x + zone.w; x += (14 + r() * 16) * u) {
      if (r() > 0.75) continue;
      for (let essai = 0; essai < 4; essai++) {
        const k = tireP(), [ww, hh] = TAILLE[k], Y = b.y + b.h - 3 - r() * Math.max(0, b.h - hh * u - 6);
        const bx = x - ww * u / 2, by = Y - hh * u;
        if (!dedans(bx, by, ww * u, hh * u) || !libre(bx, by, ww * u, hh * u)) continue;
        if (items.some((o) => Math.abs(o.X - x) < (ww + TAILLE[o.k][0]) * u / 2 + u && Math.abs(o.Y - Y) < hh * u)) continue;
        items.push({ k, X: x, Y, s: r(), u });
        break;
      }
    }
  }
  items.sort((a, b) => a.Y - b.Y);
  for (const it of items) dessiner(g, it.u ? pxA(it.u) : px, it.k, it.X, it.Y, it.u || u, P, it.s);
}

/**
 * La forteresse à l'horizon : là où il y a le plus de place hors de la borne (la bande du
 * haut d'un téléphone, le côté d'un écran large), une silhouette en pixels dont la taille
 * dit le chemin fait (rang du lieu sur la CARTE). Au pied de la montagne, le volcan derrière.
 * Peinte une fois avec le dehors. Renvoie la place prise, pour que rien ne s'y pose.
 */
function horizon(g, v, box, zone, col, w, h) {
  const rang = Math.max(0, rangCarte(v.world)), p = rang / (CARTE.length - 1);
  const places = [
    { x: Math.max(zone.x, box.x + box.w * 0.5), y: zone.y + 1, w: Math.min(zone.x + zone.w, box.x + box.w) - Math.max(zone.x, box.x + box.w * 0.5) - 4, h: box.y - zone.y - 3 },
    { x: col.x + col.w + 8, y: 12, w: w - col.x - col.w - 20, h: Math.min(140, h * 0.25) },
  ].filter((r) => r.w > 30 && r.h >= 12);
  if (!places.length) return null;
  const R = places.reduce((a, b) => (b.h * Math.min(b.w, b.h * 2) > a.h * Math.min(a.w, a.h * 2) ? b : a));
  // La silhouette tient dans 40 × 24 pixels de dessin ; plus le voyage avance, plus elle grandit.
  const s = Math.max(1, Math.min(R.h / 24, R.w / 40)), k = 0.45 + 0.55 * p;
  const fw = 40 * s * k, fh = 24 * s * k, X = Math.round(R.x + R.w - fw - 2), Y = Math.round(R.y + R.h - fh);
  const u = s * k, px = (a, b, ww, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(X + a * u), Math.round(Y + b * u), Math.ceil(ww * u), Math.ceil(hh * u)); };
  const ombre = '#0d0812', bord = '#3a2a40', feu = '#e8401f';
  // Le volcan, dès la montagne : un cône derrière, une lueur au sommet.
  if (rang >= 5) for (let j = 0; j < 14; j++) px(20 - j * 1.2 - 2, 10 + j, 4 + j * 2.4, 1, j < 2 ? feu : ombre);
  // La fumée qui monte de la forteresse (trois volutes figées).
  for (const [a, b, r] of [[9, 2, 2], [11, 0, 3], [14, -2, 2]]) px(a, b, r, r, '#4a4052');
  // Le rocher, les remparts et trois tours crénelées.
  px(0, 20, 40, 4, ombre);
  px(4, 12, 32, 9, ombre);
  for (const [tx, th, tw] of [[6, 6, 6], [17, 2, 7], [29, 7, 6]]) {
    px(tx, th, tw, 20 - th, ombre);
    for (let c = 0; c < tw; c += 2) px(tx + c, th - 1, 1, 1, ombre);
    px(tx, th, 1, 20 - th, bord);
    px(tx + Math.floor(tw / 2), th + 3, 1, 2, feu);
  }
  px(4, 12, 32, 1, bord);
  for (let c = 4; c < 36; c += 2) px(c, 11, 1, 1, ombre);
  px(19, 16, 3, 4, '#1b1424');
  return { x: X, y: Y - 3 * u, w: fw, h: fh + 3 * u };
}

/** Largeur et hauteur de chaque chose, en pixels de dessin (u), contour compris. */
const TAILLE = Object.fromEntries(Object.entries(DECOR16).map(([k, m]) => [k, [m[0].length + 2, m.length + 2]]));
TAILLE.lucioles = [9, 6];

/**
 * Une chose du dehors : sa grille dessinée (decor16.js), une ombre au pied, une lueur
 * pour les bougies, l'eau sous les nénuphars ; les lucioles restent des points.
 */
function dessiner(g, px, k, x, y, u, P, s) {
  if (k === 'lucioles') { DESSINS.lucioles(px, x, y, u); return; }
  const m = DECOR16[k], w = m[0].length;
  if (k === 'nenuphars') {
    g.fillStyle = '#1d4a52';
    g.beginPath(); g.ellipse(x, y - 2 * u, (w / 2 + 1) * u, 4 * u, 0, 0, 7); g.fill();
  } else {
    g.fillStyle = '#00000055';
    g.beginPath(); g.ellipse(x, y, (w / 2) * u, 1.6 * u, 0, 0, 7); g.fill();
  }
  if (k === 'feu' || k === 'maisonBrulee') {
    const cx = x + (k === 'feu' ? 0 : -2 * u), cy = y - (k === 'feu' ? 3 : 5) * u, L = g.createRadialGradient(cx, cy, 1, cx, cy, 14 * u);
    L.addColorStop(0, '#ff9a3c55'); L.addColorStop(1, '#ff9a3c00');
    g.fillStyle = L; g.fillRect(cx - 14 * u, cy - 14 * u, 28 * u, 28 * u);
  }
  if (k === 'bougies') for (const bx of [1.5, 5.5, 8.5]) {
    const cx = x + (bx - w / 2) * u, cy = y - 6 * u, L = g.createRadialGradient(cx, cy, 1, cx, cy, 8 * u);
    L.addColorStop(0, '#ffd27a66'); L.addColorStop(1, '#ffd27a00');
    g.fillStyle = L; g.fillRect(cx - 8 * u, cy - 8 * u, 16 * u, 16 * u);
  }
  const v = k === 'arbre' && s > 0.5 ? 'arbre2' : k === 'maison' && s > 0.5 ? 'maison2' : k;
  paintDecor(g, v, x, y, u, P.trait);
}

const DESSINS = {
  arbre(px, x, y, u, P, s) {
    const f = s < 0.5 ? ['#2f7a5e', '#5fbf8a', '#225a46'] : ['#3c8a52', '#7fd17a', '#2a6a3e'];
    ombre(px, x, y, 10, u);
    px(x - u, y - 5 * u, 2, 5, '#6b4a2e'); px(x - 2 * u, y - 5 * u, 1, 5, P.trait); px(x + u, y - 5 * u, 1, 5, P.trait);
    const rows = [6, 10, 12, 12, 12, 10, 6];
    px(x - 4 * u, y - 16 * u, 8, 1, P.trait);
    rows.forEach((n, i) => rang(px, x, y - (15 - i) * u, n, u, i > 4 ? f[2] : f[0], P.trait));
    px(x - 4 * u, y - 8 * u, 8, 1, P.trait);
    px(x - 3 * u, y - 14 * u, 2, 1, f[1]); px(x - 4 * u, y - 13 * u, 1, 2, f[1]); px(x + 2 * u, y - 12 * u, 1, 1, f[1]);
  },
  maison(px, x, y, u, P, s) {
    const mur = s < 0.5 ? '#d9c49a' : '#c7b8d8', toit = s < 0.5 ? '#a6463a' : '#4a5a9a';
    ombre(px, x, y, 14, u);
    px(x - 7 * u, y - 8 * u, 14, 8, P.trait);
    px(x - 6 * u, y - 7 * u, 12, 7, mur);
    for (let i = 0; i < 6; i++) rang(px, x, y - (8 + i) * u, 14 - i * 2, u, toit, P.trait);
    px(x + 3 * u, y - 14 * u, 2, 3, '#7a4a3a');
    px(x - 4 * u, y - 4 * u, 2, 4, '#5a3a22');
    // Fenêtre allumée : la vie, le soir.
    px(x + u, y - 6 * u, 3, 3, P.trait); px(x + 1.33 * u, y - 5.67 * u, 2.33, 2.33, '#ffd86a');
  },
  buisson(px, x, y, u, P) {
    ombre(px, x, y, 8, u);
    [4, 8, 8, 6].forEach((n, i) => rang(px, x, y - (4 - i) * u, n, u, i ? '#2f7a5e' : '#5fbf8a', P.trait));
  },
  fleurs(px, x, y, u) {
    for (let i = 0; i < 4; i++) { const fx = x - 3 * u + i * 2 * u, fy = y - (i % 2 + 2) * u; px(fx, fy + u, 1, 1, '#3f8c7e'); px(fx, fy, 1, 1, i % 2 ? '#ff8fb8' : '#ffe27a'); }
  },
  cloture(px, x, y, u, P) {
    px(x - 6 * u, y - 4 * u, 13, 1, '#8a6a46'); px(x - 6 * u, y - 2 * u, 13, 1, '#8a6a46');
    for (let i = 0; i < 4; i++) { px(x - 6 * u + i * 4 * u, y - 5 * u, 1, 5, '#b08a5e'); px(x - 6 * u + i * 4 * u, y, 1, 1, P.trait); }
  },
  tombe(px, x, y, u, P, s) {
    ombre(px, x, y, 8, u);
    const c1 = s < 0.5 ? '#7a83a8' : '#8f8aa0';
    [3, 5, 5, 5, 5, 5, 5, 5].forEach((n, i) => rang(px, x, y - (8 - i) * u, n, u, i === 7 ? '#565d80' : c1, P.trait));
    px(x - 2 * u, y - 7 * u, 1, 6, '#a9b0d0');
    px(x, y - 6 * u, 1, 3, '#4a5070'); px(x - u, y - 5 * u, 3, 1, '#4a5070');
    px(x - 3 * u, y, 7, 1, '#3a4170');
  },
  croix(px, x, y, u, P) {
    ombre(px, x, y, 6, u);
    px(x - 1.5 * u, y - 10 * u, 3, 10, P.trait); px(x - 3.5 * u, y - 8 * u, 7, 3, P.trait);
    px(x - 0.5 * u, y - 9.67 * u, 1, 9.33, '#8d93be'); px(x - 2.5 * u, y - 7.33 * u, 5, 1, '#8d93be');
  },
  arbreMort(px, x, y, u, P) {
    const b = '#3a3350';
    px(x - u, y - 9 * u, 2, 9, b);
    px(x - 4 * u, y - 12 * u, 1, 4, b); px(x - 3 * u, y - 9 * u, 2, 1, b);
    px(x + 3 * u, y - 13 * u, 1, 5, b); px(x + u, y - 8 * u, 2, 1, b);
    px(x - u, y - 14 * u, 1, 5, b); px(x + 4 * u, y - 14 * u, 1, 2, b); px(x - 5 * u, y - 13 * u, 1, 1, b);
  },
  bougies(px, x, y, u, P, s, g) {
    for (let i = 0; i < 3; i++) {
      const bx = x - 3 * u + i * 3 * u, hh = 2 + ((i * 7 + Math.round(s * 9)) % 3);
      const L = g.createRadialGradient(bx + u / 2, y - (hh + 1) * u, 1, bx + u / 2, y - (hh + 1) * u, 12);
      L.addColorStop(0, '#ffd27a55'); L.addColorStop(1, '#ffd27a00');
      g.fillStyle = L; g.fillRect(bx - 12, y - (hh + 1) * u - 12, 24, 24);
      px(bx, y - hh * u, 1, hh, '#e8e0c8'); px(bx, y - (hh + 1) * u, 1, 1, '#ffb43a');
    }
  },
  grille(px, x, y, u) {
    px(x - 6 * u, y - 5 * u, 13, 1, '#4a4f6e');
    for (let i = 0; i < 7; i++) { px(x - 6 * u + i * 2 * u, y - 7 * u, 1, 7, '#4a4f6e'); px(x - 6 * u + i * 2 * u, y - 8 * u, 1, 1, '#8d93be'); }
  },
  roseaux(px, x, y, u, P, s) {
    for (let i = 0; i < 5; i++) {
      const rx = x - 4 * u + i * 2 * u, hh = 5 + ((i * 3 + Math.round(s * 7)) % 5);
      px(rx, y - hh * u, 1, hh, i % 2 ? '#4f8f5a' : '#6aa860');
      if (i % 2 === 0) px(rx, y - (hh + 2) * u, 1, 2, '#7a5236');
    }
  },
  saule(px, x, y, u, P) {
    ombre(px, x, y, 12, u);
    px(x - u, y - 6 * u, 2, 6, '#5b3a22');
    [8, 12, 14, 14].forEach((n, i) => rang(px, x, y - (15 - i) * u, n, u, '#3e7a4a', P.trait));
    // Les branches qui retombent.
    for (let i = 0; i < 7; i++) px(x - 7 * u + i * 2 * u, y - 11 * u, 1, 3 + (i % 3) * 2, i % 2 ? '#3e7a4a' : '#6aa860');
  },
  cabane(px, x, y, u, P) {
    px(x - 7 * u, y - 2 * u, 14, 2, '#1d4a52');
    for (const sx of [-5, -1, 3]) px(x + sx * u, y - 5 * u, 1, 5, '#5b3a22');
    px(x - 6 * u, y - 11 * u, 12, 6, P.trait); px(x - 5 * u, y - 10 * u, 10, 5, '#8a6a46');
    for (let i = 0; i < 4; i++) rang(px, x, y - (12 + i) * u, 12 - i * 3, u, '#a08a4a', P.trait);
    px(x + u, y - 9 * u, 2, 2, '#ffd86a');
  },
  nenuphars(px, x, y, u) {
    px(x - 5 * u, y - 4 * u, 11, 4, '#1d4a52'); px(x - 4 * u, y - 5 * u, 9, 1, '#1d4a52'); px(x - 4 * u, y, 9, 1, '#1d4a52');
    px(x - 3 * u, y - 3 * u, 3, 2, '#4f8f5a'); px(x + u, y - 2 * u, 3, 1, '#4f8f5a'); px(x + 2 * u, y - 3 * u, 1, 1, '#ff8fb8');
    px(x - 4 * u, y - u, 2, 1, '#9ef0ff55');
  },
  lucioles(px, x, y, u) {
    for (let i = 0; i < 4; i++) px(x - 4 * u + ((i * 5) % 9) * u, y - (1 + (i * 3) % 6) * u, 1, 1, '#e8f59a');
  },
};
