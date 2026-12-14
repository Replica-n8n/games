// Dessins originaux de Crypte des Mots, en SVG (chaînes). Aucun DOM : réutilisable partout.
// Règle de dessin : contour sombre d'un seul tenant (toutes les formes tracées en épais,
// puis remplies par-dessus), volumes en dégradés, reflets.

let n = 0;
/** Identifiants uniques : un dessin copié deux fois ne partage jamais ses dégradés. */
const uid = (/** @type {string} */ p) => `${p}${++n}`;

const ENCRE = '#1c1410';

/**
 * Silhouette : chaque forme est tracée en épais (contour), puis remplie par-dessus.
 * @param {{d: string, fill: string}[]} formes @param {number} [epaisseur]
 */
function silhouette(formes, epaisseur = 7) {
  const contour = formes
    .map((f) => `<path d="${f.d}" fill="${ENCRE}" stroke="${ENCRE}" stroke-width="${epaisseur}" stroke-linejoin="round"/>`)
    .join('');
  const remplis = formes.map((f) => `<path d="${f.d}" fill="${f.fill}"/>`).join('');
  return contour + remplis;
}

/** @param {number} cx @param {number} cy @param {number} rx @param {number} ry */
const ell = (cx, cy, rx, ry = rx) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;

/**
 * Un œil luisant : iris, pupille, reflet.
 * @param {number} x @param {number} y @param {number} r @param {string} iris @param {string} id
 */
function oeil(x, y, r, iris, id) {
  return `<circle cx="${x}" cy="${y}" r="${r + 1.6}" fill="${ENCRE}"/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>
  <ellipse cx="${x}" cy="${y + r * 0.05}" rx="${r * 0.22}" ry="${r * 0.75}" fill="#1a0d05"/>
  <circle cx="${x - r * 0.38}" cy="${y - r * 0.4}" r="${r * 0.3}" fill="#fff"/>
  <circle cx="${x + r * 0.35}" cy="${y + r * 0.35}" r="${r * 0.13}" fill="#fff" opacity=".8"/>`;
}

/**
 * Le Rat des ossuaires : assis, coiffé d'un crâne fendu, un fémur en guise de massue.
 * @param {{blesse?: boolean}} [o]  blessé : yeux plissés (le flash est fait par l'interface)
 */
