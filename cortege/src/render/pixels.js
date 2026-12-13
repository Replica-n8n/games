// Les sprites 8×8, écrits lettre par lettre (repris tels quels de la POC).
// Données pures : les scripts d'icônes les lisent aussi depuis Node.

export const PAL = {
  H: '#c9d1d9', K: '#1b1530', S: '#f2c79b', B: '#3b6fd8', Y: '#f5c542', W: '#f1ede4', D: '#6b4430',
  G: '#3fae5a', L: '#a0662f', P: '#9a5ce8', T: '#ffe27a', R: '#e8504a', M: '#7d68b0', E: '#ff3b3b',
  O: '#8fb23f', A: '#7a5236', N: '#9aa3ad', C: '#ffffff',
  I: '#9ef0ff', J: '#3fa6c8', F: '#4f9f34', V: '#b5e06a',
  Q: '#ff9a3c', U: '#2a4fa8', X: '#7a1f2e', Z: '#1f5a5a',
};

export const MAPS = {
  knight: ['..HHHH..', '.HHHHHH.', '.HKKKKH.', '..SSSS..', '.BBYYBB.', 'NBBYYBBN', '.BBBBBB.', '.DD..DD.'],
  archer: ['..GGG...', '.GGGGG.L', '..SSS..L', '.GGGG.LL', 'GGGGGGCL', '.GGGG..L', '.GGGG...', '.DD.DD..'],
  mage: ['...PP..T', '..PPPP.D', '.PPPPPPD', '..SKSK.D', '.PPPPPPD', 'PPPYPPPD', '.PPPPP.D', '.PP.PP.D'],
  cleric: ['..WWWW..', '.WSSSSW.', '..SKSK..', '.WWYWW..', 'WYYYYYW.', '.WWYWW..', '.WWWWW..', '..D..D..'],
  // Paliers 2 et 3 (fusion de trois). Même silhouette de base, une armure ou une
  // tenue à part, et un signe qu'on lit de loin : panache, capuche rouge, étoile, mitre, auréole.
  knight2: ['...RR...', '..YYYY..', '.YKKKKY.', '..SSSS..', 'XWWYYWWX', 'XWYYYYWX', 'XWWYYWWX', '.DD..DD.'],
  knight3: ['..YNNY..', '.NNNNNN.', '.NKEEKN.', 'YYYSSNN.', 'YUUYNNNN', 'YUYUNNNN', 'YYYYNNN.', '.DD..DD.'],
  archer2: ['..XXX...', '.XRRRX.L', '..SSS..L', '.RAAR.LL', 'RRAARRCL', '.RAAR..L', '.RRRR...', '.DD.DD..'],
  archer3: ['..ZZZ.TY', '.ZZZZZ.Y', '..SSS..Y', '.ZZVZ.CY', 'ZZZVZZCY', '.ZZZZ..Y', '.ZZZZ.TY', '.DD.DD..'],
  mage2: ['...UU..I', '..UYUU.D', '.UUUUUUD', '..SKSK.D', '.UWWWUUD', 'UUUYUUUD', '.UUYUU.D', '.UU.UU.D'],
  mage3: ['Q.EQE..T', '.EQYQE.Q', '.RRRRRRD', '..SKSK.D', '.RRQRRRD', 'RRQYQRRD', '.RQYQR.D', '.RR.RR.D'],
  cleric2: ['...Y....', '..YWY..Y', '..YYY..Y', '..SKS..Y', '.WWYWWWY', 'WYYYYYWY', '.WWYWW.Y', '..D..D..'],
  cleric3: ['.TTTTT..', 'T.....T.', '..SSS...', 'C.SKS.C.', 'CCWYWCC.', '.WYYYW..', '.WWYWW..', '..D..D..'],
  slime: ['........', '..RRRR..', '.RRRRRR.', 'RRCRRCRR', 'RRKRRKRR', 'RRRRRRRR', '.RRRRRR.', '........'],
  bat: ['........', 'M......M', 'MM.MM.MM', 'MMMMMMMM', '.MEMMEM.', '..MMMM..', '...MM...', '........'],
  wisp: ['...I....', '..IIJ...', '..IIIJ..', '.JIIIIJ.', '.ICIICI.', '.IKIIKI.', '..JIIJ..', '...JJ...'],
  frog: ['........', '.VV..VV.', 'VCKFFCKV', 'FFFFFFFF', 'FRRRRRRF', '.FFFFFF.', 'FF.VV.FF', 'F......F'],
  orc: ['..OOOO..', '.OEOOEO.', '.OOOOOO.', '.OCOOCO.', 'AAAAAAAA', '.AAAAAA.', '.AA..AA.', '.OO..OO.'],
  // Le fretin (1.6.0) : remplacé par son 16 × 16 (pixels16.js), gardé pour la liste des sprites.
  mini: ['........', '........', '........', '........', '..RRRR..', '.RKRRKR.', '.RRRRRR.', '........'],
  flammeche: ['........', '........', '........', '...I....', '..IIJ...', '.IKIKJ..', '..JIJ...', '........'],
  tetard: ['........', '........', '........', '........', '.FFF....', 'FCKFFFF.', '.FFF..F.', '........'],
};

