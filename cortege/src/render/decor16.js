// Le décor en pixels dessinés à la main, comme les personnages (pixels16.js) : mêmes
// couleurs, trois tons par matière, contour sombre ajouté autour. Avant : des blocs posés
// au jugé, d'une autre finition que les héros (Julie : « fais le même gap pour le décor »).
// Données pures, lisibles depuis Node. Une rangée plus courte est complétée de vide.
import { PAL16 } from './pixels16.js';

/** Couleurs propres au décor (plâtre, pierre de tombe, eau). */
export const PAL_DECOR = { ...PAL16, a: '#f2e2b8', r: '#d4bc88', u: '#9c8458', j: '#5f6a7e' };

const D = {
  arbre: [
    '......hhhh......',
    '....hhgGGghh....',
    '...hgGGGGgggh...',
    '..hgGGGGggggih..',
    '..hgGGgggggggh..',
    '.hgGGggggggggih.',
    '.hgGgggggGgggih.',
    '.hggggggGGggiih.',
    '.hhgggggggggiih.',
    '..hhggggggiiih..',
    '...hhhiiiiihh...',
    '......mlLm......',
    '......mlLm......',
    '......mlLm......',
    '.....mmllmm.....',
    '....m.mm..m.....',
  ],
  maison: [
    '.......ee.......',
    '......eEEe......',
    '.....eEEEEe.....',
    '....eEEEEEEe....',
    '...eEEeeeeEEe...',
    '..eEEeeeeeeEEe..',
    '.eeeeeeeeeeeeeef',
    'ffffffffffffffff',
    '..aaaaaaaaaaar..',
    '..aYYaaammmaar..',
    '..aYUaaamllmar..',
    '..arraaamllmar..',
    '..aaaaaamlLmar..',
    '..rrrrrrmllmrr..',
    '..uuuuuumllmuu..',
  ],
  buisson: [
    '....hhhh..hh....',
    '..hhgGGghhgGh...',
    '.hgGGgggggggghh.',
    '.hggggGgggggggh.',
    '.hhgggggggggiih.',
    '..hhhiiiiiiihh..',
  ],
  fleurs: [
    '..E.....Y....P..',
    '.EYE...YoY..PoP.',
    '..E.....Y....P..',
    '..g.....g....g..',
    '.ggg...ggg..ggg.',
  ],
  cloture: [
    '.L.....L.....L..',
    'LlL...LlL...LlL.',
    'LlLLLLLlLLLLLlLL',
    'mlmmmmmlmmmmmlmm',
    '.l.....l.....l..',
    'LlLLLLLlLLLLLlLL',
    'mlmmmmmlmmmmmlmm',
    '.m.....m.....m..',
  ],
  tombe: [
    '...HHHH...',
    '..HIIIIJ..',
    '.HIIKIIIJ.',
    '.HIKKKIIJ.',
    '.HIIKIIIJ.',
    '.HIIKIIIJ.',
    '.HIIIIIIJ.',
    '.IIIIIIJJ.',
    'gIJJJJJJKg',
    'ghhhhhhhhg',
  ],
  croix: [
    '..HI..',
    '..HI..',
    'HHHIII',
    'IJJIJJ',
    '..HI..',
    '..HI..',
    '..IJ..',
    '.hgJh.',
  ],
  arbreMort: [
    'n.....n..n.',
    'nn...nn.nn.',
    '.n..n...n..',
    '.nnNn..nn..',
    '...Nn.nn...',
    '...Nnnn....',
    '...NNn.....',
    '...NNn.....',
    '...NNn.....',
    '..nNNnn....',
    '.n.nn..n...',
  ],
  bougies: [
    '.F...F..F.',
    '.Y...Y..Y.',
    '.W...W..W.',
    '.w...w..W.',
    '.v..vw..w.',
    'vvv.vv.vv.',
  ],
  grille: [
    '.J...J...J...J..',
    '.K...K...K...K..',
    'KKKKKKKKKKKKKKKK',
    '.K...K...K...K..',
    '.K...K...K...K..',
    'KKKKKKKKKKKKKKKK',
    '.K...K...K...K..',
  ],
  roseaux: [
    '..L.....L...',
    '..l..L..l...',
    '..g..l..g..L',
    '..g..g..g..l',
    '.g.g.g.g.g.g',
    '.g..gg.g..g.',
    '.h..gh.h..h.',
    '.h..hh.h..h.',
  ],
  saule: [
    '.....hhhhh......',
    '...hhgGGgghh....',
    '..hgGGggggggh...',
    '.hgGgggggggggh..',
    '.hgg.gggg.gggh..',
    'hgg.hgmlhg.gggh.',
    'hg..hg.lh..hgg..',
    'g...g..lL..g.g..',
    'g...g..lL..g....',
    'g......lL...g...',
    '......mlLm......',
    '.....m.mm.m.....',
  ],
  cabane: [
    '......mm......',
    '....mmLLmm....',
    '..mmLLLLLLmm..',
    '.mLLLLLLLLLLm.',
    'mmmmmmmmmmmmmm',
    '.lLLlLLlLLlLl.',
    '.lLLlYYlLLlLl.',
    '.lLLlUUlmmlLl.',
    '.lLLlLLlmmlLl.',
    '.mmmmmmmmmmmm.',
    '..m.......m...',
    '..m.......m...',
    '..m.......m...',
    '.bdb.....bdb..',
  ],
  nenuphars: [
    '...gGg....hgh...',
    '..gGGgg..hgggh..',
    '..gggEg...hhh...',
    '...ggg..........',
  ],
  // Le village brûlé (1.8.0) : maison calcinée, puits, charrette renversée, feu.
  maisonBrulee: [
    '...........F....',
    '..........FYF...',
    '......kk..EFE...',
    '.....kJJk..k....',
    '....kJJ.kk.k....',
    '...kJJ....kkk...',
    '..kkkkk.kkkkkk..',
    '..vvvvvvvvvvvv..',
    '..vFEvvvkkkvvv..',
    '..vEevvvkkkvFv..',
    '..vvvvvvkkkvEv..',
    '..wvvwvvkkkvvw..',
    '..JJJJJJJJJJJJ..',
  ],
  puits: [
    '..mmmmmmmmmm..',
    '...m......m...',
    '..lLLLLLLLLl..',
    '...m..ll..m...',
    '...m..J...m...',
    '.JIIIIIIIIIIJ.',
    '.JIKKKKKKKKIJ.',
    '.JIIIIIIIIIIJ.',
    '.KJJJJJJJJJJK.',
  ],
  charrette: [
    '..NNNNNNNNNN....',
    '..NLLLLLLLLN....',
    '..NlLlLlLlLN....',
    '..NNNNNNNNNN....',
    '..mmm.....mmm...',
    '.mlKlm...mlKlm..',
    '..mmm.....mmm...',
  ],
  feu: [
    '....F......',
    '...FYF.F...',
    '..FEYEFYF..',
    '..EeFFEFe..',
    '.nNnNnNnNn.',
  ],
};

