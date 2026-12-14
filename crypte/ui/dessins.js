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
 * Le Gobelin lampiste : maigre, capuchon rapiécé, grandes oreilles, il brandit sa lanterne.
 * @param {{blesse?: boolean}} [o]
 */
export function gobelinLampiste(o = {}) {
  const g = { peau: uid('peau'), tete: uid('tete'), tissu: uid('tissu'), iris: uid('iris'), feu: uid('feu') };
  return `<svg viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Gobelin lampiste">
<defs>
  <radialGradient id="${g.peau}" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="#a6c46a"/><stop offset=".6" stop-color="#6e8f3a"/><stop offset="1" stop-color="#3d5420"/></radialGradient>
  <radialGradient id="${g.tete}" cx=".42" cy=".32" r=".8"><stop offset="0" stop-color="#b8d27a"/><stop offset=".6" stop-color="#7c9c44"/><stop offset="1" stop-color="#435b22"/></radialGradient>
  <linearGradient id="${g.tissu}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a3a"/><stop offset="1" stop-color="#4a2c1a"/></linearGradient>
  <radialGradient id="${g.iris}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff6a0"/><stop offset=".55" stop-color="#f0c020"/><stop offset="1" stop-color="#8a5a08"/></radialGradient>
  <radialGradient id="${g.feu}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset=".5" stop-color="#ffb040" stop-opacity=".35"/><stop offset="1" stop-color="#ff8a20" stop-opacity="0"/></radialGradient>
</defs>
${ombre(58)}
<circle cx="158" cy="78" r="40" fill="url(#${g.feu})"/>
${silhouette([
  { d: 'M78 186 L72 198 L90 198 L92 184 Z', fill: `url(#${g.peau})` },
  { d: 'M122 186 L128 198 L110 198 L108 184 Z', fill: `url(#${g.peau})` },
  { d: 'M100 98 C134 98 142 140 138 168 C136 186 120 192 100 192 C80 192 64 186 62 168 C58 140 66 98 100 98 Z', fill: `url(#${g.tissu})` },
  { d: 'M66 116 C50 130 46 150 56 164 C62 168 70 164 68 156 C62 146 66 134 76 126 Z', fill: `url(#${g.peau})` },
  { d: 'M134 116 C148 108 154 96 156 86 C158 80 166 80 166 88 C164 104 154 120 140 130 Z', fill: `url(#${g.peau})` },
  { d: 'M70 62 C40 50 22 52 12 44 C20 66 44 78 72 80 Z', fill: `url(#${g.tete})` },
  { d: 'M130 62 C160 50 178 52 188 44 C180 66 156 78 128 80 Z', fill: `url(#${g.tete})` },
  { d: 'M100 36 C132 36 140 62 136 84 C132 106 116 116 100 116 C84 116 68 106 64 84 C60 62 68 36 100 36 Z', fill: `url(#${g.tete})` },
])}
<path d="M70 62 C46 54 32 54 22 50 C34 64 50 70 70 72 Z M130 62 C154 54 168 54 178 50 C166 64 150 70 130 72 Z" fill="#c98a7a" opacity=".55"/>
<path d="M100 104 C124 104 130 140 128 168 C120 182 80 182 72 168 C70 140 76 104 100 104 Z" fill="#6a4128" opacity=".5"/>
<rect x="88" y="140" width="22" height="16" rx="2" fill="#a07a4a" stroke="${ENCRE}" stroke-width="2" transform="rotate(-8 99 148)"/>
<path d="M92 146 l14 -2 M93 151 l14 -2" stroke="${ENCRE}" stroke-width="1.4" opacity=".6"/>
<path d="M64 168 H136" stroke="#2a1a10" stroke-width="5" stroke-linecap="round"/>
<path d="M98 166 h8 v6 h-8 z" fill="#d8b040" stroke="${ENCRE}" stroke-width="1.8"/>
${silhouette([
  { d: 'M64 70 C60 30 84 14 104 16 C124 18 142 34 138 64 C130 54 120 48 100 48 C80 48 70 56 64 70 Z', fill: `url(#${g.tissu})` },
  { d: 'M118 18 C130 6 146 6 150 14 C140 14 132 20 128 28 Z', fill: `url(#${g.tissu})` },
], 6)}
<path d="M72 54 C84 44 112 42 130 52" fill="none" stroke="#b57a52" stroke-width="2.5" stroke-linecap="round"/>
<path d="M156 46 V70" stroke="${ENCRE}" stroke-width="5"/><path d="M156 46 V70" stroke="#8a6a34" stroke-width="2.5"/>
<g transform="translate(138 60) scale(.75)">
  ${silhouette([
    { d: 'M15 13 L33 13 L36 18 L12 18 Z', fill: '#8a6a34' },
    { d: 'M14 18 H34 V37 H14 Z', fill: '#3a2a14' },
    { d: 'M11 37 H37 L35 42 H13 Z', fill: '#8a6a34' },
  ], 4)}
  <rect x="16.5" y="19.5" width="15" height="16" rx="2" fill="#ffc24a"/>
  <path d="M24 22 C27 26 27.5 29 24 33 C20.5 29 21 26 24 22 Z" fill="#fff4c2"/>
