// Le couloir du donjon dans le style PEINT des gardiens (demande de Julie, 2026-12-15) :
// pierres taillées une à une en perspective, joints sombres, arêtes éclairées, mousse et
// fissures, dalles au sol, porte en arc de voussoirs, deux torches qui éclairent les murs,
// grain de peinture (feTurbulence) et vignette. Généré en SVG puis CUIT en image (aucun filtre
// ne tourne pendant le jeu). Hasard à graine : même image à chaque fois.
// couloirPeint(porte) : 'fermee' | 'ouverte' | 'grille' | 'aucune', même cadre que D.couloir
// (viewBox 360 × 168).

/** Hasard à graine (mulberry32). @param {number} a */
function alea(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ENCRE = '#120c08';
const CX = 180, CY = 86, DEMI_L = 180, DEMI_H = 86, FOND = 0.4;
/** Échelle d'une profondeur z (1 = devant, 1/FOND = le mur du fond). @param {number} z */
const ech = (z) => 1 / z;
const ZF = 1 / FOND;
/** Points d'un mur latéral : côté -1 (gauche) ou 1, profondeur z, hauteur h (0 haut, 1 bas). */
const mur = (/** @type {number} */ cote, /** @type {number} */ z, /** @type {number} */ h) => [CX + cote * DEMI_L * ech(z), CY + (h * 2 - 1) * DEMI_H * ech(z)];
/** Sol (cote 1) ou plafond (-1) : profondeur z, travers w (-1 gauche, 1 droite). */
const plan = (/** @type {number} */ cote, /** @type {number} */ z, /** @type {number} */ w) => [CX + w * DEMI_L * ech(z), CY + cote * DEMI_H * ech(z)];
const pt = (/** @type {number[]} */ p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const poly = (/** @type {number[][]} */ ps) => `M${ps.map(pt).join(' L')} Z`;

/** Couleur pierre teintée par la lumière l (0 noir, 1 plein) et la couleur de l'ambiance. */
let TEINTE = [1, 1, 1];
const teinte = (/** @type {number[]} */ c, /** @type {number} */ l) => `rgb(${c.map((v, i) => Math.max(0, Math.min(255, Math.round(v * l * TEINTE[i])))).join(',')})`;

/** Lumière des torches en un point de l'écran. @param {number[]} p @param {{x:number,y:number,f:number}[]} sources */
let lumiereAmbiante = 0.2;
function lumiere(p, sources, ambiante = lumiereAmbiante) {
  let l = ambiante;
  for (const s of sources) { const d = Math.hypot(p[0] - s.x, (p[1] - s.y) * 1.2); l += s.f * Math.exp(-(d * d) / (2 * 70 * 70)); }
  return Math.min(1.35, l);
}

/**
 * Les pierres d'une surface découpée en quadrillage (u en profondeur, v en travers), rangs
 * décalés. Chaque pierre : joint d'encre, face teintée, arête claire, parfois fissure ou mousse.
 * @param {(u: number, v: number) => number[]} f  u, v dans [0, 1] -> point écran
 * @param {number[]} us  coupures en profondeur  @param {number} nv  nombre de rangs
 * @param {() => number} r  @param {{x:number,y:number,f:number}[]} sources
 * @param {{base: number[][], mousse?: number, decale?: boolean, joint?: number}} o
 */
function pierres(f, us, nv, r, sources, o) {
  let s = '';
  for (let j = 0; j < nv; j++) {
    const v0 = j / nv, v1 = (j + 1) / nv;
    const dec = o.decale !== false && j % 2 ? 0.5 : 0;
    const cut = us.map((_, i) => i);
    for (let i = -1; i < us.length - 1; i++) {
      const a = i + dec, b = i + 1 + dec;
      const ua = a < 0 ? 0 : a >= us.length - 1 ? 1 : us[Math.floor(a)] + (us[Math.ceil(a)] - us[Math.floor(a)]) * (a % 1);
      const ub = b >= us.length - 1 ? 1 : us[Math.floor(b)] + (us[Math.min(us.length - 1, Math.ceil(b))] - us[Math.floor(b)]) * (b % 1);
      if (ub - ua < 0.004) continue;
      const g = 0.012 + (o.joint || 0);
      const q = [f(ua + g * 0.4, v0 + g), f(ub - g * 0.4, v0 + g), f(ub - g * 0.4, v1 - g), f(ua + g * 0.4, v1 - g)];
      const m = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
      const l = lumiere(m, sources) * (0.78 + r() * 0.34);
      const c = o.base[Math.floor(r() * o.base.length)];
      // coins arrondis : un léger biseau sur chaque coin
      s += `<path d="${poly(q)}" fill="${teinte(c, l)}" stroke="${ENCRE}" stroke-width="1.2" stroke-linejoin="round"/>`;
      s += `<path d="M${pt(q[3])} L${pt(q[0])} L${pt(q[1])}" fill="none" stroke="${teinte([255, 230, 190], l * 0.55)}" stroke-width="0.9" opacity=".55"/>`;
      s += `<path d="M${pt(q[1])} L${pt(q[2])} L${pt(q[3])}" fill="none" stroke="#000" stroke-width="1.1" opacity=".35"/>`;
      if (r() < 0.16) {
        const t = r(), p0 = [q[0][0] + (q[1][0] - q[0][0]) * t, q[0][1] + (q[1][1] - q[0][1]) * t];
        const p1 = [m[0] + (r() - 0.5) * 6, m[1] + (r() - 0.5) * 4];
        s += `<path d="M${pt(p0)} L${pt(p1)} l${(r() * 4 - 2).toFixed(1)} ${(r() * 4).toFixed(1)}" fill="none" stroke="${ENCRE}" stroke-width=".9" opacity=".7"/>`;
      }
      if (o.mousse && r() < o.mousse * (0.4 + v1)) {
        const w = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]);
        s += `<ellipse cx="${q[3][0] + (q[2][0] - q[3][0]) * (0.3 + r() * 0.4)}" cy="${(q[3][1] + q[2][1]) / 2 - 1}" rx="${(w * (0.2 + r() * 0.25)).toFixed(1)}" ry="${(1.2 + r() * 1.6).toFixed(1)}" fill="${teinte([90, 120, 50], l)}" opacity=".8"/>`;
      }
    }
    void cut;
  }
  return s;
}

