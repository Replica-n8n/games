/* Lettres & Dragons : service worker. Patron de crownfall/sw.js.
   ⚠️ VERSION n'existe QU'ICI. La changer à chaque modification d'un fichier de
   SHELL, sinon le téléphone garde l'ancienne version. Trois chiffres,
   majeur.mineur.correctif (docs/crypte-versions.md). L'accueil l'affiche,
   demandée au service par message. */
var VERSION = "crypte-1.10.0";
/* Tous nos jeux partagent l'origine replica-n8n.github.io, donc le même
   CacheStorage : le cache porte le nom du jeu et de sa portée, et l'activation ne
   supprime QUE les siens. */
var PREFIXE = "crypte:" + new URL(self.registration.scope).pathname + ":";
var CACHE = PREFIXE + VERSION;
/* CHAQUE module importé doit être ici : un module oublié = jeu cassé hors ligne
   (tools/crypte/pwa.mjs le vérifie). */
var SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./engine/moteur.js",
  "./engine/niveau.js",
  "./engine/config.js",
  "./engine/jour.js",
  "./engine/gardiens.js",
  "./ui/dessins.js",
  "./niveaux/pack-1.json",
  "./niveaux/pack-2.json",
  "./niveaux/pack-3.json",
  "./niveaux/pack-4.json",
  "./polices/cinzel.woff2",
  "./polices/inter.woff2",
  "./manifest.json",
  "./icone-192.png",
  "./decors/abime.webp",
  "./decors/catacombes.webp",
  "./decors/caves.webp",
  "./decors/crypte.webp",
  "./decors/porte-fermee.webp",
  "./decors/porte-grille.webp",
  "./decors/porte-ouverte.webp",
  "./decors/salle.webp",
  "./icones/cadenas-cle.webp",
  "./icones/cadenas-ferme.webp",
  "./icones/cadenas-monstre.webp",
  "./icones/cle.webp",
  "./icones/coeur-vide.webp",
  "./icones/coeur.webp",
  "./icones/coffre.webp",
  "./icones/gemme.webp",
  "./icones/lanterne.webp",
  "./icones/parchemin.webp",
  "./icones/potion.webp",
  "./murs/mur-0.webp",
  "./murs/mur-1.webp",
  "./murs/mur-2.webp",
  "./murs/mur-3.webp",
  "./murs/mur-4.webp",
  "./murs/mur-5.webp",
  "./murs/mur-6.webp",
  "./murs/mur-7.webp",
  "./icone-512.png",
  "./gardiens/meduse-normal.png",
  "./gardiens/meduse-battu.png",
  "./gardiens/meduse-ombre.png",
  "./gardiens/cerbere-normal.png",
  "./gardiens/cerbere-battu.png",
  "./gardiens/cerbere-ombre.png",
  "./gardiens/chimere-normal.png",
  "./gardiens/chimere-battu.png",
  "./gardiens/chimere-ombre.png",
  "./gardiens/sorciere-normal.png",
  "./gardiens/sorciere-battu.png",
  "./gardiens/sorciere-ombre.png",
  "./gardiens/fantome-normal.png",
  "./gardiens/fantome-battu.png",
  "./gardiens/fantome-ombre.png",
  "./gardiens/basilic-normal.png",
  "./gardiens/basilic-battu.png",
  "./gardiens/basilic-ombre.png",
  "./gardiens/harpie-normal.png",
  "./gardiens/harpie-battu.png",
  "./gardiens/harpie-ombre.png",
  "./gardiens/sirene-normal.png",
  "./gardiens/sirene-battu.png",
  "./gardiens/sirene-ombre.png",
  "./gardiens/griffon-normal.png",
  "./gardiens/griffon-battu.png",
  "./gardiens/griffon-ombre.png",
  "./gardiens/manticore-normal.png",
  "./gardiens/manticore-battu.png",
  "./gardiens/manticore-ombre.png",
  "./gardiens/minotaure-normal.png",
  "./gardiens/minotaure-battu.png",
  "./gardiens/minotaure-ombre.png",
  "./gardiens/dragon-normal.png",
  "./gardiens/dragon-battu.png",
  "./gardiens/dragon-ombre.png",
  "./gardiens/vampire-normal.png",
  "./gardiens/vampire-battu.png",
  "./gardiens/vampire-ombre.png",
  "./gardiens/kraken-normal.png",
  "./gardiens/kraken-battu.png",
  "./gardiens/kraken-ombre.png",
  "./gardiens/squelette-normal.png",
  "./gardiens/squelette-battu.png",
  "./gardiens/squelette-ombre.png",
  "./gardiens/araignee-normal.png",
  "./gardiens/araignee-battu.png",
  "./gardiens/araignee-ombre.png",
  "./gardiens/rat-normal.png",
  "./gardiens/rat-battu.png",
  "./gardiens/rat-ombre.png",
  "./gardiens/chauve-souris-normal.png",
  "./gardiens/chauve-souris-battu.png",
  "./gardiens/chauve-souris-ombre.png",
  "./gardiens/gelee-normal.png",
  "./gardiens/gelee-battu.png",
  "./gardiens/gelee-ombre.png",
  "./gardiens/gobelin-normal.png",
  "./gardiens/gobelin-battu.png",
  "./gardiens/gobelin-ombre.png",
  "./gardiens/orc-normal.png",
  "./gardiens/orc-battu.png",
  "./gardiens/orc-ombre.png",
  "./gardiens/zombie-normal.png",
  "./gardiens/zombie-battu.png",
  "./gardiens/zombie-ombre.png",
  "./gardiens/gargouille-normal.png",
  "./gardiens/gargouille-battu.png",
  "./gardiens/gargouille-ombre.png",
  "./gardiens/troll-normal.png",
  "./gardiens/troll-battu.png",
  "./gardiens/troll-ombre.png",
  "./gardiens/golem-normal.png",
  "./gardiens/golem-battu.png",
  "./gardiens/golem-ombre.png"
];

self.addEventListener("install", function(e){
  /* Chaque fichier est demandé avec la VERSION dans son adresse : les relais de
     GitHub Pages gardent un fichier ~10 min après une publication, et sans ça le
     nouveau service rangerait l'ANCIEN fichier pour de bon. */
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
     fait AVANT de rendre la réponse. */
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