</g>
${silhouette([{ d: ell(160, 90, 9, 8), fill: `url(#${g.peau})` }], 5)}
${silhouette([{ d: ell(58, 162, 9, 8), fill: `url(#${g.peau})` }], 5)}
${o.blesse ? plisses(86, 114, 72) : oeil(86, 72, 7.5, '', g.iris) + oeil(114, 72, 7.5, '', g.iris)}
${o.blesse ? '' : `<path d="M76 62 L94 68 M124 62 L106 68" stroke="${ENCRE}" stroke-width="4.5" stroke-linecap="round"/>`}
<path d="M100 74 C108 82 112 92 104 96 C100 98 96 96 96 92 Z" fill="#8fae52" stroke="${ENCRE}" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M80 98 Q100 112 120 98 Q100 104 80 98 Z" fill="#3a1010" stroke="${ENCRE}" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M86 100 l3 6 l3 -5 M108 101 l3 5 l3 -6" fill="#f4e6b0" stroke="${ENCRE}" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M78 46 C86 40 96 38 104 38" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".35"/>
<path d="M78 82 C80 76 84 74 88 74" fill="none" stroke="#e6f2b8" stroke-width="2" stroke-linecap="round" opacity=".7"/>
</svg>`;
}

/**
 * La Gargouille muette : pierre accroupie, ailes repliées, cornes, la bouche scellée par une agrafe de fer.
 * @param {{blesse?: boolean}} [o]
 */
export function gargouilleMuette(o = {}) {
  const g = { pierre: uid('pierre'), tete: uid('tete'), aile: uid('aile'), iris: uid('iris'), corne: uid('corne') };
  return `<svg viewBox="0 0 200 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Gargouille muette">
<defs>
  <radialGradient id="${g.pierre}" cx=".4" cy=".3" r=".85"><stop offset="0" stop-color="#aeb0b4"/><stop offset=".6" stop-color="#76787e"/><stop offset="1" stop-color="#3e4046"/></radialGradient>
  <radialGradient id="${g.tete}" cx=".42" cy=".32" r=".8"><stop offset="0" stop-color="#c0c2c6"/><stop offset=".6" stop-color="#84868c"/><stop offset="1" stop-color="#46484e"/></radialGradient>
  <linearGradient id="${g.aile}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e7076"/><stop offset="1" stop-color="#34363c"/></linearGradient>
  <radialGradient id="${g.iris}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#d8fff4"/><stop offset=".5" stop-color="#4fd8c0"/><stop offset="1" stop-color="#0e6a5e"/></radialGradient>
  <linearGradient id="${g.corne}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8e2d2"/><stop offset="1" stop-color="#8a8478"/></linearGradient>
