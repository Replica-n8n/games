// La carte du voyage (1.8.0, spec 2026-12-13-cortege-voyage) : entre deux lieux, le
// cortège marche sur la route du village à la forteresse, sans un mot. Dessinée en petits
// pixels sur une toile de LARG × HAUT, agrandie sans lissage par le CSS.
import { CARTE } from '../core/worlds.js';
import { PAL16 } from './pixels16.js';

export const LARG = 96, HAUT = 128;

/** Où est chaque lieu de la route (en pixels de la carte) : du bas à gauche vers le haut. */
export const POS = {
  village: [18, 112], plaine: [56, 100], foret: [80, 78], marais: [44, 70],
  crypte: [16, 48], montagne: [50, 32], forteresse: [78, 14],
};

/** Les couleurs de la carte : un parchemin de nuit, pour rester dans le jeu. */
const C = { fond: '#1f2a33', fond2: '#243240', trait: '#0b1218', route: '#c9a86a', faite: '#ffe27a', brume: '#7f8a9c', brume2: '#aeb8c6' };

/** Un nuage de brume sur un lieu jamais vu : bord clair, cœur plus sombre. */
const NUAGE = ['....www.......', '..wwvvvww.ww...', '.wvvvvvvvwvvw..', 'wvvvvvvvvvvvvw.', 'wvvvvvvvvvvvvvw', '.wwvvvvvvvvvww.', '...wwwwwwwww...'];

/** Les petits dessins des lieux (lettres de PAL16, « . » = vide), pied au point du lieu. */
const ICONES = {
  village: ['..F....', '.FEF...', 'kkekk..', 'kaaark.', 'karmrk.', 'kaamak.'],
  plaine: ['.g...g.', 'gGg.gGg', '.g.g.g.', '..gGg..'],
  foret: ['..h...h.', '.hgh.hgh', 'hgGghgGg', '.hgh.hgh', '..m...m.'],
  marais: ['.g.g...', '.g.g.g.', 'dbbbbbd', '.dbbbd.'],
  crypte: ['..J....', '.JIJ.J.', '..J.JIJ', '.III.J.', '.IKI.I.', 'JJJJJJJ'],
  montagne: ['...W.....', '..WIJ.W..', '.JIJJWIJ.', 'JJJKJJJKJ'],
  forteresse: ['k.k.k.k.k', 'kkkkkkkkk', 'kke.k.ekk', 'kkkkkkkkk', 'kkkkkkkkk'],
};

/** Un dessin de lettres, contour sombre autour, centré au pied (x, y). */
function icone(g, m, x, y) {
  const h = m.length, w = m[0].length, ox = Math.round(x - w / 2), oy = Math.round(y - h);
  const at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && m[j][i] !== '.';
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    const c = at(i, j) ? (m[j][i] === 'a' ? '#d9c49a' : m[j][i] === 'r' ? '#a6463a' : PAL16[m[j][i]]) : (at(i + 1, j) || at(i - 1, j) || at(i, j + 1) || at(i, j - 1)) ? C.trait : null;
    if (c) { g.fillStyle = c; g.fillRect(ox + i, oy + j, 1, 1); }
  }
}

/** Distance le long de la route, depuis le village, de chaque lieu (en pixels de carte). */
const CUM = CARTE.reduce((t, id, k) => { t.push(k ? t[k - 1] + Math.hypot(POS[id][0] - POS[CARTE[k - 1]][0], POS[id][1] - POS[CARTE[k - 1]][1]) : 0); return t; }, []);

/** Le point de la route à la distance d du village : on marche SUR la route, lieu après lieu. */
function point(d) {
  let k = 0;
  while (k < CARTE.length - 2 && d > CUM[k + 1]) k++;
  const a = POS[CARTE[k]], b = POS[CARTE[k + 1]], f = Math.min(1, Math.max(0, (d - CUM[k]) / (CUM[k + 1] - CUM[k])));
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/**
 * @param {CanvasRenderingContext2D} g toile de LARG × HAUT
 * @param {{de:number, vers:number, loin:number, f:number, t:number, reduit:boolean, heros:string[]}} v
 *   de, vers : rangs sur CARTE ; loin : rang le plus loin jamais atteint (avant ce voyage) ;
 *   f : avancée de la marche (0 à 1) ; t : secondes (fumée) ; heros : couleurs de la file.
 */
export function peindreCarte(g, v) {
  g.fillStyle = C.fond; g.fillRect(0, 0, LARG, HAUT);
  // Un grain de terrain, toujours le même.
  for (let i = 0; i < 260; i++) { const x = (i * 37) % LARG, y = (i * 53 + (i >> 3) * 7) % HAUT; g.fillStyle = i % 3 ? C.fond2 : '#2b3a2e'; g.fillRect(x, y, 1 + (i % 2), 1); }
  // La route en pointillés, la partie faite en plein.
  // Le meneur est à la distance « ici » du village.
  const ici = CUM[v.de] + (CUM[v.vers] - CUM[v.de]) * v.f;
  for (let d = 0; d <= CUM[CARTE.length - 1]; d += 1) {
    {
      const fait = d <= ici;
      if (!fait && Math.floor(d) % 4 > 1) continue;
      const [x, y] = point(d);
      g.fillStyle = C.trait; g.fillRect(Math.round(x), Math.round(y) + 1, 1, 1);
      g.fillStyle = fait ? C.faite : C.route; g.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }
  // Les lieux : ceux qu'on n'a jamais vus restent sous la brume, sauf la forteresse.
  CARTE.forEach((id, r) => {
    const [x, y] = POS[id];
    icone(g, ICONES[id], x, y - 2);
    const fin = r === CARTE.length - 1, levee = r === v.vers && r > v.loin ? v.f : 0;
    if (!fin && r > v.loin && levee < 1) {
      g.globalAlpha = 0.92 * (1 - levee);
      NUAGE.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { g.fillStyle = ch === 'w' ? C.brume2 : C.brume; g.fillRect(x - 7 + i, y - 9 + j, 1, 1); } }));
      g.globalAlpha = 1;
    }
  });
  // La fumée de la forteresse monte toujours : on sait où l'on va.
  const [fx, fy] = POS.forteresse;
  for (let i = 0; i < 4; i++) {
    const p = v.reduit ? i / 4 : ((v.t * 0.35 + i / 4) % 1);
    g.globalAlpha = 0.85 * (1 - p);
    g.fillStyle = i % 2 ? '#6a6070' : '#4a4052';
    const s = 2 + Math.round(p * 3);
    g.fillRect(Math.round(fx - 2 + p * 6 + Math.sin(i * 2) * 2), Math.round(fy - 9 - p * 12), s, s);
  }
  g.globalAlpha = 1;
  // Le cortège : un point par héros, en file sur la route, le meneur devant.
  v.heros.slice(0, 8).forEach((col, i) => {
    const [x, y] = point(Math.max(0, ici - i * 3.5)), sau = v.reduit ? 0 : Math.abs(Math.sin(v.t * 10 + i)) * 1;
    g.fillStyle = C.trait; g.fillRect(Math.round(x) - 2, Math.round(y - sau) - 4, 4, 5);
    g.fillStyle = col; g.fillRect(Math.round(x) - 1, Math.round(y - sau) - 3, 2, 3);
  });
}
