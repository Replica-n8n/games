// Les personnages en VRAI 16×16 (avant : des 8×8 agrandis deux fois, « vraiment mal faits »,
// Julie le 2026-12-10). Dessinés à la main, rangée par rangée, trois tons par matière (lumière
// en haut à gauche) ; le contour sombre est ajouté autour par `trace16`. Données pures :
// les scripts d'icônes et de planche les lisent depuis Node.

export const PAL16 = {
  k: '#1b1424', o: '#ffffff',
  A: '#ffe2c2', B: '#f3b98c', C: '#c78560',
  H: '#f4f7fb', I: '#b9c4d0', J: '#7d889a', K: '#4a5366',
  Q: '#8db8ff', R: '#3f74dc', T: '#284a9e',
  Y: '#ffe58a', U: '#e8b23a', V: '#9c6a1e',
  G: '#a6e88a', g: '#4fb95e', h: '#2a7a45', i: '#1a4d2e',
  L: '#d99a5a', l: '#9a6236', m: '#5e3a22',
  P: '#d3a8ff', p: '#9b5fe6', q: '#6338a8',
  W: '#ffffff', w: '#e2ddf0', v: '#aaa3c6',
  E: '#ff7a66', e: '#d9403a', f: '#8e2230', F: '#ffb347',
  S: '#9ff2e2', s: '#2fb3a8', t: '#1d6e6e',
  c: '#d8fbff', d: '#6fd6f0', b: '#2e86b8',
  O: '#c4e070', X: '#86a83c', x: '#4e6a22',
  N: '#8a5a38', n: '#4a2f1e', Z: '#3a2a1a',
};

