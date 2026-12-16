// Sert le dépôt sur http://127.0.0.1:8765 pour essayer le jeu dans le navigateur de l'ordinateur
// (page d'essai des gardiens : /tools/crypte/essai-gardiens.html). Rien n'est publié.
import { servir } from '../serveur.mjs';
const srv = await servir(Number(process.env.PORT) || 8765);
console.log('Lettres & Dragons en local : ' + srv.base + 'tools/crypte/essai-gardiens.html');