/** Une torche murale (applique de fer, manche, flamme en trois couches). @param {number} x @param {number} y @param {number} k échelle @param {string} id */
function torche(x, y, k, id) {
  return `<g transform="translate(${x} ${y}) scale(${k})">
<path d="M-6 6 L6 6 L4 10 L-4 10 Z M-1.6 10 H1.6 V22 H-1.6 Z" fill="#3a3632" stroke="${ENCRE}" stroke-width="1.4"/>
<path d="M-3.4 -4 L3.4 -4 L2.4 8 L-2.4 8 Z" fill="#6a4426" stroke="${ENCRE}" stroke-width="1.4"/>
<path d="M-3.6 -2 H3.6 M-3.2 2 H3.2" stroke="#2a1a0e" stroke-width="1"/>
<path class="flamme-couloir" d="M0 -26 C6 -18 8 -12 6 -7 C5 -4 2 -3 0 -3 C-2 -3 -5 -4 -6 -7 C-8 -12 -5 -16 -3 -19 C-2 -15 -1 -13 0 -12 C0 -16 -1 -21 0 -26 Z" fill="url(#${id}fl)" stroke="#a0400e" stroke-width=".8"/>
<path d="M0 -16 C3 -12 3 -8 0 -5 C-3 -8 -3 -12 0 -16 Z" fill="#fff6c8"/></g>`;
}

/**
 * Les AMBIANCES : chacune ses pierres, son sol, sa lumière et ses objets. Le reste (forme de la
 * porte, objets posés, taches) se tire à la graine : deux donjons d'une même ambiance diffèrent.
 * @typedef {{nom: string, pierre: number[][], dalle: number[][], teinte: number[], feu: string[],
 *   ambiante: number, murs: string[], sols: string[], fond: string, rangs: number}} Ambiance
 */
/** @type {Record<string, Ambiance>} */
export const AMBIANCES = {
  caves: { nom: 'Caves', pierre: [[138, 112, 84], [128, 104, 78], [146, 120, 90], [120, 98, 74], [134, 110, 86]], dalle: [[104, 84, 64], [112, 90, 68], [98, 80, 62]],
    teinte: [1.08, 0.98, 0.86], feu: ['#ff7a1a', '#ffb43a', '#ffe680'], ambiante: 0.22, murs: ['tonneaux', 'etagere', 'chaines', 'banniere'], sols: ['paille', 'tonneau', 'os'], fond: 'banniere', rangs: 6 },
  crypte: { nom: 'Crypte', pierre: [[118, 112, 104], [110, 106, 100], [126, 120, 112], [104, 100, 96], [116, 112, 108]], dalle: [[92, 88, 84], [100, 96, 90], [86, 82, 78]],
    teinte: [1.02, 0.98, 0.94], feu: ['#ff7a1a', '#ffb43a', '#ffe680'], ambiante: 0.2, murs: ['niche', 'banniere', 'chaines', 'bougies', 'blason'], sols: ['os', 'flaque', 'grille'], fond: 'blason', rangs: 7 },
  catacombes: { nom: 'Catacombes', pierre: [[150, 138, 112], [140, 128, 104], [158, 146, 120], [132, 122, 100], [146, 136, 112]], dalle: [[96, 90, 74], [104, 96, 80], [90, 84, 70]],
    teinte: [0.9, 0.98, 0.86], feu: ['#3aa86a', '#8ee07a', '#e8ffc0'], ambiante: 0.15, murs: ['niche', 'niche', 'bougies', 'racines'], sols: ['os', 'crane', 'racines'], fond: 'niche', rangs: 7 },
  abime: { nom: 'Abîme', pierre: [[78, 66, 64], [70, 60, 60], [86, 72, 68], [64, 56, 56], [80, 68, 66]], dalle: [[60, 50, 48], [66, 54, 50], [56, 46, 44]],
    teinte: [1.25, 0.86, 0.7], feu: ['#e0300e', '#ff7a1a', '#ffd060'], ambiante: 0.16, murs: ['chaines', 'grille', 'banniere', 'niche'], sols: ['lave', 'os', 'chaines'], fond: 'grille', rangs: 6 },
};

