# Cortège : le voyage (environmental storytelling)

Conception validée par Julie le 2026-12-13. Vient AVANT l'étape 2 (évolutions), pour que
les objets des chefs et le futur camp s'appuient sur la route.

## Pourquoi

Les trois mondes (plaine, crypte, marais) se suivent sans lien : on se bat contre des orcs
sans savoir pourquoi. Comme dans le Seigneur des anneaux ou les premiers Castlevania, la
succession des lieux doit raconter le monde, sans aucun dialogue.

## L'histoire, sans un mot

Les orcs ont brûlé ton village. Ton cortège remonte leur piste jusqu'à leur forteresse ; en
chemin des survivants le rejoignent (les recrues). Au bout, le seigneur orc tombe et le
village se relève.

## La route : 7 lieux de 5 vagues

| # | Lieu | Vagues | Terrain | Monstre propre | Fretin | Chef | Traces |
|---|---|---|---|---|---|---|---|
| 1 | Le village | 1-5 | murs de maisons en ruine | orc à torche | rats | chef pillard | toits en flammes, braises, puits |
| 2 | La plaine | 6-10 | dégagé | aucun | mini | orc sur un loup | champs piétinés, charrette renversée |
| 3 | La forêt | 11-15 | troncs | loup (en meute) | araignées | loup-garou | campement orc abandonné |
| 4 | Le marais | 16-20 | souches + boue | grenouille | têtard | sorcière des marais | pontons cassés |
| 5 | La crypte | 21-25 | piliers | feu follet | flammèche | nécromancien | tombes ouvertes |
| 6 | La montagne | 26-30 | rochers | gobelin frondeur | chauves-souris | troll | col enneigé, étendards orcs |
| 7 | La forteresse | 31-35 | remparts | orc arbalétrier | gobelins | seigneur orc | volcan, cages de prisonniers |

- Le marais passe AVANT la crypte (les feux follets tirent : la crypte est plus dure).
- Les noms de chefs et de monstres peuvent encore changer ; leur rôle non.
- Une partie part TOUJOURS du village (rogue-lite) : rien ne change à l'équilibrage de départ.

## Les chefs : un geste chacun

Le gros orc d'aujourd'hui n'est plus qu'un chef parmi d'autres. Chaque chef a UN geste à lui,
lisible, réglé au robot :

| Chef | Geste |
|---|---|
| Pillard | pose du feu au sol (zone qui blesse quelques secondes) |
| Orc sur un loup | charge en ligne droite, annoncée |
| Loup-garou | bondit sur le cortège, annoncé |
| Sorcière | appelle des têtards |
| Nécromancien | relève un mort |
| Troll | lance des rochers, que les murs arrêtent |
| Seigneur orc | deux phases |

Plus tard (étape 2), chaque chef lâchera un objet de son lieu.

## Ce qui raconte le voyage

**La carte entre deux lieux** : après chaque chef, avant les améliorations, 3 secondes sans
texte. Carte du pays en pixel art, chemin reliant les 7 lieux, le cortège (petits héros)
avance d'un lieu au suivant. Ce qui n'a jamais été atteint est sous le brouillard, sauf la
forteresse, qui fume toujours au bout (le but se voit dès la première partie). Toucher passe ;
en animations réduites, le cortège apparaît directement au nouveau lieu.

**L'horizon** : dans le dehors autour de l'arène, la forteresse se voit, lointaine au
village et plus grande lieu après lieu ; à la montagne, le volcan derrière. Une silhouette
peinte avec le dehors, une fois par lieu : aucun coût par image.

**La mémoire** : le lieu le plus loin atteint est retenu (brouillard levé jusque-là), et un
record « voyage fini ». Le reste ne change pas.

**La fin** : le seigneur orc battu, scène sans mots d'une dizaine de secondes : la forteresse
s'effondre, les cages s'ouvrent, le cortège rentre au village qui se relève (toits refaits,
fumée de cheminée). Puis « Encore » (le voyage repart plus dur dans la même partie, comme la
boucle d'aujourd'hui) ou « Accueil ». Le village rebâti deviendra le camp de l'étape 3.

## Construction

- `WORLDS` devient la ROUTE : liste ordonnée de lieux, chacun avec ses champs actuels
  (`walls`, `mud`, `extra`, `fretin`) plus `chef`. `worldOf(vague)` suit la route ; après le
  dernier lieu, la boucle suivante (`loopOf`) repart au village.
- Les chefs vivent dans `CHEFS` (`balance.js`) ; le moteur reste pur et déterministe.
- La carte et la scène de fin ont leur propre fichier de rendu, peint une fois.
- Sauvegarde : le lieu le plus loin et le voyage fini.
- Pendant les livraisons, la route ne contient que les lieux dessinés ; tant que la forteresse
  n'existe pas, on boucle comme aujourd'hui, la fin arrive avec elle.

## Livraisons (une version chacune, planche montrée avant de livrer)

| Version | Contenu |
|---|---|
| 1.8.0 | Le village complet (terrain, orc à torche, rats, chef pillard), la carte, l'horizon, la mémoire du plus loin. Route : village, plaine, marais, crypte. |
| 1.9.0 | La forêt (loup, araignées, loup-garou). |
| 1.10.0 | Les chefs de la plaine, du marais et de la crypte. |
| 1.11.0 | La montagne (gobelin, chauves-souris, troll). |
| 1.12.0 | La forteresse, le seigneur orc, la scène de fin, « Encore ». |

## Vérification (au robot, jamais à l'œil)

- La médiane du robot moyen reste vers la vague 17 (`cortege-simulation --controle`).
- Quand la fin existe : le robot fort gagne le voyage dans 30 à 60 % des parties.
- Aucun lieu ne fait un mur : taux de défaite par lieu.
- Planches : une par lieu (sol, décor, monstre, chef, horizon), la carte, la fin ; images par
  seconde avec la carte graphique ; contrastes 3:1 pour les icônes.
