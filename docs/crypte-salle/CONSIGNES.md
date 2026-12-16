# Lettres & Dragons : consignes pour peindre

Tailles mesurées dans le jeu le 2026-12-16 (`tools/crypte/mesure-icones.mjs`), sur cinq écrans :
petit téléphone, ton Pixel, grand téléphone, tablette, ordinateur. « px » = pixels de l'image.

## Règles communes

- **PNG avec une VRAIE transparence** pour tout ce qui se pose sur autre chose : icônes, portes,
  objets de décor, monstres. Un damier gris peint ou un fond blanc ne sont pas de la transparence :
  le jeu les afficherait tels quels. (Tes planches « sans fond » de webp étaient parfaites.)
- **Une image par élément**, ou une planche où chaque élément est bien séparé des autres
  par du vide (au moins 20 px), sans libellé qui le touche.
- **Pas de texte** dans les images : les mots sont écrits par le jeu.
- **Lumière qui vient d'en haut à gauche**, comme les gardiens.

## Les icônes

Elles s'affichent PETIT : la règle d'or est de se lire en un coup d'œil à 40 px.
Contour sombre épais, silhouette simple, peu de détails fins, couleurs franches.

| Icône | Où | Taille à l'écran (de petit téléphone à grand) | À peindre |
|---|---|---|---|
| Gemme | coin bas droit d'une case lettre | 26 à 60 px | 256 × 256 |
| Clé | idem | 26 à 60 px | 256 × 256 |
| Coffre | idem | 26 à 60 px | 256 × 256 |
| Lanterne, parchemin, potion | boutons d'objets, en bas à droite du couloir | 68 à 102 px | 256 × 256 |
| Cœur plein, cœur vide | en haut à gauche | 38 à 57 px | 256 × 256 |
| Cadenas de la clé (or), cadenas du monstre (fer griffé), cadenas « salle refermée » | sur la flèche ▸ / ◂ | 40 à 60 px | 256 × 256 |

- Toile **carrée**, la figure centrée, qui remplit environ 90 % (petite marge autour).
- Gemme, clé et coffre se posent sur la case crème (#f5ecd4) : ils doivent se voir sur du clair.
  Les objets et les cœurs se posent sur du sombre : ils doivent se voir sur du foncé.
  Le contour sombre règle les deux cas.
- Un objet déjà utilisé, une gemme sur une case finie : le jeu les grise lui-même, pas besoin
  d'une deuxième image.
- **L'icône de l'application** (écran d'accueil du téléphone) : 1024 × 1024, **opaque** (pas de
  transparence), le motif dans le **rond central de 80 %** (Android rogne les coins en cercle ou en
  goutte), lisible à 48 px.

## Les cases murées du damier (les cases vides)

Aujourd'hui : un fond de pierres + un détail parmi huit (crâne, torche, toile d'araignée, bougies,
chaîne, fissure et mousse, os croisés, soupirail).

- **Carrées**, **512 × 512** conseillé, 256 × 256 au minimum (elles font 72 à 168 px à l'écran).
- **Opaques** (elles remplissent toute la case) : PNG ou WebP.
- **Vue de face, à plat**, sans perspective : c'est un mur, pas une salle.
- **Sombres et calmes** : les cases à remplir sont crème, c'est leur contraste qui guide l'œil.
  Rien de crème ni de très clair sur une grande surface.
- Les coins sont **légèrement arrondis** et les cases séparées de 2 px de pierre : garde le
  détail important loin des bords (marge de 8 %).
- Le détail doit se lire à 72 px : grandes formes simples.
- **Deux façons**, au choix :
  1. 8 à 12 cases complètes (pierre + détail déjà peints ensemble) ;
  2. 3 ou 4 fonds de pierre seuls + les détails à part sur fond transparent (je les combine :
     plus de variété pour le même travail).
- Une version par ambiance si tu veux (pierre ocre des caves, grise de la crypte, couleur d'os
  des catacombes, sombre et rougeoyante de l'abîme).

## Les décors (rappel, gabarit dans ce dossier)

- Fond : 2160 × 1008 conseillé, 1620 × 756 minimum, opaque (JPEG accepté).
- Toujours visible de x 390 à x 1770 ; haut calme et sombre ; le monstre a ses pieds vers y 948.
- **Portes : de préférence SANS cadre de pierre** (le battant de bois, la grille, la lumière qui
  passe) en PNG transparent, pour que chaque fond garde son arc à lui (l'arc aux crânes des
  catacombes, par exemple). Je les ajuste à l'ouverture de chaque fond.
- Objets de décor (bannières, niches, tonneaux, chaînes, os, flaques…) : PNG transparent, vus de
  face, 300 à 500 px de haut.