/** Pose un dessin fait dans une boîte 100 × 100 sur un mur latéral (approximation affine). */
function surMur(/** @type {number} */ cote, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ h0, /** @type {number} */ h1, /** @type {string} */ dessin) {
  const a = mur(cote, z0, h0), b = mur(cote, z1, h0), c = mur(cote, z0, h1);
  const m = [(b[0] - a[0]) / 100, (b[1] - a[1]) / 100, (c[0] - a[0]) / 100, (c[1] - a[1]) / 100, a[0], a[1]];
  return `<g transform="matrix(${m.map((v) => v.toFixed(3)).join(' ')})">${dessin}</g>`;
}

/** Objets de mur, dessinés dans une boîte 100 × 100 (x vers le fond, y vers le bas). @param {string} type @param {() => number} r @param {Ambiance} A */
function objetMur(type, r, A) {
  const coul = [['#7a1c1c', '#c8a040'], ['#1c3a6a', '#d0c080'], ['#2a5a2a', '#e0c060'], ['#4a1a5a', '#d8b050']][Math.floor(r() * 4)];
  switch (type) {
    case 'banniere': return `<path d="M14 14 H86" stroke="${ENCRE}" stroke-width="5" stroke-linecap="round"/><path d="M14 14 H86" stroke="#8a6a3a" stroke-width="2.4" stroke-linecap="round"/>
<path d="M22 16 H78 V78 L50 94 L22 78 Z" fill="${coul[0]}" stroke="${ENCRE}" stroke-width="3"/><path d="M28 16 V76 M72 16 V76" stroke="#000" stroke-width="2" opacity=".25"/>
<path d="M22 22 H78" stroke="${coul[1]}" stroke-width="3"/><path d="M50 36 L60 50 L50 64 L40 50 Z" fill="${coul[1]}" stroke="${ENCRE}" stroke-width="2"/>`;
    case 'blason': return `<path d="M24 20 H76 V52 C76 72 62 84 50 90 C38 84 24 72 24 52 Z" fill="${coul[0]}" stroke="${ENCRE}" stroke-width="4"/><path d="M50 22 V86 M26 46 H74" stroke="${coul[1]}" stroke-width="5"/><path d="M30 26 L46 26" stroke="#fff" stroke-width="2" opacity=".3"/>`;
    case 'niche': return `<path d="M16 90 V40 C16 18 84 18 84 40 V90 Z" fill="#080604" stroke="${ENCRE}" stroke-width="4"/><path d="M16 90 V40 C16 18 84 18 84 40" fill="none" stroke="${teinte(A.pierre[0], 0.9)}" stroke-width="3" opacity=".6"/>
${[[34, 70], [62, 72], [48, 50]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M-11 0 C-11 -14 11 -14 11 0 C11 6 7 8 6 12 H-6 C-7 8 -11 6 -11 0 Z" fill="#d8ccb0" stroke="${ENCRE}" stroke-width="2"/><ellipse cx="-4.5" cy="0" rx="3.2" ry="3.8" fill="${ENCRE}"/><ellipse cx="4.5" cy="0" rx="3.2" ry="3.8" fill="${ENCRE}"/><path d="M-1 5 L0 7 L1 5" stroke="${ENCRE}" stroke-width="1.5" fill="none"/></g>`).join('')}`;
    case 'chaines': return [30, 66].map((x) => `<path d="M${x} 8 V62" stroke="${ENCRE}" stroke-width="7" stroke-dasharray="7 2"/><path d="M${x} 8 V62" stroke="#7a726a" stroke-width="3.5" stroke-dasharray="7 2"/><path d="M${x - 9} 62 C${x - 9} 80 ${x + 9} 80 ${x + 9} 62" fill="none" stroke="${ENCRE}" stroke-width="6"/><path d="M${x - 9} 62 C${x - 9} 80 ${x + 9} 80 ${x + 9} 62" fill="none" stroke="#8a827a" stroke-width="3"/>`).join('') + `<circle cx="30" cy="8" r="4" fill="#3a3632" stroke="${ENCRE}" stroke-width="2"/><circle cx="66" cy="8" r="4" fill="#3a3632" stroke="${ENCRE}" stroke-width="2"/>`;
    case 'bougies': return `<path d="M8 74 H92 V82 H8 Z" fill="${teinte(A.pierre[2], 0.8)}" stroke="${ENCRE}" stroke-width="3"/><path d="M14 82 L22 96 M86 82 L78 96" stroke="${ENCRE}" stroke-width="4"/>