</defs>
${ombre(72)}
${silhouette([
  { d: 'M70 92 C40 70 12 64 6 40 C22 52 30 48 34 40 C40 56 50 54 54 46 C58 62 66 66 76 70 Z', fill: `url(#${g.aile})` },
  { d: 'M130 92 C160 70 188 64 194 40 C178 52 170 48 166 40 C160 56 150 54 146 46 C142 62 134 66 124 70 Z', fill: `url(#${g.aile})` },
  { d: 'M40 186 C30 170 40 150 58 150 L64 186 Z', fill: `url(#${g.pierre})` },
  { d: 'M160 186 C170 170 160 150 142 150 L136 186 Z', fill: `url(#${g.pierre})` },
  { d: 'M100 88 C140 88 152 130 146 160 C142 184 124 192 100 192 C76 192 58 184 54 160 C48 130 60 88 100 88 Z', fill: `url(#${g.pierre})` },
  { d: 'M36 190 C36 180 52 178 62 182 L66 196 H36 Z', fill: `url(#${g.pierre})` },
  { d: 'M164 190 C164 180 148 178 138 182 L134 196 H164 Z', fill: `url(#${g.pierre})` },
  { d: 'M74 120 C64 140 70 168 84 176 L94 170 C86 156 84 138 88 126 Z', fill: `url(#${g.pierre})` },
  { d: 'M126 120 C136 140 130 168 116 176 L106 170 C114 156 116 138 112 126 Z', fill: `url(#${g.pierre})` },
  { d: 'M70 46 C58 30 54 16 60 6 C66 18 76 26 86 34 Z', fill: `url(#${g.corne})` },
  { d: 'M130 46 C142 30 146 16 140 6 C134 18 124 26 114 34 Z', fill: `url(#${g.corne})` },
  { d: 'M100 28 C134 28 146 52 142 76 C138 100 120 112 100 112 C80 112 62 100 58 76 C54 52 66 28 100 28 Z', fill: `url(#${g.tete})` },
  { d: 'M60 66 L44 56 L50 76 Z', fill: `url(#${g.tete})` },
  { d: 'M140 66 L156 56 L150 76 Z', fill: `url(#${g.tete})` },
])}
<path d="M40 60 L54 46 M30 48 L44 62" stroke="#2a2c30" stroke-width="1.6" opacity=".5"/>
<path d="M88 100 C92 120 108 120 112 100" fill="none" stroke="#2a2c30" stroke-width="2" opacity=".4"/>
<path d="M78 150 l8 6 l-3 8 M124 140 l-6 10 l4 6 M96 172 l6 -6 l6 2" fill="none" stroke="#2a2c30" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>
<g fill="#5a5c62" stroke="${ENCRE}" stroke-width="2"><path d="M80 178 l-4 10 h8 Z"/><path d="M92 180 l-2 10 h7 Z"/><path d="M120 178 l4 10 h-8 Z"/><path d="M108 180 l2 10 h-7 Z"/></g>
${o.blesse ? '' : `<path d="M72 54 L94 62 M128 54 L106 62" stroke="${ENCRE}" stroke-width="6" stroke-linecap="round"/>`}
${o.blesse ? plisses(86, 114, 70) : oeil(86, 70, 7.5, '', g.iris) + oeil(114, 70, 7.5, '', g.iris)}
<path d="M94 78 C96 84 104 84 106 78 L104 86 H96 Z" fill="#5a5c62" stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round"/>
<circle cx="97" cy="84" r="1.6" fill="${ENCRE}"/><circle cx="103" cy="84" r="1.6" fill="${ENCRE}"/>
<path d="M76 96 Q100 104 124 96" fill="none" stroke="${ENCRE}" stroke-width="4" stroke-linecap="round"/>
<g stroke="${ENCRE}" stroke-width="2" stroke-linejoin="round">
  <rect x="80" y="91" width="40" height="10" rx="2" fill="#5a4a3a"/>
  <circle cx="84.5" cy="96" r="2.4" fill="#c8a060"/><circle cx="115.5" cy="96" r="2.4" fill="#c8a060"/>
