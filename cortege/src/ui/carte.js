// L'écran de la carte (1.8.0) : 3 secondes sans un mot entre deux lieux, toucher passe.
// Créé par le script et non écrit dans la page : Pages peut servir l'ancienne page avec le
// nouveau script pendant 10 minutes.
import { CARTE } from '../core/worlds.js';
import { HAUT, LARG, peindreCarte } from '../render/carte.js';

const NOMS = { village: 'le village', plaine: 'la plaine', foret: 'la forêt', marais: 'le marais', crypte: 'la crypte', montagne: 'la montagne', forteresse: 'la forteresse des orcs' };

/** Durées en secondes : un temps d'arrêt, la marche, un temps à l'arrivée. */
export const DUREE = { avant: 0.4, marche: 2, apres: 0.6, reduit: 1.5 };

let ov = null, cv = null, g = null;
function creer() {
  ov = document.createElement('div');
  ov.className = 'ov carte';
  ov.id = 'carte';
  ov.setAttribute('role', 'img');
  ov.style.cursor = 'pointer';
  cv = document.createElement('canvas');
  cv.width = LARG; cv.height = HAUT;
  cv.style.imageRendering = 'pixelated';
  cv.style.borderRadius = '6px';
  cv.style.boxShadow = '0 0 0 3px #0b1218, 0 0 0 6px #c9a86a';
  ov.appendChild(cv);
  document.getElementById('arena').appendChild(ov);
  g = cv.getContext('2d');
}

/** La plus grande taille entière qui tient dans l'arène. */
function taille() {
  const r = document.getElementById('arena').getBoundingClientRect();
  const k = Math.max(1, Math.floor(Math.min((r.width - 40) / LARG, (r.height - 40) / HAUT) * 2) / 2);
  cv.style.width = LARG * k + 'px'; cv.style.height = HAUT * k + 'px';
}

/**
 * Montre la marche du rang `de` au rang `vers`, puis appelle fin() (une seule fois).
 * @param {{de:number, vers:number, loin:number, heros:string[], reduit:boolean}} v
 * @param {() => void} fin
 * @returns {() => void} passe tout de suite (les bancs s'en servent)
 */
export function montrerCarte(v, fin) {
  if (!ov) creer();
  taille();
  ov.setAttribute('aria-label', 'Carte du voyage : le cortège quitte ' + NOMS[CARTE[v.de]] + ' pour ' + NOMS[CARTE[v.vers]] + '. Touchez pour continuer.');
  ov.classList.add('show');
  const t0 = performance.now(), total = v.reduit ? DUREE.reduit : DUREE.avant + DUREE.marche + DUREE.apres;
  let fini = false, raf = 0;
  const finir = () => {
    if (fini) return;
    fini = true;
    cancelAnimationFrame(raf);
    ov.classList.remove('show');
    ov.removeEventListener('click', finir);
    window.removeEventListener('keydown', finir);
    fin();
  };
  const image = (now) => {
    const t = (now - t0) / 1000;
    const f = v.reduit ? 1 : Math.min(1, Math.max(0, (t - DUREE.avant) / DUREE.marche));
    peindreCarte(g, { ...v, f: 0.5 - 0.5 * Math.cos(Math.PI * f), t });
    if (t >= total) { finir(); return; }
    raf = requestAnimationFrame(image);
  };
  image(t0);
  ov.addEventListener('click', finir);
  window.addEventListener('keydown', finir);
  return finir;
}