${[[22, 26], [38, 16], [56, 30], [74, 20]].map(([x, h]) => `<path d="M${x - 5} 74 V${74 - h} H${x + 5} V74 Z" fill="#f0e6c8" stroke="${ENCRE}" stroke-width="2"/><path d="M${x + 5} ${74 - h + 4} c2 4 -1 6 0 10" stroke="#f0e6c8" stroke-width="2" fill="none"/><path d="M${x} ${74 - h - 12} C${x + 5} ${74 - h - 6} ${x + 4} ${74 - h - 1} ${x} ${74 - h - 1} C${x - 4} ${74 - h - 1} ${x - 5} ${74 - h - 6} ${x} ${74 - h - 12} Z" fill="${A.feu[1]}"/><circle cx="${x}" cy="${74 - h - 10}" r="14" fill="${A.feu[1]}" opacity=".12"/>`).join('')}`;
    case 'grille': return `<path d="M20 20 H80 V70 H20 Z" fill="#050302" stroke="${ENCRE}" stroke-width="4"/><path d="M20 20 H80 V70 H20 Z" fill="${A.feu[0]}" opacity=".25"/>${[32, 44, 56, 68].map((x) => `<path d="M${x} 20 V70" stroke="${ENCRE}" stroke-width="5"/><path d="M${x} 20 V70" stroke="#6a6058" stroke-width="2"/>`).join('')}<path d="M20 45 H80" stroke="${ENCRE}" stroke-width="5"/><path d="M20 45 H80" stroke="#6a6058" stroke-width="2"/>`;
    case 'etagere': return `${[40, 76].map((y) => `<path d="M6 ${y} H94 V${y + 6} H6 Z" fill="#6a4426" stroke="${ENCRE}" stroke-width="3"/>`).join('')}
