// Peint la nuit et la lumière sur le plateau (1.4.0). Aucun flou, aucun ctx.filter :
// deux petites toiles à 8 pixels par case, des vignettes rondes dessinées UNE fois par
// couleur, et deux poses par image (multiply pour la nuit, screen pour la lueur).
import { LUMIERE, teinte } from './lumieres.js';

const PX = 8, VIG = 64;
/** sol : true = la nuit sous les personnages (sol seul), false = sur toute la scène. */
export const NUIT = { sol: false };
const nuit = document.createElement('canvas'), lueur = document.createElement('canvas');
const gn = nuit.getContext('2d'), gl = lueur.getContext('2d');
/** @type {Map<string, HTMLCanvasElement>} */
const vignettes = new Map();

function vignette(col) {
  let v = vignettes.get(col);
  if (v) return v;
  v = document.createElement('canvas');
  v.width = v.height = VIG;
  const g = v.getContext('2d'), gr = g.createRadialGradient(VIG / 2, VIG / 2, 0, VIG / 2, VIG / 2, VIG / 2);
  gr.addColorStop(0, col); gr.addColorStop(1, col + '00');
  g.fillStyle = gr; g.fillRect(0, 0, VIG, VIG);
  vignettes.set(col, v);
  return v;
}

function coller(g, L, k) {
  g.globalCompositeOperation = 'lighter';
  for (const l of L) {
    const r = l.r * k * PX;
    g.globalAlpha = l.a;
    g.drawImage(vignette(l.col), l.x * PX - r, l.y * PX - r, 2 * r, 2 * r);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

/**
 * @param ctx le plateau (transformé en pixels CSS, sans lissage)
 * @param L la liste de lumieres()
 * @param monde numéro du monde (sa teinte de nuit)
 */
export function peindreLumiere(ctx, L, monde, T, cols, rows) {
  if (nuit.width !== cols * PX || nuit.height !== rows * PX) {
    nuit.width = lueur.width = cols * PX;
    nuit.height = lueur.height = rows * PX;
  }
  gn.fillStyle = teinte(monde);
  gn.fillRect(0, 0, nuit.width, nuit.height);
  coller(gn, L, 1);
  gl.clearRect(0, 0, lueur.width, lueur.height);
  coller(gl, L, 0.45);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(nuit, 0, 0, cols * T, rows * T);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = LUMIERE.lueur;
  ctx.drawImage(lueur, 0, 0, cols * T, rows * T);
  ctx.restore();
}
