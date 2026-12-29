import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

/* Un serveur de fichiers minuscule, pour les controles.
   Un service worker refuse file:// : il lui faut un contexte sur, et
   127.0.0.1 en est un. Toutes les verifications passent donc par ici. */

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

/** @param racine un autre dossier à servir (par défaut le dépôt), ex. une ancienne version extraite */
export async function servir(portVoulu = 0, racine = RACINE) {
  const servis = [];
  const serveur = http.createServer((req, res) => {
    let rel = decodeURIComponent(req.url.split("?")[0]);
    if (rel.endsWith("/")) rel += "index.html";
    const fichier = path.join(racine, rel);
    if (!fichier.startsWith(racine) || !fs.existsSync(fichier)) {
      servis.push({ rel, code: 404 });
      res.writeHead(404).end("non");
      return;
    }
    const type = TYPES[path.extname(fichier)] || "application/octet-stream";
    servis.push({ rel, code: 200, type });
    res.writeHead(200, { "content-type": type });
    fs.createReadStream(fichier).pipe(res);
  });

  await new Promise((ok) => serveur.listen(portVoulu, "127.0.0.1", ok));
  const port = serveur.address().port;

  return {
    base: `http://127.0.0.1:${port}/`,
    jeu: `http://127.0.0.1:${port}/serpentin/`,
    /* le chevalier en 2D : le secours des appareils sans 3D, avec les mêmes règles */
    classique: `http://127.0.0.1:${port}/serpentin/classique.html`,
    servis,
    arreter: () => serveur.close(),
  };
}