export function ratDesOssuaires(o = {}) {
  const g = { poil: uid('poil'), tete: uid('tete'), ventre: uid('ventre'), crane: uid('crane'), os: uid('os'), iris: uid('iris'), nez: uid('nez'), oreille: uid('oreille') };
  const os = 'M52 168 L60 160 L138 118 L146 112';
  return `<svg viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rat des ossuaires">
<defs>
  <radialGradient id="${g.poil}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#9c9083"/><stop offset=".55" stop-color="#6d6259"/><stop offset="1" stop-color="#3b322c"/></radialGradient>
  <radialGradient id="${g.tete}" cx=".42" cy=".35" r=".75"><stop offset="0" stop-color="#a39686"/><stop offset=".6" stop-color="#75695e"/><stop offset="1" stop-color="#463c34"/></radialGradient>
  <linearGradient id="${g.ventre}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cbbca6"/><stop offset="1" stop-color="#9b8b77"/></linearGradient>
  <radialGradient id="${g.crane}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fbf3de"/><stop offset=".6" stop-color="#e0d0ad"/><stop offset="1" stop-color="#a8936c"/></radialGradient>
  <linearGradient id="${g.os}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6ecd2"/><stop offset="1" stop-color="#bba67e"/></linearGradient>
  <radialGradient id="${g.iris}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffd36b"/><stop offset=".55" stop-color="#f2662a"/><stop offset="1" stop-color="#8e1f0c"/></radialGradient>
  <radialGradient id="${g.nez}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffc2c2"/><stop offset="1" stop-color="#c25a63"/></radialGradient>
  <radialGradient id="${g.oreille}" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#e7a4a4"/><stop offset="1" stop-color="#a85d63"/></radialGradient>
</defs>
<ellipse cx="100" cy="200" rx="66" ry="8" fill="#000" opacity=".35"/>
${silhouette([
  { d: 'M146 176 C182 174 196 150 186 126 C182 116 172 114 169 121 C178 142 170 162 142 164 Z', fill: '#b98c86' },
  { d: 'M100 94 C152 94 160 152 152 180 C144 198 56 198 48 180 C40 152 48 94 100 94 Z', fill: `url(#${g.poil})` },
  { d: ell(74, 194, 17, 8), fill: '#c99c94' },
  { d: ell(126, 194, 17, 8), fill: '#c99c94' },
  { d: ell(60, 60, 23), fill: `url(#${g.poil})` },
  { d: ell(140, 60, 23), fill: `url(#${g.poil})` },
  { d: 'M100 46 C138 46 148 70 141 87 C134 104 112 114 100 121 C88 114 66 104 59 87 C52 70 62 46 100 46 Z', fill: `url(#${g.tete})` },
  { d: 'M70 118 C62 130 66 146 84 150 C92 148 94 140 88 134 C80 132 78 124 82 116 Z', fill: `url(#${g.poil})` },
  { d: 'M130 116 C140 124 140 138 124 142 C116 140 114 132 120 128 C126 126 124 120 120 114 Z', fill: `url(#${g.poil})` },
])}
<path d="M100 114 C126 114 133 150 127 176 C119 188 81 188 73 176 C67 150 74 114 100 114 Z" fill="url(#${g.ventre})"/>
<path d="M88 132 q12 6 24 0 M84 150 q16 7 32 0 M86 166 q14 6 28 0" fill="none" stroke="#8a7a66" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<circle cx="60" cy="60" r="13" fill="url(#${g.oreille})"/><circle cx="140" cy="60" r="13" fill="url(#${g.oreille})"/>
<path d="M147 128 C160 118 156 92 140 94" fill="none" stroke="#2b221d" stroke-width="3" opacity=".35"/>
<g>
  <path d="${os}" stroke="${ENCRE}" stroke-width="17" stroke-linecap="round" fill="none"/>
  <circle cx="50" cy="164" r="10" fill="${ENCRE}"/><circle cx="58" cy="174" r="10" fill="${ENCRE}"/>
  <circle cx="142" cy="106" r="10" fill="${ENCRE}"/><circle cx="152" cy="116" r="10" fill="${ENCRE}"/>
  <path d="${os}" stroke="url(#${g.os})" stroke-width="11" stroke-linecap="round" fill="none"/>
  <circle cx="50" cy="164" r="7" fill="url(#${g.os})"/><circle cx="58" cy="174" r="7" fill="url(#${g.os})"/>
  <circle cx="142" cy="106" r="7" fill="url(#${g.os})"/><circle cx="152" cy="116" r="7" fill="url(#${g.os})"/>
  <path d="M70 152 L130 120" stroke="#fffaf0" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
</g>
${silhouette([
  { d: ell(86, 146, 9, 7.5), fill: `url(#${g.poil})` },
  { d: ell(118, 128, 9, 7.5), fill: `url(#${g.poil})` },
], 5)}
<g fill="#d79a96" stroke="${ENCRE}" stroke-width="1.4"><circle cx="80" cy="151" r="2.6"/><circle cx="86" cy="153" r="2.6"/><circle cx="92" cy="151" r="2.6"/><circle cx="112" cy="133" r="2.6"/><circle cx="118" cy="135" r="2.6"/><circle cx="124" cy="133" r="2.6"/></g>
<ellipse cx="100" cy="101" rx="17" ry="14" fill="#b2a390"/>
${o.blesse
    ? `<path d="M78 80 l14 -3 M122 80 l-14 -3" stroke="${ENCRE}" stroke-width="4" stroke-linecap="round"/>`
    : oeil(86, 81, 7, '', g.iris) + oeil(114, 81, 7, '', g.iris)}
