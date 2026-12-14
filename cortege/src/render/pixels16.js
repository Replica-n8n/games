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
  // Le fretin (1.6.0) : petit DANS la grille de 16, pour garder la taille de pixel des autres.
  mini: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '......eeee......',
    '....eEEeeeef....',
    '...eEoeeeeeef...',
    '...ekkeeekkef...',
    '...ekoeeekoef...',
    '...eeeeeeeeef...',
    '....ffffffff....',
    '................',
    '................',
  ],
  flammeche: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '.......c........',
    '......cd..c.....',
    '.....cddccd.....',
    '....cdddddb.....',
    '....cdkcckdb....',
    '....cdccccdb....',
    '.....bdccdb.....',
    '......bbbb......',
    '................',
    '................',
  ],
  tetard: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '....hhhhh.......',
    '...hGGggGh......',
    '...gWkgggghh..h.',
    '...gkkgggggghhh.',
    '...hggggggh..hh.',
    '....hhhhhh......',
    '................',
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
  ],
  /** Le village (1.8.0) : l'orc à torche, rapide et maigre ; sa torche éclaire la nuit. */
  torche: [
    '..........FY....',
    '.........FYEF...',
    '.........EFFE...',
    '....xxxx..Ee....',
    '...xOOOOx..N....',
    '..xOkeOekx.N....',
    '..xOOOOOOx.N....',
    '...xWkkWx.ON....',
    '....xXXx.OO.....',
    '...eeffeeO......',
    '..OeeffeeO......',
    '..O.eeffe.......',
    '.....mm.mm......',
    '.....XX..XX.....',
    '....xxx..xxx....',
    '................',
  ],
  /** Le fretin du village : les rats. */
  rat: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '..........LL....',
    '....llllllLLl...',
    '...lLLLllllkol..',
    '..lLllllllllllE.',
    '.l.lllllllllll..',
    'l...mm.mm.mm....',
    '.ll.............',
    '................',
    '................',
  ],
  /** Le chef du village : le pillard, casque à cornes, cape rouge, torche levée. */
  pillard: [
    '.H.........FY...',
    '.HH.......FYEF..',
    '..HJIIIIJ.EFFE..',
    '...JKKKKJH.Ee...',
    '..xOkeOekx.N....',
    '..xOOOOOOx.N....',
    '..xOWkkWOxON....',
    '...xXWWXxOON....',
    '.ffeeIIeeOO.....',
    'feeeeIIeeeef....',
    'fOeelllleeOf....',
    'fOxelUUleexOf...',
    'ff.ellllle..f...',
    '....mmm.mmm.....',
    '....XXX.XXX.....',
    '...xxxx.xxxx....',
  ],
};

