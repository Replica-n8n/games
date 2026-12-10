// Cortège : les icônes, en pixel art, depuis le sprite du chevalier du jeu.
// Aucune dépendance : un petit encodeur PNG (zlib de Node).
//   node tools/cortege-icones.mjs
// Écrit cortege/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { MAPS, PAL } from "../cortege/src/render/pixels.js";

const JEU = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "cortege");

// Le meneur : la couronne du jeu posée sur le casque du chevalier.
const LEADER = [".Y.YY.Y.", ".YYYYYY.", ...MAPS.knight];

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

/**
 * @param size taille en px
 * @param frac part de la hauteur occupée par le meneur (plus petite pour l'icône masquable)
 * @param frame cadre doré (pas sur l'icône masquable : Android la découpe)
 */
function icon(size, frac, frame) {
  const img = Buffer.alloc(size * size * 4);
  const put = (x, y, rgb) => { if (x < 0 || y < 0 || x >= size || y >= size) return; const i = (y * size + x) * 4; img[i] = rgb[0]; img[i + 1] = rgb[1]; img[i + 2] = rgb[2]; img[i + 3] = 255; };
  const rect = (x, y, w, h, rgb) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, rgb); };
  // Le sol de l'arène : damier de la nuit violette, cases de 1/8 de l'icône.
  const tile = size / 8;
  for (let ty = 0; ty < 8; ty++) for (let tx = 0; tx < 8; tx++) {
    const x0 = Math.round(tx * tile), y0 = Math.round(ty * tile), x1 = Math.round((tx + 1) * tile), y1 = Math.round((ty + 1) * tile);
    rect(x0, y0, x1 - x0, y1 - y0, hex((tx + ty) % 2 ? "#241d3b" : "#211a35"));
    rect(x0, y0, x1 - x0, Math.max(1, Math.round(tile / 12)), hex("#2d2549"));
  }
  const px = Math.floor((size * frac) / LEADER.length);
  const w = 8 * px, h = LEADER.length * px, ox = Math.round((size - w) / 2), oy = Math.round((size - h) / 2);
  // Ombre au sol, en pixels elle aussi.
  const sh = hex("#0c0918");
  for (let i = 1; i < 7; i++) rect(ox + i * px, oy + h - Math.round(px * 0.35), px, Math.round(px * 0.7), sh);
  LEADER.forEach((row, y) => { for (let x = 0; x < 8; x++) { const ch = row[x]; if (ch !== ".") rect(ox + x * px, oy + y * px, px, px, hex(PAL[ch])); } });
  if (frame) {
    const b = Math.max(2, Math.round(size / 32)), gold = hex("#f5c542"), dark = hex("#7a3b1c");
    rect(0, 0, size, b, gold); rect(0, size - b, size, b, gold); rect(0, 0, b, size, gold); rect(size - b, 0, b, size, gold);
    rect(b, b, size - 2 * b, Math.max(1, b >> 1), dark); rect(b, b, Math.max(1, b >> 1), size - 2 * b, dark);
  }
  return png(size, size, img);
}

const files = {
  "icon-192.png": icon(192, 0.7, true),
  "icon-512.png": icon(512, 0.7, true),
  // Masquable : tout ce qui compte tient dans le cercle sûr (80 % du côté).
  "icon-maskable-512.png": icon(512, 0.52, false),
  "apple-touch-icon.png": icon(180, 0.66, false),
};
for (const [f, b] of Object.entries(files)) fs.writeFileSync(path.join(JEU, f), b);
console.log("icônes écrites : " + Object.keys(files).join(", "));