<path d="M76 70 L93 77 M124 70 L107 77" stroke="${ENCRE}" stroke-width="4.5" stroke-linecap="round"/>
<path d="M88 116 Q100 130 112 116 Q100 121 88 116 Z" fill="#4a1414" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
<path d="M95 115 h4.6 v9 q-2.3 2.4 -4.6 0 Z M100.4 115 h4.6 v9 q-2.3 2.4 -4.6 0 Z" fill="#f2dd9c" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>
<circle cx="100" cy="109" r="6.5" fill="${ENCRE}"/><circle cx="100" cy="109" r="5" fill="url(#${g.nez})"/><circle cx="98.2" cy="107.3" r="1.6" fill="#fff"/>
<path d="M86 104 L52 96 M86 108 L50 110 M87 112 L56 122 M114 104 L148 96 M114 108 L150 110 M113 112 L144 122" stroke="#2a2018" stroke-width="1.4" stroke-linecap="round" opacity=".75"/>
${silhouette([
  { d: 'M64 68 C61 33 82 20 100 20 C118 20 139 33 136 68 C128 73 118 71 113 66 L107 73 L100 66 L93 73 L87 66 C82 71 72 73 64 68 Z', fill: `url(#${g.crane})` },
], 6)}
<ellipse cx="86" cy="45" rx="8.5" ry="9.5" fill="#2b2018"/><ellipse cx="114" cy="45" rx="8.5" ry="9.5" fill="#2b2018"/>
<ellipse cx="84" cy="42" rx="2.5" ry="3" fill="#f0a52b" opacity=".55"/><ellipse cx="112" cy="42" rx="2.5" ry="3" fill="#f0a52b" opacity=".55"/>
<path d="M100 52 l-4 8 h8 Z" fill="#2b2018"/>
<path d="M112 22 l-5 11 l6 6 l-4 9" fill="none" stroke="#5e4b33" stroke-width="1.8" stroke-linecap="round"/>
<path d="M76 30 C84 24 92 22 98 22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>
</svg>`;
}

// ---------- objets (carré de 48) ----------

/** @param {string} contenu @param {string} nom */
const icone = (contenu, nom) =>
  `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${nom}">${contenu}</svg>`;

