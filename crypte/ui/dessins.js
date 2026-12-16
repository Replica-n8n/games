// Dessins originaux de Lettres & Dragons, en SVG (chaînes). Aucun DOM : réutilisable partout.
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
  return `<svg viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rat">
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
${o.blesse ? plisses(86, 114, 81) : oeil(86, 81, 7, '', g.iris) + oeil(114, 81, 7, '', g.iris)
  + `<path d="M76 70 L93 77 M124 70 L107 77" stroke="${ENCRE}" stroke-width="4.5" stroke-linecap="round"/>`}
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
  <path d="M18 14 C18 2 30 2 30 14" fill="none" stroke="${ENCRE}" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M18 14 C18 2 30 2 30 14" fill="none" stroke="#b08a4a" stroke-width="2" stroke-linecap="round"/>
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

/** Ombre au sol, commune aux monstres. */
const ombre = (rx = 66) => `<ellipse cx="100" cy="200" rx="${rx}" ry="8" fill="#000" opacity=".35"/>`;

/** Yeux en « > < » (battu, ou sonné) à la place de deux yeux. @param {number} x1 @param {number} x2 @param {number} y */
const plisses = (x1, x2, y) =>
  `<path d="M${x1 - 6} ${y - 6} L${x1 + 5} ${y} L${x1 - 6} ${y + 6} M${x2 + 6} ${y - 6} L${x2 - 5} ${y} L${x2 + 6} ${y + 6}" fill="none" stroke="${ENCRE}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`;

/**
 * Le Minotaure, gardien du dernier mot : tête de taureau (cornes sur les CÔTÉS, mufle court et large,
 * anneau), épaules massives, une hache à double tranchant.
 * @param {{blesse?: boolean}} [o]
 */
export function minotaure(o = {}) {
  const g = { poil: uid('poil'), tete: uid('tete'), mufle: uid('mufle'), corne: uid('corne'), iris: uid('iris'), fer: uid('fer'), or: uid('or') };
  return `<svg viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Minotaure">
<defs>
  <radialGradient id="${g.poil}" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="#9a5e36"/><stop offset=".6" stop-color="#6a3a1e"/><stop offset="1" stop-color="#341a0c"/></radialGradient>
  <radialGradient id="${g.tete}" cx=".45" cy=".3" r=".8"><stop offset="0" stop-color="#a86a3e"/><stop offset=".6" stop-color="#74401f"/><stop offset="1" stop-color="#3a1d0c"/></radialGradient>
  <radialGradient id="${g.mufle}" cx=".45" cy=".3" r=".8"><stop offset="0" stop-color="#d8a890"/><stop offset="1" stop-color="#8a5a48"/></radialGradient>
  <linearGradient id="${g.corne}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d8ccb0"/><stop offset=".7" stop-color="#f4ecd8"/><stop offset="1" stop-color="#4a3a2a"/></linearGradient>
  <radialGradient id="${g.iris}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffd0a0"/><stop offset=".5" stop-color="#ff3a20"/><stop offset="1" stop-color="#6a0808"/></radialGradient>
  <linearGradient id="${g.fer}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8eef4"/><stop offset=".5" stop-color="#9aa4b0"/><stop offset="1" stop-color="#4a525c"/></linearGradient>
  <linearGradient id="${g.or}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#b07a1a"/></linearGradient>
</defs>
${ombre(76)}
<path d="M172 40 V196" stroke="${ENCRE}" stroke-width="9" stroke-linecap="round"/><path d="M172 40 V196" stroke="#7a5030" stroke-width="5" stroke-linecap="round"/>
${silhouette([
  { d: 'M172 48 C150 40 142 60 146 78 C154 70 164 70 172 74 Z', fill: `url(#${g.fer})` },
  { d: 'M172 48 C194 40 200 60 196 78 C190 70 180 70 172 74 Z', fill: `url(#${g.fer})` },
], 5)}
${silhouette([
  { d: 'M100 92 C150 88 170 118 164 150 C160 178 136 194 100 194 C64 194 40 178 36 150 C30 118 50 88 100 92 Z', fill: `url(#${g.poil})` },
  { d: 'M44 116 C26 130 24 160 34 176 C42 182 52 176 50 168 C44 154 48 138 58 128 Z', fill: `url(#${g.poil})` },
  { d: 'M152 112 C164 104 170 96 170 86 L178 90 C178 108 170 124 158 132 Z', fill: `url(#${g.poil})` },
  { d: 'M64 60 C40 60 18 48 10 26 C26 38 44 40 62 40 Z', fill: `url(#${g.corne})` },
  { d: 'M136 60 C160 60 182 48 190 26 C174 38 156 40 138 40 Z', fill: `url(#${g.corne})` },
  { d: 'M58 56 L40 48 C40 62 48 70 62 70 Z', fill: `url(#${g.tete})` },
  { d: 'M142 56 L160 48 C160 62 152 70 138 70 Z', fill: `url(#${g.tete})` },
  { d: 'M100 30 C132 30 144 52 140 76 C138 88 134 96 130 102 C122 114 78 114 70 102 C66 96 62 88 60 76 C56 52 68 30 100 30 Z', fill: `url(#${g.tete})` },
  { d: 'M100 86 C122 86 130 96 128 108 C126 120 114 124 100 124 C86 124 74 120 72 108 C70 96 78 86 100 86 Z', fill: `url(#${g.mufle})` },
])}
<path d="M64 140 C80 128 120 128 136 140 M70 160 C86 152 114 152 130 160" fill="none" stroke="#2a1408" stroke-width="2.5" opacity=".45" stroke-linecap="round"/>
<path d="M80 34 C90 26 110 26 120 34 C112 30 106 40 100 34 C94 40 88 30 80 34 Z" fill="#3a1d0c" stroke="${ENCRE}" stroke-width="2"/>
${o.blesse ? '' : `<path d="M66 58 L92 66 M134 58 L108 66" stroke="${ENCRE}" stroke-width="5.5" stroke-linecap="round"/>`}
${o.blesse ? plisses(84, 116, 70) : oeil(84, 70, 7, '', g.iris) + oeil(116, 70, 7, '', g.iris)}
<ellipse cx="89" cy="104" rx="5" ry="6.5" fill="#2a120a"/><ellipse cx="111" cy="104" rx="5" ry="6.5" fill="#2a120a"/>
<path d="M86 116 Q100 122 114 116" fill="none" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round"/>
<circle cx="100" cy="114" r="9" fill="none" stroke="${ENCRE}" stroke-width="6"/>
<circle cx="100" cy="114" r="9" fill="none" stroke="url(#${g.or})" stroke-width="3.2"/>
${silhouette([{ d: ell(170, 92, 11, 10), fill: `url(#${g.poil})` }, { d: ell(40, 172, 11, 10), fill: `url(#${g.poil})` }], 5)}
<path d="M54 140 C60 150 64 168 62 180 M146 140 C140 150 136 168 138 180" stroke="${ENCRE}" stroke-width="4" fill="none" stroke-linecap="round"/>
<rect x="60" y="176" width="80" height="12" rx="3" fill="#5a3010" stroke="${ENCRE}" stroke-width="3"/>
<rect x="92" y="174" width="16" height="16" rx="2" fill="url(#${g.or})" stroke="${ENCRE}" stroke-width="2.5"/>
<path d="M150 56 C154 52 160 50 166 50" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>
<path d="M18 34 C26 42 38 46 50 46" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".6"/>
<path d="M80 42 C88 36 96 36 102 36" fill="none" stroke="#e8b080" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>
<path d="M84 92 C90 88 96 88 100 88" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
</svg>`;
}

/** Dégradé d'iris luisant. @param {string} id @param {string} a @param {string} b @param {string} c */
const iris = (id, a, b, c) => `<radialGradient id="${id}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
/** @param {string} id @param {string} a @param {string} b @param {string} c */
const rond = (id, a, b, c) => `<radialGradient id="${id}" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
/** @param {string} id @param {string} a @param {string} b */
const haut = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
/** @param {string} nom @param {string} defs @param {string} corps */
const gardien = (nom, defs, corps) => `<svg viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${nom}"><defs>${defs}</defs>${corps}</svg>`;

/**
 * Le Gobelin lampiste : maigre et voûté, capuchon rapiécé, oreilles immenses (une entaillée,
 * un anneau), long nez crochu, sourire de travers ; lanterne levée, dague dans l'autre main,
 * besace en bandoulière, pieds griffus.
 * @param {{blesse?: boolean}} [o]
 */
export function gobelinLampiste(o = {}) {
  const g = { peau: uid('peau'), tete: uid('tete'), tissu: uid('tissu'), cape: uid('cape'), iris: uid('iris'), feu: uid('feu'), lame: uid('lame'), cuir: uid('cuir'), dent: uid('dent') };
  return gardien('Gobelin', rond(g.peau, '#b0cc70', '#6e8f3a', '#34481a') + rond(g.tete, '#c0d880', '#7c9c44', '#3a521e')
    + haut(g.tissu, '#9a6a44', '#4a2c1a') + haut(g.cape, '#7a5a8a', '#3a2848') + iris(g.iris, '#fff6a0', '#f0c020', '#8a5a08')
    + `<radialGradient id="${g.feu}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffb040" stop-opacity=".4"/><stop offset="1" stop-color="#ff8a20" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="${g.lame}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4f8fc"/><stop offset="1" stop-color="#7a848e"/></linearGradient>`
    + haut(g.cuir, '#a87a48', '#5a3a1c') + haut(g.dent, '#fffbe0', '#d0bc88'), `
${ombre(60)}
<circle cx="160" cy="70" r="46" fill="url(#${g.feu})"/>
${silhouette([
  { d: 'M30 122 L14 90 L20 88 L36 118 Z', fill: `url(#${g.lame})` },
  { d: 'M32 116 L42 110 L44 114 L34 120 Z', fill: '#c8a040' },
], 4)}
<path d="M17 90 L32 118" stroke="#fff" stroke-width="1.2" opacity=".8"/>
${silhouette([
  { d: 'M74 184 L70 192 C58 192 54 198 56 199 H86 L88 184 Z', fill: `url(#${g.peau})` },
  { d: 'M126 184 L130 192 C142 192 146 198 144 199 H114 L112 184 Z', fill: `url(#${g.peau})` },
  { d: 'M78 160 L76 188 H88 L92 162 Z', fill: `url(#${g.peau})` },
  { d: 'M122 160 L124 188 H112 L108 162 Z', fill: `url(#${g.peau})` },
  { d: 'M100 96 C132 96 142 126 140 156 C140 166 136 172 130 176 L122 170 L116 178 L108 170 L100 178 L92 170 L84 178 L78 170 L70 176 C64 172 60 166 60 156 C58 126 68 96 100 96 Z', fill: `url(#${g.tissu})` },
  { d: 'M66 112 C50 118 40 118 36 116 C32 122 34 128 40 128 C50 128 60 126 70 124 Z', fill: `url(#${g.tissu})` },
  { d: 'M134 112 C148 104 154 92 156 80 C158 74 166 74 166 82 C166 100 154 118 140 128 Z', fill: `url(#${g.tissu})` },
])}
<path d="M58 196 l-4 3 M64 197 l-2 3 M142 196 l4 3 M136 197 l2 3" stroke="${ENCRE}" stroke-width="2.4" stroke-linecap="round"/>
<path d="M100 104 C124 104 130 130 130 156 C120 166 80 166 70 156 C70 130 76 104 100 104 Z" fill="#6a4128" opacity=".45"/>
<rect x="108" y="128" width="16" height="12" rx="1.5" fill="#7a6a40" stroke="${ENCRE}" stroke-width="2" transform="rotate(10 116 134)"/>
<path d="M110 130 l12 2 M109 136 l12 2 M114 128 l-1 12 M120 129 l-1 12" stroke="${ENCRE}" stroke-width="1" opacity=".55" transform="rotate(10 116 134)"/>
<path d="M132 106 L72 152" stroke="${ENCRE}" stroke-width="9" stroke-linecap="round"/><path d="M132 106 L72 152" stroke="url(#${g.cuir})" stroke-width="5" stroke-linecap="round"/>
${silhouette([{ d: 'M56 144 C56 136 80 136 82 144 L80 164 C74 168 62 168 58 164 Z', fill: `url(#${g.cuir})` }], 5)}
<path d="M56 146 C64 152 74 152 82 146" fill="none" stroke="${ENCRE}" stroke-width="2.4"/>
<circle cx="69" cy="151" r="2.6" fill="#d8b040" stroke="${ENCRE}" stroke-width="1.4"/>
<path d="M62 158 l14 0" stroke="#5a3a1c" stroke-width="1.4" stroke-dasharray="2 2"/>
<path d="M64 162 H136" stroke="#2a1a10" stroke-width="5" stroke-linecap="round"/>
<path d="M96 159 h9 v7 h-9 z" fill="#d8b040" stroke="${ENCRE}" stroke-width="1.8"/>
${silhouette([
  { d: 'M68 62 C38 46 18 48 4 36 C10 52 18 60 26 62 L20 66 C34 76 52 80 70 80 Z', fill: `url(#${g.tete})` },
  { d: 'M132 62 C162 46 182 48 196 36 C190 52 182 60 174 62 L180 66 C166 76 148 80 130 80 Z', fill: `url(#${g.tete})` },
  { d: 'M100 38 C130 38 140 60 138 82 C136 104 120 116 100 116 C80 116 64 104 62 82 C60 60 70 38 100 38 Z', fill: `url(#${g.tete})` },
])}
<path d="M66 64 C44 54 28 54 16 46 C26 60 44 70 66 72 Z M134 64 C156 54 172 54 184 46 C174 60 156 70 134 72 Z" fill="#d0907a" opacity=".55"/>
<circle cx="182" cy="66" r="4.5" fill="none" stroke="${ENCRE}" stroke-width="4"/><circle cx="182" cy="66" r="4.5" fill="none" stroke="#e0c050" stroke-width="2"/>
${silhouette([
  { d: 'M62 74 C56 34 80 12 104 12 C128 12 146 32 140 70 C132 56 120 48 100 48 C80 48 70 58 62 74 Z', fill: `url(#${g.cape})` },
  { d: 'M116 16 C132 2 152 2 160 14 C150 14 140 18 134 28 Z', fill: `url(#${g.cape})` },
], 6)}
<path d="M80 22 h14 v12 h-14 z" fill="#5a7a3a" stroke="${ENCRE}" stroke-width="1.8" transform="rotate(-14 87 28)"/>
<path d="M80 22 l3 3 M86 20 l2 3 M92 19 l1 3 M82 34 l2 -3 M88 33 l1 -3" stroke="#e8d8a0" stroke-width="1.2" transform="rotate(-14 87 28)"/>
<path d="M72 56 C84 46 114 44 132 54" fill="none" stroke="#a080b0" stroke-width="2.5" stroke-linecap="round"/>
<path d="M156 40 V64" stroke="${ENCRE}" stroke-width="5"/><path d="M156 40 V64" stroke="#8a6a34" stroke-width="2.5"/>
<g transform="translate(138 54) scale(.78)">
  ${silhouette([
    { d: 'M15 13 L33 13 L36 18 L12 18 Z', fill: '#8a6a34' },
    { d: 'M14 18 H34 V37 H14 Z', fill: '#3a2a14' },
    { d: 'M11 37 H37 L35 42 H13 Z', fill: '#8a6a34' },
  ], 4)}
  <rect x="16.5" y="19.5" width="15" height="16" rx="2" fill="#ffc24a"/>
  <path d="M24 22 C27 26 27.5 29 24 33 C20.5 29 21 26 24 22 Z" fill="#fff4c2"/>
</g>
${silhouette([{ d: ell(160, 84, 9, 8), fill: `url(#${g.peau})` }, { d: ell(36, 120, 8, 8), fill: `url(#${g.peau})` }], 5)}
${o.blesse ? plisses(84, 116, 74) : oeil(84, 74, 8, '', g.iris) + oeil(116, 72, 6.5, '', g.iris)}
${o.blesse ? '' : `<path d="M72 62 L94 70 M128 60 L108 66" stroke="${ENCRE}" stroke-width="4.5" stroke-linecap="round"/>`}
${silhouette([{ d: 'M98 76 C110 80 122 94 118 104 C116 110 108 108 104 102 C100 96 96 90 94 84 Z', fill: `url(#${g.tete})` }], 4)}
<circle cx="112" cy="96" r="1.8" fill="#4a6020"/><path d="M104 80 C108 84 112 88 114 92" fill="none" stroke="#e6f2b8" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
<path d="M76 98 C86 112 112 114 126 100 C112 104 90 104 76 98 Z" fill="#3a1010" stroke="${ENCRE}" stroke-width="2.6" stroke-linejoin="round"/>
${silhouette([
  { d: 'M82 100 l4 8 l3 -7 Z', fill: `url(#${g.dent})` },
  { d: 'M96 102 l2 6 l3 -6 Z', fill: `url(#${g.dent})` },
  { d: 'M114 103 l4 7 l2 -8 Z', fill: `url(#${g.dent})` },
], 2)}
<path d="M70 106 C72 110 74 112 78 112" fill="none" stroke="#4a6020" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
<path d="M78 44 C86 38 96 34 106 34" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".35"/>
<path d="M72 88 C74 82 78 80 82 80" fill="none" stroke="#e6f2b8" stroke-width="2" stroke-linecap="round" opacity=".6"/>`);
}

/**
 * La Gargouille muette : accroupie sur son socle de cathédrale, griffes sur le rebord, ailes
 * de pierre déployées, cornes de bélier (une ébréchée), queue qui pend, la gueule scellée par
 * une agrafe de fer ; lichen et fissures.
 * @param {{blesse?: boolean}} [o]
 */
export function gargouilleMuette(o = {}) {
  const g = { pierre: uid('pierre'), tete: uid('tete'), aile: uid('aile'), iris: uid('iris'), corne: uid('corne'), socle: uid('socle'), fer: uid('fer') };
  const aile = 'M76 96 C60 66 40 44 10 34 C14 46 14 54 8 62 C20 62 26 70 24 80 C34 76 42 82 40 92 C50 88 58 94 58 104 Z';
  return gardien('Gargouille', rond(g.pierre, '#b8bac0', '#7a7c84', '#3a3c42') + rond(g.tete, '#c8cad0', '#888a92', '#44464c')
    + haut(g.aile, '#7e8088', '#3a3c42') + iris(g.iris, '#d8fff4', '#4fd8c0', '#0e6a5e') + haut(g.corne, '#e8e2d2', '#7a7468')
    + haut(g.socle, '#a09a90', '#4e4a44') + haut(g.fer, '#8a7a6a', '#3a2e24'), `
${ombre(78)}
${silhouette([{ d: aile, fill: `url(#${g.aile})` }], 6)}
<g transform="translate(200 0) scale(-1 1)">${silhouette([{ d: aile, fill: `url(#${g.aile})` }], 6)}</g>
<path d="M72 92 L14 38 M68 98 L20 70 M64 100 L36 88 M128 92 L186 38 M132 98 L180 70 M136 100 L164 88" stroke="#2a2c30" stroke-width="2.6" opacity=".7"/>
<path d="M18 40 C34 46 48 58 60 74 M182 40 C166 46 152 58 140 74" fill="none" stroke="#c8cad0" stroke-width="1.8" stroke-linecap="round" opacity=".5"/>
${silhouette([
  { d: 'M150 168 C168 170 176 182 172 196 L164 198 C166 186 160 178 148 178 Z', fill: `url(#${g.pierre})` },
  { d: 'M162 194 L176 200 L164 204 Z', fill: `url(#${g.pierre})` },
  { d: 'M34 172 H166 L170 182 H30 Z', fill: `url(#${g.socle})` },
  { d: 'M40 182 H160 V202 H40 Z', fill: `url(#${g.socle})` },
], 6)}
<path d="M40 190 H160 M70 182 V190 M110 182 V190 M90 190 V202 M130 190 V202 M54 190 V202" stroke="#2a2826" stroke-width="1.6" opacity=".55"/>
<path d="M34 172 H166" stroke="#d8d2c8" stroke-width="1.6" opacity=".6"/>
${silhouette([
  { d: 'M46 170 C36 150 46 124 66 124 C80 124 84 140 80 156 L76 172 Z', fill: `url(#${g.pierre})` },
  { d: 'M154 170 C164 150 154 124 134 124 C120 124 116 140 120 156 L124 172 Z', fill: `url(#${g.pierre})` },
  { d: 'M100 86 C134 86 146 118 140 146 C136 164 120 172 100 172 C80 172 64 164 60 146 C54 118 66 86 100 86 Z', fill: `url(#${g.pierre})` },
  { d: 'M78 118 C70 134 72 158 80 170 L94 170 C88 156 88 138 92 126 Z', fill: `url(#${g.pierre})` },
  { d: 'M122 118 C130 134 128 158 120 170 L106 170 C112 156 112 138 108 126 Z', fill: `url(#${g.pierre})` },
  { d: 'M42 168 C42 160 58 158 70 164 L72 176 H42 Z', fill: `url(#${g.pierre})` },
  { d: 'M158 168 C158 160 142 158 130 164 L128 176 H158 Z', fill: `url(#${g.pierre})` },
])}
<g fill="#e8e2d2" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round">
  <path d="M76 168 l-2 10 l6 -8 Z"/><path d="M86 168 l0 10 l5 -9 Z"/><path d="M114 168 l0 10 l-5 -9 Z"/><path d="M124 168 l2 10 l-6 -8 Z"/>
  <path d="M44 174 l-4 8 l8 -6 Z"/><path d="M56 175 l-2 8 l6 -7 Z"/><path d="M156 174 l4 8 l-8 -6 Z"/><path d="M144 175 l2 8 l-6 -7 Z"/>