/** Couleur de chaque classe (éclats, pastilles). */
export const CLASS_COLORS = { knight: '#3b6fd8', archer: '#3fae5a', mage: '#8a4fd8', cleric: '#f5c542' };

/** Couleur des éclats d'un monstre vaincu. */
export const ENEMY_COLORS = { slime: '#e05a5a', bat: '#6c5a96', orc: '#8fa23f', wisp: '#9ef0ff', frog: '#4f8f34', mini: '#d9403a', flammeche: '#6fd6f0', tetard: '#4fb95e', boss: '#f5c542' };

/** Peint un sprite dans un contexte 2D (navigateur ou toile de Node), case = 1 px. */
export function paintSprite(g, map, ox = 0, oy = 0, scale = 1, white = false) {
  for (let y = 0; y < 8; y++) {
    const r = map[y];
    for (let x = 0; x < 8; x++) {
      const ch = r[x];
      if (ch && ch !== '.') {
        g.fillStyle = white ? '#fff' : PAL[ch];
        g.fillRect(ox + x * scale, oy + y * scale, scale, scale);
      }
    }
  }
}

// ---------- Direction « Borne 16 bits » ----------
/** Contour sombre des sprites 16 bits. */
export const OUTLINE = '#120a24';
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

/**
 * Le sprite 8×8 agrandi en 16×16 dans un carré de 18 (1 px de marge), avec la lumière
 * en haut à gauche, l'ombre en bas à droite et un contour sombre. Renvoie 18 rangées de
 * 18 couleurs (null = transparent). `white` : silhouette blanche (flash d'un coup reçu).
 */
export function shade16(map, white = false) {
  const N = 18, px = Array.from({ length: N }, () => Array(N).fill(null));
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const ch = map[y][x];
    if (ch !== '.') for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) px[1 + y * 2 + a][1 + x * 2 + b] = ch;
  }
  const out = Array.from({ length: N }, () => Array(N).fill(null));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ch = px[y][x];
    if (!ch) {
      if ([[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => px[y + dy]?.[x + dx])) out[y][x] = OUTLINE;
      continue;
    }
    if (white) { out[y][x] = '#ffffff'; continue; }
    let c = PAL[ch];
    if (ch !== 'K' && ch !== 'E' && ch !== 'C') {
      if (px[y - 1][x] !== ch || px[y][x - 1] !== ch) c = mix(c, '#ffffff', 0.32);
      else if (px[y + 1][x] !== ch || px[y][x + 1] !== ch) c = mix(c, '#140a30', 0.34);
    }
    out[y][x] = c;
  }
  return out;
}
