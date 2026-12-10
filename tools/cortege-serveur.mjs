// Sert le dépôt sur un port fixe, pour l'aperçu du navigateur pendant le travail.
//   node tools/cortege-serveur.mjs [port]   puis http://127.0.0.1:5180/cortege/
import { servir } from "./serveur.mjs";
const s = await servir(Number(process.argv[2]) || 5180);
console.log("Cortège servi sur " + s.base + "cortege/");