export const MAPS16 = {
  'knight': [
    '......HYUI......',
    '....HHHYUIII....',
    '...HHHHYUIIIJ...',
    '...HHHHHIIIIJ.H.',
    '...IJKKKKKKJJ.HI',
    '...IKABBBBBKJ.HI',
    '...IKBkBBkBKJ.HI',
    '...JKBkBBkCKK.HI',
    '...JKBBBCCCKK.HI',
    '..HIJKKKKKKJIUUU',
    '.QRRkRRUURRkJBV.',
    'QRURRkRUURkRTkV.',
    'QUUURRRUURkRT...',
    'QRURkTTVVTTkT...',
    '.RRT.JK..JK.....',
    '....ZZZ..ZZZ....'
  ],
  'archer': [
    '................',
    '.....hhhhh......',
    '....hgGGggh.....',
    '...hgGGgggghL...',
    '...hgGggggghlL..',
    '...hgNNNNNNgh.l.',
    '...hNBkBBkBNh.lw',
    '...hNBkBBkCNh..l',
    '....hBBBCCCh...l',
    '...LihhhhhhiB..l',
    '..lLgGgggLggih.l',
    '..llgGggLgggih.l',
    '...lgggLgggghl.l',
    '....hhmmmmhh..l.',
    '.....hl..hl..L..',
    '....ZZZ..ZZZ....'
  ],
  'mage': [
    '......qq....Y...',
    '.....qpq...YUY..',
    '....qPpq....Y...',
    '...qPPpUq...l...',
    '..qPPpUYUq..l...',
    '.qqqqqqqqqq.l...',
    '...qBkBBkBq.l...',
    '...qBkBBkCq.l...',
    '....wBBCCwwBl...',
    '...qwwwwwwwqB...',
    '..qPpwwwwwpqql..',
    '..qPpppUpppqql..',
    '..qPPppUpppq.l..',
    '...qPppUppqq.l..',
    '...qqqqqqqqq.l..',
    '....ZZZ..ZZZ.l..'
  ],
  'cleric': [
    '.......UU.......',
    '......wYUw......',
    '.....wWYUwv.....',
    '....wWWYUwwv....',
    '....wWYYYUwv....',
    '...wvvvvvvvvw...',
    '...wBkBBkBBvw...',
    '...wBkBBkCCvw..U',
    '....vBBBCCCv.YUY',
    '...WwvvvvvvwwB.l',
    '..WWwwUYUwwwv..l',
    '..WWwwUYUwwvv..l',
    '..WwwwUYUwwvv..l',
    '...wwvUYUvvv...l',
    '....vvvvvvvv...l',
    '....ZZZ..ZZZ...l'
  ],
  slime: [
    '................',
    '................',
    '................',
    '.....eeeeee.....',
    '...eeEEEeeeee...',
    '..eEEoEeeeeeef..',
    '..eEoEeeeeeeef..',
    '.eEEeeeeeeeeeff.',
    '.eeekkeeeekkeff.',
    '.eeekoeeeekoeff.',
    '.eeeeeeeeeeeeff.',
    '.eeeeekkkkeeeff.',
    '..eeeeeeeeeeff..',
    '..ffeeeeeeeefff.',
    '...fffffffffff..',
    '................',
  ],
  bat: [
    '................',
    '................',
    'q..............q',
    'qp...q....q...pq',
    'qPp..qp..pq..pPq',
    'qPPp.qppppq.pPPq',
    'qpPPppppppppPPpq',
    '.qppppEppEppppq.',
    '..qpppppppppppq.',
    '...qq.pWWp.qq...',
    '.......qq.......',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  wisp: [
    '.......c........',
    '......cd........',
    '.....cdd..c.....',
    '....cddd.cd.....',
    '....cdddddd.....',
    '...cdddcdddd....',
    '...cddccccddb...',
    '..cdcccccccdb...',
    '..cdckcccckdb...',
    '..cdckcccckdb...',
    '..cdcccckccdb...',
    '...cdcccccdb....',
    '...bddcccddb....',
    '....bdddddb.....',
    '.....bbdbb......',
    '................',
  ],
  frog: [
    '................',
    '................',
    '................',
    '..hGGh....hGGh..',
    '..GWkG....GWkG..',
    '..GWWGggggGWWG..',
    '.hgGGggggggGGgh.',
    '.hgggggggggggggh',
    'hggeeeeeeeeeeggh',
    'hggggggggggggggh',
    'hhgGGGGGGGGGGghh',
    '.hhgGGGGGGGGghh.',
    '.GGhhhhhhhhhhGG.',
    'GGg..........gGG',
    'G..............G',
    '................',
  ],
  orc: [
    '................',
    '.....xxxxxx.....',
    '....xXOOOOXx....',
    '...xXOOOOOOXx...',
    '...XOkeOOekOX...',
    '...XOOOOOOOOX...',
    '...xXWkkkkWXx...',
    '....xXXXXXXx....',
    '..lLLlmmmmlLLl..',
    '.xOlLlllllllLlOx',
    '.xOxlllUUlllxOx.',
    '.xOx.lllllll.xO.',
    '..x..mmm.mmm..x.',
    '.....XX...XX....',
    '....xxx...xxx...',
    '................',
  ]
};

// Paliers 2 et 3 : le même héros, recoloré, et un signe qu'on lit de loin.
const swap = (m, t, de = 0, a = 16) => m.map((r, y) => (y < de || y >= a ? r : [...r].map((c) => t[c] ?? c).join('')));
const patch = (m, l) => m.map((r, y) => { let o = r; for (const [py, px, txt] of l) if (py === y) o = o.slice(0, px) + txt + o.slice(px + txt.length); return o; });
const M = MAPS16;
// Paladin : tunique blanche et or, panache rouge.
M.knight2 = patch(swap(swap(M.knight, { Q: 'W', R: 'w', T: 'v' }, 9), { Y: 'E', U: 'e' }, 0, 3), [[0, 6, '.EEe'], [1, 6, 'HEe']]);
// Bastion : armure d'or, plates d'acier, cornes.
M.knight3 = patch(swap(swap(M.knight, { H: 'Y', I: 'U', J: 'V', Y: 'W', U: 'w' }, 0, 9), { Q: 'I', R: 'J', T: 'K', H: 'Y', I: 'U' }, 9), [[1, 2, 'W'], [2, 1, 'WW'], [1, 13, 'W'], [2, 13, 'WW']]);
// Rôdeuse : capuche et tunique rouges.
M.archer2 = swap(M.archer, { G: 'E', g: 'e', h: 'f', i: 'm' });
// Vigie : cape sarcelle, arc d'or, plume blanche.
M.archer3 = patch(swap(M.archer, { G: 'S', g: 's', h: 't', i: 't', L: 'Y', l: 'U' }), [[0, 7, 'WW'], [1, 9, 'W']]);
// Mage de givre : robe bleue, orbe de glace.
M.mage2 = swap(swap(M.mage, { P: 'Q', p: 'R', q: 'T' }), { Y: 'c', U: 'd' }, 0, 3);
// Flamboyant : robe de feu, flamme au bâton.
M.mage3 = patch(swap(swap(M.mage, { P: 'E', p: 'e', q: 'f' }), { Y: 'F', U: 'e' }, 0, 3), [[0, 11, 'FYF'], [1, 11, 'YWY']]);
// Grand clerc : mitre d'or à croix blanche.
M.cleric2 = swap(M.cleric, { w: 'U', W: 'Y', v: 'V', Y: 'W', U: 'w' }, 0, 5);
// Saint : auréole, petites ailes.
M.cleric3 = patch(M.cleric, [[0, 4, 'YYYYYYYY'], [9, 0, 'WW'], [10, 0, 'Ww'], [11, 1, 'w']]);


/** Le sprite 16×16 dans un carré de 18, avec un contour sombre là où il touche le vide. */
export function trace16(map, white = false) {
  const N = 18, out = Array.from({ length: N }, () => Array(N).fill(null));
  const at = (x, y) => x >= 0 && y >= 0 && x < 16 && y < 16 && map[y][x] !== '.';
  for (let y = -1; y < 17; y++) for (let x = -1; x < 17; x++) {
    if (at(x, y)) out[y + 1][x + 1] = white ? '#ffffff' : PAL16[map[y][x]];
    else if ([[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => at(x + dx, y + dy))) out[y + 1][x + 1] = PAL16.k;
  }
  return out;
}