const swap = (m, t) => m.map((r) => [...r].map((c) => t[c] ?? c).join(''));
// Variantes : un autre feuillage, un toit bleu.
D.arbre2 = swap(D.arbre, { G: 'O', g: 'X', h: 'x', i: 'i' });
D.maison2 = swap(D.maison, { E: 'Q', e: 'R', f: 'T' });

/** Toutes les grilles, rangées complétées à la même largeur. */
export const DECOR16 = Object.fromEntries(Object.entries(D).map(([k, m]) => {
  const w = Math.max(...m.map((r) => r.length));
  return [k, m.map((r) => r.padEnd(w, '.'))];
}));

/** Peint une grille de décor, contour compris, pied au point (x, y) ; u = taille d'un pixel. */
export function paintDecor(g, k, x, y, u, trait = PAL16.k) {
  const m = DECOR16[k], h = m.length, w = m[0].length, ox = Math.round(x - (w / 2 + 1) * u), oy = Math.round(y - (h + 1) * u);
  const at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && m[j][i] !== '.';
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    let c = null;
    if (at(i, j)) c = PAL_DECOR[m[j][i]];
    else if (at(i + 1, j) || at(i - 1, j) || at(i, j + 1) || at(i, j - 1)) c = trait;
    if (c) { g.fillStyle = c; g.fillRect(ox + (i + 1) * u, oy + (j + 1) * u, u, u); }
  }
}
