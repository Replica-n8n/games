// Les sprites 8×8, écrits lettre par lettre (repris tels quels de la POC).
// Données pures : les scripts d'icônes les lisent aussi depuis Node.

export const PAL = {
  H: '#c9d1d9', K: '#1b1530', S: '#f2c79b', B: '#3b6fd8', Y: '#f5c542', W: '#f1ede4', D: '#6b4430',
  G: '#3fae5a', L: '#a0662f', P: '#8a4fd8', T: '#ffe27a', R: '#e05a5a', M: '#6c5a96', E: '#ff3b3b',
  O: '#8fa23f', A: '#7a5236', N: '#9aa3ad', C: '#ffffff',
  I: '#9ef0ff', J: '#3fa6c8', F: '#4f8f34', V: '#b5d96a',
};

export const MAPS = {
  knight: ['..HHHH..', '.HHHHHH.', '.HKKKKH.', '..SSSS..', '.BBYYBB.', 'NBBYYBBN', '.BBBBBB.', '.DD..DD.'],
  archer: ['..GGG...', '.GGGGG.L', '..SSS..L', '.GGGG.LL', 'GGGGGGCL', '.GGGG..L', '.GGGG...', '.DD.DD..'],
  mage: ['...PP..T', '..PPPP.D', '.PPPPPPD', '..SKSK.D', '.PPPPPPD', 'PPPYPPPD', '.PPPPP.D', '.PP.PP.D'],
  cleric: ['..WWWW..', '.WSSSSW.', '..SKSK..', '.WWYWW..', 'WYYYYYW.', '.WWYWW..', '.WWWWW..', '..D..D..'],
  slime: ['........', '..RRRR..', '.RRRRRR.', 'RRCRRCRR', 'RRKRRKRR', 'RRRRRRRR', '.RRRRRR.', '........'],
  bat: ['........', 'M......M', 'MM.MM.MM', 'MMMMMMMM', '.MEMMEM.', '..MMMM..', '...MM...', '........'],
  wisp: ['...I....', '..IIJ...', '..IIIJ..', '.JIIIIJ.', '.ICIICI.', '.IKIIKI.', '..JIIJ..', '...JJ...'],
  frog: ['........', '.VV..VV.', 'VCKFFCKV', 'FFFFFFFF', 'FRRRRRRF', '.FFFFFF.', 'FF.VV.FF', 'F......F'],
  orc: ['..OOOO..', '.OEOOEO.', '.OOOOOO.', '.OCOOCO.', 'AAAAAAAA', '.AAAAAA.', '.AA..AA.', '.OO..OO.'],
};

/** Couleur de chaque classe (éclats, pastilles). */
export const CLASS_COLORS = { knight: '#3b6fd8', archer: '#3fae5a', mage: '#8a4fd8', cleric: '#f5c542' };

/** Couleur des éclats d'un monstre vaincu. */
export const ENEMY_COLORS = { slime: '#e05a5a', bat: '#6c5a96', orc: '#8fa23f', wisp: '#9ef0ff', frog: '#4f8f34', boss: '#f5c542' };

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