<path d="M14 40 V20 H28 V40 Z M34 40 V28 H44 V40 Z" fill="#3a5a3a" stroke="${ENCRE}" stroke-width="2.5"/><path d="M18 20 V14 H24 V20" fill="#3a5a3a" stroke="${ENCRE}" stroke-width="2"/><ellipse cx="66" cy="34" rx="12" ry="7" fill="#8a6a4a" stroke="${ENCRE}" stroke-width="2.5"/>
<path d="M20 76 C20 60 40 60 40 76 Z" fill="#a07040" stroke="${ENCRE}" stroke-width="2.5"/><path d="M56 76 V62 H86 V76 Z" fill="#7a5a3a" stroke="${ENCRE}" stroke-width="2.5"/><path d="M56 68 H86" stroke="${ENCRE}" stroke-width="1.5"/>`;
    case 'tonneaux': return [18, 58].map((x) => `<g transform="translate(${x} 52)"><path d="M2 0 C-2 16 -2 32 2 48 H32 C36 32 36 16 32 0 Z" fill="#7a4e28" stroke="${ENCRE}" stroke-width="3"/><path d="M0 10 H34 M0 38 H34" stroke="#3e3a36" stroke-width="4"/><path d="M10 2 C8 18 8 30 10 46 M24 2 C26 18 26 30 24 46" stroke="#4a2c16" stroke-width="1.5" fill="none"/><path d="M6 6 C5 18 5 30 6 42" stroke="#c08850" stroke-width="2" fill="none" opacity=".6"/></g>`).join('');
    case 'racines': return `<path d="M30 0 C26 20 40 34 30 56 C24 70 30 82 26 100 M30 0 C44 18 60 20 64 40 C68 60 80 64 78 88 M64 40 C56 52 52 62 54 76" fill="none" stroke="${ENCRE}" stroke-width="7" stroke-linecap="round"/><path d="M30 0 C26 20 40 34 30 56 C24 70 30 82 26 100 M30 0 C44 18 60 20 64 40 C68 60 80 64 78 88 M64 40 C56 52 52 62 54 76" fill="none" stroke="#5a4a32" stroke-width="3.5" stroke-linecap="round"/>`;
    default: return '';
  }
}

/** Objets au sol, en coordonnées d'écran (point p, échelle k). @param {string} type @param {number[]} p @param {number} k @param {Ambiance} A */
function objetSol(type, p, k, A) {
  const g = (/** @type {string} */ d) => `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${k.toFixed(2)})">${d}</g>`;
  switch (type) {
    case 'os': return g(`<path d="M-8 0 L8 -3" stroke="${ENCRE}" stroke-width="4" stroke-linecap="round"/><path d="M-8 0 L8 -3" stroke="#e0d4b8" stroke-width="2.2" stroke-linecap="round"/><circle cx="-9" cy="-1" r="2" fill="#e0d4b8" stroke="${ENCRE}"/><circle cx="-8.5" cy="1.5" r="2" fill="#e0d4b8" stroke="${ENCRE}"/><circle cx="9" cy="-4.5" r="2" fill="#e0d4b8" stroke="${ENCRE}"/><circle cx="9.5" cy="-1.8" r="2" fill="#e0d4b8" stroke="${ENCRE}"/>`);
    case 'crane': return g(`<ellipse cx="0" cy="2" rx="9" ry="2.5" fill="#000" opacity=".4"/><path d="M-6 0 C-7 -10 7 -10 6 0 C6 3 4 3 3 5 H-3 C-4 3 -6 3 -6 0 Z" fill="#d8ccb0" stroke="${ENCRE}" stroke-width="1.4"/><ellipse cx="-2.4" cy="-2" rx="1.8" ry="2" fill="${ENCRE}"/><ellipse cx="2.4" cy="-2" rx="1.8" ry="2" fill="${ENCRE}"/>`);
    case 'flaque': return g(`<ellipse cx="0" cy="0" rx="22" ry="4" fill="#101820" opacity=".75"/><ellipse cx="-4" cy="-1" rx="10" ry="1.2" fill="#9ab0c0" opacity=".35"/>`);
    case 'grille': return g(`<path d="M-16 -3 H16 L20 3 H-20 Z" fill="#050403" stroke="${ENCRE}" stroke-width="1.5"/>${[-12, -6, 0, 6, 12].map((x) => `<path d="M${x} -3 L${x * 1.25} 3" stroke="#6a6058" stroke-width="1.6"/>`).join('')}`);
    case 'paille': return g(`<ellipse cx="0" cy="0" rx="18" ry="4" fill="#a08040" opacity=".8"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${-14 + i * 3.5} ${(i % 3) - 1} l${6 - (i % 4) * 3} -2" stroke="#d8b860" stroke-width=".9"/>`).join('')}`);
    case 'tonneau': return g(`<ellipse cx="0" cy="1" rx="12" ry="3" fill="#000" opacity=".4"/><path d="M-9 0 C-11 -8 -11 -16 -9 -24 H9 C11 -16 11 -8 9 0 Z" fill="#7a4e28" stroke="${ENCRE}" stroke-width="1.5"/><path d="M-10 -5 H10 M-10 -19 H10" stroke="#3e3a36" stroke-width="2"/><ellipse cx="0" cy="-24" rx="9" ry="2.5" fill="#5a3a1e" stroke="${ENCRE}" stroke-width="1.2"/>`);
    case 'racines': return g(`<path d="M-20 0 C-10 -4 -4 2 6 -2 C12 -4 16 0 22 -1 M-6 -1 C-8 2 -12 3 -16 4" fill="none" stroke="${ENCRE}" stroke-width="3.4" stroke-linecap="round"/><path d="M-20 0 C-10 -4 -4 2 6 -2 C12 -4 16 0 22 -1 M-6 -1 C-8 2 -12 3 -16 4" fill="none" stroke="#5a4a32" stroke-width="1.6" stroke-linecap="round"/>`);
    case 'lave': return g(`<path d="M-26 0 L-14 -2 L-8 1 L2 -1 L10 2 L22 -1" fill="none" stroke="${A.feu[0]}" stroke-width="5" opacity=".35"/><path d="M-26 0 L-14 -2 L-8 1 L2 -1 L10 2 L22 -1" fill="none" stroke="${A.feu[2]}" stroke-width="1.4"/><path d="M-8 1 L-6 5 M10 2 L13 -3" stroke="${A.feu[1]}" stroke-width="1"/>`);
    case 'chaines': return g(`<path d="M-16 0 C-8 -3 0 3 8 -1 S18 1 20 -1" fill="none" stroke="${ENCRE}" stroke-width="3.6" stroke-dasharray="3 1"/><path d="M-16 0 C-8 -3 0 3 8 -1 S18 1 20 -1" fill="none" stroke="#7a726a" stroke-width="1.8" stroke-dasharray="3 1"/>`);
    default: return '';
  }
}

/**
 * @param {'fermee'|'ouverte'|'grille'|'aucune'} [porte]
 * @param {{ambiance?: string, graine?: number, id?: string, nu?: boolean, forme?: string}} [o]  nu : la salle vide (ni objet, ni torche), à repeindre
 */
export function couloirPeint(porte = 'fermee', o = {}) {
  const A = AMBIANCES[o.ambiance || 'crypte'], id = o.id || 'cp';
  const r = alea(o.graine ?? 7);
  TEINTE = A.teinte;
  const zT = 2.12 + r() * 0.22;
  const fT = o.nu ? 0.3 : 1.05;
  const sources = [{ x: CX - DEMI_L * ech(zT), y: CY - 16, f: fT }, { x: CX + DEMI_L * ech(zT), y: CY - 16, f: fT },
    ...(porte === 'ouverte' ? [{ x: CX, y: CY + 24, f: 0.7 }] : [])];
  const lum = (/** @type {number[]} */ p) => lumiere(p, sources, A.ambiante);
  const zs = [1, 1.18, 1.38, 1.62, 1.9, 2.2, ZF];
  const us = zs.map((z) => (z - 1) / (ZF - 1));
  const zDe = (/** @type {number} */ u) => 1 + u * (ZF - 1);
  const srcL = sources.map((s) => ({ ...s }));
  void lum;
  const fx0 = CX - DEMI_L * FOND, fx1 = CX + DEMI_L * FOND, fy0 = CY - DEMI_H * FOND, fy1 = CY + DEMI_H * FOND;
  const amb = (/** @type {string} */ x) => x;
  const P = (/** @type {any} */ f, /** @type {number[]} */ u, /** @type {number} */ n, /** @type {any} */ opt) => {
    // pierres() lit l'ambiance par défaut : on la passe par les sources (même lumière partout)
    const garde = lumiereAmbiante; lumiereAmbiante = o.nu ? 0.55 : A.ambiante;
    const s = pierres(f, u, n, r, srcL, opt); lumiereAmbiante = garde; return s;
  };
  const fond = P((/** @type {number} */ u, /** @type {number} */ v) => [fx0 + u * (fx1 - fx0), fy0 + v * (fy1 - fy0)], [0, 0.17, 0.34, 0.5, 0.66, 0.83, 1], A.rangs - 1, { base: A.pierre });
  const gauche = P((/** @type {number} */ u, /** @type {number} */ v) => mur(-1, zDe(u), v), us, A.rangs, { base: A.pierre });
  const droite = P((/** @type {number} */ u, /** @type {number} */ v) => mur(1, zDe(u), v), us, A.rangs, { base: A.pierre });
  const plafond = P((/** @type {number} */ u, /** @type {number} */ v) => plan(-1, zDe(u), v * 2 - 1), us, 6, { base: A.pierre.map((c) => c.map((x) => x * 0.8)) });
  const sol = P((/** @type {number} */ u, /** @type {number} */ v) => plan(1, zDe(u), v * 2 - 1), [0, 0.22, 0.45, 0.66, 0.84, 1], 5, { base: A.dalle, joint: 0.004 });
  // La porte : ronde, haute (arc brisé adouci) ou à linteau, tirée à la graine.
  const tirage = ['ronde', 'haute', 'linteau'][Math.floor(r() * 3)], forme = o.forme || tirage;
  const pL = CX - 30, pR = CX + 30, pB = fy1;
  const ry = forme === 'haute' ? 40 : 30, pT = forme === 'haute' ? fy0 + 10 : fy0 + 20, base = pT + ry;
  const arc = forme === 'linteau' ? `M${pL} ${pB} V${fy0 + 30} H${pR} V${pB} Z` : `M${pL} ${pB} V${base} A30 ${ry} 0 0 1 ${pR} ${base} V${pB} Z`;
  const haut = forme === 'linteau' ? fy0 + 30 : pT;
  const pierreP = (/** @type {number[][]} */ q, /** @type {number} */ i) => `<path d="${poly(q)}" fill="${teinte(A.pierre[i % A.pierre.length], 0.82)}" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>`;
  // montants : de la naissance de l'arc jusqu'au sol du mur du fond, en blocs égaux (jamais plus bas)
  const yMont = forme === 'linteau' ? fy0 + 30 : base, nb = Math.max(1, Math.round((pB - yMont) / 12)), hb = (pB - yMont) / nb;
  let cadre = '';
  for (let k = 0; k < nb; k++) {
    const y0 = yMont + k * hb + 0.6, y1 = yMont + (k + 1) * hb - 0.6;
    cadre += pierreP([[pL - 9, y0], [pL, y0], [pL, y1], [pL - 9, y1]], k) + pierreP([[pR, y0], [pR + 9, y0], [pR + 9, y1], [pR, y1]], k + 1);
  }
  if (forme === 'linteau') cadre += pierreP([[pL - 12, fy0 + 20], [pR + 12, fy0 + 20], [pR + 12, fy0 + 30], [pL - 12, fy0 + 30]], 2) + `<path d="M${CX - 5} ${fy0 + 20} L${CX - 3} ${fy0 + 30} M${CX + 5} ${fy0 + 20} L${CX + 3} ${fy0 + 30}" stroke="${ENCRE}" stroke-width="1.4"/>`;
  else cadre += Array.from({ length: 9 }, (_, i) => {
    const a0 = Math.PI + (i / 9) * Math.PI, a1 = Math.PI + ((i + 1) / 9) * Math.PI;
    const Q = (/** @type {number} */ a, /** @type {number} */ d) => [CX + Math.cos(a) * (30 + d), base + Math.sin(a) * (ry + d)];
    return pierreP([Q(a0 + 0.02, 0), Q(a1 - 0.02, 0), Q(a1 - 0.02, 9), Q(a0 + 0.02, 9)], i);
  }).join('');
  const bois = [[[92, 56, 30], [100, 62, 34], [86, 52, 28]], [[70, 44, 26], [78, 50, 30], [64, 40, 24]], [[104, 70, 40], [112, 78, 44], [96, 64, 36]]][Math.floor(r() * 3)];
  const planches = [0, 1, 2, 3, 4].map((k) => {
    const x0 = pL + k * 12, c = bois[k % 3];
    return `<path d="M${x0} ${pB} V${haut - 10} H${x0 + 12} V${pB} Z" fill="${teinte(c, 0.95)}" clip-path="url(#${id}arc)"/>`
      + `<path d="M${x0 + 3} ${haut + 6} C${x0 + 5} ${haut + 30} ${x0 + 2} ${haut + 40} ${x0 + 4} ${pB - 4} M${x0 + 8} ${haut + 14} C${x0 + 9} ${haut + 30} ${x0 + 7} ${haut + 40} ${x0 + 9} ${pB - 6}" fill="none" stroke="#3a2210" stroke-width=".7" opacity=".7" clip-path="url(#${id}arc)"/>`
      + `<path d="M${x0 + 12} ${haut - 10} V${pB}" stroke="${ENCRE}" stroke-width="1.3" clip-path="url(#${id}arc)"/>`;
  }).join('');
  const fers = [haut + 18, pB - 12].map((y) => `<rect x="${pL}" y="${y}" width="60" height="5" fill="#3e3a36" stroke="${ENCRE}" stroke-width="1.2" clip-path="url(#${id}arc)"/>${[6, 18, 30, 42, 54].map((dx) => `<circle cx="${pL + dx}" cy="${y + 2.5}" r="1.1" fill="#a8a29a"/>`).join('')}`).join('');
  const milieu = (haut + pB) / 2;
  const portes = {
    fermee: `${planches}${fers}<circle cx="${pR - 10}" cy="${milieu + 8}" r="4" fill="none" stroke="${ENCRE}" stroke-width="2.6"/><circle cx="${pR - 10}" cy="${milieu + 8}" r="4" fill="none" stroke="#c8a050" stroke-width="1.3"/>`,
    ouverte: `<path d="${arc}" fill="url(#${id}jour)"/><path d="M${pL} ${pB} V${haut + 6} L${pL + 12} ${haut + 2} L${pL + 6} ${pB + 4} Z" fill="#4a2c16" stroke="${ENCRE}" stroke-width="1.4" clip-path="url(#${id}arc)"/><path d="M${CX} ${pB} L${CX - 70} 168 H${CX + 70} Z" fill="${A.feu[2]}" opacity=".12"/>`,
    grille: `<path d="${arc}" fill="#050403"/><g stroke="${ENCRE}" stroke-width="4" clip-path="url(#${id}arc)">${[-22, -11, 0, 11, 22].map((dx) => `<path d="M${CX + dx} ${haut - 4} V${pB}"/>`).join('')}<path d="M${pL} ${haut + 20} H${pR} M${pL} ${haut + 40} H${pR}"/></g><g stroke="#6a6058" stroke-width="2" clip-path="url(#${id}arc)">${[-22, -11, 0, 11, 22].map((dx) => `<path d="M${CX + dx} ${haut - 4} V${pB}"/>`).join('')}<path d="M${pL} ${haut + 20} H${pR} M${pL} ${haut + 40} H${pR}"/></g>`,
    aucune: `<path d="${arc}" fill="#050403"/>`,
  };
  // Objets : un de chaque côté entre les torches et nous, un au fond, deux au sol.
  const tire = (/** @type {string[]} */ t) => t[Math.floor(r() * t.length)];
  const mg = tire(A.murs), md = tire(A.murs.filter((x) => x !== mg));
  const place = (/** @type {string} */ t) => t === 'tonneaux' ? [0.5, 1] : t === 'bougies' ? [0.38, 0.72] : t === 'niche' ? [0.3, 0.72] : t === 'racines' ? [0, 0.8] : [0.12, 0.62];
  const objMur = (/** @type {number} */ cote, /** @type {string} */ t) => { const [h0, h1] = place(t); const zA = 1.6 + r() * 0.06; return surMur(cote, zA, zA + 0.36, h0, h1, objetMur(t, r, A)); };
  const fondObj = forme === 'linteau' || A.fond === 'niche' ? '' : A.fond === 'grille' ? '' : `<g transform="translate(${CX - 9} ${fy0 + 2}) scale(.18)">${objetMur(A.fond, r, A)}</g>`;
  const s1 = tire(A.sols), s2 = tire(A.sols);
  const sols = objetSol(s1, plan(1, 1.7 + r() * 0.2, -0.5 - r() * 0.12), 0.9, A) + objetSol(s2, plan(1, 1.65 + r() * 0.2, 0.45 + r() * 0.12), 0.9, A);
  // Fissures au plafond, toile d'araignée dans un coin tiré au sort.
  const coin = r() < 0.5 ? -1 : 1;
  const toile = `<g fill="none" stroke="#d8d0c0" stroke-width=".55" opacity=".5"><path d="M${pt(plan(-1, 1, coin))} L${pt(plan(-1, 1.25, coin * 0.55))} M${pt(plan(-1, 1, coin))} L${pt(plan(-1, 1.1, coin * 0.4))} M${pt(plan(-1, 1, coin))} L${pt(mur(coin, 1.25, 0.25))}"/><path d="M${pt(plan(-1, 1.07, coin * 0.88))} Q${pt(plan(-1, 1.1, coin * 0.75))} ${pt(mur(coin, 1.08, 0.1))} M${pt(plan(-1, 1.14, coin * 0.78))} Q${pt(plan(-1, 1.2, coin * 0.6))} ${pt(mur(coin, 1.16, 0.18))}"/></g>`;
  const lueur = (/** @type {{x:number,y:number}} */ s) => `<circle cx="${s.x}" cy="${s.y - 8}" r="60" fill="url(#${id}t)"/>`;
  void amb;
  return `<svg class="decor" viewBox="0 0 360 168" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
 <radialGradient id="${id}t" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${A.feu[1]}" stop-opacity=".42"/><stop offset=".5" stop-color="${A.feu[0]}" stop-opacity=".12"/><stop offset="1" stop-color="${A.feu[0]}" stop-opacity="0"/></radialGradient>
 <radialGradient id="${id}v" cx=".5" cy=".55" r=".75"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></radialGradient>
 <radialGradient id="${id}jour" cx=".5" cy=".8" r=".8"><stop offset="0" stop-color="#fff2c4"/><stop offset=".6" stop-color="${A.feu[2]}"/><stop offset="1" stop-color="${A.feu[0]}"/></radialGradient>
 <linearGradient id="${id}fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${A.feu[0]}"/><stop offset=".5" stop-color="${A.feu[1]}"/><stop offset="1" stop-color="${A.feu[2]}"/></linearGradient>
 <linearGradient id="${id}brume" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#1a120c" stop-opacity="0"/><stop offset="1" stop-color="#1a120c" stop-opacity=".55"/></linearGradient>
 <clipPath id="${id}arc"><path d="${arc}"/></clipPath>
 <filter id="${id}grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .42  0 0 0 0 .34  0 0 0 .9 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
 <filter id="${id}taches" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${(o.graine ?? 7) % 97}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.4 -.55"/></filter>
