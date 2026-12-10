// Cortège : les icônes, en pixel art, depuis les sprites 16×16 du jeu (pixels16.js).
// Aucune dépendance : un petit encodeur PNG (zlib de Node).
//   node tools/cortege-icones.mjs           écrit les icônes du jeu (variante A)
//   node tools/cortege-icones.mjs --essai   écrit les deux variantes dans docs/cortege/icones/
// Icônes du jeu : cortege/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { MAPS16, COTE16, PAL16 } from "../cortege/src/render/pixels16.js";

const JEU = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "cortege");

// Le meneur : une couronne posée sur le casque du chevalier, de face (A) ; ou le cortège
// en marche, de profil, le meneur couronné devant (B).
// La couronne REMPLACE le haut du casque (posée au-dessus, elle se mêlait au cimier).
const COURONNE = ['....Y.YYYY.Y....', '....YUYUUYUY....'];
const couronne = (m, dx = 0) => [...COURONNE.map((r) => (dx < 0 ? r.slice(-dx) + '.'.repeat(-dx) : r)), ...m.slice(2)];
const MENEUR = couronne(MAPS16.knight);
const MENEUR_COTE = couronne(COTE16.knight, -1);

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

/** Une grille de lettres (pixels16) en pixels, avec son contour sombre : null = vide. */
function trace(m) {
  const h = m.length, w = m[0].length, at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y][x] !== '.';
  const out = [];
  for (let y = -1; y <= h; y++) { const r = []; for (let x = -1; x <= w; x++) r.push(at(x, y) ? PAL16[m[y][x]] : [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([a, b]) => at(x + a, y + b)) ? PAL16.k : null); out.push(r); }
  return out;
}

/**
 * @param size taille en px
 * @param frac part de la hauteur occupée par le dessin (plus petite pour l'icône masquable)
 * @param frame cadre cuivre (pas sur l'icône masquable : Android la découpe)
 * @param v 'A' (le meneur de face) ou 'B' (le cortège en marche)
 */
function icon(size, frac, frame, v = 'A') {
  const img = Buffer.alloc(size * size * 4);
  const put = (x, y, rgb) => { if (x < 0 || y < 0 || x >= size || y >= size) return; const i = (y * size + x) * 4; img[i] = rgb[0]; img[i + 1] = rgb[1]; img[i + 2] = rgb[2]; img[i + 3] = 255; };
  const rect = (x, y, w, h, rgb) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, rgb); };
  // Le sol de la plaine, comme le plateau : damier, joint, arête.
  const tile = size / 8;
  for (let ty = 0; ty < 8; ty++) for (let tx = 0; tx < 8; tx++) {
    const x0 = Math.round(tx * tile), y0 = Math.round(ty * tile), x1 = Math.round((tx + 1) * tile), y1 = Math.round((ty + 1) * tile);
    rect(x0, y0, x1 - x0, y1 - y0, hex((tx + ty) % 2 ? "#215466" : "#1d4a5a"));
    rect(x0, y0, x1 - x0, Math.max(1, Math.round(tile / 16)), hex("#2b6a78"));
    rect(x0, y1 - Math.max(1, Math.round(tile / 16)), x1 - x0, Math.max(1, Math.round(tile / 16)), hex("#17394a"));
  }
  // Les figures : [grille tracée, x, y en pixels de dessin] ; puis tout est mis à l'échelle.
  const figs = v === 'A' ? [[trace(MENEUR), 0, 0]]
    : [[trace(COTE16.mage), 0, 4], [trace(COTE16.archer), 11, 3], [trace(MENEUR_COTE), 22, 0]];
  const W = Math.max(...figs.map(([g, x]) => x + g[0].length)), H = Math.max(...figs.map(([g, , y]) => y + g.length));
  const px = Math.floor((size * frac) / Math.max(W, H)), ox = Math.round((size - W * px) / 2), oy = Math.round((size - H * px) / 2);
  const sh = hex("#0c2a24");
  for (const [g, x, y] of figs) {
    const w = g[0].length, base = oy + (y + g.length - 1) * px;
    rect(ox + (x + 3) * px, base - Math.round(px * 0.4), (w - 6) * px, Math.round(px * 0.9), sh);
    g.forEach((r, j) => r.forEach((c, i) => { if (c) rect(ox + (x + i) * px, oy + (y + j) * px, px, px, hex(c)); }));
  }
  if (frame) {
    const b = Math.max(2, Math.round(size / 32)), cuivre = hex("#e38a52"), sombre = hex("#5a2a10");
    rect(0, 0, size, b, cuivre); rect(0, size - b, size, b, cuivre); rect(0, 0, b, size, cuivre); rect(size - b, 0, b, size, cuivre);
    rect(b, b, size - 2 * b, Math.max(1, b >> 1), sombre); rect(b, b, Math.max(1, b >> 1), size - 2 * b, sombre);
  }
  return png(size, size, img);
}

const jeu = (v) => ({
  "icon-192.png": icon(192, 0.7, true, v),
  "icon-512.png": icon(512, 0.7, true, v),
  // Masquable : tout ce qui compte tient dans le cercle sûr (80 % du côté).
  "icon-maskable-512.png": icon(512, v === 'A' ? 0.58 : 0.72, false, v),
  "apple-touch-icon.png": icon(180, v === 'A' ? 0.66 : 0.8, false, v),
});
if (process.argv.includes("--essai")) {
  const D = path.join(JEU, "..", "docs", "cortege", "icones");
  fs.mkdirSync(D, { recursive: true });
  for (const v of ["A", "B"]) for (const [f, b] of Object.entries(jeu(v))) fs.writeFileSync(path.join(D, v + "-" + f), b);
  console.log("essais écrits dans docs/cortege/icones/");
} else {
  const files = jeu("A");
  for (const [f, b] of Object.entries(files)) fs.writeFileSync(path.join(JEU, f), b);
  console.log("icônes écrites : " + Object.keys(files).join(", "));
}
