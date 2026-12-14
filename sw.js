/* L'ARCADE : service worker de la page d'accueil, et d'elle seule. Chaque jeu a
   le sien, dans son dossier, avec une portée plus précise : c'est lui qui sert
   ses pages, jamais celui-ci. Patron de bataille/sw.js.
   ⚠️ VERSION n'existe QU'ICI. La changer à chaque modification d'un fichier de
   SHELL (dont la liste des jeux de index.html).
   Trois chiffres, majeur.mineur.correctif (docs/arcade-versions.md) : du
   nouveau = mineur, une correction = correctif. */
var VERSION = "arcade-1.8.1";
/* Tous nos jeux et apps partagent l'origine replica-n8n.github.io, donc le même
   CacheStorage : le cache porte le nom du jeu et de sa portée, et l'activation ne
   supprime QUE les siens. */
var PREFIXE = "arcade:" + new URL(self.registration.scope).pathname + ":";
var CACHE = PREFIXE + VERSION;
var SHELL = [
  "./",
  "./index.html",
  "./polices/unbounded-latin.woff2",
  "./polices/outfit-latin.woff2",
  "./manifest.json",
  "./icone-192.png",
  "./icone-512.png",
  "./crypte/icone-192.png",
  "./cortege/icon-192.png",
  "./crownfall/icone-192.png",
  "./dig/icone-192.png",
  "./ghost-train/icone-192.png",
  "./patrouille/icone-192.png",
  "./bataille/icone-192.png",
  "./conviction/icone-192.png",
  "./toto/icone-192.png",
  "./paper-race/icone-192.png",
  "./serpentin/icone-192.png",
  "./echecs/icone-192.png"
];

self.addEventListener("install", function(e){
  /* Chaque fichier est demandé avec la VERSION dans son adresse : les relais de
     GitHub Pages gardent un fichier ~10 min après une publication, et sans ça le
     nouveau service rangerait l'ANCIEN fichier pour de bon (vécu sur le chevalier,
     v77). On le range sous son nom propre. */
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(SHELL.map(function(f){
        var frais = f + (f.indexOf("?") < 0 ? "?" : "&") + "v=" + encodeURIComponent(VERSION);
        return fetch(new Request(frais, { cache: "reload" })).then(function(res){
          if(!res.ok) throw new Error(f + " : " + res.status);
          return c.put(f, res);
        });
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("message", function(e){
  if(e.data === "version" && e.ports && e.ports[0]) e.ports[0].postMessage(VERSION);
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){
        return k.indexOf(PREFIXE) === 0 && k !== CACHE;
      }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

function coquille(){
  return caches.open(CACHE).then(function(c){ return c.match("./index.html"); });
}

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;
  if(new URL(req.url).origin !== location.origin) return;
  /* Tout ce qui vit dans le dossier d'un jeu appartient au service de CE jeu : on
     n'y touche pas (sauf son icône, que l'arcade affiche). Sans ça, hors ligne,
     l'arcade répondrait sa propre page à la place d'un jeu pas encore installé. */
  var rel = new URL(req.url).pathname.slice(new URL(self.registration.scope).pathname.length);
  if(rel.indexOf("/") >= 0 && rel.indexOf("polices/") !== 0 && !/^[a-z-]+\/icone-192\.png$/.test(rel)) return;

  /* Navigation : le réseau d'abord, revalidé (Pages garde le HTML 10 min en
     cache HTTP), la coquille hors ligne. */
  if(req.mode === "navigate"){
    e.respondWith(
      fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
        .then(function(res){ return res.ok ? res : coquille().then(function(hit){ return hit || res; }); })
        .catch(coquille)
    );
    return;
  }

  /* Le reste : cache d'abord, dans NOTRE cache seulement. La copie (clone) se
     fait AVANT de rendre la réponse : faite plus tard, « body already used », en
     silence, et rien n'est rangé. */
  e.respondWith(
    caches.open(CACHE).then(function(c){
      return c.match(req, { ignoreSearch: true }).then(function(hit){
        return hit || fetch(req).then(function(res){
          if(res.ok && !new URL(req.url).search) c.put(req, res.clone()).catch(function(){});
          return res;
        });
      });
    })
  );
});