// Dos et profil (tourné à droite ; à gauche, le profil est retourné au dessin).
export const DOS16 = {
  'knight': [
    '......HYUI......',
    '....HHHYUIII....',
    '...HHHHYUIIIJ...',
    '.H.HHHHYUIIIJ...',
    'IH.HHHHYUIIIJ...',
    'IH.HHHHHIIIIJ...',
    'IH.IHHHIIIIJJ...',
    'IH.IIIIIIIJJK...',
    'IH.JIIIIJJJKK...',
    'UUUJJKKKKKKJIK..',
    '.VBJkRRRRRRkRRQ.',
    '.VkTRkRRRRkRRRTQ',
    '...TRkRRRRRRRRTQ',
    '...TkTTTTTTkRRTQ',
    '.....KJ..KJ.TTT.',
    '....ZZZ..ZZZ....'
  ],
  'archer': [
    '................',
    '.....hhhhh......',
    '....hgGGggh.....',
    '...hgGGgggghL...',
    '...hgGggggghlL..',
    '...hgGgggggh.l..',
    '.W.hgggggggh.lw.',
    '.WlhhgggggghB.l.',
    '..lLhhhggghh...l',
    '...LlhhhhhhiB..l',
    '..lLlgggggggih.l',
    '..llmlgggggih..l',
    '...lglgggggghl.l',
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
    '...qwwwwwwq.l...',
    '...qwwwwwvq.l...',
    '....qwwwvvqBl...',
    '...qPppppppqB...',
    '..qPppppppqqql..',
    '..qPpppppppqql..',
    '..qPPppppppq.l..',
    '...qPppppqqq.l..',
    '...qqqqqqqqq.l..',
    '....ZZZ..ZZZ.l..'
  ],
  'cleric': [
    '.......UU.......',
    '......wYUw......',
    '.....wWYUwv.....',
    '....wWWYUwwv....',
    '....wWYYYUwv....',
    '...wWWWWWwwvw...',
    '...wWWwwwwwvw...',
    '...wWwwwwwvvw..U',
    '....wwwwwvvv.YUY',
    '...WwwwwwwwwwB.l',
    '..WWwwwYUwwwv..l',
    '..WWwwwYUwwvv..l',
    '..WwwwwYUwwvv..l',
    '...wwvwYUvvv...l',
    '....vvvvvvvv...l',
    '....ZZZ..ZZZ...l'
  ]
};
export const COTE16 = {
  'knight': [
    '.....HYUI.......',
    '....HHYUIII.....',
    '...HHHYUIIIJ....',
    '...HHHHIIIIJ....',
    '...HHHIJKKKKK...',
    '...IHHIKABBBB...',
    '...IHIIKBBBkB...',
    '...JIIIKBBBkC...',
    '...JJJJKBBCCC...',
    '....JKKKKKKK....',
    '..QRRRRUURk.....',
    '.QRURRRUUkBVHHHI',
    '.QUUURRUURRk....',
    '.QRURkTVVTTk....',
    '..RT.JK..JK.....',
    '....ZZZ...ZZZ...'
  ],
  'archer': [
    '................',
    '....hhhhh.......',
    '...hgGGggh......',
    '..hgGGggggh.....',
    '..hgGgggggh..L..',
    '..hgggNNNNNh.Lw.',
    '..hhgNBBBkBh.lw.',
    '..hhgNBBBkCh.lw.',
    '...hhNBBCCh..lw.',
    '..W.hhhhhhBBBlw.',
    '..Wlgggggih..lw.',
    '...lggLgggih.lw.',
    '...lgLgggggh.Lw.',
    '....hmmmmhh..L..',
    '....hl...hl.....',
    '...ZZZ...ZZZ....'
  ],
  'mage': [
    '.....qq.....Y...',
    '......qq...YUY..',
    '.....qPq....Y...',
    '....qPPpq...l...',
    '...qPPUYUq..l...',
    '.qqqqqqqqqqql...',
    '....qqBBkBB.l...',
    '....qqBBkBC.l...',
    '....qwwBCCwBl...',
    '....qwwwwwwBl...',
    '...qPpwwwwpql...',
    '...qPpppUppql...',
    '...qPPppUppql...',
    '....qPppUpqq....',
    '....qqqqqqqq....',
    '...ZZZ...ZZZ....'
  ],
  'cleric': [
    '......UU........',
    '.....wYUw.......',
    '....wWYUwv......',
    '...wWWYUwwv.....',
    '...wWYYYUwv.....',
    '...wvvvvvvvv....',
    '...wwwBBBkB.....',
    '...wwvBBBkC....U',
    '....wvBBCCC..YUY',
    '...WwwvvvvvwB..l',
    '..WWwwwUYUwB...l',
    '..WWwwwUYUwv...l',
    '..WwwwwUYUwv...l',
    '...wwvvUYUvv...l',
    '....vvvvvvvv...l',
    '...ZZZ...ZZZ...l'
  ]
};
const COTE_PAS = {
  'knight': [
    '.....JKJK.......',
    '.....ZZZZZZ.....'
  ],
  'archer': [
    '.....hlhl.......',
    '....ZZZZZZ......'
  ],
  'mage': [
    '....qqqqqqqq....',
    '.....ZZZZZZ.....'
  ],
  'cleric': [
    '....vvvvvvvv...l',
    '.....ZZZZZZ....l'
  ]
};

