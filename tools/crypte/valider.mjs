// Valide tous les niveaux de crypte/niveaux/ (ou ceux passés en argument). Code 1 si une erreur.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validerNiveau } from './valider-niveau.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const dossier = path.join(ici, '../../crypte/niveaux');
const fichiers = process.argv.length > 2
  ? process.argv.slice(2)
  : fs.readdirSync(dossier).filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => path.join(dossier, f));

let mauvais = 0;
for (const f of fichiers) {
  const err = validerNiveau(JSON.parse(fs.readFileSync(f, 'utf8')));
  if (err.length) {
    mauvais++;
    console.log(`✗ ${path.basename(f)}`);
    for (const e of err) console.log('   ' + e);
  } else console.log(`✓ ${path.basename(f)}`);
}
console.log(`${fichiers.length - mauvais}/${fichiers.length} niveaux valides`);
process.exit(mauvais ? 1 : 0);
