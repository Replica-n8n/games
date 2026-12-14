// Convertit un niveau au format du prototype vers le format normalisé.
// Usage : node convertir-poc.mjs <entree.json> <sortie.json> <id> <graine> <difficulte>
import fs from 'node:fs';
const [, , entree, sortie, id, graine, difficulte] = process.argv;
/** @type {{rooms: any[], boss: {name: string, clue: string}}} format libre du prototype */
const poc = JSON.parse(fs.readFileSync(entree, 'utf8'));
const niveau = {
  id,
  seed: Number(graine),
  difficulty: Number(difficulte),
  rooms: poc.rooms.map((rm) => ({
    rows: rm.rows,
    words: rm.words.map((/** @type {any} */ w) => ({ d: w.d, r: w.r, c: w.c, answer: w.w, clue: w.clue })),
    key: rm.key,
    chest: rm.chest,
    item: rm.item,
    gems: rm.gems,
    monster: { name: rm.mon[0], hp: rm.mon[1], points: rm.mon[2] },
  })),
  boss: { answer: poc.boss.name, clue: poc.boss.clue },
};
fs.writeFileSync(sortie, JSON.stringify(niveau, null, 1) + '\n');