// Paliers 2 et 3 : le même héros, recoloré, et un signe qu'on lit de loin ; la même
// recette pour les trois vues.
const swap = (m, t, de = 0, a = 16) => m.map((r, y) => (y < de || y >= a ? r : [...r].map((c) => t[c] ?? c).join('')));
const patch = (m, l) => m.map((r, y) => { let o = r; for (const [py, px, txt] of l) if (py === y) o = o.slice(0, px) + txt + o.slice(px + txt.length); return o; });
const PALIERS = {
  // Paladin : tunique blanche et or, panache rouge.
  knight2: ['knight', (m) => swap(swap(m, { Q: 'W', R: 'w', T: 'v' }, 9), { Y: 'E', U: 'e' }, 0, 3), (v) => (v === 'cote' ? [[0, 5, '.EEe'], [1, 5, 'HEe']] : [[0, 6, '.EEe'], [1, 6, 'HEe']])],
  // Bastion : armure d'or, plates d'acier, cornes.
  knight3: ['knight', (m) => swap(swap(m, { H: 'Y', I: 'U', J: 'V', Y: 'W', U: 'w' }, 0, 9), { Q: 'I', R: 'J', T: 'K', H: 'Y', I: 'U' }, 9), (v) => (v === 'cote' ? [[1, 2, 'W'], [2, 1, 'WW']] : [[1, 2, 'W'], [2, 1, 'WW'], [1, 13, 'W'], [2, 13, 'WW']])],
  // Rôdeuse : capuche et tunique rouges.
  archer2: ['archer', (m) => swap(m, { G: 'E', g: 'e', h: 'f', i: 'm' }), () => []],
  // Vigie : cape sarcelle, arc d'or, plume blanche.
  archer3: ['archer', (m) => swap(m, { G: 'S', g: 's', h: 't', i: 't', L: 'Y', l: 'U' }), (v) => (v === 'cote' ? [[0, 5, 'WW'], [1, 7, 'W']] : [[0, 7, 'WW'], [1, 9, 'W']])],
  // Mage de givre : robe bleue, orbe de glace.
  mage2: ['mage', (m) => swap(swap(m, { P: 'Q', p: 'R', q: 'T' }), { Y: 'c', U: 'd' }, 0, 3), () => []],
  // Flamboyant : robe de feu, flamme au bâton.
  mage3: ['mage', (m) => swap(swap(m, { P: 'E', p: 'e', q: 'f' }), { Y: 'F', U: 'e' }, 0, 3), () => [[0, 11, 'FYF'], [1, 11, 'YWY']]],
  // Grand prêtre : robe blanche, mitre d'or à croix blanche.
  cleric2: ['cleric', (m) => swap(m, { w: 'U', W: 'Y', v: 'V', Y: 'W', U: 'w' }, 0, 5), () => []],
  // Saint : robe d'or, capuche blanche, auréole, petites ailes.
  cleric3: ['cleric', (m) => swap(m, { W: 'Y', w: 'U', v: 'V', U: 'W', Y: 'W' }, 5), (v) => (v === 'cote' ? [[0, 3, 'YYYYYYYY'], [9, 0, 'WW'], [10, 0, 'Ww'], [11, 1, 'w']] : [[0, 4, 'YYYYYYYY'], [9, 0, 'WW'], [10, 0, 'Ww'], [11, 1, 'w'], [9, 14, 'WW'], [10, 14, 'wW']])],
};
const VUES = { face: MAPS16, dos: DOS16, cote: COTE16 };
for (const [k, [base, couleurs, signes]] of Object.entries(PALIERS)) {
  for (const [v, M] of Object.entries(VUES)) M[k] = patch(couleurs(M[base]), signes(v));
  COTE_PAS[k] = couleurs([...Array(14).fill('................'), ...COTE_PAS[base]]).slice(14);
}
// Clerc (palier 1) : une simple bure brune de novice. Avant, il était blanc comme le
// Grand prêtre et le Saint : en jeu, on ne les distinguait pas (Julie, 2026-12-10).
// Recoloré APRÈS les paliers, qui partent de la robe blanche.
const BURE = { W: 'L', w: 'l', v: 'm' };
for (const M of Object.values(VUES)) M.cleric = swap(M.cleric, BURE);
COTE_PAS.cleric = swap(COTE_PAS.cleric, BURE);

/** Les héros qui ont dos, profil et pas ; les monstres n'ont que leur face. */
export const HEROS16 = Object.keys(COTE16);

/**
 * Les deux images de marche d'un héros dans une vue. Face et dos : un pied levé puis
 * l'autre (la botte monte d'un pixel) ; profil : jambes écartées puis serrées.
 */
export function pas16(k, vue) {
  const m = (vue === 'dos' ? DOS16 : vue === 'cote' ? COTE16 : MAPS16)[k];
  if (vue === 'cote') return [m, [...m.slice(0, 14), ...COTE_PAS[k]]];
  const leve = (gauche) => m.map((r, y) => {
    if (y < 14) return r;
    return [...r].map((c, x) => {
      if ((x < 8) !== gauche) return c;
      if (y === 15) return c === 'Z' ? '.' : c;
      return m[15][x] === 'Z' ? 'Z' : c;
    }).join('');
  });
  return [leve(true), leve(false)];
}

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
