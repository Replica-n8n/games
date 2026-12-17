// Sert le dépôt sur http://127.0.0.1:8765 pour essayer le jeu dans le navigateur de l'ordinateur
// (page d'essai des gardiens : /tools/crypte/essai-gardiens.html). Rien n'est publié.
// Le Kraken et le Squelette ne sortent dans aucun donjon (les y mettre changerait 19 grilles) :
// ICI seulement, le pack facile reçoit deux donjons de plus, copies du premier avec l'un d'eux
// pour gardien, pour essayer leur combat.
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};
const EN_PLUS = [
  { id: 'essai-kraken', answer: 'KRAKEN', clue: 'Ses bras géants coulent les navires' },
  { id: 'essai-squelette', answer: 'SQUELETTE', clue: 'Il ne reste de lui que les os' },
];

const serveur = http.createServer((req, res) => {
  let rel = decodeURIComponent((req.url || '/').split('?')[0]);
  if (rel.endsWith('/')) rel += 'index.html';
  const fichier = path.join(RACINE, rel);
  if (!fichier.startsWith(RACINE) || !fs.existsSync(fichier)) { res.writeHead(404).end('non'); return; }
  const type = TYPES[path.extname(fichier)] || 'application/octet-stream';
  if (rel === '/crypte/niveaux/pack-1.json') {
    const pack = JSON.parse(fs.readFileSync(fichier, 'utf8'));
    for (const g of EN_PLUS) pack.push({ ...pack[0], id: g.id, boss: { answer: g.answer, clue: g.clue } });
    res.writeHead(200, { 'content-type': type }).end(JSON.stringify(pack));
    return;
  }
  res.writeHead(200, { 'content-type': type });
  fs.createReadStream(fichier).pipe(res);
});
const port = Number(process.env.PORT) || 8765;
serveur.listen(port, '127.0.0.1', () => console.log(`Lettres & Dragons en local : http://127.0.0.1:${port}/tools/crypte/essai-gardiens.html`));