</g>
<path d="M92 104 C96 100 104 100 108 104 M90 116 C96 112 104 112 110 116 M92 128 C96 124 104 124 108 128" fill="none" stroke="#4a4c52" stroke-width="2" stroke-linecap="round" opacity=".55"/>
<path d="M60 136 l8 6 l-2 8 M134 138 l-6 8 l4 6" fill="none" stroke="#2a2c30" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>
<path d="M50 150 C56 144 64 146 66 152 M136 154 C140 148 148 148 150 154" fill="none" stroke="#7a9a4a" stroke-width="4" stroke-linecap="round" opacity=".7"/>
${silhouette([
  { d: 'M70 52 C56 48 46 38 50 24 C54 14 66 12 72 20 C66 20 60 24 62 30 C64 38 72 40 80 42 Z', fill: `url(#${g.corne})` },
  { d: 'M130 52 C144 48 154 38 150 24 C148 18 142 14 136 16 L140 22 C142 28 138 36 120 42 Z', fill: `url(#${g.corne})` },
  { d: 'M100 32 C132 32 142 54 140 76 C138 100 120 112 100 112 C80 112 62 100 60 76 C58 54 68 32 100 32 Z', fill: `url(#${g.tete})` },
  { d: 'M62 68 L42 58 L52 80 Z', fill: `url(#${g.tete})` },
  { d: 'M138 68 L158 58 L148 80 Z', fill: `url(#${g.tete})` },
])}
<path d="M56 28 C58 22 64 20 68 22 M60 36 l6 -4 M148 26 l-6 2 M146 34 l-6 0" fill="none" stroke="#7a7468" stroke-width="1.6" stroke-linecap="round"/>
<path d="M136 18 l4 2 l-2 4" fill="none" stroke="${ENCRE}" stroke-width="1.6" stroke-linecap="round"/>
<path d="M84 36 C92 32 104 32 112 36 C104 38 92 40 84 36 Z" fill="#7a9a4a" opacity=".75"/>
<path d="M66 62 C76 52 90 54 98 62 L98 66 C88 62 78 62 68 68 Z M134 62 C124 52 110 54 102 62 L102 66 C112 62 122 62 132 68 Z" fill="#6a6c72" stroke="${ENCRE}" stroke-width="3" stroke-linejoin="round"/>
${o.blesse ? plisses(84, 116, 74) : oeil(84, 74, 7, '', g.iris) + oeil(116, 74, 7, '', g.iris)}
<path d="M100 76 L93 92 C96 95 104 95 107 92 Z" fill="url(#${g.tete})" stroke="${ENCRE}" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M95 90 l2 -2 M105 90 l-2 -2" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round"/>
<path d="M78 100 Q100 110 122 100" fill="none" stroke="${ENCRE}" stroke-width="4" stroke-linecap="round"/>
<path d="M80 101 l2 8 l4 -6 M120 101 l-2 8 l-4 -6" fill="#e8e2d2" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>
<g stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round">
  <rect x="86" y="99" width="28" height="9" rx="2" fill="url(#${g.fer})"/>
  <path d="M90 99 V95 M110 99 V95 M90 108 V112 M110 108 V112" stroke-width="3" stroke-linecap="round"/>
  <circle cx="91" cy="103.5" r="2.2" fill="#c8a060"/><circle cx="109" cy="103.5" r="2.2" fill="#c8a060"/>
</g>
<path d="M89 101 H111" stroke="#b89a7a" stroke-width="1.2" opacity=".8"/>
<path d="M120 44 l-6 10 l4 6" fill="none" stroke="#2a2c30" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>
<path d="M74 44 C82 38 94 36 100 36" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".45"/>
<path d="M66 100 C68 94 72 92 78 92" fill="none" stroke="#e8eaee" stroke-width="2" stroke-linecap="round" opacity=".35"/>`);
}


/**
 * Le Dragon : assis de face, ailes de chauve-souris déployées, cornes en arrière, ventre à
 * plaques, naseaux fumants.
 * @param {{blesse?: boolean}} [o]
 */
export function dragon(o = {}) {
  const g = { ecaille: uid('ec'), aile: uid('ai'), ventre: uid('ve'), corne: uid('co'), iris: uid('ir'), tete: uid('te') };
  return gardien('Dragon', rond(g.ecaille, '#c8503a', '#8a2a1a', '#3e0f08') + haut(g.aile, '#7a2a22', '#3a0e0c') + haut(g.ventre, '#f2c27a', '#b8742e')
    + `<linearGradient id="${g.corne}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d8ccb0"/><stop offset="1" stop-color="#5a4a3a"/></linearGradient>`
    + iris(g.iris, '#fff6b0', '#ffb020', '#9a3a06') + rond(g.tete, '#d8604a', '#9a3220', '#4a1208'), `
${ombre(80)}
${silhouette([
  { d: 'M70 104 C50 70 22 50 4 52 C14 64 12 76 6 88 C18 84 26 90 26 100 C36 94 46 98 50 108 C56 102 64 104 70 112 Z', fill: `url(#${g.aile})` },
  { d: 'M130 104 C150 70 178 50 196 52 C186 64 188 76 194 88 C182 84 174 90 174 100 C164 94 154 98 150 108 C144 102 136 104 130 112 Z', fill: `url(#${g.aile})` },
  { d: 'M150 182 C176 186 192 172 186 152 C196 158 198 176 186 188 C174 198 152 196 140 190 Z', fill: `url(#${g.ecaille})` },
  { d: 'M100 96 C148 96 160 146 154 176 C148 196 52 196 46 176 C40 146 52 96 100 96 Z', fill: `url(#${g.ecaille})` },
  { d: 'M84 70 C84 92 80 104 76 112 L124 112 C120 104 116 92 116 70 Z', fill: `url(#${g.ecaille})` },
  { d: 'M70 26 C58 14 48 8 40 8 C52 16 58 28 62 40 Z', fill: `url(#${g.corne})` },
  { d: 'M130 26 C142 14 152 8 160 8 C148 16 142 28 138 40 Z', fill: `url(#${g.corne})` },
  { d: 'M100 22 C128 22 140 38 138 54 C136 64 128 70 124 78 C120 90 80 90 76 78 C72 70 64 64 62 54 C60 38 72 22 100 22 Z', fill: `url(#${g.tete})` },
  { d: 'M54 164 C46 176 48 190 60 192 C70 192 74 184 70 174 Z', fill: `url(#${g.ecaille})` },
  { d: 'M146 164 C154 176 152 190 140 192 C130 192 126 184 130 174 Z', fill: `url(#${g.ecaille})` },
])}
<path d="M70 104 L40 66 M70 104 L18 70 M130 104 L160 66 M130 104 L182 70" stroke="${ENCRE}" stroke-width="2.4" opacity=".7"/>
<path d="M80 116 C80 140 82 164 88 186 L112 186 C118 164 120 140 120 116 Z" fill="url(#${g.ventre})" stroke="${ENCRE}" stroke-width="3"/>
<path d="M81 128 H119 M81 142 H119 M82 156 H118 M85 170 H115" stroke="#8a4a1a" stroke-width="2"/>
<path d="M92 72 C92 84 108 84 108 72" fill="none" stroke="#f2c27a" stroke-width="2" opacity=".5"/>
<path d="M100 18 L94 6 L100 10 L106 6 Z M86 22 L78 12 L90 18 Z M114 22 L122 12 L110 18 Z" fill="#5a1a10" stroke="${ENCRE}" stroke-width="2"/>
${o.blesse ? '' : `<path d="M70 40 L92 50 M130 40 L108 50" stroke="${ENCRE}" stroke-width="5" stroke-linecap="round"/>`}
${o.blesse ? plisses(84, 116, 54) : oeil(84, 54, 7, '', g.iris) + oeil(116, 54, 7, '', g.iris)}
<ellipse cx="91" cy="74" rx="3.4" ry="4.4" fill="#2a0806"/><ellipse cx="109" cy="74" rx="3.4" ry="4.4" fill="#2a0806"/>
${o.blesse ? '<path d="M86 66 C80 58 84 50 78 44 M114 66 C120 58 116 50 122 44" stroke="#bbb" stroke-width="3" fill="none" stroke-linecap="round" opacity=".55"/>' : ''}
<path d="M84 82 Q100 90 116 82" fill="none" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round"/>
<path d="M88 83 L91 89 L94 84 M106 84 L109 89 L112 83" fill="#fff" stroke="${ENCRE}" stroke-width="1.4"/>
<path d="M56 186 l-4 6 M64 190 l0 6 M144 186 l4 6 M136 190 l0 6" stroke="#f4ecd8" stroke-width="3" stroke-linecap="round"/>
<path d="M76 32 C84 26 92 24 100 24" fill="none" stroke="#ffb0a0" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>
<path d="M60 112 C62 104 68 100 76 100" fill="none" stroke="#ff9a80" stroke-width="2.4" stroke-linecap="round" opacity=".4"/>`);
}

/**
 * Le Vampire : buste en cape, grand col dressé DERRIÈRE la tête (rouge dedans), teint
 * blafard, cheveux en pointe sur le front, oreilles pointues, crocs.
 * @param {{blesse?: boolean}} [o]
 */
export function vampire(o = {}) {
  const g = { peau: uid('pe'), cape: uid('ca'), doublure: uid('do'), cheveux: uid('ch'), iris: uid('ir'), gilet: uid('gi') };
  return gardien('Vampire', rond(g.peau, '#f2ece4', '#c8c0c4', '#8a8298') + haut(g.cape, '#3a3440', '#0e0c12') + haut(g.doublure, '#d22a30', '#6a0a12')
    + haut(g.cheveux, '#3a3a48', '#101016') + iris(g.iris, '#ffd0d0', '#e01a2a', '#5a0408') + haut(g.gilet, '#8a1a24', '#3a060c'), `