</defs>
<rect width="360" height="168" fill="#0e0a07"/>
${plafond}${sol}${gauche}${droite}${fond}
<rect x="${fx0}" y="${fy0}" width="${fx1 - fx0}" height="${fy1 - fy0}" fill="#000" opacity=".45"/>
${o.nu ? '' : fondObj}${cadre}${portes[o.nu ? 'aucune' : porte]}
<path d="${poly([mur(-1, 1, 0), mur(-1, ZF, 0), mur(-1, ZF, 1), mur(-1, 1, 1)])}" fill="none" stroke="${ENCRE}" stroke-width="2.4"/>
<path d="${poly([mur(1, 1, 0), mur(1, ZF, 0), mur(1, ZF, 1), mur(1, 1, 1)])}" fill="none" stroke="${ENCRE}" stroke-width="2.4"/>
${o.nu ? '' : `${objMur(-1, mg)}${objMur(1, md)}
${toile}${sols}
<ellipse cx="170" cy="150" rx="62" ry="9" fill="#000" opacity=".5"/>
${sources.slice(0, 2).map(lueur).join('')}
${torche(sources[0].x, sources[0].y + 8, 0.85, id)}${torche(sources[1].x, sources[1].y + 8, 0.85, id)}`}
<rect width="360" height="168" filter="url(#${id}taches)" opacity=".35"/>
<rect width="360" height="168" fill="#fff" filter="url(#${id}grain)" opacity=".09" style="mix-blend-mode:overlay"/>
<rect width="360" height="168" fill="url(#${id}brume)"/>
${o.nu ? '' : `<rect width="360" height="168" fill="url(#${id}v)"/>`}
</svg>`;
}
