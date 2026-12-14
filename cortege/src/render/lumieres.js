// Les lumières d'une image (1.4.0, direction « A net » choisie par Julie). PUR : aucun
// DOM, testé dans Node (cortege-moteur.test.mjs). render/lumiere.js ne fait que les peindre.
import { WORLDS } from '../core/worlds.js';

/** La nuit de chaque monde, posée en multiplication sur le plateau. Réglées par la
 *  mesure de contraste de tools/cortege-lumiere-voir.mjs, jamais à l'œil. */
export const TEINTES = { village: '#4a4070', plaine: '#3c4478', crypte: '#363a6c', marais: '#34505c' };

/** Rayons en cases. La lumière d'un héros grandit avec son palier : elle dit sa force. */
export const LUMIERE = {
  heros: { 1: 3.2, 2: 3.8, 3: 4.6 }, chaud: '#fff1d6',
  feu: 2.2, feuCol: '#ffb070',
  /** le village (1.8.0) : une torche, une case qui brûle */
  torche: 1.6, braise: 1.8,
  tirs: 0.9, tirCol: '#ffffff',
  gemme: 1, gemmeCol: '#9ef0ff',
  recrue: 1.4, recrueCol: '#ffd84a',
  pouvoir: 2.5, pouvoirCol: '#ffc080',
  lueurChaine: 1.3, lueurChaineCol: '#ffe27a',
  /** opacité de la lueur colorée (« A net » : 0,15, aucun halo flou) */
  lueur: 0.15,
  /** au-delà, les dernières (tirs, gemmes) sont ignorées : les héros passent d'abord */
  max: 120,
};

export const teinte = (w) => TEINTES[(WORLDS[w] || WORLDS[0]).id];

/**
 * @param S la partie, ou null (menu)
 * @param tt avancée entre deux pas de logique (0 à 1), pour que la lumière suive le héros qui glisse
 * @param now secondes, pour le vacillement du feu
 * @param reduit animations réduites : rien ne vacille
 * @returns {{x:number, y:number, r:number, col:string, a:number}[]} en cases
 */
export function lumieres(S, tt, now, reduit, extra = null) {
  if (!S) return [];
  const L = [], plein = () => L.length >= LUMIERE.max;
  const add = (x, y, r, col, a = 1) => { if (!plein()) L.push({ x, y, r, col, a }); };
  for (const h of S.heroes) add(h.px + (h.x - h.px) * tt + 0.5, h.py + (h.y - h.py) * tt + 0.5, LUMIERE.heros[h.tier] || LUMIERE.heros[1], LUMIERE.chaud, 0.9);
  // Une recrue posée au sol : dans la nuit, il faut la trouver.
  for (const t of S.tok || []) add(t.x + 0.5, t.y + 0.5, LUMIERE.recrue, LUMIERE.recrueCol, 0.8);
  for (const b of S.blasts) {
    const f = 1 - Math.max(0, b.t) / b.t0;
    if (b.k === 'boule') add(b.sx + (b.x - b.sx) * f, b.sy + (b.y - b.sy) * f - Math.sin(f * Math.PI) * 1.5, LUMIERE.pouvoir * 0.6, LUMIERE.pouvoirCol, 0.9);
    else add(b.x, b.y, LUMIERE.pouvoir * (0.4 + 0.6 * f), LUMIERE.pouvoirCol, 0.9);
  }
  for (const e of S.en) {
    if (!(e.hp > 0) || !(e.fire > 0) || e.fireWait > 0) continue;
    const v = reduit ? 0 : 0.1 * Math.sin(now * 13 + e.x * 3.1 + e.y * 1.7);
    add(e.x, e.y, LUMIERE.feu * (1 + v), LUMIERE.feuCol, 0.9);
  }
  // Le village (1.8.0) : la torche des orcs et du pillard, ses torches en vol, les cases qui brûlent.
  for (const e of S.en) {
    if (!(e.hp > 0) || (e.type !== 'torche' && e.type !== 'pillard')) continue;
    const v = reduit ? 0 : 0.08 * Math.sin(now * 11 + e.ph), k = e.boss ? 1.7 : 0.95;
    add(e.x + 0.22 * k, e.y - 0.4 * k, LUMIERE.torche * k * (1 + v), LUMIERE.feuCol, 0.85);
  }
  for (const t of S.torches || []) add(t.x0 + (t.cx + 0.5 - t.x0) * Math.min(1, t.t / 0.7), t.y0 + (t.cy + 0.5 - t.y0) * Math.min(1, t.t / 0.7), LUMIERE.torche, LUMIERE.feuCol, 0.9);
  for (const b of S.braises || []) add(b.x + 0.5, b.y + 0.5, LUMIERE.braise * Math.min(1, b.t / 1.2 + 0.3), LUMIERE.feuCol, 0.9);
  // Réactions en chaîne (1.7.0) : les lueurs du clerc, puis ce que fx.js allume (explosions, ondes, traits).
  for (const l of S.lueurs || []) add(l.x, l.y, LUMIERE.lueurChaine, LUMIERE.lueurChaineCol, 0.9);
  if (extra) for (const l of extra) add(l.x, l.y, l.r, l.col, l.a);
  for (const s of S.shots) add(s.x, s.y, LUMIERE.tirs, LUMIERE.tirCol, 0.7);
  for (const g of S.gems) add(g.x, g.y, LUMIERE.gemme, LUMIERE.gemmeCol, 0.8);
  return L;
}