${ombre(74)}
${silhouette([
  { d: 'M58 104 C46 82 42 54 50 24 C62 38 72 52 78 72 L122 72 C128 52 138 38 150 24 C158 54 154 82 142 104 Z', fill: `url(#${g.cape})` },
  { d: 'M100 92 C60 92 36 104 28 130 C22 150 24 176 28 196 L172 196 C176 176 178 150 172 130 C164 104 140 92 100 92 Z', fill: `url(#${g.cape})` },
])}
<path d="M62 98 C54 82 52 62 56 40 C64 52 70 62 74 76 Z M138 98 C146 82 148 62 144 40 C136 52 130 62 126 76 Z" fill="url(#${g.doublure})" stroke="${ENCRE}" stroke-width="2.4"/>
<path d="M66 100 C58 130 56 164 58 196 L80 196 C76 160 78 126 84 100 Z M134 100 C142 130 144 164 142 196 L120 196 C124 160 122 126 116 100 Z" fill="url(#${g.doublure})" stroke="${ENCRE}" stroke-width="3"/>
<path d="M82 100 C86 140 88 170 88 196 L112 196 C112 170 114 140 118 100 Z" fill="url(#${g.gilet})" stroke="${ENCRE}" stroke-width="3"/>
<path d="M88 100 L100 128 L112 100 Z" fill="#f4f0ec" stroke="${ENCRE}" stroke-width="2.4"/>
<circle cx="100" cy="132" r="6" fill="#d22a30" stroke="${ENCRE}" stroke-width="2.4"/><circle cx="98" cy="130" r="1.8" fill="#fff" opacity=".8"/>
${silhouette([
  { d: 'M64 54 L50 38 L68 46 Z', fill: `url(#${g.peau})` },
  { d: 'M136 54 L150 38 L132 46 Z', fill: `url(#${g.peau})` },
  { d: 'M88 86 H112 V100 H88 Z', fill: `url(#${g.peau})` },
  { d: 'M100 18 C128 18 138 40 136 60 C134 80 120 96 100 98 C80 96 66 80 64 60 C62 40 72 18 100 18 Z', fill: `url(#${g.peau})` },
  { d: 'M100 14 C70 14 60 32 62 52 C66 40 76 34 84 34 C90 34 96 40 100 50 C104 40 110 34 116 34 C124 34 134 40 138 52 C140 32 130 14 100 14 Z', fill: `url(#${g.cheveux})` },
], 5)}
${o.blesse ? '' : `<path d="M74 54 L94 60 M126 54 L106 60" stroke="${ENCRE}" stroke-width="4.5" stroke-linecap="round"/>`}
${o.blesse ? plisses(86, 114, 64) : oeil(86, 64, 5.5, '', g.iris) + oeil(114, 64, 5.5, '', g.iris)}
<path d="M98 70 L96 78 L100 79" fill="none" stroke="#7a7080" stroke-width="2" stroke-linecap="round"/>
<path d="M86 84 Q100 90 114 84" fill="none" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round"/>
<path d="M90 85 L92 93 L95 86 M105 86 L108 93 L110 85" fill="#fff" stroke="${ENCRE}" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M76 28 C84 22 94 20 102 20" fill="none" stroke="#8a8aa0" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>
<path d="M40 128 C46 114 58 106 72 104" fill="none" stroke="#6a6474" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`);
}

/**
 * Le Kraken : une pieuvre géante qui surgit, tête en dôme tachetée, yeux à pupille fendue,
 * huit bras épais aux ventouses pâles, deux dressés au-dessus d'elle.
 * @param {{blesse?: boolean}} [o]
 */
export function kraken(o = {}) {
  const g = { peau: uid('pe'), bras: uid('br'), iris: uid('ir') };
  const bras = (/** @type {string} */ d) => ({ d, fill: `url(#${g.bras})` });
  const gauche = [
    bras('M66 100 C42 96 26 74 32 50 C36 36 52 36 54 48 C55 56 46 58 44 52 C42 68 54 84 74 88 Z'),
    bras('M74 114 C44 116 20 132 16 156 C14 172 28 182 38 172 C44 164 36 156 30 160 C32 142 52 132 80 128 Z'),
    bras('M80 124 C62 140 50 160 54 182 C58 198 76 200 80 188 C82 180 72 176 68 182 C66 164 76 148 92 134 Z'),
    bras('M92 130 C86 150 86 172 94 194 L106 194 C100 172 100 152 106 134 Z'),
  ];
  const ventouses = [[37, 47], [46, 62], [56, 76], [28, 154], [34, 140], [48, 130], [66, 180], [66, 164], [74, 150], [96, 176], [94, 160]];
  const v = (/** @type {number[][]} */ l) => l.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#f4c8b8" stroke="${ENCRE}" stroke-width="1.3"/><circle cx="${x}" cy="${y}" r="1.1" fill="#a85a5a"/>`).join('');
  const oeilFendu = (/** @type {number} */ x) => `<circle cx="${x}" cy="100" r="11.5" fill="${ENCRE}"/><circle cx="${x}" cy="100" r="10" fill="url(#${g.iris})"/><rect x="${x - 7}" y="97.5" width="14" height="5" rx="2.5" fill="#1a0d05"/><circle cx="${x - 4}" cy="95" r="2.6" fill="#fff"/>`;
  return gardien('Kraken', rond(g.peau, '#d86a78', '#9a2e48', '#3e0c20') + haut(g.bras, '#c0506a', '#5a1428') + iris(g.iris, '#fff8c0', '#f2c21a', '#7a4a06'), `
${ombre(88)}
<g>${silhouette(gauche, 6)}</g><g transform="translate(200 0) scale(-1 1)">${silhouette(gauche, 6)}</g>
${v(ventouses)}<g transform="translate(200 0) scale(-1 1)">${v(ventouses)}</g>
${silhouette([{ d: 'M100 18 C140 18 154 52 150 84 C148 104 136 120 122 126 C110 132 90 132 78 126 C64 120 52 104 50 84 C46 52 60 18 100 18 Z', fill: `url(#${g.peau})` }], 6)}
${[[80, 40, 5], [114, 32, 4], [126, 54, 6], [92, 62, 3.5], [70, 66, 4], [134, 80, 3.5], [104, 48, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#5a1430" opacity=".5"/>`).join('')}
${o.blesse ? plisses(80, 120, 100) : oeilFendu(80) + oeilFendu(120)}
${o.blesse ? '' : `<path d="M64 84 L92 92 M136 84 L108 92" stroke="${ENCRE}" stroke-width="5" stroke-linecap="round"/>`}
<path d="M66 30 C78 20 92 18 104 20" fill="none" stroke="#ffd0d8" stroke-width="3" stroke-linecap="round" opacity=".6"/>`);
}

/**
 * Le Squelette : guerrier d'os, crâne nu et fêlé, orbites qui luisent, cage thoracique,
 * une épée ébréchée.
 * @param {{blesse?: boolean}} [o]
 */
export function squelette(o = {}) {
  const g = { os: uid('os'), fer: uid('fe'), lueur: uid('lu') };
  return gardien('Squelette', rond(g.os, '#fbf3de', '#e0d0ad', '#9a8460')
    + `<linearGradient id="${g.fer}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8eef4"/><stop offset=".5" stop-color="#9aa4b0"/><stop offset="1" stop-color="#4a525c"/></linearGradient>`
    + `<radialGradient id="${g.lueur}"><stop offset="0" stop-color="#d8fff0"/><stop offset=".4" stop-color="#40f0b0"/><stop offset="1" stop-color="#40f0b0" stop-opacity="0"/></radialGradient>`, `
${ombre(64)}
${silhouette([
  { d: 'M164 20 L172 26 L150 148 L140 146 Z', fill: `url(#${g.fer})` },
  { d: 'M132 146 H160 V154 H132 Z', fill: '#6a5038' },
], 5)}
${silhouette([
  { d: 'M96 100 H104 V186 H96 Z', fill: `url(#${g.os})` },
  { d: 'M70 104 C62 120 58 146 66 160 C80 168 120 168 134 160 C142 146 138 120 130 104 C116 98 84 98 70 104 Z', fill: `url(#${g.os})` },
  { d: 'M60 106 C48 120 44 140 48 160 L56 160 C54 142 58 126 68 114 Z', fill: `url(#${g.os})` },
  { d: 'M140 106 C150 118 150 134 146 150 L138 150 C140 136 138 124 132 114 Z', fill: `url(#${g.os})` },
  { d: 'M74 168 C70 180 72 192 78 198 L88 198 C86 188 86 178 90 170 Z', fill: `url(#${g.os})` },
  { d: 'M126 168 C130 180 128 192 122 198 L112 198 C114 188 114 178 110 170 Z', fill: `url(#${g.os})` },
  { d: 'M100 16 C132 16 142 40 138 64 C136 78 128 84 122 94 L78 94 C72 84 64 78 62 64 C58 40 68 16 100 16 Z', fill: `url(#${g.os})` },
  { d: 'M84 94 H116 V106 C112 110 88 110 84 106 Z', fill: `url(#${g.os})` },
])}
<path d="M112 18 L106 30 L113 36 L107 46" fill="none" stroke="${ENCRE}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M66 74 C70 80 74 84 78 86 M134 74 C130 80 126 84 122 86" fill="none" stroke="#9a8460" stroke-width="2" stroke-linecap="round"/>
<path d="M74 118 C88 112 112 112 126 118 M72 132 C88 126 112 126 128 132 M74 146 C88 140 112 140 126 146" fill="none" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round"/>
<path d="M72 64 C72 52 96 52 96 64 C96 74 88 78 84 78 C78 78 72 74 72 64 Z M104 64 C104 52 128 52 128 64 C128 74 122 78 116 78 C112 78 104 74 104 64 Z" fill="#140c08"/>
${o.blesse ? plisses(84, 116, 66).replace(/stroke="#1c1410"/g, 'stroke="#40f0b0"') : `<circle cx="84" cy="66" r="9" fill="url(#${g.lueur})"/><circle cx="116" cy="66" r="9" fill="url(#${g.lueur})"/><circle cx="84" cy="66" r="2.6" fill="#fff"/><circle cx="116" cy="66" r="2.6" fill="#fff"/>`}
<path d="M100 76 L95 86 H105 Z" fill="#140c08"/>
<path d="M84 98 V106 M92 98 V108 M100 98 V108 M108 98 V108 M116 98 V106" stroke="${ENCRE}" stroke-width="2"/>
<path d="M72 34 C80 24 90 20 100 20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>
<path d="M164 26 L148 140" stroke="#fff" stroke-width="1.6" opacity=".7"/>`);
}

/**
 * L'Araignée géante : vue de face, gros abdomen derrière, huit yeux (deux grands), crochets,
 * huit pattes coudées vers l'extérieur.
 * @param {{blesse?: boolean}} [o]
 */
export function araignee(o = {}) {
  const g = { corps: uid('co'), ventre: uid('ve'), patte: uid('pa'), iris: uid('ir'), croc: uid('cr') };
  const p = (/** @type {string} */ d) => ({ d, fill: `url(#${g.patte})` });
  return gardien('Araignée', rond(g.corps, '#5a4a6a', '#2e2438', '#120c18') + rond(g.ventre, '#4a3a58', '#241a2e', '#0c0810')
    + haut(g.patte, '#4e4060', '#1a1222') + iris(g.iris, '#ffe0e0', '#ff2a3a', '#600010') + haut(g.croc, '#f4ecd8', '#8a7a5a'), `
${ombre(90)}
${silhouette([
  { d: 'M100 30 C150 30 172 64 166 96 C160 120 132 130 100 130 C68 130 40 120 34 96 C28 64 50 30 100 30 Z', fill: `url(#${g.ventre})` },
  p('M74 112 L40 70 L8 118 L14 120 L40 82 L70 122 Z'),
  p('M126 112 L160 70 L192 118 L186 120 L160 82 L130 122 Z'),
  p('M72 128 L34 104 L6 162 L13 164 L36 116 L70 140 Z'),
  p('M128 128 L166 104 L194 162 L187 164 L164 116 L130 140 Z'),
  p('M74 144 L40 140 L24 196 L31 196 L44 152 L76 156 Z'),
  p('M126 144 L160 140 L176 196 L169 196 L156 152 L124 156 Z'),
  p('M82 154 L62 166 L58 198 L65 198 L68 172 L88 164 Z'),
  p('M118 154 L138 166 L142 198 L135 198 L132 172 L112 164 Z'),
  { d: 'M100 96 C128 96 140 118 136 140 C132 160 118 170 100 170 C82 170 68 160 64 140 C60 118 72 96 100 96 Z', fill: `url(#${g.corps})` },
], 6)}
<path d="M100 44 L92 60 L100 74 L108 60 Z" fill="#c0182a" stroke="${ENCRE}" stroke-width="2"/>
<path d="M40 70 l-4 -4 M160 70 l4 -4 M34 104 l-5 -3 M166 104 l5 -3" stroke="#6a5a7a" stroke-width="2" stroke-linecap="round"/>
${o.blesse ? plisses(88, 112, 128) : oeil(88, 128, 7, '', g.iris) + oeil(112, 128, 7, '', g.iris)}
${o.blesse ? '' : [[80, 114], [120, 114], [92, 112], [108, 112], [76, 124], [124, 124]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#ff2a3a" stroke="${ENCRE}" stroke-width="1.2"/>`).join('')}
${silhouette([
  { d: 'M90 150 C86 160 88 170 96 176 C94 166 96 158 98 152 Z', fill: `url(#${g.croc})` },
  { d: 'M110 150 C114 160 112 170 104 176 C106 166 104 158 102 152 Z', fill: `url(#${g.croc})` },
], 4)}
<path d="M70 40 C82 32 96 30 108 32" fill="none" stroke="#a898c0" stroke-width="3" stroke-linecap="round" opacity=".5"/>
<path d="M78 104 C84 100 92 98 100 98" fill="none" stroke="#a898c0" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>`);
}

/**
 * La Chauve-souris : ailes de peau grandes ouvertes (doigts osseux), corps de fourrure,
 * grandes oreilles, crocs.
 * @param {{blesse?: boolean}} [o]
 */
export function chauveSouris(o = {}) {
  const g = { poil: uid('po'), aile: uid('ai'), iris: uid('ir'), oreille: uid('or') };
  const aile = 'M86 96 C66 70 38 58 8 66 C16 76 18 88 14 100 C26 96 36 100 38 112 C48 104 58 108 62 120 C68 112 78 114 84 124 Z';
  return gardien('Chauve-souris', rond(g.poil, '#9a7a6a', '#5e4438', '#2a1a14') + haut(g.aile, '#6a4a5a', '#2a1824')
    + iris(g.iris, '#ffe0a0', '#ff4a20', '#7a1006') + rond(g.oreille, '#d8a0a0', '#8a5050', '#4a2424'), `
${ombre(50)}
${silhouette([{ d: aile, fill: `url(#${g.aile})` }], 6)}
<g transform="translate(200 0) scale(-1 1)">${silhouette([{ d: aile, fill: `url(#${g.aile})` }], 6)}</g>
<path d="M84 104 L40 70 M84 110 L36 104 M84 116 L60 118" stroke="#1c1410" stroke-width="2.2" opacity=".7"/>
<path d="M116 104 L160 70 M116 110 L164 104 M116 116 L140 118" stroke="#1c1410" stroke-width="2.2" opacity=".7"/>
${silhouette([
  { d: 'M70 56 L62 18 L90 46 Z', fill: `url(#${g.poil})` },
  { d: 'M130 56 L138 18 L110 46 Z', fill: `url(#${g.poil})` },
  { d: 'M90 150 L84 166 M110 150 L116 166', fill: 'none' },
  { d: 'M100 84 C124 84 132 110 130 132 C128 152 116 162 100 162 C84 162 72 152 70 132 C68 110 76 84 100 84 Z', fill: `url(#${g.poil})` },
  { d: 'M100 40 C122 40 132 56 130 72 C128 90 116 100 100 100 C84 100 72 90 70 72 C68 56 78 40 100 40 Z', fill: `url(#${g.poil})` },
], 6)}
<path d="M71 50 L66 26 L84 46 Z M129 50 L134 26 L116 46 Z" fill="url(#${g.oreille})"/>
<path d="M88 160 L84 174 L90 170 M112 160 L116 174 L110 170" fill="none" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M86 112 C92 106 108 106 114 112 C110 128 90 128 86 112 Z" fill="#b09080" opacity=".45"/>
${o.blesse ? plisses(88, 112, 66) : oeil(88, 66, 6.5, '', g.iris) + oeil(112, 66, 6.5, '', g.iris)}
${o.blesse ? '' : `<path d="M78 56 L94 62 M122 56 L106 62" stroke="${ENCRE}" stroke-width="4" stroke-linecap="round"/>`}
<path d="M96 76 L100 80 L104 76 Z" fill="#3a1a14" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M88 84 Q100 92 112 84" fill="none" stroke="${ENCRE}" stroke-width="2.6" stroke-linecap="round"/>
<path d="M92 85 L94 92 L96 86 M104 86 L106 92 L108 85" fill="#fff" stroke="${ENCRE}" stroke-width="1.2" stroke-linejoin="round"/>
<path d="M80 50 C86 44 94 42 100 42" fill="none" stroke="#d8b8a8" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
<path d="M20 70 C34 64 50 64 64 70" fill="none" stroke="#a888a0" stroke-width="2" stroke-linecap="round" opacity=".5"/>`);
}

/**
 * La Gelée : une masse verte translucide qui coule, un crâne avalé flotte dedans, des bulles.
 * @param {{blesse?: boolean}} [o]
 */
export function gelee(o = {}) {
  const g = { corps: uid('co'), crane: uid('cr'), reflet: uid('re') };
  const corps = 'M100 52 C140 52 166 92 170 140 C172 160 168 176 160 184 C154 192 148 184 144 190 C138 198 128 190 122 196 C112 202 104 192 96 198 C86 204 78 192 70 196 C60 200 54 188 46 188 C34 186 28 172 30 150 C34 98 60 52 100 52 Z';
  return gardien('Gelée', `<radialGradient id="${g.corps}" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#d8ffa0" stop-opacity=".95"/><stop offset=".5" stop-color="#7ad040" stop-opacity=".9"/><stop offset="1" stop-color="#2a7020" stop-opacity=".95"/></radialGradient>`
    + rond(g.crane, '#fbf3de', '#d8c8a0', '#9a8460') + `<linearGradient id="${g.reflet}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`, `
${ombre(72)}
<path d="${corps}" fill="${ENCRE}" stroke="${ENCRE}" stroke-width="7" stroke-linejoin="round"/>
<path d="${corps}" fill="url(#${g.corps})"/>
<g opacity=".55" transform="rotate(-14 112 150)">
  <path d="M112 128 C126 128 132 138 130 148 C129 154 126 156 124 160 H100 C98 156 95 154 94 148 C92 138 98 128 112 128 Z" fill="url(#${g.crane})" stroke="#2a5020" stroke-width="2"/>
  <circle cx="105" cy="146" r="4" fill="#2a5020"/><circle cx="119" cy="146" r="4" fill="#2a5020"/>
  <path d="M104 160 V166 H120 V160 M108 160 V166 M112 160 V166 M116 160 V166" fill="none" stroke="#2a5020" stroke-width="1.6"/>
</g>
<circle cx="70" cy="150" r="6" fill="none" stroke="#e8ffd0" stroke-width="2" opacity=".7"/><circle cx="148" cy="120" r="4" fill="none" stroke="#e8ffd0" stroke-width="2" opacity=".7"/><circle cx="84" cy="172" r="3.5" fill="none" stroke="#e8ffd0" stroke-width="1.8" opacity=".7"/>
<path d="M62 92 C70 72 86 62 100 60" fill="none" stroke="url(#${g.reflet})" stroke-width="8" stroke-linecap="round"/>
${o.blesse ? plisses(84, 116, 104) : oeil(84, 104, 8, '', g.crane) + oeil(116, 104, 8, '', g.crane)}
${o.blesse ? '' : `<path d="M72 90 L92 96 M128 90 L108 96" stroke="${ENCRE}" stroke-width="4.5" stroke-linecap="round"/>`}
<path d="M86 122 C92 132 108 132 114 122 C108 126 92 126 86 122 Z" fill="${ENCRE}" stroke="${ENCRE}" stroke-width="3" stroke-linejoin="round"/>`);
}

/**
 * L'Orc : carrure en V, chignon de guerrier, front lourd, grandes défenses, épaulière à
 * pointes, baudrier, un couperet levé.
 * @param {{blesse?: boolean}} [o]
 */
export function orc(o = {}) {
  const g = { peau: uid('pe'), tete: uid('te'), cuir: uid('cu'), fer: uid('fe'), iris: uid('ir'), dent: uid('de'), lame: uid('la') };
  return gardien('Orc', rond(g.peau, '#9cb27a', '#5e7a40', '#2a3a1a') + rond(g.tete, '#a8be84', '#628044', '#2c3e1c') + haut(g.cuir, '#8a5a38', '#3e2414')
    + `<linearGradient id="${g.fer}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfe6ee"/><stop offset=".5" stop-color="#8a94a0"/><stop offset="1" stop-color="#3e444c"/></linearGradient>`
    + `<linearGradient id="${g.lame}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4f8fc"/><stop offset=".6" stop-color="#a8b2bc"/><stop offset="1" stop-color="#5a626c"/></linearGradient>`
    + iris(g.iris, '#fff0a0', '#ff7a10', '#7a1a04') + haut(g.dent, '#fffbe8', '#c8b080'), `
${ombre(66)}
${silhouette([
  { d: 'M163 112 L169 28 L176 29 L170 112 Z', fill: '#6a4426' },
  { d: 'M166 14 L196 8 C200 24 198 44 190 56 L170 58 C176 46 176 36 172 30 Z', fill: `url(#${g.lame})` },
], 5)}
<path d="M190 14 C194 26 194 40 188 52" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>
<circle cx="184" cy="20" r="2.6" fill="#3e444c"/>
${silhouette([
  { d: 'M70 168 L62 196 H92 L96 170 Z', fill: `url(#${g.cuir})` },
  { d: 'M130 168 L138 196 H108 L104 170 Z', fill: `url(#${g.cuir})` },
  { d: 'M52 100 C60 84 140 84 148 100 C154 124 140 150 130 166 C122 174 78 174 70 166 C60 150 46 124 52 100 Z', fill: `url(#${g.peau})` },
  { d: 'M56 98 C36 104 26 128 30 150 C32 160 44 162 48 154 C46 136 52 120 66 110 Z', fill: `url(#${g.peau})` },
  { d: 'M144 96 C160 104 168 116 168 128 L152 128 C152 120 146 112 136 108 Z', fill: `url(#${g.peau})` },
  { d: 'M66 66 L42 54 L58 80 Z', fill: `url(#${g.tete})` },
  { d: 'M134 66 L158 54 L142 80 Z', fill: `url(#${g.tete})` },
  { d: 'M100 32 C126 32 136 46 136 64 C136 84 130 100 118 108 C110 112 90 112 82 108 C70 100 64 84 64 64 C64 46 74 32 100 32 Z', fill: `url(#${g.tete})` },
  { d: 'M92 34 C86 20 94 8 104 10 C112 12 114 24 108 34 Z', fill: '#2a2018' },
])}
<path d="M90 30 H110" stroke="#c8a060" stroke-width="4" stroke-linecap="round"/>
<path d="M97 14 C100 12 104 14 105 18" fill="none" stroke="#6a5848" stroke-width="2" stroke-linecap="round"/>
<path d="M66 66 L50 60 L60 76 Z M134 66 L150 60 L140 76 Z" fill="#7a5a4a" opacity=".35"/>
<circle cx="150" cy="70" r="4" fill="none" stroke="${ENCRE}" stroke-width="4"/><circle cx="150" cy="70" r="4" fill="none" stroke="#d8b040" stroke-width="2"/>
<path d="M84 118 C92 126 108 126 116 118 M78 136 C84 140 92 140 96 136 M104 136 C108 140 116 140 122 136" fill="none" stroke="#3e5226" stroke-width="2" opacity=".6"/>
<path d="M138 102 L66 160" stroke="${ENCRE}" stroke-width="13" stroke-linecap="round"/>
<path d="M138 102 L66 160" stroke="url(#${g.cuir})" stroke-width="8" stroke-linecap="round"/>
<circle cx="112" cy="123" r="2" fill="#d8c8a0"/><circle cx="92" cy="139" r="2" fill="#d8c8a0"/>
<path d="M70 156 C88 162 112 162 130 156 L128 170 C112 174 88 174 72 170 Z" fill="url(#${g.cuir})" stroke="${ENCRE}" stroke-width="3" stroke-linejoin="round"/>
${silhouette([
  { d: 'M80 168 L82 190 L100 184 L118 190 L120 168 Z', fill: `url(#${g.cuir})` },
  { d: 'M92 156 H108 V172 H92 Z', fill: `url(#${g.fer})` },
], 4)}
<path d="M96 162 h2 M102 162 h2 M97 168 h6" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round"/>
${silhouette([
  { d: 'M36 112 C36 92 64 84 80 96 C66 98 54 106 46 120 Z', fill: `url(#${g.fer})` },
  { d: 'M42 98 L32 80 L52 92 Z', fill: `url(#${g.fer})` },
  { d: 'M58 90 L56 70 L70 88 Z', fill: `url(#${g.fer})` },
], 5)}
<path d="M42 104 C48 96 58 92 66 92" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
${silhouette([
  { d: 'M30 136 L48 132 L50 148 L32 152 Z', fill: `url(#${g.cuir})` },
  { d: ell(40, 158, 12, 10), fill: `url(#${g.peau})` },
  { d: ell(164, 120, 12, 11), fill: `url(#${g.peau})` },
], 5)}
<path d="M158 114 h12 M158 120 h12" stroke="${ENCRE}" stroke-width="1.6" opacity=".5"/>
<path d="M70 58 C80 50 92 54 98 60 L98 64 C90 60 80 60 70 64 Z M130 58 C120 50 108 54 102 60 L102 64 C110 60 120 60 130 64 Z" fill="#4a6030" stroke="${ENCRE}" stroke-width="3" stroke-linejoin="round"/>
${o.blesse ? plisses(86, 114, 70) : oeil(86, 70, 5.5, '', g.iris) + oeil(114, 70, 5.5, '', g.iris)}
<path d="M120 62 L124 84 M118 68 h8 M119 76 h8" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round" opacity=".8"/>
<path d="M92 76 C92 86 108 86 108 76 C104 80 96 80 92 76 Z" fill="#5a7438" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
<ellipse cx="96" cy="82" rx="2" ry="1.4" fill="${ENCRE}"/><ellipse cx="104" cy="82" rx="2" ry="1.4" fill="${ENCRE}"/>
<path d="M76 92 C86 100 114 100 124 92 C118 104 82 104 76 92 Z" fill="#3a1010" stroke="${ENCRE}" stroke-width="3" stroke-linejoin="round"/>
${silhouette([
  { d: 'M80 98 C77 92 77 86 81 80 C85 86 89 92 89 99 Z', fill: `url(#${g.dent})` },
  { d: 'M120 98 C123 92 123 86 119 80 C115 86 111 92 111 99 Z', fill: `url(#${g.dent})` },
], 3.5)}
<path d="M80 90 C80 87 80 85 81 83 M119 83 C120 85 120 87 120 90" fill="none" stroke="#fff" stroke-width="1.4" opacity=".8"/>
<path d="M76 42 C84 36 94 34 100 34" fill="none" stroke="#e0f0c8" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>
<path d="M62 100 C70 92 84 90 96 90" fill="none" stroke="#e0f0c8" stroke-width="2.2" stroke-linecap="round" opacity=".4"/>`);
}

/**
 * Le Zombie : tête penchée, un bras qui pend, l'autre tendu vers nous, chemise déchirée
 * sur les côtes, pantalon en lambeaux, un pied nu, des mouches.
 * @param {{blesse?: boolean}} [o]
 */
export function zombie(o = {}) {
  const g = { peau: uid('pe'), tete: uid('te'), chemise: uid('ch'), iris: uid('ir'), pant: uid('pa'), creux: uid('cx') };
  return gardien('Zombie', rond(g.peau, '#b8c8a0', '#7e9068', '#3a4830') + rond(g.tete, '#c4d2aa', '#82946a', '#3a4830') + haut(g.chemise, '#8a7aa0', '#3e3450')
    + iris(g.iris, '#fffff4', '#f0ecc8', '#a09a70') + haut(g.pant, '#6a5440', '#2e2218')
    + `<radialGradient id="${g.creux}"><stop offset="0" stop-color="#2a1e22"/><stop offset="1" stop-color="#5a4a48"/></radialGradient>`, `
${ombre(64)}
${silhouette([
  { d: 'M76 170 L70 194 H92 L94 172 Z', fill: `url(#${g.pant})` },
  { d: 'M66 192 C66 186 78 186 92 188 L94 198 H64 Z', fill: '#2a2018' },
  { d: 'M108 172 L112 194 L126 194 L126 170 Z', fill: `url(#${g.pant})` },
  { d: 'M110 190 C110 186 120 186 126 188 C134 190 138 194 138 198 H108 Z', fill: `url(#${g.peau})` },
  { d: 'M70 148 H130 L130 176 L122 172 L116 180 L110 172 L100 176 L94 170 L86 180 L80 172 L72 176 Z', fill: `url(#${g.pant})` },
  { d: 'M100 90 C132 90 142 108 140 128 C138 144 134 154 132 158 H68 C64 148 60 130 62 112 C64 96 74 90 100 90 Z', fill: `url(#${g.chemise})` },
  { d: 'M66 100 C52 112 48 140 50 164 L62 166 C62 144 66 124 76 112 Z', fill: `url(#${g.chemise})` },
  { d: 'M134 100 C152 96 166 92 176 84 L184 98 C172 108 156 116 140 120 Z', fill: `url(#${g.chemise})` },
])}
<path d="M66 154 L72 164 L78 154 L86 166 L94 156 L102 166 L110 156 L118 166 L126 156 L132 164" fill="url(#${g.chemise})" stroke="${ENCRE}" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M112 190 v6 M118 189 v7 M124 189 v7 M130 191 v5" stroke="${ENCRE}" stroke-width="1.4" opacity=".6"/>
<rect x="74" y="150" width="14" height="10" rx="1.5" fill="#8a6a48" stroke="${ENCRE}" stroke-width="2" transform="rotate(-10 81 155)"/>
${silhouette([
  { d: 'M48 160 L64 160 L62 176 C58 186 46 184 46 176 Z', fill: `url(#${g.peau})` },
  { d: 'M176 82 C186 76 196 78 196 86 C198 94 190 100 182 100 Z', fill: `url(#${g.peau})` },
], 5)}
<path d="M50 178 l-2 8 M55 180 l0 9 M60 178 l2 8" stroke="${ENCRE}" stroke-width="3.4" stroke-linecap="round"/>
<path d="M50 178 l-2 8 M55 180 l0 9 M60 178 l2 8" stroke="#8a9a72" stroke-width="1.8" stroke-linecap="round"/>
<path d="M190 80 l6 -8 M194 86 l6 -4 M194 92 l6 0" stroke="${ENCRE}" stroke-width="3.4" stroke-linecap="round"/>
<path d="M190 80 l6 -8 M194 86 l6 -4 M194 92 l6 0" stroke="#a0b088" stroke-width="1.8" stroke-linecap="round"/>
<path d="M164 96 C168 100 172 100 176 98" fill="none" stroke="#e8e0c8" stroke-width="3" stroke-linecap="round"/>
<path d="M104 112 L118 108 L126 120 L122 140 L110 144 L102 130 Z" fill="url(#${g.creux})" stroke="${ENCRE}" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M106 118 C112 116 118 116 122 120 M104 126 C110 124 118 124 123 128 M106 134 C112 132 118 132 122 136" fill="none" stroke="#e8e0c8" stroke-width="2.6" stroke-linecap="round"/>
<path d="M82 92 L90 120 L100 94" fill="none" stroke="#2a2238" stroke-width="2.4"/>
<path d="M74 120 l6 4 M72 132 l8 2" stroke="#2a2238" stroke-width="1.8" opacity=".6"/>
<g transform="rotate(-12 100 70)">
${silhouette([
  { d: 'M100 26 C128 26 138 46 136 70 C134 94 120 108 100 108 C80 108 66 94 64 70 C62 46 72 26 100 26 Z', fill: `url(#${g.tete})` },
  { d: 'M64 66 C56 62 54 74 60 80 Z', fill: `url(#${g.tete})` },
])}
<path d="M74 34 C78 26 84 28 84 22 C90 28 92 20 98 24 M112 26 C116 20 122 24 124 30" fill="none" stroke="#3a3024" stroke-width="3.4" stroke-linecap="round"/>
<path d="M108 40 C114 46 120 50 128 50" fill="none" stroke="${ENCRE}" stroke-width="2.2" stroke-linecap="round"/>
<path d="M110 38 l2 6 M116 44 l1 6 M122 47 l0 6" stroke="${ENCRE}" stroke-width="1.6" stroke-linecap="round"/>
<path d="M66 48 C80 40 92 42 98 46 L96 54 C88 50 78 50 68 56 Z" fill="#e8e0d0" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M74 48 l4 6 M84 46 l2 6" stroke="#b8a888" stroke-width="1.4"/>
<ellipse cx="84" cy="70" rx="11" ry="10" fill="#6a7458" opacity=".55"/>
<ellipse cx="116" cy="70" rx="12" ry="11" fill="#6a7458" opacity=".55"/>
${o.blesse ? plisses(84, 116, 70) : oeil(84, 70, 6.5, '', g.iris) + oeil(116, 71, 8.5, '', g.iris)
    + `<path d="M76 66 C80 62 88 62 92 66 L92 64 C88 58 80 58 76 64 Z" fill="url(#${g.tete})" stroke="${ENCRE}" stroke-width="2"/>`}
<path d="M98 76 L95 86 H101" fill="none" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M84 92 C90 104 112 106 118 92 C110 96 92 96 84 92 Z" fill="#2a1012" stroke="${ENCRE}" stroke-width="3" stroke-linejoin="round"/>
<path d="M100 98 C104 102 108 104 108 100 C106 98 102 98 100 98 Z" fill="#a85060"/>
<path d="M90 94 v4 M106 95 v3" stroke="#f0e8c8" stroke-width="2.6" stroke-linecap="round"/>
<path d="M76 36 C84 30 92 30 98 30" fill="none" stroke="#e8f0d8" stroke-width="2.2" stroke-linecap="round" opacity=".5"/>
</g>
<g fill="${ENCRE}"><circle cx="142" cy="34" r="2.2"/><circle cx="154" cy="46" r="2.2"/><circle cx="48" cy="40" r="2.2"/></g>
<g fill="#d8e4f0" opacity=".7"><ellipse cx="140" cy="31" rx="2.4" ry="1.4"/><ellipse cx="145" cy="31" rx="2.4" ry="1.4"/><ellipse cx="152" cy="43" rx="2.4" ry="1.4"/><ellipse cx="157" cy="43" rx="2.4" ry="1.4"/><ellipse cx="46" cy="37" rx="2.4" ry="1.4"/><ellipse cx="51" cy="37" rx="2.4" ry="1.4"/></g>
<path d="M136 30 c4 -6 10 -2 14 -8 M44 48 c-4 4 -2 10 -8 12" fill="none" stroke="#a89880" stroke-width="1.2" stroke-dasharray="2 3" opacity=".7"/>`);
}

/**
 * Le Troll : voûté, la tête enfoncée entre les épaules, longs bras aux poings posés au sol,
 * grandes oreilles, nez tombant à verrues, défenses du bas, mousse et champignon sur le dos,
 * un tronc clouté sur l'épaule.
 * @param {{blesse?: boolean}} [o]
 */
export function troll(o = {}) {
  const g = { peau: uid('pe'), tete: uid('te'), bois: uid('bo'), iris: uid('ir'), poil: uid('pa'), ventre: uid('ve'), dent: uid('de') };
  return gardien('Troll', rond(g.peau, '#94b0a8', '#58746c', '#22322e') + rond(g.tete, '#a4bcb4', '#5e7a72', '#24342f') + haut(g.bois, '#9a7448', '#4a3018')
    + iris(g.iris, '#ffffc0', '#e0e030', '#5a6a08') + haut(g.poil, '#8a6a48', '#3a2818') + rond(g.ventre, '#b8ccb8', '#84a096', '#58746c')
    + haut(g.dent, '#fffbe8', '#c8b080'), `
${ombre(86)}
${silhouette([
  { d: 'M150 120 L176 20 C182 8 200 12 198 28 L168 124 Z', fill: `url(#${g.bois})` },
], 6)}
<path d="M182 18 l4 -8 M194 26 l7 -4 M188 40 l8 1 M178 34 l-7 -4" stroke="${ENCRE}" stroke-width="3.4" stroke-linecap="round"/>
<path d="M182 18 l4 -8 M194 26 l7 -4 M188 40 l8 1 M178 34 l-7 -4" stroke="#c8ccd0" stroke-width="1.8" stroke-linecap="round"/>
<path d="M178 30 C180 24 184 20 188 20" fill="none" stroke="#d8b888" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<path d="M168 70 C170 64 172 60 174 56 M160 96 l2 -6" stroke="#3a2410" stroke-width="2" stroke-linecap="round"/>
${silhouette([
  { d: 'M56 172 C42 176 38 190 44 198 H86 L84 174 Z', fill: `url(#${g.peau})` },
  { d: 'M144 172 C158 176 162 190 156 198 H114 L116 174 Z', fill: `url(#${g.peau})` },
  { d: 'M100 52 C150 48 178 84 176 130 C174 166 154 186 120 188 H80 C46 186 26 166 24 130 C22 84 50 48 100 52 Z', fill: `url(#${g.peau})` },
  { d: 'M38 88 C18 104 10 144 16 176 L38 178 C36 150 40 122 54 102 Z', fill: `url(#${g.peau})` },
  { d: 'M160 90 C174 98 180 112 174 126 L156 124 C158 114 156 106 148 100 Z', fill: `url(#${g.peau})` },
])}
<ellipse cx="100" cy="148" rx="44" ry="32" fill="url(#${g.ventre})"/>
<path d="M86 150 C90 154 96 154 98 150" fill="none" stroke="#4a6058" stroke-width="2" stroke-linecap="round"/>
<path d="M60 164 C80 172 120 172 140 164 L136 188 L124 182 L114 192 L104 182 L96 192 L86 182 L76 192 L64 186 Z" fill="url(#${g.poil})" stroke="${ENCRE}" stroke-width="3" stroke-linejoin="round"/>
<path d="M72 172 l2 8 M86 174 l1 8 M100 175 v8 M114 174 l-1 8 M128 172 l-2 8" stroke="#2a1a0c" stroke-width="1.6" opacity=".6"/>
${silhouette([
  { d: 'M8 184 C6 170 18 164 30 166 C42 168 46 180 42 192 C38 198 12 198 8 184 Z', fill: `url(#${g.peau})` },
  { d: ell(165, 122, 13, 12), fill: `url(#${g.peau})` },
], 5)}
<path d="M16 186 v8 M24 186 v9 M32 186 v8" stroke="${ENCRE}" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>
<path d="M44 196 l4 -4 M56 197 l2 -5 M156 196 l-4 -4 M144 197 l-2 -5" stroke="${ENCRE}" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>
<path d="M40 72 C52 58 70 52 82 56 C70 62 58 70 52 82 Z M140 64 C150 70 160 78 164 90 C154 84 146 78 136 74 Z" fill="#6a9a3a" stroke="#3a5a1a" stroke-width="1.6" opacity=".85"/>
<path d="M44 74 c3 -3 6 -2 8 -5 M60 62 c3 -2 6 -1 8 -3 M146 70 c3 1 5 3 8 3" fill="none" stroke="#a8d070" stroke-width="1.6" stroke-linecap="round"/>
${silhouette([
  { d: 'M50 64 V54 H54 V64 Z', fill: '#f0e8d8' },
  { d: 'M42 56 C42 44 62 44 62 56 Z', fill: '#c83a2a' },
], 3.5)}
<circle cx="48" cy="51" r="1.8" fill="#fff"/><circle cx="56" cy="50" r="1.5" fill="#fff"/>
${silhouette([
  { d: 'M66 92 C50 74 30 72 26 82 C32 94 48 104 66 106 Z', fill: `url(#${g.tete})` },
  { d: 'M134 92 C150 74 170 72 174 82 C168 94 152 104 134 106 Z', fill: `url(#${g.tete})` },
  { d: 'M100 62 C126 62 140 76 140 96 C140 118 126 132 100 132 C74 132 60 118 60 96 C60 76 74 62 100 62 Z', fill: `url(#${g.tete})` },
])}
<path d="M62 92 C48 80 36 80 32 84 C38 92 50 98 62 100 Z M138 92 C152 80 164 80 168 84 C162 92 150 98 138 100 Z" fill="#c89a8a" opacity=".45"/>
<path d="M88 64 C84 52 92 46 96 54 C98 42 106 44 106 54 C110 48 116 52 112 64" fill="#3a4a40" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M76 78 C84 72 94 76 98 80 M124 78 C116 72 106 76 102 80" fill="none" stroke="${ENCRE}" stroke-width="5" stroke-linecap="round"/>
${o.blesse ? plisses(88, 112, 86) : oeil(88, 86, 4.5, '', g.iris) + oeil(112, 86, 4.5, '', g.iris)}
${silhouette([{ d: 'M100 86 C112 86 116 104 114 114 C112 124 106 128 100 128 C94 128 88 124 86 114 C84 104 88 86 100 86 Z', fill: `url(#${g.tete})` }], 4)}
<circle cx="108" cy="102" r="2.4" fill="#5e7a72" stroke="${ENCRE}" stroke-width="1"/><circle cx="92" cy="110" r="1.8" fill="#5e7a72" stroke="${ENCRE}" stroke-width="1"/>
<ellipse cx="95" cy="122" rx="2.6" ry="1.6" fill="#22322e"/><ellipse cx="105" cy="122" rx="2.6" ry="1.6" fill="#22322e"/>
<path d="M92 92 C94 90 96 90 98 90" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
<path d="M76 124 C84 134 116 134 124 124" fill="none" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round"/>
${silhouette([
  { d: 'M80 130 C78 124 79 118 83 112 C85 118 87 124 87 131 Z', fill: `url(#${g.dent})` },
  { d: 'M120 130 C122 124 121 118 117 112 C115 118 113 124 113 131 Z', fill: `url(#${g.dent})` },
], 3)}
<path d="M70 70 C80 62 92 60 100 60" fill="none" stroke="#e0f0ec" stroke-width="2.6" stroke-linecap="round" opacity=".5"/>
<path d="M40 110 C38 130 38 150 40 168" fill="none" stroke="#c8dcd8" stroke-width="2" stroke-linecap="round" opacity=".35"/>`);
}

/**
 * Le Golem : rochers ronds ajustés, tête basse sous un front en corniche, poings énormes,
 * cristaux sur les épaules, fissures et rune qui luisent, mousse.
 * @param {{blesse?: boolean}} [o]
 */
export function golem(o = {}) {
  const g = { pierre: uid('pi'), tete: uid('te'), rune: uid('ru'), cristal: uid('cr'), sombre: uid('so') };
  const p = (/** @type {string} */ d) => ({ d, fill: `url(#${g.pierre})` });
  const fente = (/** @type {string} */ d) => `<path d="${d}" fill="none" stroke="#40c8ff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".25"/><path d="${d}" fill="none" stroke="#bff0ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return gardien('Golem', rond(g.pierre, '#c4baa8', '#857a6a', '#3a342c') + rond(g.tete, '#d0c6b4', '#8a8070', '#3e3830') + rond(g.sombre, '#9a9080', '#655c50', '#2e2a24')
    + `<radialGradient id="${g.rune}"><stop offset="0" stop-color="#f0fcff"/><stop offset=".35" stop-color="#40c8ff"/><stop offset="1" stop-color="#40c8ff" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="${g.cristal}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8fbff"/><stop offset=".5" stop-color="#58c8f0"/><stop offset="1" stop-color="#1a5a8a"/></linearGradient>`, `
${ombre(88)}
${silhouette([
  { d: 'M40 64 L34 38 L46 56 L48 30 L56 58 Z', fill: `url(#${g.cristal})` },
  { d: 'M150 60 L152 34 L160 54 L170 40 L164 64 Z', fill: `url(#${g.cristal})` },
], 4)}
<path d="M38 44 L44 58 M50 36 L52 56 M154 40 L156 56" stroke="#fff" stroke-width="1.4" opacity=".8"/>
${silhouette([
  p('M64 162 C58 178 60 192 68 196 H96 C100 186 98 170 92 160 Z'),
  p('M136 162 C142 178 140 192 132 196 H104 C100 186 102 170 108 160 Z'),
  { d: 'M58 80 C76 66 124 66 142 80 C158 100 156 140 144 160 C128 174 72 174 56 160 C44 140 42 100 58 80 Z', fill: `url(#${g.sombre})` },
  p('M34 102 C26 122 24 140 30 154 L58 154 C62 138 62 118 56 102 Z'),
  p('M166 102 C174 122 176 140 170 154 L142 154 C138 138 138 118 144 102 Z'),
  p('M24 70 C32 56 64 56 72 72 C78 90 64 106 46 106 C28 106 18 88 24 70 Z'),
  p('M176 70 C168 56 136 56 128 72 C122 90 136 106 154 106 C172 106 182 88 176 70 Z'),
  p('M18 156 C12 172 20 190 40 190 C60 190 68 174 62 156 C52 148 28 148 18 156 Z'),
  p('M182 156 C188 172 180 190 160 190 C140 190 132 174 138 156 C148 148 172 148 182 156 Z'),
  { d: 'M78 50 C82 38 118 38 122 50 C128 64 124 84 114 90 H86 C76 84 72 64 78 50 Z', fill: `url(#${g.tete})` },
])}
<path d="M70 88 C80 80 120 80 130 88 C134 104 132 130 124 146 C110 156 90 156 76 146 C68 130 66 104 70 88 Z" fill="url(#${g.pierre})" opacity=".55"/>
<path d="M30 164 l8 4 M40 170 l6 8 M170 164 l-8 4 M160 170 l-6 8 M36 118 l10 4 M164 118 l-10 4" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round" opacity=".55"/>
${fente('M64 102 L72 112 L68 124')}${fente('M134 108 L128 120 L136 132')}${fente('M42 76 L50 84 L48 94')}
<circle cx="100" cy="114" r="24" fill="url(#${g.rune})" opacity="${o.blesse ? '.35' : '.85'}"/>
<path d="M100 98 V130 M88 106 L100 114 L112 106 M90 126 H110 M84 114 h4 M112 114 h4" fill="none" stroke="#f0fcff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="${o.blesse ? '.5' : '1'}"/>
<path d="M30 70 C36 62 48 60 58 62 C52 66 44 66 38 72 Z M144 62 C154 60 164 62 170 70 C162 66 154 66 148 68 Z M84 42 C94 36 108 36 118 42 C110 42 96 42 88 46 Z" fill="#6a9a3a" stroke="#3a5a1a" stroke-width="1.4"/>
<path d="M58 66 C60 76 56 84 60 92 M60 92 l-4 2 M58 80 l4 2" fill="none" stroke="#5a8a2a" stroke-width="2" stroke-linecap="round"/>
<path d="M74 58 C84 52 116 52 126 58 L124 66 C112 62 88 62 76 66 Z" fill="url(#${g.tete})" stroke="${ENCRE}" stroke-width="3" stroke-linejoin="round"/>
<path d="M82 66 H96 L94 76 H84 Z M104 66 H118 L116 76 H106 Z" fill="#120a06"/>
${o.blesse ? plisses(89, 111, 71).replace(/stroke="#1c1410"/g, 'stroke="#58a8d0"')
    : `<circle cx="89" cy="71" r="8" fill="url(#${g.rune})"/><circle cx="111" cy="71" r="8" fill="url(#${g.rune})"/><path d="M85 71 h8 M107 71 h8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`}
<path d="M88 84 L94 82 L100 85 L106 82 L112 84" fill="none" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M116 46 L112 54 L118 58" fill="none" stroke="${ENCRE}" stroke-width="1.8" stroke-linecap="round"/>
<path d="M30 74 C36 66 46 64 54 66 M134 70 C140 66 148 64 156 66 M26 160 C32 154 44 152 52 154" fill="none" stroke="#f4ecdc" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>`);
}

/** Un tube (serpent, queue, chaîne de bras) : contour d'encre puis remplissage. @param {string} d @param {string} fill @param {number} w */
const tube = (d, fill, w) => `<path d="${d}" fill="none" stroke="${ENCRE}" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/**
 * Une tête de serpent DE PROFIL au bout d'un corps (Julie : « fais-les de profil plutôt que vue
 * de haut ») : museau allongé, un seul œil à pupille fendue sous l'arcade, mâchoire, langue
 * fourchue. Tournée de a degrés (0 = vers la droite) ; vers la gauche, elle est retournée pour
 * garder l'œil en haut. ventre : couleur de la mâchoire. dort : œil fermé (battu).
 * @param {number} x @param {number} y @param {number} a @param {string} fill @param {number} [s] @param {string} [ventre] @param {boolean} [dort]
 */
const teteSerpent = (x, y, a, fill, s = 1, ventre = '#e8e0a0', dort = false) => {
  const gauche = Math.cos((a * Math.PI) / 180) < 0;
  return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s} ${gauche ? -s : s})">
${dort ? '' : `<path d="M19 2.2 L27 2.6 M27 2.6 L31 0 M27 2.6 L31 5" fill="none" stroke="#c8302a" stroke-width="1.5" stroke-linecap="round"/>`}
${silhouette([{ d: 'M-4 -6.5 C3 -9.5 10 -9.5 15 -6.5 C19 -4.5 22 -2 22 0.5 C22 3 19 4.5 15 5.2 C9 6.5 2 7.5 -4 6.5 Z', fill }], 3.4)}
<path d="M-3 3.6 C4 5.6 12 5.2 19 3.4 C16 5.6 9 7 -3 6.4 Z" fill="${ventre}"/>
<path d="M4 1.6 C9 2.2 15 2 21.5 1" fill="none" stroke="${ENCRE}" stroke-width="1.2" stroke-linecap="round"/>
<circle cx="19" cy="-2.6" r="0.9" fill="${ENCRE}"/>
${dort ? `<path d="M7 -3 C9 -1.6 11 -1.6 13 -3" fill="none" stroke="${ENCRE}" stroke-width="1.4" stroke-linecap="round"/>`
    : `<ellipse cx="10" cy="-2.8" rx="3.2" ry="2.8" fill="${ENCRE}"/><ellipse cx="10" cy="-2.8" rx="2.4" ry="2.1" fill="#ffd84a"/><path d="M10 -4.6 V-1" stroke="${ENCRE}" stroke-width="1.1"/><circle cx="9" cy="-3.6" r="0.6" fill="#fff"/>`}
<path d="M5.5 -6.4 C8 -7.6 12 -7.6 14.5 -5.6" fill="none" stroke="${ENCRE}" stroke-width="1.6" stroke-linecap="round"/>
<path d="M0 -6 C4 -7.6 8 -8 11 -7.6" fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".45"/></g>`;
};
/**
 * Un serpent : un corps (chemin) écaillé, puis sa tête dans le prolongement du dernier tronçon.
 * @param {string} d @param {string} fill @param {number} w @param {number} [s] @param {string} [ventre] @param {boolean} [dort]
 */
const serpent = (d, fill, w, s = 1, ventre, dort) => {
  const v = (d.match(/-?\d+(\.\d+)?/g) || []).map(Number);
  const [x2, y2, x, y] = v.slice(-4);
  const a = (Math.atan2(y - y2, x - x2) * 180) / Math.PI;
  return `${tube(d, fill, w)}<path d="${d}" fill="none" stroke="${ENCRE}" stroke-width="${w * 0.7}" stroke-dasharray="1.4 3.2" opacity=".22"/>`
    + `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w * 0.22}" stroke-linecap="round" opacity=".22" transform="translate(-1 -1.4)"/>${teteSerpent(x, y, a, fill, s, ventre, dort)}`;
};

/**
 * Méduse : chevelure ÉPAISSE de serpents (une masse de boucles écaillées, une douzaine de
 * serpents de profil devant et derrière), visage fin vert pâle, yeux d'or en amande à pupille
 * fendue, sourcils arqués, lèvres sombres ; chiton à une épaule, bordure grecque, fibule.
 * @param {{blesse?: boolean}} [o]
 */
export function meduse(o = {}) {
  const g = { peau: uid('pe'), robe: uid('ro'), ecaille: uid('ec'), sombre: uid('so'), iris: uid('ir'), masse: uid('ma') };
  const dos = [
    'M78 52 C66 42 58 30 44 26', 'M92 44 C86 28 90 20 100 13', 'M110 44 C118 32 128 26 138 18',
    'M124 52 C140 44 152 46 164 36', 'M70 66 C52 60 40 66 26 58', 'M132 68 C150 62 162 70 176 66',
  ];
  const devant = [
    'M72 62 C58 72 50 88 36 94', 'M128 62 C142 72 150 88 164 92', 'M70 78 C60 98 62 114 48 126',
    'M130 78 C140 98 138 114 152 124', 'M86 48 C76 34 66 34 58 38', 'M116 48 C126 34 138 36 146 42',
  ];
  return gardien('Méduse', rond(g.peau, '#e0f0d0', '#a4c898', '#5a8058') + haut(g.robe, '#3e8a86', '#123a40')
    + haut(g.ecaille, '#9ad25a', '#3a7a26') + haut(g.sombre, '#5a9a3a', '#1e4a18') + rond(g.masse, '#4a8a30', '#2a5a1e', '#0e2a0c')
    + iris(g.iris, '#fffbd0', '#f2c020', '#8a5206'), `
${ombre(64)}
${dos.map((d) => serpent(d, `url(#${g.sombre})`, 8, 0.95, '#b8c878', o.blesse)).join('')}
${silhouette([
  { d: 'M100 32 C140 32 156 62 150 94 C146 112 134 122 124 126 L76 126 C66 122 54 112 50 94 C44 62 60 32 100 32 Z', fill: `url(#${g.masse})` },
  { d: 'M100 118 C144 118 160 146 158 198 H42 C40 146 56 118 100 118 Z', fill: `url(#${g.robe})` },
  { d: 'M89 98 H111 V124 H89 Z', fill: `url(#${g.peau})` },
  { d: 'M100 46 C121 46 130 61 129 79 C128 97 116 113 100 115 C84 113 72 97 71 79 C70 61 79 46 100 46 Z', fill: `url(#${g.peau})` },
])}
<path d="M62 126 C70 120 80 118 92 120 C86 136 84 150 88 168 L58 196 H42 C42 160 48 136 62 126 Z" fill="url(#${g.peau})" stroke="${ENCRE}" stroke-width="2.6"/>
<path d="M92 120 C112 124 138 128 156 150 L158 198 H70 C80 176 86 150 92 120 Z" fill="url(#${g.robe})" stroke="${ENCRE}" stroke-width="2.6"/>
<path d="M96 134 C104 156 104 178 98 198 M118 132 C122 156 122 180 118 198 M138 140 C140 160 142 180 140 198" fill="none" stroke="#0c2a2e" stroke-width="2" opacity=".55" stroke-linecap="round"/>
<path d="M74 190 H158" stroke="#e8b84a" stroke-width="6"/><path d="M76 190 h6 v-3 h-3 v-2 h7 v5 h6 v-3 h-3 v-2 h7 v5 h6 v-3 h-3 v-2 h7 v5 h6 v-3 h-3 v-2 h7 v5 h6 v-3 h-3 v-2 h7 v5 h6 v-3 h-3 v-2 h7 v5 h6 v-3 h-3 v-2 h7 v5 h6 v-3 h-3 v-2 h7 v5 h6 v-3 h-3 v-2 h7 v5" fill="none" stroke="${ENCRE}" stroke-width="1.1"/>
<path d="M92 120 L84 132" stroke="#e8b84a" stroke-width="4" stroke-linecap="round"/>
<circle cx="86" cy="130" r="6" fill="#e8b84a" stroke="${ENCRE}" stroke-width="2"/><circle cx="86" cy="130" r="2.6" fill="#2ab09a" stroke="${ENCRE}" stroke-width="1"/>
<path d="M66 136 C62 150 60 168 62 184" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".3"/>
<path d="M72 80 C70 92 76 104 86 110 M128 80 C130 92 124 104 114 110" fill="none" stroke="#6a9468" stroke-width="2" opacity=".5" stroke-linecap="round"/>
${tube('M70 70 C68 56 78 44 92 44 C98 44 102 48 100 54 C98 48 104 42 112 44 C124 46 132 56 130 70', `url(#${g.ecaille})`, 9)}
<path d="M76 58 C80 52 86 50 90 52 M110 52 C116 50 122 54 124 58" fill="none" stroke="${ENCRE}" stroke-width="1.4" opacity=".45"/>
${devant.map((d) => serpent(d, `url(#${g.ecaille})`, 8.5, 1, '#e8e8a0', o.blesse)).join('')}
<ellipse cx="84" cy="94" rx="6" ry="3.4" fill="#7ab080" opacity=".45"/><ellipse cx="116" cy="94" rx="6" ry="3.4" fill="#7ab080" opacity=".45"/>
${o.blesse ? plisses(87, 113, 80) : `
<path d="M77 80 C81 74 91 73 96 79 C91 84 82 84 77 80 Z M123 80 C119 74 109 73 104 79 C109 84 118 84 123 80 Z" fill="${ENCRE}"/>
<path d="M79 80 C83 76 90 76 94 79.5 C90 82.5 83 82.5 79 80 Z M121 80 C117 76 110 76 106 79.5 C110 82.5 117 82.5 121 80 Z" fill="url(#${g.iris})"/>
<path d="M87 76 V83 M113 76 V83" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round"/>
<circle cx="85" cy="77.6" r="1.2" fill="#fff"/><circle cx="111" cy="77.6" r="1.2" fill="#fff"/>
<path d="M75 76 C80 71 90 70 96 75 M125 76 C120 71 110 70 104 75" fill="none" stroke="#2a4a28" stroke-width="1.6" opacity=".55"/>`}
<path d="M76 68 C82 63 90 64 95 68 M124 68 C118 63 110 64 105 68" fill="none" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round"/>
<path d="M100 82 C99 88 97 93 96 96 C98 98 102 98 104 96" fill="none" stroke="#4a7048" stroke-width="1.8" stroke-linecap="round"/>
<path d="M89 104 C94 101 98 102 100 103 C102 102 106 101 111 104 C106 108 94 108 89 104 Z" fill="#6a2a4a" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>
<path d="M90 104 C96 105 104 105 110 104" stroke="${ENCRE}" stroke-width="1.2" fill="none"/>
<path d="M110 104 C112 103 113 101 113 100" stroke="${ENCRE}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
<path d="M84 54 C90 50 98 49 104 50" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".45"/>
<path d="M80 60 C84 56 90 56 94 57" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".35"/>`);
}

/**
 * Un corps de fauve ASSIS, de face (Julie : « je n'aime pas les corps ») : cuisses repliées sur
 * les côtés, poitrail, deux pattes avant droites aux doigts griffus, muscles et poitrail clair.
 * @param {string} fill @param {string} clair  poitrail @param {string} [ombreCuisse]
 */
const corpsAssis = (fill, clair, ombreCuisse = '#000', pattes = true) => `${silhouette([
  { d: 'M44 198 C26 194 22 162 38 146 C52 134 72 140 76 160 L78 198 Z', fill },
  { d: 'M156 198 C174 194 178 162 162 146 C148 134 128 140 124 160 L122 198 Z', fill },
  { d: 'M100 100 C134 100 152 122 150 152 C148 174 138 190 130 198 H70 C62 190 52 174 50 152 C48 122 66 100 100 100 Z', fill },
  ...(pattes ? [
    { d: 'M68 138 C62 158 64 178 64 190 L92 190 C92 174 94 158 94 142 Z', fill },
    { d: 'M132 138 C138 158 136 178 136 190 L108 190 C108 174 106 158 106 142 Z', fill },
    { d: 'M60 186 C60 178 70 176 78 177 C88 177 96 180 96 188 C96 196 88 199 78 199 C68 199 60 196 60 186 Z', fill },
    { d: 'M140 186 C140 178 130 176 122 177 C112 177 104 180 104 188 C104 196 112 199 122 199 C132 199 140 196 140 186 Z', fill },
  ] : []),
], 6)}
<path d="M38 150 C48 146 58 150 64 160 M162 150 C152 146 142 150 136 160" fill="none" stroke="${ombreCuisse}" stroke-width="2.4" opacity=".35" stroke-linecap="round"/>
<path d="M100 112 C116 112 124 124 122 142 C120 160 110 170 100 172 C90 170 80 160 78 142 C76 124 84 112 100 112 Z" fill="${clair}" opacity=".9"/>
<path d="M86 130 l4 6 l4 -6 M106 130 l4 6 l4 -6 M92 150 l4 6 l4 -6 M100 150 l4 6 l4 -6" fill="none" stroke="${ombreCuisse}" stroke-width="1.6" opacity=".3"/>
${pattes ? `<path d="M72 146 C70 160 70 172 72 182 M128 146 C130 160 130 172 128 182" fill="none" stroke="${ombreCuisse}" stroke-width="2.4" opacity=".35" stroke-linecap="round"/>
<path d="M72 192 V197 M80 191 V198 M88 192 V197 M112 192 V197 M120 191 V198 M128 192 V197" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<path d="M68 199 l-2 4 M76 200 l0 4 M84 200 l2 4 M116 200 l-2 4 M124 200 l0 4 M132 199 l2 4" stroke="#f4ecd8" stroke-width="2.6" stroke-linecap="round"/>` : ''}
<path d="M60 116 C66 108 76 104 86 103" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".3"/>`;

/** Une tête de chien de garde, de face, autour de (0, 0) : crâne et oreilles dressées, joues
 * ébouriffées, museau allongé qui grogne (babines retroussées, crocs, langue).
 * @param {Record<string,string>} g @param {boolean} [blesse] */
const teteChien = (g, blesse) => `${silhouette([
  { d: 'M-17 -14 L-28 -46 L-3 -26 Z', fill: `url(#${g.tete})` },
  { d: 'M17 -14 L28 -46 L3 -26 Z', fill: `url(#${g.tete})` },
  { d: 'M-26 -2 L-38 6 L-28 10 L-36 20 L-16 22 Z', fill: `url(#${g.tete})` },
  { d: 'M26 -2 L38 6 L28 10 L36 20 L16 22 Z', fill: `url(#${g.tete})` },
  { d: 'M0 -30 C20 -30 30 -16 30 0 C30 10 24 16 18 20 L-18 20 C-24 16 -30 10 -30 0 C-30 -16 -20 -30 0 -30 Z', fill: `url(#${g.tete})` },
], 6)}
<path d="M-17 -17 L-24 -38 L-7 -25 Z M17 -17 L24 -38 L7 -25 Z" fill="#7a3a34" opacity=".75"/>
<path d="M-6 -30 L0 -22 L6 -30" fill="none" stroke="${ENCRE}" stroke-width="1.6" opacity=".5"/>
${silhouette([{ d: 'M0 -6 C13 -6 19 4 19 14 C19 24 11 31 0 31 C-11 31 -19 24 -19 14 C-19 4 -13 -6 0 -6 Z', fill: `url(#${g.museau})` }], 4)}
<path d="M-6 0 C-4 -2 4 -2 6 0" fill="none" stroke="${ENCRE}" stroke-width="1.4" opacity=".5"/>
<path d="M-8 5 C-8 1 8 1 8 5 C8 9 3 12 0 12 C-3 12 -8 9 -8 5 Z" fill="${ENCRE}"/><ellipse cx="-3" cy="4" rx="2.4" ry="1.3" fill="#fff" opacity=".5"/>
<path d="M0 12 V16" stroke="${ENCRE}" stroke-width="1.6"/>
${blesse ? `<path d="M-10 22 C-4 19 4 19 10 22" fill="none" stroke="${ENCRE}" stroke-width="2.4" stroke-linecap="round"/><path d="M4 22 C6 27 10 27 10 23" fill="#e06a7a" stroke="${ENCRE}" stroke-width="1.4"/>`
    : `<path d="M-14 17 C-8 14 8 14 14 17 L11 27 C6 31 -6 31 -11 27 Z" fill="#5a0a12" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
<path d="M-7 27 C-4 23 4 23 7 27 C4 30 -4 30 -7 27 Z" fill="#e06a7a"/>
<path d="M-12 17 l2.4 7 l2.4 -6 M12 17 l-2.4 7 l-2.4 -6 M-5 16 l1.6 3 l1.6 -3 M5 16 l-1.6 3 l-1.6 -3" fill="#fff" stroke="${ENCRE}" stroke-width="1.1" stroke-linejoin="round"/>
<path d="M-9 28 l1.6 -3.6 l1.6 3.6 M9 28 l-1.6 -3.6 l-1.6 3.6" fill="#fff" stroke="${ENCRE}" stroke-width="1"/>`}
${blesse ? plisses(-11, 11, -10) : `${oeil(-11, -10, 4.6, '', g.iris)}${oeil(11, -10, 4.6, '', g.iris)}<path d="M-20 -19 L-5 -13 M20 -19 L5 -13" stroke="${ENCRE}" stroke-width="3.6" stroke-linecap="round"/>`}
<path d="M-18 -24 C-12 -28 -4 -30 2 -30" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".35"/>`;

/**
 * Cerbère : trois têtes de chien sur TROIS COUS qui partent des épaules (Julie : les têtes
 * « volaient sur le côté »), colliers à pointes, corps assis, queue de serpent.
 * @param {{blesse?: boolean}} [o]
 */
export function cerbere(o = {}) {
  const g = { poil: uid('po'), tete: uid('te'), museau: uid('mu'), iris: uid('ir'), ecaille: uid('ec') };
  const poil = `url(#${g.poil})`;
  const collier = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ w) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="${-w / 2}" y="-5" width="${w}" height="10" rx="4" fill="#3a2418" stroke="${ENCRE}" stroke-width="2.4"/>${
    [-0.32, -0.1, 0.12, 0.34].map((f) => `<path d="M${f * w - 4} 5 l4 8 l4 -8 Z" fill="#d8dce0" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>`).join('')}<circle cx="0" cy="0" r="2.4" fill="#e0b040" stroke="${ENCRE}" stroke-width="1"/></g>`;
  return gardien('Cerbère', rond(g.poil, '#6e544a', '#3c2824', '#160c0a') + rond(g.tete, '#7e6054', '#46322c', '#180e0c') + rond(g.museau, '#a48474', '#6e4e42', '#3a2620')
    + iris(g.iris, '#fff0a0', '#ff5a10', '#7a0e04') + haut(g.ecaille, '#7a9a40', '#2e4a1a'), `
${ombre(86)}
${serpent('M146 192 C170 196 190 188 190 168 C190 156 184 146 178 136', `url(#${g.ecaille})`, 9, 1.1, '#d8e0a0', o.blesse)}
${corpsAssis(poil, '#8a6a5a', '#0e0806')}
${silhouette([
  { d: 'M86 126 C70 118 56 106 44 92 L58 72 C66 86 78 98 94 106 Z', fill: poil },
  { d: 'M114 126 C130 118 144 106 156 92 L142 72 C134 86 122 98 106 106 Z', fill: poil },
  { d: 'M82 122 C82 102 84 88 86 72 L114 72 C116 88 118 102 118 122 Z', fill: poil },
], 6)}
<path d="M62 92 C68 100 76 106 84 110 M138 92 C132 100 124 106 116 110 M92 84 C92 96 92 106 94 116 M108 84 C108 96 108 106 106 116" fill="none" stroke="#0e0806" stroke-width="2" opacity=".35" stroke-linecap="round"/>
${collier(62, 106, 32, 30)}${collier(138, 106, -32, 30)}
<g transform="translate(46 76) rotate(-16) scale(.8)">${teteChien(g, o.blesse)}</g>
<g transform="translate(154 76) rotate(16) scale(.8)">${teteChien(g, o.blesse)}</g>
${collier(100, 100, 0, 36)}
<g transform="translate(100 56) scale(.92)">${teteChien(g, o.blesse)}</g>`);
}

/**
 * Une crinière en mèches irrégulières autour de (0, 0) (pas un soleil en zigzag).
 * @param {number} rx @param {number} ry @param {number} n @param {number} [dec] décalage des mèches
 */
const criniere = (rx, ry, n, dec = 0) => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = ((i + dec) / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 0.5 + dec) / n) * 2 * Math.PI - Math.PI / 2, a2 = ((i + 1 + dec) / n) * 2 * Math.PI - Math.PI / 2;
    const k = 1 + 0.12 * Math.sin(i * 2.7), c = 0.72;
    const p = (/** @type {number} */ a, /** @type {number} */ r) => `${(Math.cos(a) * rx * r).toFixed(1)} ${(Math.sin(a) * ry * r).toFixed(1)}`;
    d += `${i ? '' : `M${p(a0, c)} `}C${p(a0 + 0.1, 0.95)} ${p(a1 - 0.25, 1.05 * k)} ${p(a1 + 0.08, k)} C${p(a1 - 0.05, 0.9)} ${p(a2 - 0.05, 0.8)} ${p(a2, c)} `;
  }
  return d + 'Z';
};
/** Une tête de lion de face autour de (0, 0) : crinière en deux couches, oreilles rondes, nez
 * large, babines gonflées, rugissement aux crocs. @param {Record<string,string>} g @param {boolean} [blesse] */
const teteLion = (g, blesse) => `${silhouette([{ d: criniere(48, 46, 15), fill: `url(#${g.criniere})` }], 6)}
<path d="${criniere(40, 38, 13, 0.4)}" fill="url(#${g.meche})" opacity=".9"/>
${silhouette([
  { d: 'M-24 -20 C-30 -30 -20 -36 -14 -28 Z', fill: `url(#${g.tete})` },
  { d: 'M24 -20 C30 -30 20 -36 14 -28 Z', fill: `url(#${g.tete})` },
  { d: 'M0 -27 C18 -27 26 -14 26 2 C26 14 20 24 12 28 L-12 28 C-20 24 -26 14 -26 2 C-26 -14 -18 -27 0 -27 Z', fill: `url(#${g.tete})` },
], 5)}
<path d="M-6 -24 C-4 -14 -6 -4 -7 4 L7 4 C6 -4 4 -14 6 -24" fill="#fff" opacity=".18"/>
<path d="M-6 -20 L0 -14 L6 -20 M-4 -14 L0 -10 L4 -14" fill="none" stroke="${ENCRE}" stroke-width="1.4" opacity=".35"/>
<path d="M-13 14 C-15 6 -8 2 0 6 C8 2 15 6 13 14 C11 20 4 20 0 17 C-4 20 -11 20 -13 14 Z" fill="#f4e4c0" stroke="${ENCRE}" stroke-width="2"/>
<g fill="${ENCRE}" opacity=".55"><circle cx="-8" cy="11" r="1"/><circle cx="-5" cy="14" r="1"/><circle cx="-10" cy="15" r="1"/><circle cx="8" cy="11" r="1"/><circle cx="5" cy="14" r="1"/><circle cx="10" cy="15" r="1"/></g>
<path d="M-9 3 C-9 -1 9 -1 9 3 C9 7 3 10 0 11 C-3 10 -9 7 -9 3 Z" fill="#5a2a22" stroke="${ENCRE}" stroke-width="1.8"/><ellipse cx="-3" cy="2" rx="2.6" ry="1.2" fill="#fff" opacity=".5"/>
${blesse ? `<path d="M-8 23 C-3 20 3 20 8 23" fill="none" stroke="${ENCRE}" stroke-width="2.4" stroke-linecap="round"/>`
    : `<path d="M-11 19 C-6 17 6 17 11 19 C9 28 -9 28 -11 19 Z" fill="#5a0a12" stroke="${ENCRE}" stroke-width="2"/><path d="M-6 25 C-2 22 2 22 6 25 C2 27 -2 27 -6 25 Z" fill="#e06a7a"/>
<path d="M-9 19 l2 6 l2 -5 M9 19 l-2 6 l-2 -5" fill="#fff" stroke="${ENCRE}" stroke-width="1.1" stroke-linejoin="round"/>`}
${blesse ? plisses(-10, 10, -8) : `${oeil(-10, -8, 4.8, '', g.iris)}${oeil(10, -8, 4.8, '', g.iris)}<path d="M-19 -15 L-4 -11 M19 -15 L4 -11" stroke="${ENCRE}" stroke-width="3.6" stroke-linecap="round"/>`}
<path d="M-18 -18 C-12 -24 -4 -26 2 -26" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".4"/>`;

/**
 * La Chimère : lion assis, rugissant ; une tête de CHÈVRE de profil sur son propre cou qui sort
 * de l'épaule (cornes annelées, barbiche, pupille en fente horizontale) ; la queue est un serpent.
 * @param {{blesse?: boolean}} [o]
 */
export function chimere(o = {}) {
  const g = { poil: uid('po'), tete: uid('te'), criniere: uid('cr'), meche: uid('me'), iris: uid('ir'), chevre: uid('ch'), corne: uid('co'), ecaille: uid('ec') };
  const chevre = `url(#${g.chevre})`;
  return gardien('Chimère', rond(g.poil, '#e8b25a', '#b4762a', '#5a3410') + rond(g.tete, '#f4c470', '#c88a3a', '#7a4a16')
    + rond(g.criniere, '#b4582a', '#7a3014', '#3a1406') + rond(g.meche, '#d8823a', '#a4521e', '#6a2a0e') + iris(g.iris, '#fff8c0', '#f0a020', '#7a3a04')
    + rond(g.chevre, '#d8d0c4', '#9a8e80', '#4a4038') + `<linearGradient id="${g.corne}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a3a2a"/><stop offset=".6" stop-color="#a89070"/><stop offset="1" stop-color="#f0e4c8"/></linearGradient>`
    + haut(g.ecaille, '#8ac050', '#2e5a1a'), `
${ombre(86)}
${serpent('M150 190 C178 194 194 176 188 152 C184 136 172 128 168 112', `url(#${g.ecaille})`, 9, 1.15, '#e0e8a8', o.blesse)}
${silhouette([{ d: 'M84 122 C68 112 54 96 44 74 L62 60 C68 78 80 94 98 104 Z', fill: chevre }], 6)}
<path d="M60 80 C66 92 74 100 84 106" fill="none" stroke="#4a4038" stroke-width="2" opacity=".35"/>
<g transform="translate(40 50) scale(-1.2 1.2)">
${silhouette([
  { d: 'M-2 -12 C-8 -30 -30 -34 -38 -20 C-42 -10 -36 -2 -28 -4 C-32 -12 -28 -22 -18 -20 C-12 -18 -10 -14 -8 -10 Z', fill: `url(#${g.corne})` },
  { d: 'M-12 -4 C-22 -2 -30 4 -32 9 C-24 11 -16 7 -10 2 Z', fill: chevre },
  { d: 'M-14 -10 C-6 -16 8 -14 16 -6 C22 0 27 8 27 14 C27 20 21 22 16 20 C10 18 2 14 -4 12 C-12 10 -18 4 -18 -2 C-18 -6 -16 -8 -14 -10 Z', fill: chevre },
  { d: 'M12 19 C13 27 10 34 5 39 C3 31 4 25 6 19 Z', fill: '#c8beb0' },
], 4.5)}
<path d="M-30 -18 l4 4 M-34 -12 l5 2 M-22 -26 l2 5 M-14 -26 l0 5" stroke="${ENCRE}" stroke-width="1.6" opacity=".6"/>
${o.blesse ? `<path d="M2 -6 l6 4 l-6 4" fill="none" stroke="${ENCRE}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<ellipse cx="5" cy="-3" rx="5" ry="4.2" fill="${ENCRE}"/><ellipse cx="5" cy="-3" rx="3.8" ry="3.2" fill="#ffd24a"/><rect x="2.4" y="-4" width="5.2" height="2" rx="1" fill="${ENCRE}"/><circle cx="3.6" cy="-4.6" r=".8" fill="#fff"/>`}
<path d="M-2 -9 L10 -6" stroke="${ENCRE}" stroke-width="2.4" stroke-linecap="round"/>
<ellipse cx="23" cy="11" rx="1.8" ry="1.2" fill="${ENCRE}"/><path d="M14 16 C18 17 22 17 26 16" fill="none" stroke="${ENCRE}" stroke-width="1.6" stroke-linecap="round"/>
<path d="M-8 -12 C0 -16 8 -14 14 -8" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".5"/></g>
${corpsAssis(`url(#${g.poil})`, '#f4d8a0', '#3a2008')}
<g transform="translate(100 64)">${teteLion(g, o.blesse)}</g>`);
}

/**
 * La Sorcière : tête de trois quarts pour que son nez CROCHU se voie (de face, on aurait dit un
 * doigt) : long nez busqué qui pique vers le bas, verrue, menton en galoche, sourire à une dent,
 * cheveux gris en broussaille ; grand chapeau tordu à boucle ; elle touille son chaudron fumant.
 * @param {{blesse?: boolean}} [o]
 */
export function sorciere(o = {}) {
  const g = { peau: uid('pe'), robe: uid('ro'), chapeau: uid('ch'), fer: uid('fe'), potion: uid('po'), iris: uid('ir'), bois: uid('bo') };
  const peau = `url(#${g.peau})`;
  return gardien('Sorcière', rond(g.peau, '#d4e6a8', '#98b46e', '#4e6a34') + haut(g.robe, '#5e3c82', '#22123a') + haut(g.chapeau, '#40304e', '#120a1a')
    + rond(g.fer, '#5a5a64', '#2e2e36', '#0c0c10') + rond(g.potion, '#e4ffa0', '#6ae040', '#1a7a24') + iris(g.iris, '#ffffc8', '#e8c820', '#6a5006') + haut(g.bois, '#a8743e', '#5a3410'), `
${ombre(82)}
<path d="M70 112 C64 92 74 80 66 66 M134 112 C140 92 130 82 138 66" fill="none" stroke="#c8ffa0" stroke-width="6" stroke-linecap="round" opacity=".18"/>
${silhouette([
  { d: 'M66 42 C48 64 54 96 40 118 C50 118 58 112 62 104 C60 116 64 122 70 124 C72 110 70 98 72 86 Z', fill: '#9a9aa4' },
  { d: 'M124 42 C142 62 138 94 150 114 C140 114 132 108 128 100 C130 110 126 118 120 120 C118 106 120 94 118 84 Z', fill: '#9a9aa4' },
  { d: 'M96 96 C136 96 152 118 154 150 H42 C44 118 58 96 96 96 Z', fill: `url(#${g.robe})` },
  { d: 'M66 110 C56 120 58 134 70 140 L82 132 C76 128 74 120 78 114 Z', fill: `url(#${g.robe})` },
  { d: 'M130 108 C144 112 150 124 144 136 L130 132 C134 124 132 118 124 116 Z', fill: `url(#${g.robe})` },
  { d: 'M68 50 C66 64 66 72 70 80 C76 94 88 104 100 108 C106 110 112 108 114 104 C116 98 120 94 122 88 C126 80 128 72 128 62 C128 48 116 40 98 40 C82 40 70 42 68 50 Z', fill: peau },
  { d: 'M62 66 C56 60 52 66 56 74 C58 78 62 80 66 80 Z', fill: peau },
])}
${o.blesse ? '' : '<path d="M108 104 C110 108 112 112 110 116" stroke="#4e6a34" stroke-width="2" fill="none"/>'}
${tube('M150 66 C140 92 124 118 108 146', `url(#${g.bois})`, 5)}
${silhouette([{ d: 'M106 144 C100 150 98 156 104 160 C110 160 114 154 112 148 Z', fill: `url(#${g.bois})` }], 4)}
${silhouette([{ d: 'M70 130 C76 124 86 124 90 130 C92 136 86 140 78 140 C72 140 68 136 70 130 Z', fill: peau }, { d: 'M128 118 C134 112 142 114 144 120 C146 126 140 130 134 130 C128 130 126 124 128 118 Z', fill: peau }], 4)}
<path d="M72 128 l-6 -4 M78 126 l-4 -6 M126 118 l-6 -2 M130 114 l-3 -6" stroke="${ENCRE}" stroke-width="2.4" stroke-linecap="round"/>
<path d="M90 128 C110 118 120 104 130 96" fill="none" stroke="${ENCRE}" stroke-width="8" stroke-linecap="round"/><path d="M90 128 C110 118 120 104 130 96" fill="none" stroke="#3e2462" stroke-width="5" stroke-linecap="round"/>
<g transform="translate(0 -9)">${silhouette([
  { d: 'M40 52 C56 40 140 36 162 46 C150 58 54 64 40 52 Z', fill: `url(#${g.chapeau})` },
  { d: 'M66 48 C70 36 78 28 86 22 C94 16 104 14 114 18 C122 22 128 28 134 36 C124 30 116 28 110 30 C106 34 110 42 122 48 Z', fill: `url(#${g.chapeau})` },
])}
<path d="M68 44 C86 40 106 40 122 44 L122 36 C106 34 86 34 70 38 Z" fill="#8a3a8a" stroke="${ENCRE}" stroke-width="2"/>
<rect x="88" y="34" width="12" height="11" rx="1.5" fill="none" stroke="#f0d040" stroke-width="2.6"/>
<path d="M96 22 l7 1 l-2 6 l-6 -1 Z" fill="#5a4a2a" stroke="${ENCRE}" stroke-width="1.2"/>
</g>
<path d="M52 54 C70 58 120 56 150 48" fill="none" stroke="#6a5a7a" stroke-width="1.8" opacity=".6"/>
<path d="M62 56 C56 72 58 90 48 110 M66 70 C64 86 66 100 64 116 M128 56 C134 72 134 90 144 108 M124 70 C126 86 124 100 124 114" fill="none" stroke="#5a5a66" stroke-width="1.6" opacity=".7" stroke-linecap="round"/>
${o.blesse ? plisses(83, 109, 64) : `${oeil(83, 64, 5.6, '', g.iris)}${oeil(109, 63, 4.8, '', g.iris)}
<path d="M72 54 L91 59 M120 53 L103 58" stroke="${ENCRE}" stroke-width="3.6" stroke-linecap="round"/>
<path d="M76 73 C80 75 86 75 90 73" fill="none" stroke="#4e6a34" stroke-width="1.6" opacity=".7"/>`}
${silhouette([{ d: 'M98 66 C101 72 106 77 112 80 C119 82 124 87 122 93 C120 96 116 95 114 92 C110 91 105 90 103 86 C100 80 99 74 98 66 Z', fill: peau }], 3.6)}
<path d="M108 78 C110 81 109 83 107 84" fill="none" stroke="#4e6a34" stroke-width="1.6" stroke-linecap="round"/>
<path d="M104 88 C106 90 110 90 112 89" fill="none" stroke="${ENCRE}" stroke-width="1.6" stroke-linecap="round"/>
<circle cx="114" cy="83" r="3" fill="#8aa858" stroke="${ENCRE}" stroke-width="1.3"/><circle cx="113" cy="82" r="1" fill="#e8ffd0" opacity=".8"/>
<path d="M106 78 C110 79 114 80 117 82" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>
${o.blesse ? `<path d="M82 99 C88 97 94 101 100 98 C104 101 108 99 110 101" fill="none" stroke="${ENCRE}" stroke-width="2.6" stroke-linecap="round"/>`
    : `<path d="M80 96 C88 104 102 106 112 100 C104 100 90 100 80 96 Z" fill="#3a1424" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/><path d="M94 101 l1 4 l3 -3.6 Z" fill="#f4ecc0" stroke="${ENCRE}" stroke-width="1"/>`}
<path d="M78 46 C84 43 92 43 98 44" fill="none" stroke="#f0ffd8" stroke-width="2" stroke-linecap="round" opacity=".45"/>
${silhouette([
  { d: 'M36 146 H164 C168 176 152 196 100 196 C48 196 32 176 36 146 Z', fill: `url(#${g.fer})` },
  { d: 'M30 140 H170 C172 146 170 152 164 152 H36 C30 152 28 146 30 140 Z', fill: `url(#${g.fer})` },
], 6)}
<ellipse cx="100" cy="144" rx="62" ry="5" fill="url(#${g.potion})"/>
<path d="M60 128 C56 116 64 108 60 96 M140 130 C146 118 136 110 142 98" fill="none" stroke="#c8ffa0" stroke-width="3" stroke-linecap="round" opacity=".35"/>
<g fill="url(#${g.potion})" stroke="${ENCRE}" stroke-width="2"><circle cx="66" cy="136" r="7"/><circle cx="84" cy="132" r="9"/><circle cx="126" cy="136" r="6"/><circle cx="142" cy="134" r="8"/><circle cx="74" cy="120" r="4"/></g>
<g fill="#fff" opacity=".6"><circle cx="63" cy="133" r="2"/><circle cx="81" cy="128" r="2.6"/><circle cx="139" cy="131" r="2.4"/></g>
<path d="M50 166 C70 172 130 172 150 166" fill="none" stroke="#7a7a86" stroke-width="2" opacity=".6"/>
<path d="M46 156 C48 166 54 174 62 178" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".3"/>`);
}

/**
 * Le Fantôme : un spectre qui hurle, corps translucide qui s'effile en volutes, bras levés aux
 * mains crochues, orbites creuses où brûle une lueur bleue, bouche ouverte en long cri ; menotte
 * et chaîne au poignet, boulet qui pend ; halo et traînées de brume.
 * @param {{blesse?: boolean}} [o]
 */
export function fantome(o = {}) {
  const g = { drap: uid('dr'), lueur: uid('lu'), fer: uid('fe'), iris: uid('ir'), bouche: uid('bo') };
  const drap = `url(#${g.drap})`;
  return gardien('Fantôme', `<radialGradient id="${g.drap}" cx=".42" cy=".28" r=".9"><stop offset="0" stop-color="#ffffff" stop-opacity=".98"/><stop offset=".55" stop-color="#d4e2f6" stop-opacity=".93"/><stop offset="1" stop-color="#7a92c4" stop-opacity=".8"/></radialGradient>`
    + `<radialGradient id="${g.lueur}"><stop offset="0" stop-color="#b8e0ff" stop-opacity=".5"/><stop offset="1" stop-color="#b8e0ff" stop-opacity="0"/></radialGradient>`
    + rond(g.fer, '#a0a6b0', '#5a6068', '#22262c') + iris(g.iris, '#ffffff', '#70e0ff', '#1060c0') + rond(g.bouche, '#1a2a5a', '#0c1430', '#04060e'), `
<ellipse cx="100" cy="96" rx="96" ry="92" fill="url(#${g.lueur})"/>
<ellipse cx="100" cy="202" rx="40" ry="5" fill="#000" opacity=".25"/>
<path d="M60 186 C70 192 84 192 92 186 M110 192 C122 196 136 194 146 186" fill="none" stroke="#c8dcf4" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>
${silhouette([
  { d: 'M66 86 C50 76 36 58 32 36 C40 40 46 40 50 34 C54 46 62 56 76 62 Z', fill: drap },
  { d: 'M134 86 C150 76 164 58 168 36 C160 40 154 40 150 34 C146 46 138 56 124 62 Z', fill: drap },
  { d: 'M100 22 C140 22 156 52 152 90 C150 114 142 132 132 148 C124 160 128 174 140 184 C122 188 108 180 102 168 C96 180 80 186 64 180 C76 172 78 158 72 146 C60 128 50 110 48 88 C46 52 62 22 100 22 Z', fill: drap },
], 6)}
<path d="M38 32 l-6 -8 M44 32 l-2 -10 M50 34 l4 -9 M162 32 l6 -8 M156 32 l2 -10 M150 34 l-4 -9" stroke="${ENCRE}" stroke-width="7" stroke-linecap="round"/>
<path d="M38 32 l-6 -8 M44 32 l-2 -10 M50 34 l4 -9 M162 32 l6 -8 M156 32 l2 -10 M150 34 l-4 -9" stroke="#e8f0ff" stroke-width="3.4" stroke-linecap="round"/>
<path d="M72 146 C84 154 116 154 132 146 M64 116 C80 126 122 126 140 116" fill="none" stroke="#8aa0cc" stroke-width="2" opacity=".55" stroke-linecap="round"/>
<path d="M60 52 C66 36 80 28 94 28" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
<path d="M40 44 C44 54 52 62 60 66" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
${o.blesse ? plisses(84, 116, 66) : `
<path d="M72 66 C72 56 80 52 88 56 C94 60 94 72 86 76 C78 78 72 74 72 66 Z M128 66 C128 56 120 52 112 56 C106 60 106 72 114 76 C122 78 128 74 128 66 Z" fill="url(#${g.bouche})" stroke="${ENCRE}" stroke-width="2.4"/>
<circle cx="83" cy="66" r="4.6" fill="url(#${g.iris})"/><circle cx="117" cy="66" r="4.6" fill="url(#${g.iris})"/><circle cx="81.6" cy="64.4" r="1.4" fill="#fff"/><circle cx="115.6" cy="64.4" r="1.4" fill="#fff"/>
<path d="M70 52 L90 58 M130 52 L110 58" stroke="${ENCRE}" stroke-width="3.4" stroke-linecap="round"/>`}
${o.blesse ? `<path d="M88 96 C94 92 106 92 112 96 C106 100 94 100 88 96 Z" fill="url(#${g.bouche})" stroke="${ENCRE}" stroke-width="2.2"/>`
    : `<path d="M100 84 C112 84 116 96 114 108 C112 120 106 126 100 126 C94 126 88 120 86 108 C84 96 88 84 100 84 Z" fill="url(#${g.bouche})" stroke="${ENCRE}" stroke-width="2.6"/>
<path d="M92 118 C96 114 104 114 108 118 C106 122 94 122 92 118 Z" fill="#3a5a9a" opacity=".7"/>`}
${tube('M146 80 C152 104 150 124 144 140 C140 150 142 160 148 168', `url(#${g.fer})`, 3)}
<path d="M146 80 C152 104 150 124 144 140 C140 150 142 160 148 168" fill="none" stroke="#e8eef4" stroke-width="1.2" stroke-dasharray="3 3" opacity=".6"/>
<rect x="136" y="70" width="20" height="10" rx="3" fill="url(#${g.fer})" stroke="${ENCRE}" stroke-width="2.6"/>
${silhouette([{ d: ell(150, 180, 14, 13), fill: `url(#${g.fer})` }], 5)}
<path d="M143 174 C145 170 149 168 153 168" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
<path d="M30 120 C40 116 46 120 52 114 M152 118 C160 112 168 116 176 110 M20 150 C30 146 38 150 46 144" fill="none" stroke="#c8dcf4" stroke-width="2" stroke-linecap="round" opacity=".4"/>`);
}

/**
 * Le Basilic, roi des serpents, DE PROFIL (Julie : pas vu de haut) : le corps enroulé au sol, le
 * cou dressé en S, une grande tête qui siffle gueule ouverte (crochets, langue fourchue), œil
 * d'or à pupille fendue sous une arcade, couronne d'or, crête ; ventre en écailles claires.
 * @param {{blesse?: boolean}} [o]
 */
export function basilic(o = {}) {
  const g = { ecaille: uid('ec'), tete: uid('te'), ventre: uid('ve'), or: uid('or'), iris: uid('ir'), gueule: uid('gu') };
  const corps = 'M106 72 C126 74 136 92 126 112 C114 132 82 128 74 146 C66 162 78 180 104 184 C130 188 160 180 162 164 C164 148 140 142 120 148';
  return gardien('Basilic', haut(g.ecaille, '#8ad04a', '#2a6a1a') + rond(g.tete, '#a0dc5a', '#4a8a2a', '#1a3e0e') + haut(g.ventre, '#f4f0b0', '#c8b860')
    + haut(g.or, '#ffe88a', '#c08a1a') + iris(g.iris, '#fffbc0', '#f0c020', '#8a5206') + rond(g.gueule, '#c8304a', '#7a0a1e', '#3a0008'), `
${ombre(78)}
${tube('M120 148 C108 152 104 164 116 170 C130 176 150 172 172 160 C182 154 188 146 192 136', `url(#${g.ecaille})`, 10)}
${tube(corps, `url(#${g.ecaille})`, 24)}
<path d="${corps}" fill="none" stroke="url(#${g.ventre})" stroke-width="9" stroke-linecap="round" transform="translate(-4 5)" opacity=".85"/>
<path d="${corps}" fill="none" stroke="#a08a30" stroke-width="9" stroke-dasharray="1.4 6" transform="translate(-4 5)" opacity=".55"/>
<path d="${corps}" fill="none" stroke="${ENCRE}" stroke-width="18" stroke-dasharray="2 9" opacity=".18"/>
<path d="${corps}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".25" transform="translate(3 -6)"/>
<path d="M76 150 C84 138 100 134 112 128" fill="none" stroke="#1a3e0e" stroke-width="2" opacity=".4"/>
<g transform="translate(84 64) scale(-1.4 1.4)">
<path d="M-12 -18 L-8 -30 L-2 -21 L4 -33 L9 -21 L15 -30 L17 -16 Z" fill="url(#${g.or})" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
<circle cx="4" cy="-26" r="2.2" fill="#e8304a" stroke="${ENCRE}" stroke-width="1"/>
<path d="M-24 -10 L-32 -18 L-28 -6 L-36 -8 L-28 2 Z" fill="#c8402a" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
${o.blesse ? '' : `<path d="M38 12 L50 12 M50 12 L56 7 M50 12 L56 17" fill="none" stroke="#e8304a" stroke-width="2.2" stroke-linecap="round"/>`}
${silhouette([
  { d: o.blesse ? 'M-22 4 C-8 6 8 8 20 8 C30 8 36 10 38 12 C28 16 10 16 -6 16 C-16 16 -22 12 -22 4 Z'
    : 'M-22 6 C-8 8 6 8 14 12 C24 16 32 22 36 28 C24 28 8 24 -4 22 C-14 20 -22 14 -22 6 Z', fill: `url(#${g.tete})` },
  { d: 'M-24 -10 C-10 -20 14 -20 28 -10 C36 -6 40 -2 40 3 C30 6 20 6 10 6 C0 6 -12 8 -24 8 Z', fill: `url(#${g.tete})` },
], 4)}
${o.blesse ? '' : `<path d="M10 6 L40 3 L36 28 C28 20 20 14 10 8 Z" fill="url(#${g.gueule})" stroke="${ENCRE}" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M30 4 L32 13 L34 4 M20 5 L21.4 10 L23 5" fill="#fff" stroke="${ENCRE}" stroke-width="1" stroke-linejoin="round"/>`}
<path d="M-20 10 C-6 12 8 12 14 14" fill="none" stroke="#f4f0b0" stroke-width="2" opacity=".7"/>
<ellipse cx="34" cy="-4" rx="1.6" ry="1" fill="${ENCRE}"/>
${o.blesse ? `<path d="M8 -9 l5 3 l-5 3 M20 -9 l-5 3 l5 3" fill="none" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<ellipse cx="14" cy="-7" rx="6" ry="5" fill="${ENCRE}"/><ellipse cx="14" cy="-7" rx="4.6" ry="3.8" fill="url(#${g.iris})"/><path d="M14 -10.4 V-3.6" stroke="${ENCRE}" stroke-width="1.8" stroke-linecap="round"/><circle cx="12.4" cy="-8.4" r="1" fill="#fff"/>`}
<path d="M4 -14 C10 -16 20 -15 26 -10" fill="none" stroke="${ENCRE}" stroke-width="2.6" stroke-linecap="round"/>
<path d="M-14 -12 C-6 -16 4 -17 12 -16" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>
<path d="M-18 -4 l4 3 l4 -3 l4 3 l4 -3" fill="none" stroke="#1a3e0e" stroke-width="1.2" opacity=".5"/></g>`);
}

/**
 * La Harpie : femme aux AILES pour bras, perchée sur une branche noueuse qu'elle serre de ses
 * serres ; visage fier (yeux d'or, sourcils en pointe, sourire en coin), chevelure sombre en
 * bataille piquée de plumes, buste et cuisses couverts de plumes, pattes d'oiseau jaunes.
 * @param {{blesse?: boolean}} [o]
 */
export function harpie(o = {}) {
  const g = { plume: uid('pl'), aile: uid('ai'), clair: uid('cl'), peau: uid('pe'), cheveux: uid('ch'), bois: uid('bo'), iris: uid('ir'), patte: uid('pa') };
  const plume = `url(#${g.plume})`, peau = `url(#${g.peau})`, cheveux = `url(#${g.cheveux})`;
  return gardien('Harpie', rond(g.plume, '#a07ab0', '#5e3e72', '#24142e') + haut(g.aile, '#6a4a80', '#24142e') + haut(g.clair, '#b898c8', '#6a4a80')
    + rond(g.peau, '#f6dcc4', '#d8a888', '#8a5a40') + haut(g.cheveux, '#3a2a4a', '#0e0814') + haut(g.bois, '#7a5a3a', '#3a2614')
    + iris(g.iris, '#fff8c0', '#f0b020', '#7a4a06') + haut(g.patte, '#ffd860', '#c8901a'), `
${ombre(72)}
<g transform="translate(0 -6)">${ailePlumes(`url(#${g.aile})`, `url(#${g.clair})`)}${ailePlumes(`url(#${g.aile})`, `url(#${g.clair})`, true)}</g>
${silhouette([
  { d: 'M84 164 L70 196 L84 190 L92 200 L100 186 L108 200 L116 190 L130 196 L116 164 Z', fill: plume },
  { d: 'M64 58 C52 76 50 100 38 116 C52 116 62 108 68 96 C66 108 70 118 76 122 C78 104 76 90 78 76 Z', fill: cheveux },
  { d: 'M136 58 C148 76 150 100 162 116 C148 116 138 108 132 96 C134 108 130 118 124 122 C122 104 124 90 122 76 Z', fill: cheveux },
  { d: 'M68 104 C80 96 120 96 132 104 C138 118 130 132 122 140 C130 150 130 164 120 172 L80 172 C70 164 70 150 78 140 C70 132 62 118 68 104 Z', fill: plume },
  { d: ell(86, 158, 14, 16), fill: plume }, { d: ell(114, 158, 14, 16), fill: plume },
  { d: 'M92 88 H108 V106 H92 Z', fill: peau },
  { d: 'M80 100 C88 104 112 104 120 100 C118 110 110 116 100 116 C90 116 82 110 80 100 Z', fill: peau },
], 6)}
<path d="M78 108 l6 8 l6 -8 l6 8 l6 -8 l6 8 l6 -8 l6 8 M72 124 l7 8 l7 -8 l7 8 l7 -8 l7 8 l7 -8 l7 8 l7 -8 M74 142 l7 8 l7 -8 l7 8 l7 -8 l7 8 l7 -8 l7 8 l7 -8 M80 158 l6 7 l6 -7 l6 7 l6 -7 l6 7 l6 -7" fill="none" stroke="#24142e" stroke-width="1.6" opacity=".5"/>
<path d="M80 112 l6 8 l6 -8 l6 8 l6 -8 l6 8 l6 -8 l6 8" fill="none" stroke="#d8c0e8" stroke-width="1.2" opacity=".5"/>
${silhouette([
  { d: 'M84 164 C82 172 84 178 86 182 L94 182 C94 176 94 170 94 164 Z', fill: `url(#${g.patte})` },
  { d: 'M116 164 C118 172 116 178 114 182 L106 182 C106 176 106 170 106 164 Z', fill: `url(#${g.patte})` },
  { d: 'M24 186 C50 178 80 182 100 180 C124 178 152 182 178 176 C186 174 192 178 190 184 C176 192 150 190 124 192 C96 194 60 196 30 196 C22 196 18 190 24 186 Z', fill: `url(#${g.bois})` },
  { d: 'M150 180 C158 170 168 166 176 158 C180 162 178 168 172 172 C166 178 160 182 156 184 Z', fill: `url(#${g.bois})` },
], 5)}
<path d="M40 190 C70 188 110 188 150 186 M60 192 l10 -2" fill="none" stroke="#2a1a0c" stroke-width="1.6" opacity=".6" stroke-linecap="round"/>
${[[90, 1], [110, -1]].map(([x, s]) => tube(`M${x} 182 C${x - 6 * s} 184 ${x - 10 * s} 188 ${x - 12 * s} 192 M${x} 182 C${x} 186 ${x} 190 ${x + s} 194 M${x} 182 C${x + 6 * s} 184 ${x + 10 * s} 188 ${x + 12 * s} 192`, `url(#${g.patte})`, 4)).join('')}
<path d="M77 192 l-2 4 M90 194 l0 5 M103 192 l2 4 M123 192 l2 4 M110 194 l0 5 M97 192 l-2 4" stroke="${ENCRE}" stroke-width="3.4" stroke-linecap="round"/>
${silhouette([
  { d: 'M100 34 C121 34 129 49 128 66 C127 82 116 93 100 94 C84 93 73 82 72 66 C71 49 79 34 100 34 Z', fill: peau },
  { d: 'M68 64 C60 34 80 16 102 18 C126 20 142 38 132 64 C128 50 118 42 106 42 C100 48 90 50 80 48 C74 52 70 58 68 64 Z', fill: cheveux },
  { d: 'M84 22 L74 4 L94 16 Z', fill: plume }, { d: 'M116 20 L128 4 L122 24 Z', fill: plume }, { d: 'M68 40 L52 30 L70 50 Z', fill: plume },
], 5)}
<path d="M84 26 C92 22 102 22 110 24 M74 46 C72 54 70 62 70 70" fill="none" stroke="#7a6a90" stroke-width="2" stroke-linecap="round" opacity=".6"/>
<ellipse cx="84" cy="74" rx="5" ry="3" fill="#e08a8a" opacity=".4"/><ellipse cx="116" cy="74" rx="5" ry="3" fill="#e08a8a" opacity=".4"/>
${o.blesse ? plisses(88, 112, 64) : `${oeil(88, 64, 5.8, '', g.iris)}${oeil(112, 64, 5.8, '', g.iris)}
<path d="M80 60 L77 57 M120 60 L123 57" stroke="${ENCRE}" stroke-width="1.6" stroke-linecap="round"/>`}
<path d="M78 54 L95 58 M122 54 L105 58" stroke="${ENCRE}" stroke-width="3.2" stroke-linecap="round"/>
<path d="M100 68 C99 72 98 75 100 76.5" fill="none" stroke="#a86a4a" stroke-width="1.8" stroke-linecap="round"/>
${o.blesse ? `<path d="M93 84 C97 82 103 82 107 84" fill="none" stroke="${ENCRE}" stroke-width="2.4" stroke-linecap="round"/>`
    : `<path d="M91 82 C96 86 104 86 109 80 C104 82 97 83 91 82 Z" fill="#8a2a3a" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>`}
<path d="M86 38 C92 36 98 36 104 37" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/>`);
}

/**
 * La Sirène : belle et rieuse (Julie : « on dirait un vampire/zombie »), teint pêche, grands
 * yeux turquoise, longue chevelure rousse ondulée, coquillages, étoile de mer dans les cheveux,
 * perles ; assise sur son rocher, queue émeraude écaillée enroulée, nageoire translucide, un
 * peigne d'or à la main.
 * @param {{blesse?: boolean}} [o]
 */
export function sirene(o = {}) {
  const g = { peau: uid('pe'), cheveux: uid('ch'), queue: uid('qu'), nageoire: uid('na'), roc: uid('ro'), iris: uid('ir'), coq: uid('co') };
  const peau = `url(#${g.peau})`, cheveux = `url(#${g.cheveux})`;
  const ecailles = [[88, 160], [100, 160], [112, 160], [84, 172], [96, 172], [108, 172], [92, 184], [104, 184], [116, 182], [128, 182], [140, 176], [150, 166], [156, 154], [126, 170]];
  return gardien('Sirène', rond(g.peau, '#ffe4cc', '#f4bc98', '#c47a5a') + haut(g.cheveux, '#e0603a', '#8a2216') + rond(g.queue, '#5ae0b0', '#1a9a7a', '#0a4a44')
    + `<linearGradient id="${g.nageoire}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#40c8b0" stop-opacity=".95"/><stop offset="1" stop-color="#b8fff0" stop-opacity=".75"/></linearGradient>`
    + rond(g.roc, '#8a96a4', '#55606e', '#262c36') + iris(g.iris, '#e0fffa', '#20c0b0', '#0a5a5a') + rond(g.coq, '#ffe0e8', '#f49ab0', '#b04a6a'), `
${ombre(80)}
${silhouette([
  { d: 'M100 22 C138 22 148 52 146 80 C144 106 152 128 142 146 C132 136 128 120 124 106 L76 106 C72 120 68 136 58 146 C48 128 56 106 54 80 C52 52 62 22 100 22 Z', fill: cheveux },
  { d: 'M24 200 C22 178 40 160 66 158 C88 150 140 150 160 164 C178 174 184 190 178 200 Z', fill: `url(#${g.roc})` },
])}
<path d="M44 176 C54 168 66 166 76 168 M150 170 C160 174 166 182 168 192" fill="none" stroke="#b8c4d0" stroke-width="2.4" stroke-linecap="round" opacity=".5"/>
${silhouette([
  { d: 'M166 128 C150 112 146 94 156 82 C162 98 166 106 169 114 C172 100 182 92 196 90 C192 106 182 120 172 132 Z', fill: `url(#${g.nageoire})` },
  { d: 'M78 144 C72 172 86 194 116 194 C144 194 162 178 168 150 L172 126 L160 128 C156 156 144 172 120 174 C108 175 116 160 122 144 Z', fill: `url(#${g.queue})` },
  { d: 'M80 100 C70 104 68 120 74 134 C76 142 78 146 78 150 L122 150 C122 146 124 142 126 134 C132 120 130 104 120 100 Z', fill: peau },
  { d: 'M75 106 C62 116 56 136 56 156 L66 158 C66 140 70 124 82 114 Z', fill: peau },
  { d: 'M125 106 C140 110 148 100 150 84 L141 82 C140 94 134 100 120 100 Z', fill: peau },
  { d: 'M90 86 H110 V104 H90 Z', fill: peau },
  { d: 'M100 32 C120 32 128 46 127 62 C126 78 116 90 100 91 C84 90 74 78 73 62 C72 46 80 32 100 32 Z', fill: peau },
], 6)}
<path d="M160 128 L166 126 M162 120 C160 108 158 98 158 90 M168 116 C174 106 182 100 190 96 M164 124 C156 112 152 102 154 92" fill="none" stroke="#0e6a5a" stroke-width="1.6" opacity=".6" stroke-linecap="round"/>
${ecailles.map(([x, y]) => `<path d="M${x - 5} ${y} C${x - 4} ${y + 5} ${x + 4} ${y + 5} ${x + 5} ${y}" fill="none" stroke="#0a5a50" stroke-width="1.6" opacity=".7"/><path d="M${x - 3} ${y + 1} C${x - 2} ${y + 3} ${x} ${y + 3.4} ${x + 1} ${y + 3.4}" fill="none" stroke="#b8fff0" stroke-width="1" opacity=".6"/>`).join('')}
<path d="M78 146 C90 152 110 152 122 146 L122 152 C110 158 90 158 78 152 Z" fill="#f2c040" stroke="${ENCRE}" stroke-width="2"/>
${[84, 94, 104, 114].map((x) => `<circle cx="${x}" cy="152" r="2.2" fill="#fff" stroke="${ENCRE}" stroke-width="1"/>`).join('')}
${silhouette([{ d: ell(61, 158, 7, 5.5), fill: peau }, { d: ell(146, 80, 6.5, 6), fill: peau }], 4)}
<path d="M138 70 L156 88" stroke="${ENCRE}" stroke-width="7" stroke-linecap="round"/><path d="M138 70 L156 88" stroke="#f2c040" stroke-width="4" stroke-linecap="round"/>
<path d="M136 74 l-4 4 M140 78 l-4 4 M144 82 l-4 4" stroke="#f2c040" stroke-width="2" stroke-linecap="round"/>
${[[90, 118, -10], [110, 118, 10]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-10 2 C-10 -8 10 -8 10 2 C6 6 -6 6 -10 2 Z" fill="url(#${g.coq})" stroke="${ENCRE}" stroke-width="2.2" stroke-linejoin="round"/><path d="M0 4 V-6 M-4 4 L-6 -4 M4 4 L6 -4 M-7 3 L-9 -1 M7 3 L9 -1" stroke="#b04a6a" stroke-width="1.2"/></g>`).join('')}
${silhouette([
  { d: 'M76 48 C64 66 68 92 62 112 C58 124 60 134 66 140 C72 128 70 114 76 100 C82 86 80 66 86 52 Z', fill: cheveux },
  { d: 'M124 48 C134 62 134 80 130 94 C128 100 132 104 136 104 C138 90 138 70 132 54 Z', fill: cheveux },
  { d: 'M72 62 C68 38 86 24 104 26 C122 26 134 40 128 62 C122 48 112 40 100 44 C92 38 82 44 76 56 Z', fill: cheveux },
], 4)}
<path d="M86 34 C94 30 104 30 112 34 M70 80 C68 96 66 110 62 124 M80 40 C76 46 74 54 74 60" fill="none" stroke="#ffb090" stroke-width="2" stroke-linecap="round" opacity=".55"/>
<path d="M100 44 C98 40 96 36 92 34" fill="none" stroke="#7a1a10" stroke-width="1.6" opacity=".6"/>
<path d="M128 30 l3 7 l7 1 l-5 5 l2 7 l-7 -4 l-6 4 l2 -7 l-5 -5 l7 -1 Z" fill="#ff9a40" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>
<circle cx="74" cy="72" r="3" fill="#fff" stroke="${ENCRE}" stroke-width="1.2"/><circle cx="126" cy="72" r="3" fill="#fff" stroke="${ENCRE}" stroke-width="1.2"/>
<ellipse cx="84" cy="76" rx="6" ry="3.6" fill="#ff8a8a" opacity=".45"/><ellipse cx="116" cy="76" rx="6" ry="3.6" fill="#ff8a8a" opacity=".45"/>
${o.blesse ? plisses(89, 111, 64) : `${oeil(89, 64, 6.6, '', g.iris)}${oeil(111, 64, 6.6, '', g.iris)}
<path d="M80 60 L78 56 M82 57.6 L81 53.6 M120 60 L122 56 M118 57.6 L119 53.6" stroke="${ENCRE}" stroke-width="1.6" stroke-linecap="round"/>`}
<path d="M80 52 C85 49 90 49 94 51 M106 51 C110 48 116 49 121 53" fill="none" stroke="#7a2a16" stroke-width="2.4" stroke-linecap="round"/>
<path d="M100 68 C99 72 98 74 100 75.5" fill="none" stroke="#c47a5a" stroke-width="1.8" stroke-linecap="round"/>
${o.blesse ? `<path d="M93 83 C96 80 98 84 100 81 C102 84 104 80 107 83" fill="none" stroke="${ENCRE}" stroke-width="2.2" stroke-linecap="round"/>`
    : `<path d="M92 80 C96 86 106 86 110 79 C104 81 98 81 92 80 Z" fill="#c8405a" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/><path d="M95 81.2 H107" stroke="#fff" stroke-width="1.6"/>`}
<path d="M84 38 C90 35 96 35 100 36" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/>
<path d="M82 112 C80 122 80 132 82 140" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".35"/>`);
}

/**
 * Une aile à plumes, épaule en (80, 108), déployée vers le haut à gauche (droite : miroir) :
 * rémiges en festons, couvertures plus claires, tiges des plumes.
 * @param {string} fill @param {string} clair @param {boolean} [droite]
 */
const ailePlumes = (fill, clair, droite) => `<g${droite ? ' transform="translate(200 0) scale(-1 1)"' : ''}>
${silhouette([
  { d: 'M82 110 C70 98 58 90 46 86 C42 92 36 92 32 88 C30 96 24 98 18 96 C18 102 12 104 6 100 C8 78 12 54 22 32 C28 20 34 12 42 6 C54 24 64 46 72 68 C76 82 80 96 82 110 Z', fill },
  { d: 'M80 104 C72 90 64 78 56 70 C48 64 40 50 40 36 C40 26 42 16 46 10 C56 28 64 48 70 66 C74 78 78 90 80 104 Z', fill: clair },
], 5)}
<path d="M70 96 L46 86 M66 84 L32 88 M62 72 L18 96 M58 60 L8 96 M52 46 L12 70 M48 32 L18 44" stroke="${ENCRE}" stroke-width="1.6" opacity=".45" stroke-linecap="round"/>
<path d="M44 18 C48 30 52 40 58 50 M48 52 l-6 2 M54 62 l-6 2 M60 74 l-6 2" fill="none" stroke="${ENCRE}" stroke-width="1.4" opacity=".4" stroke-linecap="round"/>
<path d="M40 14 C34 24 28 40 24 56" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".35"/></g>`;

/**
 * Le Griffon : arrière-train de lion assis, poitrail de plumes blanches, pattes avant d'AIGLE
 * (écailles jaunes, serres noires), grandes ailes déployées ; tête d'aigle de trois quarts pour
 * que le bec crochu se lise, oreilles en plumes, collerette.
 * @param {{blesse?: boolean}} [o]
 */
export function griffon(o = {}) {
  const g = { poil: uid('po'), aile: uid('ai'), clair: uid('cl'), plume: uid('pl'), bec: uid('be'), patte: uid('pa'), iris: uid('ir') };
  const plume = `url(#${g.plume})`;
  return gardien('Griffon', rond(g.poil, '#d8a45a', '#a06a2a', '#4a2a0c') + haut(g.aile, '#8a5a2e', '#3a220e') + haut(g.clair, '#c89a62', '#7a5228')
    + rond(g.plume, '#ffffff', '#e4e0d8', '#a49c90') + `<linearGradient id="${g.bec}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe070"/><stop offset=".6" stop-color="#f0a820"/><stop offset="1" stop-color="#a0600a"/></linearGradient>`
    + haut(g.patte, '#ffd860', '#c8901a') + iris(g.iris, '#fff8c0', '#f0a020', '#7a3a04'), `
${ombre(88)}
${ailePlumes(`url(#${g.aile})`, `url(#${g.clair})`)}${ailePlumes(`url(#${g.aile})`, `url(#${g.clair})`, true)}
${tube('M150 190 C176 192 190 176 186 156', `url(#${g.poil})`, 6)}
${silhouette([{ d: 'M186 156 C178 150 180 138 188 136 C196 140 196 150 186 156 Z', fill: '#5a3410' }], 4)}
${corpsAssis(`url(#${g.poil})`, '#e8c890', '#3a2008', false)}
${[[80, 1], [120, -1]].map(([x, s]) => tube(`M${x} 182 C${x - 8 * s} 186 ${x - 14 * s} 192 ${x - 18 * s} 197 M${x} 182 C${x} 188 ${x} 194 ${x + 1 * s} 199 M${x} 182 C${x + 8 * s} 186 ${x + 13 * s} 191 ${x + 16 * s} 196`, `url(#${g.patte})`, 6)).join('')}
<path d="M60 196 l-4 4 M80 198 l0 5 M98 195 l4 4 M140 196 l4 4 M120 198 l0 5 M102 195 l-4 4" stroke="${ENCRE}" stroke-width="4.4" stroke-linecap="round"/>
${silhouette([
  { d: 'M70 148 C68 162 70 174 72 184 L88 184 C90 174 90 162 90 150 Z', fill: `url(#${g.patte})` },
  { d: 'M130 148 C132 162 130 174 128 184 L112 184 C110 174 110 162 110 150 Z', fill: `url(#${g.patte})` },
  { d: 'M100 98 C130 98 144 112 140 134 C138 146 132 154 124 158 L116 152 L110 162 L100 154 L90 162 L84 152 L76 158 C68 154 62 146 60 134 C56 112 70 98 100 98 Z', fill: plume },
], 6)}
<path d="M71 164 H89 M71 172 H89 M72 180 H88 M111 164 H129 M111 172 H129 M112 180 H128" stroke="#a06a10" stroke-width="1.6" opacity=".7"/>
<path d="M78 112 l6 6 l6 -6 M100 110 l6 6 l6 -6 M88 128 l6 6 l6 -6 M108 128 l6 6 l6 -6 M78 140 l6 6 l6 -6 M100 142 l6 6 l6 -6" fill="none" stroke="#8a8478" stroke-width="1.6" opacity=".6"/>
${silhouette([
  { d: 'M114 32 L124 12 L128 36 Z', fill: plume },
  { d: 'M74 92 L82 108 L90 96 L100 112 L110 96 L118 110 L124 94 L134 104 L132 86 L120 92 L80 90 Z', fill: plume },
  { d: 'M102 26 C124 26 136 42 134 62 C132 78 124 90 110 96 L88 96 C84 86 82 78 80 70 C78 52 84 28 102 26 Z', fill: plume },
], 5)}
<path d="M118 30 L123 18 L125 34 Z" fill="#c8bca8"/>
${silhouette([
  { d: 'M88 50 C76 48 62 54 56 64 C52 70 52 78 58 84 C60 78 64 74 70 74 C78 74 84 74 90 76 Z', fill: `url(#${g.bec})` },
  { d: 'M90 76 C80 76 70 78 66 82 C72 86 82 86 92 82 Z', fill: '#d88a18' },
], 4)}
<path d="M84 50 C88 56 90 66 90 76" fill="none" stroke="#ffe070" stroke-width="5"/><path d="M84 50 C88 56 90 66 90 76" fill="none" stroke="${ENCRE}" stroke-width="1.4" opacity=".4" transform="translate(3 0)"/>
<ellipse cx="74" cy="58" rx="2.4" ry="1.6" fill="${ENCRE}"/>
<path d="M62 64 C66 58 74 54 82 54" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
${o.blesse ? plisses(100, 122, 54) : `${oeil(100, 54, 5.8, '', g.iris)}${oeil(122, 52, 4, '', g.iris)}`}
<path d="M88 44 C96 42 106 44 112 48 M118 46 L128 44" stroke="${ENCRE}" stroke-width="4" stroke-linecap="round" fill="none"/>
<path d="M106 70 l5 4 l5 -4 M116 80 l5 4 l5 -4 M98 82 l5 4 l5 -4" fill="none" stroke="#9a9488" stroke-width="1.4" opacity=".7"/>
<path d="M92 32 C100 28 110 28 116 32" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>`);
}

/**
 * La Manticore : lion assis à la crinière rouge, ailes de chauve-souris, queue de SCORPION qui
 * se recourbe au-dessus d'elle (anneaux, dard) ; visage d'homme dessiné avec soin (Julie : le
 * précédent « faisait peur tellement mal fait ») : yeux en amande au blanc visible, sourcils,
 * nez droit, barbe qui se fond dans la crinière, sourire en coin et deux crocs fins.
 * @param {{blesse?: boolean}} [o]
 */
export function manticore(o = {}) {
  const g = { poil: uid('po'), peau: uid('pe'), criniere: uid('cr'), meche: uid('me'), aile: uid('ai'), dard: uid('da'), iris: uid('ir') };
  const aile = `url(#${g.aile})`, dard = `url(#${g.dard})`;
  const ailes = (/** @type {boolean} */ droite) => `<g${droite ? ' transform="translate(200 0) scale(-1 1)"' : ''}>${silhouette([
    { d: 'M80 112 C64 92 46 72 22 58 C26 66 26 74 22 80 C30 80 36 86 36 94 C44 90 52 94 54 102 C60 98 70 102 72 112 Z', fill: aile },
  ], 5)}<path d="M80 112 L28 64 M74 110 L26 82 M72 112 L40 96 M74 114 L56 104" stroke="${ENCRE}" stroke-width="2" opacity=".6"/></g>`;
  // Les anneaux de la queue, le long d'une courbe (centres et rayons décroissants).
  const P = [[150, 176], [196, 150], [202, 26], [164, 16]];
  const anneaux = Array.from({ length: 11 }, (_, i) => {
    const t = 0.05 + (i / 10) * 0.85, u = 1 - t;
    const x = u ** 3 * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t ** 3 * P[3][0];
    const y = u ** 3 * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t ** 3 * P[3][1];
    return [x, y, 10.5 - i * 0.55];
  });
  const [bx, by] = anneaux[anneaux.length - 1];
  return gardien('Manticore', rond(g.poil, '#d8885a', '#a0502a', '#4a1a0a') + rond(g.peau, '#f8d8b8', '#e0a880', '#9a5a3a')
    + rond(g.criniere, '#a82a1a', '#6a120a', '#2a0604') + rond(g.meche, '#d84a2a', '#9a2414', '#5a0e06') + haut(g.aile, '#7a2a2a', '#2e0a0e')
    + rond(g.dard, '#5a3a3a', '#2e1a1e', '#0e0608') + iris(g.iris, '#fff4c0', '#e09a20', '#6a3a04'), `
${ombre(88)}
${ailes(false)}${ailes(true)}
${corpsAssis(`url(#${g.poil})`, '#f0b888', '#3a1006')}
<g transform="translate(100 62) scale(1.18)">
${silhouette([{ d: criniere(48, 48, 16, 0.3), fill: `url(#${g.criniere})` }], 6)}
<path d="${criniere(42, 42, 14)}" fill="url(#${g.meche})" opacity=".9"/>
${silhouette([
  { d: 'M-22 -6 C-30 -8 -32 4 -24 8 Z', fill: `url(#${g.peau})` },
  { d: 'M22 -6 C30 -8 32 4 24 8 Z', fill: `url(#${g.peau})` },
  { d: 'M0 -28 C17 -28 24 -16 24 0 C24 14 16 24 0 26 C-16 24 -24 14 -24 0 C-24 -16 -17 -28 0 -28 Z', fill: `url(#${g.peau})` },
], 5)}
<path d="M-24 2 C-20 18 -12 30 0 34 C12 30 20 18 24 2 C20 12 14 18 8 20 C4 16 -4 16 -8 20 C-14 18 -20 12 -24 2 Z" fill="url(#${g.meche})" stroke="${ENCRE}" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M-20 -24 C-10 -34 10 -34 20 -24 C14 -26 6 -24 0 -20 C-6 -24 -14 -26 -20 -24 Z" fill="url(#${g.meche})" stroke="${ENCRE}" stroke-width="2"/>
${o.blesse ? plisses(-9, 9, -6) : `
<path d="M-17 -6 C-14 -12 -4 -12 -1 -6 C-4 -2 -14 -2 -17 -6 Z M17 -6 C14 -12 4 -12 1 -6 C4 -2 14 -2 17 -6 Z" fill="#fff8f0" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>
<circle cx="-9" cy="-6.8" r="3.7" fill="url(#${g.iris})"/><circle cx="9" cy="-6.8" r="3.7" fill="url(#${g.iris})"/>
<circle cx="-9" cy="-6.8" r="1.6" fill="${ENCRE}"/><circle cx="9" cy="-6.8" r="1.6" fill="${ENCRE}"/>
<circle cx="-10.2" cy="-8" r="1" fill="#fff"/><circle cx="7.8" cy="-8" r="1" fill="#fff"/>`}
<path d="M-18 -13 C-13 -17 -6 -16 -2 -12 M18 -13 C13 -17 6 -16 2 -12" fill="none" stroke="${ENCRE}" stroke-width="3" stroke-linecap="round"/>
<path d="M0 -6 C-1 0 -3 5 -4 8 C-2 10 2 10 4 8" fill="none" stroke="#9a5a3a" stroke-width="1.8" stroke-linecap="round"/>
<path d="M-12 4 C-12 2 -10 0 -8 2 M12 4 C12 2 10 0 8 2" fill="none" stroke="#c87a5a" stroke-width="1.4" opacity=".7"/>
${o.blesse ? `<path d="M-7 15 C-3 12 3 12 7 15" fill="none" stroke="${ENCRE}" stroke-width="2.4" stroke-linecap="round"/>`
    : `<path d="M-9 13 C-4 17 4 17 10 12 C6 19 -5 20 -9 13 Z" fill="#6a1a1a" stroke="${ENCRE}" stroke-width="1.8" stroke-linejoin="round"/>
<path d="M-6 14.6 l1.2 3 l1.2 -2.6 M6 14.6 l-1.2 3 l-1.2 -2.6" fill="#fff" stroke="${ENCRE}" stroke-width=".9"/>`}
<path d="M-14 -20 C-8 -25 0 -26 6 -25" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".5"/></g>
${anneaux.map(([x, y, r]) => silhouette([{ d: ell(x, y, r, r * 0.9), fill: dard }], 4)).join('')}
${anneaux.map(([x, y, r]) => `<path d="M${x - r * 0.6} ${y - r * 0.4} C${x - r * 0.2} ${y - r * 0.8} ${x + r * 0.3} ${y - r * 0.7} ${x + r * 0.5} ${y - r * 0.3}" fill="none" stroke="#c88a8a" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`).join('')}
${silhouette([
  { d: `M${bx - 12} ${by + 6} C${bx - 18} ${by + 14} ${bx - 24} ${by + 22} ${bx - 32} ${by + 26} C${bx - 24} ${by + 30} ${bx - 14} ${by + 26} ${bx - 6} ${by + 16} Z`, fill: '#e8d8c0' },
  { d: ell(bx - 6, by + 6, 10, 9), fill: dard },
], 4)}
<path d="M${bx - 10} ${by + 1} C${bx - 7} ${by - 1} ${bx - 3} ${by - 1} ${bx} ${by + 1}" fill="none" stroke="#c88a8a" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>`);
}

/**
 * Les gardiens PEINTS (planches de Julie, 2026-12-15) : nom affiché -> id des fichiers
 * gardiens/<id>-normal.png, -battu.png, -ombre.png (découpés par tools/crypte/decoupe-gardiens.mjs).
 * Un gardien absent d'ici garde son dessin SVG ; un fichier introuvable aussi (l'écran remplace
 * l'image en erreur par le SVG). Ajouter un gardien = une ligne ici + une dans le script.
 */
export const PORTRAITS = /** @type {Record<string, string>} */ ({
  'Méduse': 'meduse', 'Cerbère': 'cerbere', 'Chimère': 'chimere', 'Sorcière': 'sorciere', 'Fantôme': 'fantome', 'Basilic': 'basilic',
  'Harpie': 'harpie', 'Sirène': 'sirene', 'Griffon': 'griffon', 'Manticore': 'manticore',
  'Minotaure': 'minotaure', 'Dragon': 'dragon', 'Vampire': 'vampire', 'Kraken': 'kraken', 'Squelette': 'squelette', 'Araignée': 'araignee',
  // monstres de salle (planche 3, 2026-12-16)
  'Rat': 'rat', 'Chauve-souris': 'chauve-souris', 'Gelée': 'gelee', 'Gobelin': 'gobelin', 'Orc': 'orc', 'Zombie': 'zombie',
  'Gargouille': 'gargouille', 'Troll': 'troll', 'Golem': 'golem',
});
/** État d'un portrait : debout, battu, ou silhouette tant que le gardien n'est pas démasqué. */
/** Proportions (largeur / hauteur) des créatures plus larges que la boîte 200/210, écrites par
 *  tools/crypte/decoupe-gardiens.mjs : la boîte du monstre s'élargit pour elles. */
const FORMATS = /** @type {Record<string, number>} */ (/*FORMATS*/{"cerbere":1.096,"chimere":1.03,"sorciere":1.024,"fantome":0.974,"rat":1.11,"chauve-souris":1.45,"gelee":1.075,"minotaure":1.211,"dragon":1.44,"vampire":1.017,"kraken":1.379,"squelette":1.126,"araignee":1.45}/*FIN*/);
/** @param {string} nom @returns {number|null} */
export function format(nom) { const id = PORTRAITS[nom]; return (id && FORMATS[id]) || null; }
/** @typedef {'normal'|'battu'|'ombre'} EtatPortrait */
/**
 * L'image peinte d'un monstre, ou null s'il n'en a pas (il garde son SVG).
 * @param {string} nom @param {EtatPortrait} etat
 */
export function portrait(nom, etat) {
  const id = PORTRAITS[nom];
  return id ? `<img class="peint" src="gardiens/${id}-${etat}.png" alt="" draggable="false" data-nom="${nom}" data-etat="${etat}">` : null;
}

/** Les monstres par nom (celui du niveau), le rat par défaut. */
export const MONSTRES = {
  Rat: ratDesOssuaires,
  Gobelin: gobelinLampiste,
  Gargouille: gargouilleMuette,
  'Chauve-souris': chauveSouris,
  'Gelée': gelee,
  Orc: orc,
  Zombie: zombie,
  Troll: troll,
  Golem: golem,
  Minotaure: minotaure,
  Dragon: dragon,
  Vampire: vampire,
  Kraken: kraken,
  Squelette: squelette,
  Araignee: araignee,
  Meduse: meduse,
  Cerbere: cerbere,
  Chimere: chimere,
  Sorciere: sorciere,
  Fantome: fantome,
  Basilic: basilic,
  Harpie: harpie,
  Sirene: sirene,
  Griffon: griffon,
  Manticore: manticore,
};

/** @param {string} nom @param {{blesse?: boolean}} [o] */
export function monstre(nom, o) {
  // un gardien venu dans une salle porte son nom accentué (« Méduse ») : la clé n'a pas d'accent
  const cle = /** @type {keyof typeof MONSTRES} */ (nom in MONSTRES ? nom : nom.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
  return (MONSTRES[cle] || ratDesOssuaires)(o);
}

/**
 * Le couloir vu à la première personne. Au fond : la porte de la salle suivante,
 * fermée, ouverte (lumière), ou une grille (salle refermée derrière soi).
 * @param {'fermee'|'ouverte'|'grille'|'aucune'} porte
 */
export function couloir(porte = 'fermee') {
  const k = uid('c');
  const fondPorte = {
    fermee: `<path d="M152 118 V70 C152 56 208 56 208 70 V118 Z" fill="#3a2414" stroke="#120c08" stroke-width="2"/>
      <path d="M166 118 V66 M180 118 V60 M194 118 V66" stroke="#1e140c" stroke-width="2"/>
      <path d="M154 80 H206 M154 104 H206" stroke="#5a3a20" stroke-width="3"/>
      <circle cx="198" cy="92" r="2.6" fill="#c8a050" stroke="#120c08" stroke-width="1"/>`,
    ouverte: `<path d="M152 118 V70 C152 56 208 56 208 70 V118 Z" fill="url(#${k}l)"/>
      <path d="M152 118 V70 C152 62 160 58 166 58 L160 118 Z" fill="#3a2414" stroke="#120c08" stroke-width="2"/>
      <path d="M180 118 L130 168 H230 Z" fill="#ffcf7a" opacity=".16"/>`,
    grille: `<path d="M152 118 V70 C152 56 208 56 208 70 V118 Z" fill="#050403"/>
      <path d="M158 118 V64 M168 118 V60 M180 118 V58 M192 118 V60 M202 118 V64 M152 76 H208 M152 98 H208" stroke="#5a5048" stroke-width="3"/>`,
    aucune: '',
  }[porte];
  return `<svg class="decor" viewBox="0 0 360 168" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
<defs>
 <linearGradient id="${k}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1410"/><stop offset="1" stop-color="#5a4a3a"/></linearGradient>
 <linearGradient id="${k}p" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#120e0b"/><stop offset="1" stop-color="#2e261f"/></linearGradient>
 <linearGradient id="${k}g" x1="0" x2="1"><stop offset="0" stop-color="#5e5042"/><stop offset="1" stop-color="#241d17"/></linearGradient>
 <linearGradient id="${k}d" x1="1" x2="0"><stop offset="0" stop-color="#4a3f34"/><stop offset="1" stop-color="#211a15"/></linearGradient>
 <radialGradient id="${k}t" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
 <radialGradient id="${k}f" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2a221b"/><stop offset="1" stop-color="#0a0806"/></radialGradient>
 <radialGradient id="${k}l" cx=".5" cy=".7" r=".7"><stop offset="0" stop-color="#fff2c4"/><stop offset=".6" stop-color="#ffc260"/><stop offset="1" stop-color="#b8661a"/></radialGradient>
</defs>
<rect width="360" height="168" fill="url(#${k}f)"/>
<path d="M0 0 H360 L250 46 H110 Z" fill="url(#${k}p)"/>
<path d="M0 168 H360 L250 118 H110 Z" fill="url(#${k}s)"/>
<path d="M0 0 L110 46 V118 L0 168 Z" fill="url(#${k}g)"/>
<path d="M360 0 L250 46 V118 L360 168 Z" fill="url(#${k}d)"/>
<rect x="110" y="46" width="140" height="72" fill="#0c0a08"/>
${fondPorte}
<g stroke="#1a1410" stroke-width="2" opacity=".8">
 <path d="M0 40 L110 64 M0 80 L110 82 M0 122 L110 100 M360 40 L250 64 M360 80 L250 82 M360 122 L250 100"/>
 <path d="M40 17 V150 M78 32 V134 M320 17 V150 M282 32 V134"/>
 <path d="M60 168 L150 118 M300 168 L210 118 M180 168 V118"/>
</g>
<g class="torche"><circle cx="52" cy="62" r="46" fill="url(#${k}t)"/></g>
<path d="M48 70 h8 l-2 16 h-4 z" fill="#4a3220" stroke="#1a1410" stroke-width="2"/>
<path class="flamme" d="M52 50 C58 58 58 64 52 70 C46 64 46 58 52 50 Z" fill="#ffcf5a" stroke="#c0601a" stroke-width="1.5"/>
<ellipse cx="180" cy="148" rx="70" ry="9" fill="#000" opacity=".45"/>
</svg>`;
}

// ---------- cases murées de la grille (carré de 48) ----------

/** Pierres maçonnées, décalées d'un rang à l'autre. @param {number} n  graine de teinte */
function pierres(n) {
  const T = ['#5a4c3f', '#54473b', '#605243', '#4f4337'];
  const rangs = [[[0, 22], [24, 48]], [[-12, 10], [12, 34], [36, 60]], [[0, 26], [28, 48]]];
  let h = '<rect width="48" height="48" fill="#2a231d"/>';
  rangs.forEach((rg, y) => rg.forEach(([a, b], i) => {
    const t = T[(n + y * 3 + i) % T.length];
    const y0 = y * 16 + 1;
    h += `<rect x="${a + 1}" y="${y0}" width="${b - a - 2}" height="14" rx="2" fill="${t}"/>`;
    h += `<path d="M${a + 2} ${y0 + 1} H${b - 2}" stroke="#76665a" stroke-width="1.2" opacity=".7"/>`;
    h += `<path d="M${a + 2} ${y0 + 13} H${b - 2}" stroke="#1e1915" stroke-width="1.2" opacity=".6"/>`;
  }));
  return h;
}

const DECORS_MUR = [
  // crâne
  () => `${silhouette([{ d: 'M24 11 C33 11 37 17 36 24 C35 28 32 30 31 31 V35 H17 V31 C16 30 13 28 12 24 C11 17 15 11 24 11 Z', fill: '#e8dcbc' }], 3)}
  <ellipse cx="19.5" cy="23" rx="3.4" ry="3.8" fill="#1c1410"/><ellipse cx="28.5" cy="23" rx="3.4" ry="3.8" fill="#1c1410"/>
  <path d="M24 26 l-2 4 h4 Z" fill="#1c1410"/><path d="M20 31 V35 M24 31 V35 M28 31 V35" stroke="#1c1410" stroke-width="1.4"/>
  <path d="M16 17 C18 14 21 13 23 13" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>`,
  // torche murale
  () => {
    const l = uid('lueur');
    return `<defs><radialGradient id="${l}"><stop offset="0" stop-color="#ffb347" stop-opacity=".7"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>
  <circle cx="24" cy="16" r="20" fill="url(#${l})" class="lueur-mur"/>
  ${silhouette([{ d: 'M21 22 H27 L26 40 H22 Z', fill: '#6a4428' }, { d: 'M17 30 H31 V34 H17 Z', fill: '#5a5048' }], 3)}
  <path class="flamme-mur" d="M24 6 C29 12 30 17 24 22 C18 17 19 12 24 6 Z" fill="#ffcf5a" stroke="#c0601a" stroke-width="1.4"/>
  <path d="M24 12 C26 15 26 17 24 20 C22 17 22 15 24 12 Z" fill="#fff4c2"/>`;
  },
  // toile d'araignée dans le coin
  () => `<g stroke="#d8d2c4" stroke-width=".9" fill="none" opacity=".85">
  <path d="M0 0 L30 6 M0 0 L22 22 M0 0 L6 30"/>
  <path d="M9 2 Q8 8 2 9 M17 3 Q15 15 3 17 M25 5 Q21 21 5 25"/></g>
  <g fill="#1c1410"><circle cx="20" cy="26" r="2.6"/><circle cx="20" cy="23" r="1.6"/></g>
  <path d="M20 21 V14 M17 25 l-3 -2 M17 27 l-3 2 M23 25 l3 -2 M23 27 l3 2" stroke="#1c1410" stroke-width=".9"/>`,
  // bougies
  () => `${silhouette([{ d: 'M13 22 H21 V42 H13 Z', fill: '#efe4c8' }, { d: 'M27 28 H34 V42 H27 Z', fill: '#e6d8b8' }, { d: 'M9 42 H39 V45 H9 Z', fill: '#4a3a2a' }], 2.6)}
  <path d="M13 22 h8 v3 q-2 3 -3 0 q-2 4 -5 0 Z M27 28 h7 v3 q-2 2 -3 0 q-2 3 -4 0 Z" fill="#fff8e4"/>
  <path class="flamme-mur" d="M17 12 C20 16 20 19 17 21 C14 19 14 16 17 12 Z" fill="#ffcf5a" stroke="#c0601a" stroke-width="1"/>
  <path class="flamme-mur" d="M30.5 19 C33 22 33 25 30.5 27 C28 25 28 22 30.5 19 Z" fill="#ffcf5a" stroke="#c0601a" stroke-width="1"/>`,
  // chaîne et anneau
  () => `<g fill="none" stroke-linecap="round">
  ${[4, 11, 18, 25].map((y, i) => `<ellipse cx="24" cy="${y}" rx="${i % 2 ? 1.6 : 3.2}" ry="4.2" stroke="#1c1410" stroke-width="3.6"/><ellipse cx="24" cy="${y}" rx="${i % 2 ? 1.6 : 3.2}" ry="4.2" stroke="#9aa0a6" stroke-width="1.8"/>`).join('')}
  <circle cx="24" cy="36" r="7" stroke="#1c1410" stroke-width="4"/><circle cx="24" cy="36" r="7" stroke="#9aa0a6" stroke-width="2"/>
  <path d="M19 33 a6 6 0 0 1 4 -3.5" stroke="#e8ecf0" stroke-width="1.2"/></g>`,
  // fissure et mousse
  () => `<path d="M30 0 L26 10 L31 17 L22 28 L25 36 L19 48" fill="none" stroke="#1c1410" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M26 10 L18 14 M22 28 L30 32" stroke="#1c1410" stroke-width="1.4"/>
  <g fill="#5f7d3a"><circle cx="8" cy="44" r="5"/><circle cx="14" cy="46" r="4"/><circle cx="4" cy="38" r="3.5"/><circle cx="40" cy="6" r="3"/><circle cx="45" cy="9" r="3.5"/></g>
  <g fill="#86a456"><circle cx="7" cy="42" r="2"/><circle cx="44" cy="7" r="1.5"/></g>`,
  // os croisés
  () => {
    const os = (/** @type {number} */ a) => `<g transform="rotate(${a} 24 24)"><path d="M11 24 H37" stroke="#1c1410" stroke-width="7" stroke-linecap="round"/>
      <circle cx="10" cy="21" r="4" fill="#1c1410"/><circle cx="10" cy="27" r="4" fill="#1c1410"/><circle cx="38" cy="21" r="4" fill="#1c1410"/><circle cx="38" cy="27" r="4" fill="#1c1410"/>
      <path d="M11 24 H37" stroke="#e8dcbc" stroke-width="4" stroke-linecap="round"/>
      <circle cx="10" cy="21" r="2.6" fill="#e8dcbc"/><circle cx="10" cy="27" r="2.6" fill="#e8dcbc"/><circle cx="38" cy="21" r="2.6" fill="#e8dcbc"/><circle cx="38" cy="27" r="2.6" fill="#e8dcbc"/></g>`;
    return os(35) + os(-35);
  },
  // soupirail à barreaux
  () => `${silhouette([{ d: 'M12 34 V20 C12 10 36 10 36 20 V34 Z', fill: '#0c0a08' }], 3)}
  <path d="M18 34 V14 M24 34 V12 M30 34 V14 M12 24 H36" stroke="#6a625a" stroke-width="2.4"/>
  <path d="M10 36 H38" stroke="#1c1410" stroke-width="3"/>`,
];

/** Une case murée de la grille : la pierre, et un détail de crypte. @param {number} n */
export function mur(n) {
  const i = ((n % DECORS_MUR.length) + DECORS_MUR.length) % DECORS_MUR.length;
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="none">${pierres(n)}${DECORS_MUR[i]()}</svg>`;
}

// ---------- la porte de la salle (bouton du couloir, 46 × 64) ----------

/**
 * Un cadenas accroché à une flèche du couloir. `cle` : en or, il tombe quand la clé est
 * gravée. `monstre` : en fer, griffé de rouge, il tombe quand le monstre est vaincu.
 * `ferme` : en fer, il scelle la salle refermée derrière soi.
 * @param {'cle'|'monstre'|'ferme'} sorte
 */
export function cadenas(sorte) {
  const k = uid('cad');
  const or = sorte === 'cle';
  const corps = or ? ['#f6dc8a', '#a8761e'] : ['#b4b0aa', '#4e4a46'];
  // Ce que le cadenas attend se lit dessus : une clé, ou une tête de mort pour le monstre.
  const marque = sorte === 'cle'
    ? `<circle cx="8" cy="20.5" r="2.8" fill="none" stroke="${ENCRE}" stroke-width="2"/><path d="M10.6 20.5 H18.5 M16 20.5 V24 M18.5 20.5 V23" stroke="${ENCRE}" stroke-width="2" stroke-linecap="round"/>`
    : sorte === 'monstre'
      ? `<path d="M12 14.6 C16.6 14.6 17.6 18 16.8 20.6 C16.4 21.8 15.6 22.4 15.2 23 V25.6 H8.8 V23 C8.4 22.4 7.6 21.8 7.2 20.6 C6.4 18 7.4 14.6 12 14.6 Z" fill="#f4ecd8" stroke="${ENCRE}" stroke-width="1.4"/><circle cx="10" cy="19.6" r="1.6" fill="#c0182a"/><circle cx="14" cy="19.6" r="1.6" fill="#c0182a"/><path d="M10.6 23.2 V25.6 M12 23.2 V25.6 M13.4 23.2 V25.6" stroke="${ENCRE}" stroke-width=".8"/>`
      : `<path d="M7 18 H17 M7 23 H17" stroke="#2a2622" stroke-width="1.8"/><circle cx="12" cy="20.5" r="1.6" fill="${ENCRE}"/>`;
  return `<svg viewBox="0 0 24 30" aria-hidden="true"><defs><linearGradient id="${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${corps[0]}"/><stop offset="1" stop-color="${corps[1]}"/></linearGradient></defs>
<path d="M6.5 14 V9 C6.5 1.5 17.5 1.5 17.5 9 V14" fill="none" stroke="${ENCRE}" stroke-width="4.4"/>
<path d="M6.5 14 V9 C6.5 1.5 17.5 1.5 17.5 9 V14" fill="none" stroke="#c8c2ba" stroke-width="2"/>
<rect x="2.5" y="12.5" width="19" height="16" rx="3" fill="url(#${k})" stroke="${ENCRE}" stroke-width="2"/>
<path d="M5 14.8 H19" stroke="#fff" stroke-width="1.2" opacity=".45" stroke-linecap="round"/>
${marque}</svg>`;
}