</g>
<path d="M84 93 H116" stroke="#9a8064" stroke-width="1.4" opacity=".8"/>
<path d="M72 42 C80 34 92 32 100 32" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".45"/>
<path d="M66 104 C68 96 74 94 80 94" fill="none" stroke="#e8eaee" stroke-width="2" stroke-linecap="round" opacity=".35"/>
</svg>`;
}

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

/** Les monstres par nom (celui du niveau), le rat par défaut. */
export const MONSTRES = {
  'Rat des ossuaires': ratDesOssuaires,
  'Gobelin lampiste': gobelinLampiste,
  'Gargouille muette': gargouilleMuette,
  Minotaure: minotaure,
};

/** @param {string} nom @param {{blesse?: boolean}} [o] */
export function monstre(nom, o) {
  return (MONSTRES[/** @type {keyof typeof MONSTRES} */ (nom)] || ratDesOssuaires)(o);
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

const ARCHE = 'M8 61 V22 C8 6 38 6 38 22 V61 Z';

/**
 * La porte vers la salle suivante, en quatre calques que le CSS anime : le cadre de
 * pierre et la lumière de la salle suivante (fixes), le battant (qui pivote sur ses
 * gonds) et le cadenas (qui tombe quand la clé est gravée).
 */
export function porte() {
  const k = uid('p');
  const svg = (/** @type {string} */ corps, /** @type {string} */ defs = '') =>
    `<svg viewBox="0 0 46 64" aria-hidden="true">${defs ? `<defs>${defs}</defs>` : ''}${corps}</svg>`;
  const cadre = svg(`<path d="M2 63 V22 C2 0 44 0 44 22 V63 Z" fill="url(#${k}c)" stroke="${ENCRE}" stroke-width="2"/>
<path d="${ARCHE}" fill="#070504" stroke="${ENCRE}" stroke-width="2"/>
<path d="M2 30 H8 M2 46 H8 M38 30 H44 M38 46 H44 M11 4.6 L14 9.5 M23 1.5 V7 M35 4.6 L32 9.5" stroke="#2a221b" stroke-width="1.6"/>`,
    `<linearGradient id="${k}c" x1="0" x2="1"><stop offset="0" stop-color="#7a6a58"/><stop offset="1" stop-color="#4a3f34"/></linearGradient>`);
  const lumiere = svg(`<path d="${ARCHE}" fill="url(#${k}l)"/>
<path d="M14 61 L23 40 L32 61 Z" fill="#fff6d8" opacity=".35"/>`,
    `<radialGradient id="${k}l" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="#fff4cc"/><stop offset=".55" stop-color="#ffc260"/><stop offset="1" stop-color="#a8561a"/></radialGradient>`);
  const battant = svg(`<path d="${ARCHE}" fill="url(#${k}b)" stroke="${ENCRE}" stroke-width="2"/>
<path d="M15.5 61 V10.5 M23 61 V7.5 M30.5 61 V10.5" stroke="#2a1a0e" stroke-width="1.6"/>
<path d="M8 21 H38 M8 50 H38" stroke="#2b2622" stroke-width="3.4"/>
<path d="M8 21 H38 M8 50 H38" stroke="#6b625a" stroke-width="1.2"/>
<circle cx="11.5" cy="21" r="1.2" fill="#8a8078"/><circle cx="34.5" cy="21" r="1.2" fill="#8a8078"/><circle cx="11.5" cy="50" r="1.2" fill="#8a8078"/><circle cx="34.5" cy="50" r="1.2" fill="#8a8078"/>`,
    `<linearGradient id="${k}b" x1="0" x2="1"><stop offset="0" stop-color="#5a3a20"/><stop offset=".5" stop-color="#6e4826"/><stop offset="1" stop-color="#3e2614"/></linearGradient>`);
  const cadenas = svg(`<path d="M18.5 33 V29 C18.5 23 27.5 23 27.5 29 V33" fill="none" stroke="#3a3430" stroke-width="3.4"/>
<path d="M18.5 33 V29 C18.5 23 27.5 23 27.5 29 V33" fill="none" stroke="#a8a098" stroke-width="1.4"/>
<rect x="15" y="32" width="16" height="13" rx="2.5" fill="url(#${k}o)" stroke="${ENCRE}" stroke-width="1.8"/>
<circle cx="23" cy="37" r="2" fill="${ENCRE}"/><path d="M22.2 37.5 h1.6 l.6 4 h-2.8 z" fill="${ENCRE}"/>`,
    `<linearGradient id="${k}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2d27a"/><stop offset="1" stop-color="#a8761e"/></linearGradient>`);
  return `<span class="p-cadre">${cadre}</span><span class="p-lumiere">${lumiere}</span><span class="p-battant">${battant}</span><span class="p-cadenas">${cadenas}</span>`;
}