export function lanterne() {
  const f = uid('flamme');
  const v = uid('verre');
  return icone(`<defs>
  <radialGradient id="${f}" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#fff6c4"/><stop offset=".45" stop-color="#ffc24a"/><stop offset="1" stop-color="#e0761a" stop-opacity="0"/></radialGradient>
  <linearGradient id="${v}" x1="0" x2="1"><stop offset="0" stop-color="#6b4a1e"/><stop offset=".5" stop-color="#3a2a14"/><stop offset="1" stop-color="#20160b"/></linearGradient></defs>
  <circle cx="24" cy="27" r="17" fill="url(#${f})" opacity=".55"/>
  <path d="M19 6 a5 5 0 0 1 10 0" fill="none" stroke="${ENCRE}" stroke-width="4"/>
  <path d="M19 6 a5 5 0 0 1 10 0" fill="none" stroke="#b08a4a" stroke-width="2"/>
  ${silhouette([
    { d: 'M15 13 L33 13 L36 18 L12 18 Z', fill: '#8a6a34' },
    { d: 'M14 18 H34 V37 H14 Z', fill: `url(#${v})` },
    { d: 'M11 37 H37 L35 42 H13 Z', fill: '#8a6a34' },
  ], 4)}
  <rect x="16.5" y="19.5" width="15" height="16" rx="2" fill="url(#${f})"/>
  <path d="M24 22 C27 26 27.5 29 24 33 C20.5 29 21 26 24 22 Z" fill="#fff4c2"/>
  <path d="M24 18 V37" stroke="#4a3618" stroke-width="1.6"/>
  <path d="M16 15 H24" stroke="#e8cf92" stroke-width="1.4" stroke-linecap="round"/>`, 'Lanterne');
}

export function parchemin() {
  const p = uid('papier');
  const c = uid('cire');
  return icone(`<defs>
  <linearGradient id="${p}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf1d6"/><stop offset="1" stop-color="#d6bd89"/></linearGradient>
  <radialGradient id="${c}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff7d6b"/><stop offset="1" stop-color="#8e1d17"/></radialGradient></defs>
  ${silhouette([
    { d: 'M10 14 H38 V34 H10 Z', fill: `url(#${p})` },
    { d: ell(10, 24, 5, 11), fill: '#e6d1a3' },
    { d: ell(38, 24, 5, 11), fill: '#e6d1a3' },
  ], 4)}
  <path d="M15 20 H33 M15 24 H31 M15 28 H27" stroke="#9b8053" stroke-width="1.6" stroke-linecap="round"/>
  <ellipse cx="38" cy="24" rx="2.4" ry="7" fill="#b89a63"/>
  <circle cx="30" cy="33" r="6.5" fill="${ENCRE}"/><circle cx="30" cy="33" r="5" fill="url(#${c})"/>
  <circle cx="28.4" cy="31.4" r="1.5" fill="#fff" opacity=".85"/>`, 'Parchemin');
}

export function potion() {
  const l = uid('liquide');
  return icone(`<defs>
  <radialGradient id="${l}" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#ff8a7a"/><stop offset=".55" stop-color="#d1323a"/><stop offset="1" stop-color="#6e0f1c"/></radialGradient></defs>
  ${silhouette([
    { d: 'M19 6 H29 V12 H19 Z', fill: '#a87a46' },
    { d: 'M20 12 H28 V18 C35 20 40 25 40 31 C40 39 33 44 24 44 C15 44 8 39 8 31 C8 25 13 20 20 18 Z', fill: '#cfe7f2' },
  ], 4)}
  <path d="M10 30 C14 28 20 32 24 30 C28 28 34 32 38 30 C38 38 32 42 24 42 C16 42 10 38 10 30 Z" fill="url(#${l})"/>
  <path d="M14 24 C16 21 19 20 21 20" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>
  <circle cx="30" cy="35" r="1.6" fill="#fff" opacity=".7"/><circle cx="20" cy="37" r="1" fill="#fff" opacity=".6"/>`, 'Potion');
}

export function cle() {
  return icone(`${silhouette([
    { d: ell(15, 18, 9), fill: '#e9b949' },
    { d: 'M21 22 L40 38 L36 42 L33 39 L30 42 L27 39 L18 28 Z', fill: '#e9b949' },
  ], 4)}<circle cx="15" cy="18" r="3.5" fill="${ENCRE}"/><path d="M10 14 a6 6 0 0 1 6 -3" stroke="#fff6c8" stroke-width="2" fill="none" stroke-linecap="round"/>`, 'Clé');
}

export function coffre() {
  return icone(`${silhouette([
    { d: 'M7 20 C7 10 41 10 41 20 Z', fill: '#9a5a2a' },
    { d: 'M7 20 H41 V40 H7 Z', fill: '#7d4520' },
  ], 4)}<path d="M7 20 H41" stroke="${ENCRE}" stroke-width="2.5"/><path d="M14 13 V40 M34 13 V40" stroke="#e0ac3c" stroke-width="3"/>
  <rect x="20" y="21" width="8" height="9" rx="1.5" fill="#f2c94c" stroke="${ENCRE}" stroke-width="2"/><path d="M11 16 C16 13 24 12 30 12.5" stroke="#d08a52" stroke-width="2" fill="none" stroke-linecap="round"/>`, 'Coffre');
}

export function gemme() {
  return icone(`${silhouette([{ d: 'M14 8 H34 L42 18 L24 42 L6 18 Z', fill: '#4aa3e0' }], 4)}
  <path d="M6 18 H42 M14 8 L19 18 L24 42 L29 18 L34 8 M19 18 L24 8 L29 18" stroke="#1d5c8f" stroke-width="1.4" fill="none"/>
  <path d="M14 8 L19 18 L6 18 Z" fill="#bfe6ff" opacity=".8"/><path d="M29 18 L24 42 L42 18 Z" fill="#1d5c8f" opacity=".45"/>`, 'Gemme');
}

/** @param {boolean} plein */
export function coeur(plein) {
  const c = uid('coeur');
  return icone(`<defs><radialGradient id="${c}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff8f8f"/><stop offset=".6" stop-color="#d8283a"/><stop offset="1" stop-color="#7a0d1c"/></radialGradient></defs>
  ${silhouette([{ d: 'M24 42 C10 32 4 24 4 16 C4 9 9 5 15 5 C19 5 22 7 24 11 C26 7 29 5 33 5 C39 5 44 9 44 16 C44 24 38 32 24 42 Z', fill: plein ? `url(#${c})` : '#4a3f3a' }], 4)}
  ${plein ? '<path d="M11 13 C12 10 14 9 16 9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".9"/>' : ''}`, plein ? 'Cœur' : 'Cœur perdu');
}
