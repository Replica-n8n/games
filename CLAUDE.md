# games

Un jeu PWA par dossier (`echecs/`, `serpentin/`, `paper-race/`). Vanilla JS, **aucune
dépendance, aucun outil de build**. Servi par GitHub Pages sur `main` :
`https://replica-n8n.github.io/games/<jeu>/`.

Le `README.md` décrit les jeux, leurs règles et leur état. Ce fichier ne le
répète pas : il donne ce qu'il faut savoir pour y toucher sans rien casser.

## Invariants

- **Les numéros de version ont trois chiffres, `majeur.mineur.correctif`**
  (depuis le 2026-10-17 ; avant, un compteur de publications que Julie a refusé :
  « v82 » faisait croire à 82 changements majeurs). Du nouveau = mineur, une
  correction ou une retouche = correctif, majeur = une ancienne sauvegarde ne
  marcherait plus. Le numéro nomme aussi le cache : il augmente à CHAQUE
  publication, au moins du correctif. Chaque jeu raconte les siens dans
  `docs/<jeu>-versions.md` (l'ancien compteur y est en face) ; ajouter la ligne
  en même temps que le numéro, `node --test tools/versions.test.mjs` refuse un
  numéro sans trois chiffres ou que le fichier ne raconte pas, et compare les
  témoins ci-dessous. Le préfixe ne change pas (`chevalier-`, `damier-`, `ppm-`,
  `V` pour la Bataille…) : le cache reste rangé sous le même nom.
- **`VERSION` existe en DEUX exemplaires pour `serpentin/`** : dans `sw.js`,
  qui nomme le cache, et dans `index.html`, qui l'affiche dans le menu. Les
  changer **toutes les deux** à chaque modification d'un fichier de `SHELL`,
  sinon le téléphone continue d'afficher l'ancienne version. ⚠️ Elles ont
  dérivé de trois crans le 2026-09-02 : `sw.js` à `v52`, la page à `v49` : le
  cache se mettait bien à jour, mais le seul endroit où lire ce qui tourne
  mentait. Un essai de `chevalier-moteur.mjs` les compare. Ce n'est pas une
  deuxième source mais un TÉMOIN, gardé exprès : la page vient du réseau, les
  scripts du cache, et le menu propose « Réparer » quand le service ne dit pas
  comme la page. Le menu affiche « Version x.y.z ».
- **`serpentin/` : le jeu en 3D (2.0.0).** `index.html` + `modeles.js` (formes, icônes) +
  `scene.js` (tout l'écran) ; `lib/three.min.js` est la copie de `dig/lib/`. Le moteur
  (`moteur.js`, `armes.js`, `bestioles.js`, `meteo.js`, `mondes.js`, `sons.js`) ne sait
  rien de la 3D et n'a pas changé. L'ancien dessin vit dans `classique.html`, ouvert tout
  seul si l'appareil n'a pas de 3D ou si un fichier 3D manque : `VERSION` y est un TROISIÈME
  témoin. Une arme, une bestiole ou un objet ajouté se dessine dans les DEUX.
  Les réglages par l'adresse (`?banc`, `?graine`, `?monde`, `?perso`, `?muet`) ne marchent
  qu'en local. La netteté baisse d'elle-même sous 51 puis sous 41 images par seconde ; le Labo
  (tenir le numéro de version 2 s en pause) dit les images par seconde et la netteté.
  Le piège s'ouvre et se referme en l'attendant : l'enfant doit comprendre rien qu'en regardant.
  Pièces, gel et icônes ont été jugés trop petits ou mal lus une fois : planche avant toute
  retouche. Bancs : `chevalier-3d.mjs` (hors ligne, passage depuis la 2D, secours, retour),
  `tools/chevalier3d/` (un par sujet ; `lourd`, `cout` et `demarrage` se lancent SEULS),
  `chevalier-flashs.mjs --3d`. Les `chevalier-*.mjs` plus anciens visent `classique.html`
  ou le moteur.
- **`paper-race/` : le dessin est dans `rendu.js`, le jeu dans `ui.js`** (scripts
  classiques : ils partagent leurs noms globaux, et `rendu.js` se charge AVANT
  `ui.js` car il donne `$`, le canevas et `render()`. Les branchements de
  « Revoir la course » attendent `brancherRevue()`, appelé par `ui.js`, sinon ils
  s'exécuteraient avant que `ui.js` existe).
- **`paper-race/` : `VERSION` en deux exemplaires** aussi, dans `sw.js` et en tête
  de `ui.js` (même rôle de témoin : `ui.js` vient du cache).
  `tools/paper-race-pwa.mjs` les compare, vérifie que chaque `$('id')` de `ui.js`
  existe dans le HTML, et compare le cache installé au dépôt.
- **`paper-race/` : son `CLAUDE.md` d'origine est devenu cette section.** Ce qui
  est fragile : la carte d'avancement (`champ`, `avanceDe`) ne doit JAMAIS
  revenir à une mesure angulaire (l'ordinateur se garait dans les virages
  larges) ; dans `aiChoice` la survie est un FILTRE, jamais un objectif
  (sinon l'arrêt devient le plus sûr) ; les îlots d'un circuit forment un seul
  bloc loin du bord, couloir de 5 cases ; le décor se dessine une fois
  (`terrain = null` pour l'invalider). Le quadrillage reste comptable : pas de
  perspective sur la surface de jeu. Volontairement absents : défi quotidien,
  classement, série de jours, éditeur de circuit.
- **`paper-race/` : l'ordre de `TRACKS` EST le championnat** (`ORDRE` dans
  `moteur.js`), rangé par difficulté mesurée ; `paper-race-difficulte.js
  --controle` échoue s'il ne l'est plus. Les sauvegardes et réglages désignent
  un circuit par son `id`, jamais par son numéro (l'ordre a changé en v4). Un
  tracé ajouté passe `paper-race-circuits.js` : pas de raccourci, par exact.
- **`paper-race/` : les pièges se posent sur une ligne droite, avant un
  virage**, sur toute la largeur de la piste (dans un virage, ils sont mortels).
  Après tout changement de piège ou de niveau : recalculer les pars
  (`paper-race-circuits.js` les vérifie) et relancer `paper-race-niveaux.js`.
- **`paper-race/` : un piège se DESSINE, il ne se devine pas.** Un joueur n'avait
  pas compris que le bleu voulait dire mouillé. `formes.js` (géométrie PURE,
  requérable en Node comme `moteur.js`) donne le contour ; `dessinPiege` de
  `rendu.js` dessine la flaque, la tache d'huile et les chevrons, et sert AUSSI
  aux vignettes de la feuille des règles, pour que les deux ne divergent jamais.
  Le contour ENGLOBE toujours la zone (`tools/paper-race-pieges.js` le mesure
  hors navigateur) : plus petit, il ferait croire qu'on passe à côté. Les mots
  des pièges vivent dans `MOTS` (`ui.js`) et sont les mêmes dans les règles, en
  visant et une fois dedans. `#zonemsg` est une pastille POSÉE sur le plateau :
  la remettre dans la colonne ferait sauter le plateau quand elle apparaît.
  `tools/paper-race-pieges-vus.mjs` mesure tout ça dans le navigateur.
- **`paper-race/` : neuf scripts CLASSIQUES partagent leurs noms globaux** : le dernier
  chargé gagne sans rien dire (`drapeau()` de scene.js écrasé par celui de ui.js, 8
  images/s). `tools/paper-race-noms.js` refuse tout nom déclaré dans deux scripts.
  Le décor (`decor.js`) se peint DANS le terrain, entre l'herbe et le sable, sans toile
  intermédiaire (18 Mo chacune sur un grand circuit), et le terrain est recopié dans une
  toile neuve (`aplatir`) : sinon Chrome rejoue ses milliers de tracés à chaque image.
  La scène vivante (`scene.js`) n'a AUCUN effet sur le jeu ; `R.ciel` se range avec la
  course, et en ligne il se tire depuis le code de la salle.
- **`paper-race/` : les panneaux de vitesse sont des DONNÉES** (`PANNEAUX` dans
  `moteur.js`, sortis de `tools/paper-race-panneaux.js`) : un circuit qui change se
  recalcule, et `--controle` échoue tant que ce n'est pas fait. Ils ne changent aucune
  règle (`REGLES` intact). Le style « Carnet de course » (1.10.0) vit en surcouche CSS
  à la fin du `<style>` : `--encre`, `--encre-doux`, `--encre-ombre`.
- **`paper-race/` : les cartes de pilotage (1.12.0) sont HORS LIGNE seulement.** Leurs
  règles (`pilote*` dans `moteur.js`) ne touchent ni `choices` ni `suivants` et ne
  retirent jamais le dernier point jouable ; le relais et `REGLES` les ignorent. Les
  mettre en ligne = une nouvelle version de `REGLES` ET un relais pr-5 (hasard du paquet
  à partager). Elles changent la difficulté : après tout changement, relancer
  `paper-race-pilotage.js` et recaler `SEUIL_OR`/`SEUIL_ARGENT` (`ui.js`) ; changer de
  règle de course = nouvelle clé `records.vN` (les anciennes ouvrent encore les circuits).
- **`paper-race/` : l'upgrade graphique se fait par étapes** (méthode de toto) :
  `tools/paper-race-planche.mjs avant|apres` fait les gros plans sans interface,
  la planche avant/après et mesure les images/s AVEC la carte graphique. Le
  bord de piste (vibreurs, gravier, pneus, cases de grille) est dessiné UNE fois
  dans le décor ; les vibreurs des vrais tracés suivent le bord exact (segments
  décalés + arcs), jamais un masque « large moins étroit » (éclats, coutures).
  Le ralenti repeint le décor dans une `fenetre` (v24) : toute toile du décor
  passe par `neuf()` et se pose avec `coller()`, jamais un `drawImage` direct,
  sinon le ralenti décale ou floute ce morceau. Une seule monoplace,
  `dessineVoiture`, pour le plateau et le ralenti.
- **`paper-race/` : une règle de coup vit à DEUX endroits** : `choices` (ce que le
  joueur peut jouer) et `suivants` (ce que le fantôme PRÉVOIT). Les oublier l'un
  sans l'autre, c'est un fantôme qui compte sur un coup interdit et sort de la
  piste (vu en v19 avec le contresens : ordre du championnat cassé). On ne recule
  JAMAIS (`progress` négative), même à l'arrêt (v20). Une voiture sortie est
  `dehors` : sa position est dans l'herbe, son `retour` (dernière case de route)
  porte l'avancement (`baseDe`) ; elle ne peut que revenir sur une case voisine
  d'elle ET du retour.
- **`paper-race/` : `REGLES` (dans `moteur.js`) est la version des RÈGLES**, pas
  du code. À augmenter à CHAQUE règle qui change le résultat d'un coup : en
  ligne, chaque téléphone rejoue la course avec son propre moteur, et le relais
  (pr-4) refuse de mélanger deux versions dans une salle. L'oublier, c'est deux
  écrans qui divergent pour de bon dès qu'un téléphone n'est pas à jour. 2 = v17
  (coincé en roulant, la voiture file dans le mur au lieu de s'arrêter net). 3 = v19
  (pas de contresens) ; 4 = v20 (dans le mur pour de vrai, pas de recul à l'arrêt).
- **`paper-race/` : le seul accès réseau est la course EN LIGNE** (`ligne.js`,
  relais `serveur-paper-race/`). Seul, à deux sur un téléphone, le
  championnat : hors ligne, toujours. Le relais ne connaît pas les règles, il
  ordonne les coups ; un coup = une case du pavé (0 à 8) ou 9 (« coincé »).
  Relais pr-4 : la salle retient `regles`, un téléphone d'une autre version est
  refusé (code 4026, et le message `erreur` « version » part AVANT la fermeture,
  qui peut traîner 10 s). Relais pr-3 : le WebSocket s'accepte AVANT de lire l'état (sinon un coup joué
  entre les deux est perdu pour celui qui se connecte), et un client qui voit un
  numéro de coup en avance reprend le fil auprès du relais.
  Relais pr-2 (v9) : 2 à 6 places, un coup = { v : voiture, k : 0-9, 10 abandon } ;
  il vérifie QUI joue quelle voiture, pas à qui c'est le tour : chaque téléphone
  ignore pareil un coup hors tour. Les fantômes en ligne sont calculés par
  l'hôte seul. Une salle sans `places` est une salle v7 : le relais la sert
  encore aux vieux téléphones (ne pas retirer ce code de `worker.js`), mais le
  jeu ne sait plus la jouer depuis la v18 et la quitte avec le message de version.
  Toute règle ajoutée au moteur doit rester sans hasard, sinon les deux
  téléphones ne verraient plus la même course. Déployer le relais AVANT de
  publier un jeu qui s'en sert.
- **`paper-race/` : le championnat crée ses courses SANS options**
  (`newRace(ti, 1, 'joueur')`) : c'est la course de la v7, et
  `paper-race-reference.js --controle` vérifie que les courses classiques (330 depuis v11)
  restent identiques. Les courses à plusieurs passent `regles: 'grille'`. Dans
  le moteur, une autre voiture se trouve par `bloqueur` et les tours par
  `nextTurn` : plus jamais `1 - turn`. À plus de deux voitures, seulement les
  grands circuits (`pelotonPermis`). Les couleurs de voiture se recalculent avec
  `paper-race-couleurs.mjs`, jamais à l'œil.
- **`paper-race/` : un tracé qui porte le nom d'un vrai lieu doit lui ressembler.**
  Les vrais tracés se construisent avec `tools/paper-race-traces.js` depuis
  `tools/donnees/circuits/` (MIT, garder la licence), jamais à la main ; un
  circuit dessiné à la main prend un nom inventé. Ajouter un circuit : l'insérer
  dans `ORDRE` à sa place MESURÉE, donner `par` et `parSans` (le solveur), et ne
  jamais changer l'`id` d'un circuit existant (records et sauvegardes y tiennent).
- **Le dossier `echecs/` garde son nom** alors qu'il contient aussi les dames :
  l'adresse était déjà installée sur des téléphones, la renommer casserait ces
  installations.
- **Coquille et moteurs sont interchangeables** : `moteur-echecs.js` et
  `moteur-dames.js` exposent la même API publique (`nouvelle`, `coups`,
  `jouer`, `fin`, `piece`, `forme`, `trait`…), et l'interface appelle l'un ou
  l'autre sans savoir lequel. Ajouter une méthode à un moteur sans l'ajouter à
  l'autre casse ce contrat. Seul le bloc `__essais`, réservé aux scripts
  `perft`, porte les noms internes de chaque moteur et diffère volontairement.
- Chaque jeu est autonome (`index.html`, `manifest.json`, `sw.js`), les portées
  de service worker ne se chevauchent pas.
- **Chaque page porte une règle de sécurité** (`<meta http-equiv="Content-Security-Policy">`,
  2026-11-13) : elle ne charge que ses fichiers et ne contacte aucun autre serveur, sauf
  le compteur de la Bataille et le relais de Paper Race (`connect-src`). Un jeu qui
  appelle un NOUVEAU serveur doit l'y ajouter, sinon l'appel est bloqué sans bruit. Les
  pages à script écrit dans le HTML (arcade, bataille, echecs, serpentin, toto) gardent
  `'unsafe-inline'` : sortir ces scripts casserait les bancs qui les lisent. Un banc
  qui injecte du CSS passe (`style-src 'unsafe-inline'`), un `addScriptTag` non.
- **Le geste retour d'Android pendant une partie ouvre la pause** (choix de Julie le
  2026-11-13 ; avant, il ramenait à l'arcade et la partie était perdue), un second la
  referme ; quitter passe par le bouton du menu. Hors partie, il quitte d'un coup. Même
  bloc dans chaque jeu (chercher « geste retour ») : DEUX entrées d'historique
  `{garde: n}` posées sur un toucher, jamais dans `popstate` (Chrome saute au retour une
  entrée posée sans geste). La pause de chaque jeu : menu (chevalier, Dig, échecs, Paper
  Race), pause (toto, Ghostel, Star Patrol), atlas (Bataille). Pièce à conviction avait
  déjà son propre historique.
- **`crownfall/`** (nom de code, titre à trouver : il vit dans `<title>`, le `<h1>` de
  `jeu.js` et le manifeste). Les règles sont dans `moteur.js` (pur, gelé, graine,
  `node --test crownfall/moteur.test.mjs`), le dessin dans `dessin.js` (repris des
  maquettes `docs/maquettes/trone/`), l'écran dans `jeu.js`. ⚠️ Le moteur écrit **K**
  pour Carreau, le dessin **D** (table `SU` de `jeu.js`). En solo on ne PASSE JAMAIS
  (choix de Julie) : aucun bouton Passer. `VERSION` n'existe que dans `sw.js`. Bancs
  `crownfall-parcours.mjs` (un robot joue des parties entières par l'écran) et
  `crownfall-pwa.mjs` (hors ligne, reprise). Icônes : `tools/crownfall-icone.mjs` puis
  `tools/chevalier-icones.mjs crownfall`.
- **`petit-plus-minus/` a son propre `CLAUDE.md`** (principes du jeu pour enfant,
  invariants, contrôles) : le lire avant d'y toucher. `VERSION` n'y existe qu'une
  fois, dans `sw.js`.
- **`toto/`** : le prototype « Mâchoires » (un seul `index.html`, canvas
  vanilla) rendu installable. `VERSION` n'existe qu'une fois, dans `sw.js`.
  Aucun titre n'est définitif : il vit dans `<title>`, le `<h1>` et le
  manifeste, rien d'autre ne le nomme. Le `CLAUDE.md` apporté avec le POC
  (Phaser, TypeScript, Vite) ne s'applique PAS : c'est une PWA comme les autres.
  Identité « Panneaux de plage » : lire `toto/PRODUCT.md` et `toto/DESIGN.md`
  avant de toucher à l'interface (une couleur de sécurité = un seul sens, jamais
  sans pictogramme ou mot, rien sous 14 px). Bancs : `toto-pwa.mjs` (`--enligne`
  pour la prod), `toto-maj.mjs` (mise à jour prise à l'écran titre, jamais en
  pleine partie ; animations réduites), `toto-ui.mjs` (captures de chaque état).
  La carte du fichier est plus bas (« Carte de `toto/index.html` »).
- **`bataille/`** : « La Bataille, cartes vivantes », né d'un POC en paysage, joué
  en PORTRAIT depuis `bataille-2` (un seul `index.html`, canvas vanilla).
  `VERSION` n'existe qu'une fois, dans `sw.js` (`Vx.y.z` : le « V » est son choix,
  les trois chiffres aussi ; `serveur-bataille/` accepte `V12` et `V1.5.1`, il faut
  donc le redéployer AVANT de publier un jeu à trois chiffres, sinon ses mesures sont
  refusées sans bruit). Lire `bataille/PRODUCT.md` et
  `bataille/DESIGN.md` avant de toucher à l'interface (direction « Nuit claire »).
  Ce qui est fragile : **aucun flou (`backdrop-filter`) pendant le jeu**, il coûtait
  15 images/s même loin de la toile ; la toile `#jeu` ne couvre que le tapis et le
  décor se peint une fois par mois (`peindreDecor`) ; les dos de cartes et les
  chiffres de dégâts sont des vignettes (`dos`, `chiffre`), jamais redessinés à
  chaque image. Les couleurs de `:root` sont écrites par `bataille-couleurs.mjs`,
  qui échoue si elles diffèrent. Une carte se range du côté de SON camp par rapport
  à sa cible et ne la cache jamais. La partie se retient au début de chaque mois à
  partir du deuxième (`bataille-partie`). Bancs : `bataille-ui.mjs` (une année
  entière sur deux hauteurs d'écran, 32 cartes à chaque fin de mois, contrastes sur
  les pixels, images/s avec la carte graphique), `bataille-pwa.mjs` (réseau coupé
  juste après l'installation), `bataille-couleurs.mjs`. **Les constellations sont
  les vraies** : le bloc `/*CIEL*/` est écrit par `bataille-constellations.mjs`
  depuis `tools/donnees/constellations/` (d3-celestial, licence BSD à garder), nord
  en haut et est à gauche ; `--controle` échoue si le jeu en porte d'autres,
  `--planche` les compare à celles du POC, qui étaient inventées. Le bouton
  **Une règle de mois doit se VOIR** : les cartes qu'elle avantage portent une
  étoile d'or (`favori`), les flèches du Sagittaire volent avant de blesser
  (`fleches`), un soin ou un coup doublé s'écrit. `bataille-pouvoirs.mjs` fige le
  hasard et mesure l'effet de chacun des douze mois ; toute nouvelle règle y entre.
  Le ruban d'annonce recouvre la pastille du compte, jamais le tapis.
  **Les atouts sont LE jeu depuis V12** (rogue-lite) : entre deux mois, un atout parmi
  trois, valable le mois suivant ; le Maudit en tire un. `?classique` rend la
  bataille d'avant : c'est l'adresse des bancs `bataille-ui`, `bataille-equilibre` et
  des robots. Un atout ne dure JAMAIS plus d'un mois : gardé toute l'année, même 4 %
  de soin font gagner à coup sûr (`docs/recherche-roguelite.md`). Bancs :
  `bataille-essai.mjs`, `bataille-equilibre.mjs --recompenses`.
  **Gravures, atlas et années maudites (V1.6.0)** : un mois gagné donne une gravure
  (`GRAV`) à poser sur une CARTE (`card.g`) ; elle reste toute l'année et change de
  camp avec la carte : c'est ce qui la rend sûre, alors qu'un atout gardé un an ne
  l'est pas. Le Maudit grave quand il gagne. Les effets vivent dans `applyMonth`
  (boucliers et vies COMPTÉS, Écho les double), `hurt`/`meurt` (Épine, Phénix),
  `attack` (Ailes, Sangsue, Givre, Crinière), `tombe` (Héritage, Colère), `cadence`
  (Éclair). L'atlas (`bataille-atlas`) allume la constellation d'un mois gagné et
  ouvre ce que `DEBLOQUE` lui attribue : du CHOIX, jamais de la force gardée. Une
  année gagnée ouvre la marche suivante de `PALIERS` (8, cumulés), réglée au robot
  par `bataille-annees.mjs` (`--pieces` : chaque malédiction seule, `--gravures` :
  chaque gravure). Mesuré le 2026-10-28, robot au hasard : 56 % à l'année de base,
  puis environ 5 points de moins par marche, 16 % à la huitième. 1 % de vie au
  Maudit coûte environ 4 points : toucher `f` avec prudence. Seule l'année de
  base est envoyée au compteur. Un atout ajouté va AUSSI dans `ATOUTS` de
  `worker.js` (sinon le compteur refuse la fiche ; `bataille-reglage.mjs` compare
  les deux listes). Bancs : `bataille-gravures.mjs` (le parcours à la main et ses
  captures), `bataille-annees.mjs`.
  **Des effets qui se SENTENT** (V1.7.0 ; en 1.6.1 une médaille jaillissait, Julie : « le
  gros rond au-dessus de la tête, ce n'est pas un effet ») : seize effets, maquette validée
  `tools/mockup-bataille-effets.html`, dans le jeu `EF` (un par gravure, `a_<id>` par
  arcane) lancés par `effet(id, carte, {v, o, camp, list})`. Un effet suit sa carte, dure
  du VRAI temps (même en x2), dessine `sous` puis `dessus` les cartes, `teinte`/`gonfle`
  une carte. Le premier d'une carte est GRAND (secousse des deux toiles, voile `#eclat`
  plein écran, grand nom) ; revenu avant 4 s, il est PETIT (les Ailes et l'Épine
  agissent à chaque coup). Grand nom : une fois par mois et par camp (DITS), UN à la
  fois (`NOMQ`). Animations réduites : aucune secousse, éclat au tiers. Couleurs : l'or
  à toi, le violet au Maudit (Crinière, Héritage, Force, Roue prennent celle du camp),
  le vert = soin ; les ronces de l'Épine sont de NUIT (le vert jurait, Julie a choisi
  « à contre-jour »), La Mort est en cendre. Lueurs en vignettes (`lueur`), jamais de
  `ctx.filter`. Le givre prend sa cible dans un bloc (`drawUnit`, tant que `u.gel`),
  qui éclate au dégel. Une constellation déjà gagnée brille en or en haut
  (`peindreDecor`) et sur les points de l'année. Bancs : `bataille-effets-jeu.mjs` (chaque effet posé et
  photographié, planches `docs/effets-jeu-*.png`, coût d'une image, animations
  réduites), `bataille-effets.mjs` (un vrai combat à dix gravures).
  **Le parcours** (V1.8.0, maquettes `tools/mockup-bataille-parcours.html` et
  `mockup-bataille-atlas-acces.html` choisies par Julie) : l'accueil n'a plus que
  « Jouer » (« un nouveau joueur cliquerait sur l'atlas et serait perdu ») ; l'année
  maudite se choisit APRÈS Jouer, seulement si une est ouverte (`jouer`,
  `ouvrirAnnees`, `partir`). L'atlas s'ouvre par le GLOBE doré en haut à droite
  (pas une étoile : elle se confondait avec la constellation) ; la constellation du
  mois a reculé et rétréci pour lui laisser le coin (`peindreDecor`, `.signe`) ; la
  partie attend tant qu'il est ouvert (`loop`). Point d'or = du nouveau (`ATLAS.vu`).
  L'atlas dit ce que chaque constellation donne. Étoiles de MAÎTRISE : gagner le mois
  en année maudite 3, 6, 8 (`ATLAS.m`) ; elles ne changent RIEN aux combats (règle de
  Julie : pas de force gardée), elles se VOIENT : scintillement, étoile filante
  (`#astres`, CSS seul), dos de carte (`ATLAS.dos`, `dos()`), « Maître du ciel » à 36.
  La règle du mois s'annonce en bandeau au milieu du tapis (elle ne la lisait jamais en
  haut à gauche), puis file à sa place (`annonceMois`, `rangerBandeau`). Une gravure
  qui entre dans le jeu se montre EN ACTION (`montrerNouveau`, `apercu` : le vrai
  moteur des effets sur sa propre toile, `ctx` et `units` détournés le temps d'une
  image). La fin d'année fait son bilan (`ST`, `bilan` : frise, carte de l'année,
  trois faits, chiffres), rien n'est envoyé. ⚠️ `NOMS` est la table des noms de cartes :
  le cache des grands noms d'effets s'appelle `GRAVES` (en 1.7.0 il l'écrasait, on
  lisait « le R de Carreau »). Bancs : `bataille-parcours.mjs`, `bataille-chaos.mjs` (trois années au hasard : atlas ouvert n'importe quand, rechargements en pleine année, 32 cartes et stats à chaque mois).
  **Mesures et réglage automatique** : à la fin d'une année, le jeu envoie UNE fiche
  anonyme au compteur `serveur-bataille/` (Cloudflare,
  `bataille-mesures.jfrxdi0zz.workers.dev`), qui RÈGLE TOUT SEUL : vie du Maudit
  (`f`) et force de chaque atout (`s`), par petits pas, puis ARRÊTE de mesurer
  (stable, ou plafond) et répond 410 ; le jeu se tait alors. Seuils dans `REGLE`,
  décisions dans `regler` (pure, banc `bataille-reglage.mjs`). ⚠️ Décision de Julie :
  les joueurs ne sont pas prévenus, et ça ne tient QUE parce que rien ne désigne un
  joueur ou un téléphone. N'ajouter AUCUN identifiant, même aléatoire, sans lui en
  reparler. Après un changement de règles ou d'atouts : augmenter `SERIE` dans
  `worker.js` (la mesure repart) et déployer le compteur AVANT le jeu
  (`npx -y wrangler@4 deploy`). Après toute retouche de `worker.js` par script :
  `node --check`. Les robots et les bancs n'envoient rien (`bataille-mesures.mjs`).
  **Les arcanes s'expliquent** : le « i » au bout de la main (hors combat) ouvre la
  fiche (`ouvrirFiche`), écrite depuis `desc` et `quand` de `ARCANA` ; en combat le
  ruban dit ce que l'arcane vient de faire. **Équilibrage** : `bataille-equilibre.mjs`
  fait jouer des années entières à trois robots avec le vrai moteur, sans dessin
  (crochets `gele`, `pas`, `lance`, `suivant`). Mesuré le 2026-10-05 sur 1 500
  années chacun : à armes égales 53 %, sans jamais lancer d'arcane 14 %, en les
  lançant bien 61 % ; la main de départ pèse (37 % à 69 %). Relancer ce banc après
  tout changement de règle, d'arcane ou de chiffre de combat.
  « Installer le jeu » est sur l'écran titre tant que le jeu n'est pas installé
  (règle pour TOUTES les apps). La maquette des trois
  directions reste dans `tools/mockup-bataille-portrait.html`.

- **`conviction/`** : « Pièce à conviction », puzzle de placement et d'enquête
  (plan détaillé : `docs/conviction-plan.md`, prototype validé :
  `docs/conviction-poc-valcourt.html`). Le nom ne vit que dans
  `i18n/fr.js` (`appName`), le manifest et le `<title>` ; « Murdoku », le jeu
  qui l'a inspiré, n'apparaît JAMAIS dans l'app. Le moteur (`conviction/engine/`)
  est pur, sans DOM, en modules ES typés par JSDoc : `tsc --checkJs` le vérifie
  sans rien compiler (`npx -y -p typescript@5.9.3 tsc -p conviction/jsconfig.json`).
  Une enquête est un JSON déclaratif (`conviction/puzzles/`, listé dans
  `index.json`) ; ses indices n'ont jamais de fonction. « À côté » = voisin
  orthogonal ET même pièce, défini une seule fois (`board.js`). Toute enquête
  ajoutée passe `node tools/conviction-enquetes.mjs` (solution unique, égale
  à `solution`, coupable unique) ; la CI `.github/workflows/conviction.yml`
  le relance avec `node --test tools/conviction-moteur.test.mjs`, sans rien
  publier. Les textes (indices compris) vivent dans `conviction/i18n/fr.js`.
  `nextHint` ne propose JAMAIS une case fausse : le test le vérifie depuis
  toutes les grilles partielles justes de Valcourt.
  **Direction « Maquette »** (choisie par Julie le 2026-10-14 sur la planche
  `docs/conviction-directions.png`) : la maison vue de dessus sur un socle
  sombre, identique dans les deux thèmes (seul l'habillage autour suit le
  téléphone). Chaque pièce porte un sol (`material` : parquet, tapis…,
  liste dans `engine/decor.js`, dessin dans `style.css`, classes `sol-*` avec
  une couleur de fond moyenne pour que les contrastes se mesurent). Chaque
  personne a un `look` (peau, cheveux, chapeau, tenue, détails) dessiné par
  `ui/buste.js` ; la validation refuse une valeur inconnue. Notes au
  crayon (action `note`) : poser quelqu'un efface ses notes et celles de sa
  ligne, de sa colonne et de sa case. Le témoignage de la personne choisie
  s'éclaire sur le plan (réglage `light`) : une LECTURE, pas une déduction,
  les lignes prises ne comptent pas.
  **Les enquêtes sont générées** depuis des histoires (`tools/conviction-histoires.mjs` :
  décor, personnes et visages, coupable, pièce du crime, intro, dénouement) par
  `node tools/conviction-generateur.mjs [histoire]` (`engine/generate.js`) :
  placement, témoignages ajoutés jusqu'à l'unicité puis retirés s'ils ne servent
  à rien, difficulté MESURÉE (`classify` sur la chaîne d'indices), graine écrite
  dans le JSON (même graine = même enquête). Le français des témoignages vit
  dans `i18n/temoignages.js` ; après l'avoir retouché : `--textes` réécrit les
  phrases sans tout recalculer, et un test refuse un texte périmé. Règles du
  générateur : le coupable ne dit jamais qu'il était dans la pièce du crime,
  jamais de lien direct coupable-victime, jamais ligne ET colonne pour une même
  personne, une personne citée une seule fois par témoignage. Initiales uniques
  par enquête (les notes au crayon les affichent). Valcourt reste écrit à la
  main (pas de graine, le générateur n'y touche pas). Une 8×8 se cherche en
  minutes, et en difficile 400 graines n'ont rien donné (2026-10-14) : « Ils
  étaient dix » n'existe qu'en moyen, la lancer en arrière-plan.
  **Textes pour un enfant de 8 ans** (2026-10-16) : les directions se disent
  comme sur le plan, le point cardinal entre parenthèses (« plus à droite
  (à l'est) », « juste au-dessus (au nord) ») ; « Le corps était », jamais
  « gisait » ; une boussole N, E, S, O qui chevauche le coin du plan (hors
  de `.maquette`, qui rogne ; la rangée A, B, C… est rehaussée), dessinée en
  trait (un `<text>` SVG comptait comme texte de 5,6 px pour le banc).
  ⚠️ À 7-8 personnes la rangée de visages DÉFILE : le visage choisi y est
  ramené à l'écran, un fondu signale la suite, et le message dit qui reste
  à placer. Julie ne pouvait pas accuser : la victime, 7e visage, restait
  cachée à droite (le banc vérifie le dernier visage à l'écran). Un pion qui
  respecte son témoignage sans être à sa case a son propre message d'indice
  (« reprenez son témoignage » faisait croire à une contradiction).
  **Les invités de l'Arcade** (2026-10-16) : « L'affaire du papillon » (les
  bestioles du chevalier dans la forêt) et « Mystère au large » (créatures du
  golfe + Rustin, Jade la baigneuse, Gédéon le chasseur de baleines). Les
  créatures ont leur dessin (`ui/bete.js`, `look.espece`), de PROFIL tournées
  à droite (Julie a refusé les portraits de face), sauf le papillon (de face,
  ses ailes ne se lisaient pas). Ailerons vers l'arrière ! Deux versions
  refusées avant : des humains dans un château (« rester dans le même
  univers »), puis des créatures de face. 8×8 à 8 personnes : introuvable,
  rester en 7×7 ; le crime au port (au large : trop rare pour le générateur).
  ⭐ **Standing des portraits = la BASE** (validé par Julie le 2026-10-16) :
  tout nouveau personnage humain = `buste()` + un costume (`ui/costumes.js`,
  `look.perso`), jamais un dessin à plat (jugé « bas de gamme »). Les
  non-humains (`ui/onepiece.js`, `ui/bete.js`) au même niveau : reflets,
  ombres, détails. Toujours d'après des IMAGES vues. Vitrine de référence :
  `docs/conviction-onepiece-vitrine.png`.
  **One Piece** (2026-10-16) : « La mort du roi Cobra » (Rêverie, moyen, coupable
  Imu) et « La mort de Vegapunk » (Egghead, difficile, coupable York). Un
  `look.perso` est validé contre `LOOK.perso` (`engine/decor.js`) ; `buste()`
  envoie vers `onepiece()` un personnage sans costume (Imu, Shaka, les robots,
  `look` sans `skin`). Un test vérifie que costumes + dessins = la liste.
  Personne ne s'assoit sur le trône vide : pas de siège dans cette pièce.
  Captures en jeu : `tools/mockup-conviction-onepiece-jeu.mjs`.
  **Espaces insécables** (2026-10-16) : avant ; : ! ? » et après «, sinon le
  signe peut commencer une ligne (vu dans un verdict). Fait à UN endroit,
  `i18n/typo.js` : `affine()` enveloppe HINT, UI, SCENE, TUTO et chaque
  enquête au chargement (`app.js`) ; les guillemets des `<q>` sont dans
  `style.css`. Les JSON gardent des espaces ordinaires. Le banc
  `conviction-enquetes-ui.mjs` (`<id>` pour une seule enquête) refuse une
  espace ordinaire dans le texte affiché ; un banc qui compare un texte
  écrit `\s` devant ces signes.
  **Décors À THÈME** (2026-10-17, direction validée par Julie sur
  `docs/conviction-themes.png`, d'après Murdoku) : chaque univers a SES sols
  et SES objets, jamais ceux des maisons (Egghead avait carrelage et
  tomettes : « une ville futuriste avec des pièces normales »). Trois outils :
  (1) cases HORS PLAN, « . » dans `layout` : la forme du lieu ; `board.hors`,
  bloquées, d'aucune pièce, jamais « à côté » ; `dehors` (nuages,
  nuit-etoilee, mer) dit ce qu'on y voit ; la validation refuse un meuble
  dessus et une ligne ou colonne toute hors plan. (2) GRAND meuble :
  `{ type, cells, grand: true }` = UN objet sur un rectangle (sans `grand`,
  `cells` reste une liste de meubles séparés, Valcourt en dépend) ; sa taille
  de dessin est dans `TAILLE` (`ui/icons.js`). (3) Noms des pièces écrits SUR
  le plan, au pied de leur rangée la plus large, sans en sortir (`--run`) ;
  le banc des enquêtes le mesure. Le nom cité par le témoignage passe en jaune.
  Un nouvel univers = ses sols (`MATERIALS` + `style.css`) et ses objets
  (`furniture.js`, `fr.js`, `icons.js`), dessinés d'après ses images.
  **Mythologies** (2026-10-17) : « Le coffre d'Osiris » (Égypte, facile,
  coupable Seth), domaine public. Dieux à tête d'animal (Anubis, Thot, Seth)
  de PROFIL dans `ui/egypte.js`, comme la peinture égyptienne ; Isis,
  Nephthys, Osiris = bustes + costumes (`egyptienne()` dans `costumes.js`).
  Fiche : `docs/conviction-egypte-personnages.md`, planche
  `docs/conviction-egypte.png`. Un meuble peut changer sa préposition
  (`sur` dans `FURNITURE_NAMES` : « assise DANS la barque »).
  **Lieux redessinés** (1.10.0) : l'Orient-Express (trois voitures sur la voie
  enneigée, `dehors: 'rails'`), Mort sur le Nil (le bateau, `fleuve`), Ils
  étaient dix et Glass Onion (des îles, `mer` ; le dôme en `verre`). Les
  maisons et les châteaux ont suivi en 1.13.0 (« toujours les mêmes », Julie) :
  rue pavée (221B), lande (Baskerville, Macbeth), jardin (presbytère, Cluedo),
  bois (Glandier, Thrombey, forêt), mer (Port-Réal en pierre rouge `briques`,
  Elseneur), fleuve (les Jumeaux), océan (le requin, le large en `fond`), nuages
  (Marie-Geoise en `or`, salle des `fleurs`). Seul Valcourt reste carré. ⚠️ Redessiner
  un plan = augmenter `plan` dans l'histoire : une partie EN COURS (`Save.plan`)
  sur l'ancien plan repart de zéro (ses coups tomberaient ailleurs, voire hors
  plan) ; les records et trophées restent. ⚠️ Un plan peut être IMPOSSIBLE :
  coupable et victime seuls dans la pièce du crime = deux cases libres sur
  deux lignes ET deux colonnes, et chaque ligne/colonne a une case libre
  hors des lignes du crime. Le générateur refuse tout de suite les deux
  premiers cas (`impasse`, qui vérifie aussi le plan : une pièce coupée en
  deux, vu sur Macbeth ; et qu'aucune colonne ne reste vide hors des lignes du
  crime, vu sur le presbytère), et cherche jusqu'à 4 000 graines avant d'abandonner
  (l'ANCIEN fichier reste alors : ne pas publier un chapitre sur l'ancien plan).
  **Mythologies, suite** (1.11.0) : « Le fil d'Ariane » (la Crète : le plan EST
  le labyrinthe, murs = cases hors plan `muraille`), « La flèche de gui »
  (Asgard flottant sous l'`aurore`, pont Bifröst `arcenciel`, Yggdrasil 2×2),
  « Les Ides de mars » (Rome, mosaïque, curie de Pompée). Fiche
  `docs/conviction-mythes-personnages.md`, planche `docs/conviction-mythes.png`
  (`tools/mockup-conviction-mythes.mjs`). Le Minotaure est de profil dans
  `ui/egypte.js` (le premier ressemblait à un cheval : cornes sur les CÔTÉS,
  mufle court). Les habits des costumes de mythologie débordent le corps du
  buste (sinon son bord coloré dépasse aux épaules). Initiales uniques :
  Décimus, Lépide et Nanna remplacent Cassius, Cicéron et Freyja.
  **Le jeu de cartes** (1.14.0) : « Le roi de cœur » (moyen) et « Le trésor de
  Carreau » (difficile) au château de cartes : les douze figures du portrait
  officiel, vues sur les cartes de Wikimedia Commons (planche
  `docs/conviction-cartes.png`, `tools/mockup-conviction-cartes.mjs`) ; robe
  commune `carte()` (rouge, bleu, or, bande noire perlée), `dame()`, `valet()`,
  `arme()` dans `costumes.js`. César y est `cesar-carreau` (`cesar` est celui
  de Rome), mais s'appelle « César ». Les initiales se gênent par paires
  (Charlemagne/César, Alexandre/Argine, La Hire/Lancelot) : jamais deux suspects
  d'une paire dans un chapitre. « La Hire » reste entier sous le visage
  (`NOMS_ENTIERS` dans `decor.js`). Sols `pique`, `coeur`, `carreau`, `trefle`,
  `feutre`, `cartes`, dehors `tapis`, grand objet `chateau` (2×2).
  **Affaires inédites** (1.15.0, maquette validée par Julie le 2026-10-26,
  `docs/conviction-affaires/`) : des enquêtes tirées au sort DANS le téléphone, à
  partir des lieux et des gens des enquêtes publiées (`engine/procedural.js`,
  pur) : « What if » (un univers, n'importe qui meurt ou tue ; le nom est son
  choix), « Grand mélange » (tout le monde partout), l'affaire du jour (un What
  if moyen dont le numéro est la date : la même pour tous). Un univers = la
  collection, sauf `PAR_LIEU` (Mythologies, Grands classiques… où chaque lieu
  est un monde) ; noms affichés et emblèmes dans `i18n/affaires.js`, avec les
  textes à trous (intro, dénouement, aveu tirés d'un MOBILE). Les 8×8 sont
  exclues (trop lentes). Un NUMÉRO donne une histoire ET une graine :
  l'identifiant (`affaire-whatif-cluedo-m4266`, `affaire-jour-20261026`)
  suffit à refaire l'affaire (`depuisId`), donc un lien se partage. La
  difficulté n'est pas choisie mais MESURÉE : 7 essais sur 10 ne donnent
  rien et la difficulté tombe au hasard, alors toute affaire réussie se range
  pour SON niveau. Mesuré (2026-10-26) : un essai coûte 0,5 à 1 s sur un
  processeur 4 fois plus lent (`conviction-affaires-mesure.mjs`). D'où
  l'atelier (`ui/atelier.js`, un Worker : l'écran ne fige jamais) et la
  RÉSERVE (`ui/inedites.js`, `conviction:reserve`) remplie en arrière-plan
  tant que l'accueil se voit ; un univers choisi se cherche à la demande sur
  plusieurs Workers. Une affaire tirée est rangée (`affaire:<id>`), les 25
  dernières seulement (et leurs parties). Pas de record pour elles, un compte
  par mode (`inedites`). Bancs : `node --test tools/conviction-affaires.test.mjs`,
  `node tools/conviction-affaires.mjs [n]` (temps et ratés par mode et niveau),
  `node tools/conviction-affaires-ui.mjs` (au doigt), maquettes
  `mockup-conviction-affaires*.mjs`. ⚠️ Tout fichier importé par l'atelier
  doit être dans SHELL (`generate.js`, `temoignages.js`… n'y étaient pas).
  **Tutoriel joué** (`ui/tuto.js`) : Valcourt, première visite, après le
  dossier : 4 bulles qui ATTENDENT le geste (choisir, placer), « Passer »
  toujours là ; rangé sous `tuto`. Les bancs le passent (`fermerDossier`).
  **Aveux** : une réplique par enquête dans `tools/conviction-aveux.mjs`,
  recopiée par `--looks` ; la chute de la scène fait parler le coupable.
  **Trophées** (`ui/trophees.js`) : gagnés au verdict (partie) ou sur
  l'accueil (collections, et les records d'avant) ; vitrine sous les rayons.
  **Sons** : ESSAYÉS en synthèse Web Audio (CLAC des barreaux, tampon) et
  REFUSÉS par Julie (« on ne reconnaît pas la grille ou le tampon »,
  2026-10-16) : retirés (`ba27b7e` les contient). Un vrai son demandera de
  vrais enregistrements (libres de droits), pas de la synthèse.
  **Générateur sur tous les cœurs** (`conviction-generateur-travail.mjs`) :
  8×8 moyenne en 22 s au lieu de 78. ⚠️ Une 8×8 DIFFICILE reste introuvable
  (0 sur 4 000 graines, 2026-10-16) : ce n'est pas la vitesse, le comptage
  des solutions plafonné à 12 rend la recherche aveugle sur une grande
  grille aux indices faibles ; 4 morceaux par personne ou un plafond à 80 ne
  suffisent pas. Il faudrait un autre algorithme, pas plus de graines.
  Accueil (`ui/home.js`) = « le bureau du détective » (choisi par Julie le
  2026-10-16 parmi 3 directions, `docs/conviction-accueil.png` ; l'accueil en
  fiches était « austère ») : en haut UNE enquête conseillée, compacte (la
  dernière en cours, sinon la première jouable non résolue), plan et victime
  en polaroïd ; dessous les THÈMES seulement, une boîte d'archives chacun
  (emblème `EMBLEMES`, lieux, un point par enquête). Direction A choisie le
  2026-10-17 sur `docs/conviction-menu-themes.png` : les rayons de chemises
  faisaient 5,5 écrans, on s'y perdait. Une boîte ouvre la page du thème
  (`?theme=<slug>`, `themeSlug`) : une ligne par enquête, les chapitres 2 en
  retrait (classe `chap2` : `.suite` est déjà prise par le verdict) ; le
  retour du téléphone ramène aux thèmes, la flèche du jeu ramène au thème de
  l'enquête. Un chapitre 2 reste SCELLÉ (cire) tant que le
  1 n'est pas résolu, et dit pourquoi si on le touche. Le bureau reste sombre
  dans les deux thèmes (c'est un objet, comme le socle du plan).
  **Accueil allégé, direction A** (1.16.0, choisie par Julie le 2026-10-26 sur
  `docs/conviction-menu-2027.png` : « surchargé », 3,15 écrans, deux grandes cartes
  concurrentes, Installer tout en bas) : en-tête avec deux PASTILLES (trophées n/9,
  qui ouvre la vitrine dans une feuille `#fiche-trophees` ; Installer en icône), UNE
  seule grande carte (l'enquête conseillée), la rangée « Jouer » (trois tuiles :
  l'affaire du jour en page de journal, What if, Grand mélange), puis les thèmes en
  petit (`.boite.mini`, trois par rangée). 1,5 écran. Le HTML peut être l'ancien
  pendant 10 min (Pages) : sans pastille, la vitrine reste dans la page. Les bancs
  visent `#collections .boite` (les tuiles ne sont pas des thèmes).
  Jeu : en-tête d'une rangée (retour, titre, chapitre · niveau · chrono ·
  indices, dossier, « ⋯ ») ; l'histoire, la légende et les règles vivent dans la
  fenêtre « i » (`<dialog id="dossier">`, bouton `#b-dossier`), ouverte seule à
  la première visite (« pourquoi scroller pour lire l'histoire ? ») ; légende et
  règles REPLIÉES (`details.repli`), plus de liste des témoignages depuis 1.17.0
  (Julie : « ça prend de la place pour rien ») : chacun se lit dans la bulle. Bustes
  PARTOUT (`buste(p, '', true)` = cadré visage pour pions et vignettes).
  Meubles (`ui/icons.js`, carré de 48, planche `docs/conviction-meubles.png`) :
  ce qui est DEBOUT se dessine de face (armure, tonneau, armoire, sièges),
  vu de dessus l'armure et le tonneau ressemblaient à des roues (Julie). Pas
  de dégradés SVG (un même dessin revient des dizaines de fois). Sols : une
  texture SVG par case dans `style.css` (avant/après `docs/conviction-decors.png`).
  Banc de TOUTES les enquêtes au doigt : `tools/conviction-enquetes-ui.mjs`
  (`--planche` refait `docs/conviction-histoires.png`). Les vrais noms des
  œuvres protégées (Poirot, Christie, Trône de fer) sont un choix de Julie
  (2026-10-14), prévenue du risque de demande de retrait ; les intrigues sont
  les nôtres, aucun texte des livres n'est recopié.
  **Installable** (étape 4) : `VERSION` n'existe que dans `conviction/sw.js`
  (`conviction-1.8.0` : trois chiffres, majeur.mineur.correctif, historique
  dans `docs/conviction-versions.md` ; un compteur `conviction-19` jusqu'au
  2026-10-17, que Julie a refusé), à augmenter à chaque modification d'un fichier de SHELL ;
  le générateur réécrit seul la liste des enquêtes de SHELL. Une nouvelle
  version ne recharge JAMAIS la page : un bandeau propose « Recharger ». Banc :
  `tools/conviction-pwa.mjs` (`--enligne` pour la production) ; il lit le cache
  depuis un onglet à part, car un cache ouvert dans une page bloque sa
  suppression, et `waitForFunction` ne patiente pas sur une promesse.
  Interface (`conviction/ui/`) : une partie = la liste de ses actions
  (`state.js`, testé par `conviction-partie.test.mjs`) ; annuler, rétablir et
  la sauvegarde en découlent, « Recommencer » est une action et s'annule. Le
  chronomètre part au premier geste et s'arrête quand la page est cachée. Le
  plan est construit UNE fois, chaque rendu met à jour les cases existantes
  (focus clavier, animation du pion). Toucher un visage le choisit
  TOUJOURS (le désélectionner vidait la bulle au premier geste). Une puce
  posée porte un point NEUTRE : le vert (juste) et le rouge (contredit)
  n'arrivent qu'après « Vérifier », qui nomme les personnes contredites ; une
  coche verte sur un pion faux trompait. Jamais d'opacité sur une puce.
  **Les murs ne sont PAS des bordures de case** (`.ombre::before`, à cheval
  sur la limite) : une bordure mangeait l'intérieur et les cases contre un mur
  étaient plus petites (surlignage jaune inégal, vu par Julie). Les motifs de
  sol sont en % de la case, pour que les joints tombent pareil partout ;
  `conviction-enquetes-ui.mjs` vérifie cases et lueurs de même taille.
  Témoignage éclairé : Facile seulement par défaut (réglage `light: 'auto'`).
  Plan juste : outils effacés sauf « ⋯ », pièce de la victime éclairée,
  accusation amenée à l'écran ; un innocent accusé compte dans le bilan
  (`game.wrong`). À 7-8 personnes, les visages défilent sur une rangée. Banc :
  `tools/conviction-ui.mjs` (`--planche` refait `docs/conviction-planche-etape3.png`),
  qui mesure les contrastes EN COMPTANT l'opacité et ne parle pas au réseau.
  **Chapitres** : deux difficultés d'une histoire = deux chapitres qui se
  suivent (`CHAPITRES` et `suite()` dans `conviction-histoires.mjs`) : le
  coupable du 1er sort, sa victime aussi, quelqu'un d'autre meurt, autre
  coupable, autre pièce, même décor. Julie trouvait deux variantes « même
  histoire, mêmes gens, même coupable » sans intérêt (2026-10-15).
  `--looks` recopie visages et tenues des histoires sans tout recalculer.
  Moyen Âge (Westeros, Macbeth, Hamlet) : `pourpoint` ou `tunique`, JAMAIS
  costume-cravate (vu par Julie).
  **Scène d'accusation** (`ui/scene.js`, maquette validée :
  `docs/conviction-scene.png`) : plein écran, le cri, la preuve, la chute, les
  barreaux ; un innocent proteste. Toucher avance, « Passer », Échap ; rien ne
  bouge en animations réduites. Les gros plans sont des BUSTES (`ui/buste.js`,
  carré de 120, contour d'un seul tenant, planche :
  `node tools/mockup-conviction-bustes.mjs <png> "s=160&k=10"`)  ; `portraits.js` est SUPPRIMÉ (2026-10-16).
  ⚠️ Un visage = un dessin NEUF à chaque copie : une copie partagée mettait
  les mêmes identifiants de dégradés dans la page, et dès que la première
  était cachée (pion déplacé) les autres visages devenaient NOIRS. Le banc
  `conviction-ui.mjs` vérifie qu'aucun identifiant n'est en double.
  **Taille du texte** : texte en rem (`<meta name="text-scale">` pour Android,
  `-apple-system-body` pour iOS) ; le plan garde ses px (étiquettes, notes).
  Vérifié à 130 % et 200 % : aucun défilement horizontal, les rangées d'outils
  se replient. Transition de page entre accueil et enquête : ESSAYÉE puis retirée (Chrome lève « ViewTransition opt-in disabled » à l'arrivée sur l'enquête, banc arcade en échec).

- **`patrouille/`** : « Star Patrol » (ex-« La Patrouille des Étoiles », renommé le 2026-10-21 ; le dossier, la sauvegarde et le cache gardent « patrouille »), shoot'em up vertical pour enfants,
  EN CONSTRUCTION et en FORMES SIMPLES (décision de Julie : aucun graphisme avant la
  fin des mécaniques ; ensuite la direction B « livre illustré »). Spec :
  `docs/superpowers/specs/2026-10-17-patrouille-jouets-design.md`, plan :
  `docs/superpowers/plans/2026-10-19-patrouille-jeu-formes-plan.md`. **Modules ES**,
  le moteur (`patrouille/moteur/`) est PUR (aucun DOM, aucun `Math.random` : hasard à
  graine) et tourne dans Node ; `contenu/` ne contient que des données (missions =
  vagues `[seconde, { f: formation }]`) ; `ecran/` dessine sans jamais modifier la
  partie. Ce qui est fragile : le pilotage suit la VITESSE du doigt, jamais un ressort
  vers un point fixe (il tremblait au lâcher et annulait les courants) ; le temps des
  bonus et les munitions ne coulent que si un ennemi touchable est à l'écran
  (`cibleVisible`, sinon ils se gaspillaient) ; `intensite` de chaque mission règle la
  difficulté, réglée pour un enfant qui a fait ses achats au Hangar (sans achat, les
  dernières missions montent à 40-60 % d'échecs : le Hangar s'ouvre aussi depuis
  l'écran de défaite). Les prix du Hangar se règlent sur les cristaux LÂCHÉS, jamais
  sur ce que ramasse le robot (un quart) : `node tools/patrouille-economie.mjs
  --controle` (un achat après la mission 1, rien au maximum avant le boss). Un cœur
  de plus pèse plus que tout le reste : les cœurs coûtent plus cher. **Décor peint de
  la Jungle** (validé le 2026-10-22, `ecran/decor.js`) : chaque mission a SON sol, une
  suite de tuiles d'un écran (`DECORS`), peintes une fois au début de la mission puis
  collées ; un chemin ou une rivière RESTE dans sa tuile ou la traverse à x = 250, pour
  se raccorder ; jamais de dégradé par tuile (raccord visible). Les arbres vus de haut
  se peignent une fois par sorte et taille. Planche : `node tools/patrouille-decor-planche.mjs`.
  **Messages EN HAUT** sous les cœurs (arme, bonus et barre du boss descendent d'autant) :
  en bas, le doigt les cachait et les yeux sont sur les ennemis. **`PLAFOND`** (pilotage.js) :
  le module ne monte pas au-dessus de 37,5 % de l'écran, où les ennemis arrivent ; un
  trait pointillé s'allume quand on s'y appuie. **Désert** (tranche 3, 1.3.0) : le sol du
  rover vit dans `moteur/milieux.js` (`solDuRover`, `dansRocher`, `surSable`) : un rocher
  bloque le rover ET les tirs des deux côtés, le sable mou ralentit de moitié, un
  tremplin fait sauter (en l'air, `j.z > 0.3`, rien ne touche). Tout ce qui surgit du
  sable est ANNONCÉ par un monticule (`def.monticule`, dessiné à la place de l'ennemi
  caché) ; la taupe ne tire JAMAIS à bout portant (le robot expert mourait à 78 %). Pas
  de caisse de robot juste avant un boss : le robot de combat l'écrasait en 8 s. Le
  sable du décor est mat, le sable mou plus clair, ridé et pointillé ; aucun cactus dans
  le décor (un cactus est un ennemi). **Tremplins** (1.4.0) : un saut dure `SAUT` (80
  images, assez pour passer une `muraille` de rochers 16 px) ; arc de `cristalHaut`
  qu'on n'attrape qu'en l'air ; l'atterrissage sonne les ennemis `def.sol` (jamais les
  rochers qui roulent : sonnés, ils faisaient bouclier devant le boss et le combat doublait). **Style 16
  bits** (1.5.0, option « Style » de la carte, `localStorage` `patrouille:style`) :
  `ecran/pixel.js` redessine la MÊME partie en pixel art (toile de 120 × 214 agrandie
  3 fois sans lissage) : sprites écrits en lettres, un sol par mission (`SOLS`), les deux
  boss repris du dessin vectoriel réduit au tiers (`dessinerBoss`). L'interface reste
  celle de `interface.js`. Tout nouvel ennemi doit avoir son sprite dans `pixel.js` (sinon
  un rond de sa couleur). Planche : `node tools/patrouille-decor-planche.mjs [desert] 16bits`. `node tools/patrouille-robot.mjs --planete desert`,
  `node tools/patrouille-decor-planche.mjs desert`. `VERSION` n'existe que dans `patrouille/sw.js`, et SHELL doit lister
  CHAQUE module (un module oublié = jeu cassé hors ligne). Contrôles :
  `node --test tools/patrouille-moteur.test.mjs`, `node tools/patrouille-missions.mjs`
  (validité, 2 à 3 min), `node tools/patrouille-robot.mjs --controle` (l'expert ne
  meurt jamais, bonus utiles à 90 %, aucune mission au-delà de 40 % d'échecs pour
  l'enfant), `node tools/patrouille-ui.mjs`, `node tools/patrouille-pwa.mjs`
  (`--enligne`), `npx -y -p typescript@5.9.3 tsc -p patrouille/jsconfig.json`. Page
  privée de construction : `node tools/patrouille-paquet.mjs` (imports sur une ligne,
  `export function/const` seulement). Les prototypes sont dans `tools/poc/`, l'ancien
  thème des jouets dans `tools/archive-jouets/`.

- **`ghost-train/`** : « Ghostel » (ex-« Ghost Train », renommé le 2026-10-27 : le dossier, la sauvegarde et le cache gardent « ghost-train »), jeu de tir de fantômes 8+ né de la POC
  `docs/poc/spectro-brigade/`, EN CONSTRUCTION. ⚠️ **Refait en SALLES en 2.0.0**
  (2026-10-26, spec `docs/superpowers/specs/2026-10-26-ghost-train-salles-design.md`) :
  Julie a joué la maquette `tools/poc/salles/` et abandonné le couloir (« oublie le jeu
  actuel, je préfère les maquettes ») : plus de rails, de wagon, de gare, d'aiguillage
  ni de secrets du mur ; le dernier état du couloir est `fe28e3e` (1.6.0). Direction
  « Série B » et TON comédie d'horreur années 80 gardés, une seule difficulté, pas
  d'histoire ni de radio (« c'est un jeu d'arcade »). **Le manoir** : un étage = une
  mission de trois pièces (`contenu/missions.js`, `salles`, `deroules`), le boss dans la
  dernière ; les QUATRE étages existent depuis 2.1.0 (rez-de-chaussée : le hall, id `salon`, le
  restaurant, id `manger`, la cuisine, le maître d'hôtel, id `majordome` ; bibliothèque :
  `ecran/etage1.js` ; salle de bal : `etage2.js` ; combles : `etage3.js`, mission `grenier`),
  sur le plan de l'hôtel (`ecran/manoir.js`, enseigne au néon GHOSTEL). Un étage s'ouvre quand
  le précédent est fini ; un étage sans mission s'afficherait « bientôt ». Les gestes sont dans
  `mission.actions` et s'ajoutent d'étage en étage : `torche` (2.3.0, `moteur/torche.js`, remplace
  le flash : gardée au pouce gauche, elle éclaire là où vise le rayon ; révèle l'Ombre `cache`,
  étourdit après `TORCHE.eblouit`, fait tomber les livres `garde`, brise le bouclier de la
  Gouvernante ; sa pile se vide et se recharge éteinte ; dès cet étage les pièces sont dans la
  pénombre, `obscurite` de `scene.js`, les fantômes restent en pleine lumière),
  `rythme` (capture à moins de `RYTHME.fenetre` d'un temps = PARFAIT, x2 et jauge), `super`
  (tout ce qui est à l'écran, -3 à un boss), `slam` (aux combles un fantôme `lutte` s'aspire à
  demi-force ; un coup sec du doigt à l'opposé de sa `traction`, `SLAM.trajet` px, lui ôte 60 %,
  25 % à un boss). Lumi (`ami`) traverse : épargné il rend un cœur, touché il compte contre la
  note. ⚠️ Un TIR sous le viseur passe toujours avant le reste et se vise avec 6 px de marge :
  parti du corps du boss, il était caché par lui jusqu'à nous frapper (vu au robot, 2026-10-27).
  Un boss tenu dans le rayon tire deux fois moins. Le robot expert garde sa cible (`tenir`) :
  entre deux fantômes de même taille il changeait à chaque image et n'en tenait aucun. Le fantôme vert
  s'appelle l'ECTO (Julie : une goule est un mort-vivant, pas un fantôme) ; le tir du Crâne
  est le `crachat`.
  **Modules ES comme `patrouille/`** : `moteur/` est PUR (aucun DOM, aucun
  `Math.random`), tout en pixels de jeu : une entité a (x, y) et une échelle s, sa boîte
  vient de `ESPECES[type].taille` (`boite`), l'écran dessine dans la MÊME boîte ;
  `moteur/piece.js` donne la géométrie d'une pièce vue de face (`mur`, `sol`,
  `plafond`, `FOND`), dont se servent à la fois `contenu/salles.js` (cachettes et objets
  en données) et les peintures `ecran/<salle>.js` (peintes UNE fois hors écran avec la
  lumière tramée de `ecran/peinture.js`, puis `animer` pour ce qui bouge). Ajouter une
  salle = ses données dans `SALLES`, sa peinture dans `ecran/`, son entrée dans
  `DESSINS` de `scene.js`, son déroulé dans la mission, et SHELL. Ce qui est fragile :
  une cachette PRÉVIENT toujours (`ALERTE`, « ! » + halo + son signe à elle) ; le
  chat ne se capture pas ; le doigt vise `ECART` px AU-DESSUS de lui ; un objet qui
  tombe utilise `hauteurChute` (moteur) et sa peinture les MÊMES nombres ; le verrou du
  rayon garde le fantôme tenu SAUF si quelque chose passe devant. Toute la page est UNE
  toile de 320 x 180 (jamais `putImageData` dessus : Android), les boutons sont de vrais
  boutons HTML transparents (les menus rendent leurs zones). Police à nous
  (`ecran/police.js`), un caractère absent s'affiche « ? » (le « · » n'y est pas).
  Sauvegarde `v: 2` (une 1.x repart de zéro). `VERSION` n'existe que dans
  `ghost-train/sw.js`, et SHELL liste CHAQUE module. Contrôles :
  `node --test tools/ghost-train-moteur.test.mjs`, `node tools/ghost-train-robot.mjs --controle`
  (l'expert ne perd jamais, l'enfant perd au plus 15 % et capture 80 % de chaque salle ; mesuré le
  2026-10-27 : l'enfant perd 0 %, 0 %, 8 % et 0 % des étages),
  `node tools/ghost-train-ui.mjs` (le robot joue l'étage dans le navigateur, captures dans
  `docs/ghost-train-ui/`, images/s avec la carte graphique ; crochets
  `__essais.piloter` et `__essais.figer`), `node tools/ghost-train-pwa.mjs` (`--enligne`),
  `node tools/ghost-train-icones.mjs`, `npx -y -p typescript@5.9.3 tsc -p ghost-train/jsconfig.json`.
  `node tools/ghost-train-etages-ui.mjs` (les étages 2 à 4 au navigateur), planches d'un étage :
  `node tools/ghost-train-etage-planche.mjs <etage>` → `docs/ghost-train-etage-<etage>.png`.
  Planches : `tools/mockup-ghost-train-manoir.html` (titre, plan, salle à manger).
  **Pêche des boss, piège, chauffe** (2.2.0, maquette `tools/poc/peche/` jouée et validée
  par Julie) : un boss vidé ne se capture PAS, il se pêche (`moteur/peche.js`, règles dans
  `PECHE`) : `capturer` envoie un boss vers `debutPeche` tant qu'il n'est pas `pris`, et
  `pasPartie` appelle `pecher` ou `aspirer` à la place de `rayon`. UN seul signe à suivre,
  le cercle vert (une flèche plus des chevrons : « on ne sait pas lequel suivre », et le « ! »
  n'était pas compris). Bien tirer REFROIDIT : sinon l'enfant qui ne lève jamais le doigt
  cassait la ligne vingt fois. Le niveau d'un boss (`peche` dans ESPECES) ne fait que ralentir
  la prise : un rien de chauffe en plus par coup triplait les lignes cassées. Une ligne
  cassée ne bloque pas le rayon (au bal, l'enfant mourait sous les notes). Fin « mafuba »
  (`ASPIRE`, son idée) : tourbillon en coups de pinceau, le boss panique et cogne dans le
  piège ; les visages des boss (yeux, bouche, épaules) sont dans `VISAGES` de `scene.js`, en
  pixels de leur dessin : un nouveau boss doit y entrer. Le rayon sort du piège (`CANON`), un
  capturé y file ; la surchauffe fait s'échapper le fantôme tenu (`ECHAPPE`) ; la chauffe se
  lit en anneau sur le viseur. Événement `vibre` (Android, jamais pour un robot). Robots :
  `tetu` = l'enfant qui ne lève JAMAIS le doigt, mesuré sans seuil (2026-10-31 : il perd 50 %
  au bal, à cause des notes du Chef). Aucune cachette ne doit naître sous le rayon (x près de
  160 et bas de l'écran) : la nappe et la trappe de la piste ont été déplacées pour ça.
  Bancs de la maquette : `tools/ghost-train-peche-banc.mjs`, `tools/ghost-train-peche-doigts.mjs`.
  Torche à l'écran : `tools/ghost-train-torche-voir.mjs` (captures dans `docs/ghost-train-torche/`).
  **Boutique** (2.5.0, maquette `tools/mockup-ghost-train-boutique.html`, emplacement A choisi
  par Julie) : l'annexe `annexe()` de `manoir.js`, dessinée APRÈS les étages (le cadre de
  l'étage choisi déborde de la façade), ouverte quand le rez-de-chaussée est fini
  (`moteur/boutique.js`, pur : `acheter`, `prendre` rendent une nouvelle sauvegarde ou null).
  Les rayons sont dans `contenu/rayons.js` (un `id` ne change JAMAIS, la sauvegarde le
  retient ; prix réglés sur les pièces mesurées par `ghost-train-robot.mjs`) ; `brin()` de
  `ecran/brins.js` donne les couleurs des deux brins, au jeu ET à la boutique. Le cœur du
  rayon reste la chauffe. Sauvegarde : `rayons`, `rayon`, `boutiqueVue` ajoutés sans changer
  `v`. Pièges et viseurs : refusés tels quels (« à revoir »). Banc :
  `node tools/ghost-train-boutique-ui.mjs` (au doigt, captures `docs/ghost-train-boutique/`).
  **L'hôtel hanté** (2.6.0, maquette `tools/mockup-ghost-train-hante.html`, Julie a tout
  gardé) : `ecran/hante.js`, tout en fonction de t (rien de retenu) ; `fond` avant les
  fenêtres et les étiquettes, `devant` après (`dessinerManoir`, option `hante`). Seuls le
  titre et le plan vivent : les écrans figés passent t = 0, et l'orage est DÉCALÉ pour ne pas
  tonner à t = 0. Flashs réduits : un seul éclair au tiers, tonnerre étouffé. Le tonnerre part
  de la boucle de `app.js` (`tonne`). Banc : `node tools/ghost-train-hante-ui.mjs`.
  **Les manières des fantômes** (2.7.0, maquette `tools/mockup-ghost-train-mansion.html`, d'après
  Luigi's Mansion ; Julie a gardé les idées 1 à 3 et refusé l'Ecto doré et la galerie, comme les six
  espèces nouvelles de `mockup-ghost-train-nouveaux.html`) : `moteur/manies.js`, règles dans `MANIES`.
  ÉQUIPEMENT (`e.equipe`, 5e case de `sort`) : casserole (le rayon ricoche et la chauffe, elle tombe
  à 1 s), lunettes (`e.malin` : ne s'aspire qu'étourdi ; la torche les lui fait ôter), masque (prend
  seulement près du temps, avance à 0,6). OCCUPÉ (`occupe` dans le déroulé, posé à l'entrée) : ne
  vient pas vers nous ; le rayon le SURPREND (pièces x2, figé) ; sa `veille` écoulée, la torche ou un
  voisin capturé à moins de 70 px le font filer dans la cachette la plus proche, d'où il ressort
  (`p.vus` décompté pour ne pas compter deux fois). Le dormeur des combles porte le bonnet ; son sceau
  dure 1,5 fois plus. CACHÉ (`cache`, `butin`) : dans `p.caches`, sans alerte ; le rayon posé à moins
  de 22 px de la cachette fouille (avant le décor) ; `p.s.tremble` fait trembler le meuble SANS le
  « ! » (`dessinerPartie` le fond dans `alerte` pour `animer`). La salle n'est finie qu'une fois tous
  les cachés trouvés : les robots les fouillent. Le masque coûtait 23 % de défaites à l'enfant au bal
  (mesuré le 2026-11-02) : fenêtre de 0,3 et 0,6 fois moins vite, il est à 5 %. Équipements dessinés dans la
  grille de l'Ecto (`ANCRE` pour un autre). Banc : `node tools/ghost-train-manies-voir.mjs`
  (captures `docs/ghost-train-manies/`).
  ⚠️ **Les arêtes d'une pièce (`aretes`) se tracent AVANT les meubles** (2.7.1) : tracées à la fin
  de `peindre`, elles traversaient tout ce qui est au premier plan (vu par Julie dans presque toutes
  les salles). Planche de contrôle : `node tools/ghost-train-cachettes-planche.mjs` (chaque cachette
  au repos et en alerte, `docs/ghost-train-cachettes.png`). Un fantôme occupé ne doit pas être assis
  là où vise le rayon en entrant (160, 90) : `MANIES.grace` protège seulement le premier instant.

- **`crypte/`** : « Lettres & Dragons » (ex-« Crypte des Mots », renommé le 2026-12-14 : le dossier, la sauvegarde et le cache gardent « crypte »), mots fléchés en donjon (plan en 6 étapes, prompt
  et POC d'origine faits avec Claude chat : ne pas s'y fier à 100 %). Le moteur
  (`crypte/engine/`) est PUR et typé JSDoc ; l'écran (`app.js`) ne fait que traduire
  gestes en actions et événements en effets. Outils dans `tools/crypte/` (son propre
  `package.json` : `tools/package*.json` est ignoré par git) : `node valider.mjs`,
  `npx vitest run`, `npx tsc -p tsconfig.json` (CI `.github/workflows/crypte.yml`),
  `node parcours.mjs` (le donjon entier au doigt sur 5 écrans), `node pwa.mjs`
  (`--enligne`). `VERSION` n'existe que dans `crypte/sw.js`, SHELL liste CHAQUE module
  (`pwa.mjs` le vérifie). Rien de « Donjons Lettrés » (nom, texte des règles, rangs,
  plans, dessins) : `docs/crypte-originalite.md` ; les créatures du folklore sont libres.
  Le gardien reste une OMBRE jusqu'à la victoire (son dessin donnerait la réponse).
  Les définitions mesurent leur place APRÈS `document.fonts.ready`.
  **Les flèches et leurs cadenas** (1.2.0 ; la porte dessinée de la 1.1.0 a été refusée :
  « une mini porte sur le côté ») : la flèche ▸ porte deux cadenas (`cadenas()` de
  `ui/dessins.js`), la clé (or) et le monstre (fer griffé) ; chacun SAUTE quand sa condition
  tombe (`fleches()` compare au rendu d'avant), puis la flèche apparaît. Passer = clé gravée
  ET monstre vaincu (`porteOuverte`, choix de Julie). La flèche ◂ porte un cadenas quand la
  salle d'avant est refermée inachevée, et n'y mène plus. Avancer passe par l'action
  `entrer` du moteur : la question « Quitter la salle ? » vient AVANT de partir.
  **Le pack** (étape 4) : `node pack.mjs` fabrique 30 donjons (`PACK`, par difficulté) dans
  `crypte/niveaux/pack-<d>.json`, avec les définitions de `donnees/definitions.tsv` (une par
  mot, écrites à la main) et les énigmes de `donnees/enigmes.tsv` ; `--brouillon` liste les
  mots sans définition dans `donnees/a-definir.txt`. Les gardiens tournent parmi ceux qui ont
  un dessin (`GARDIENS`, le moins vu d'abord). Relecture : `node relecture.mjs` ->
  `docs/crypte-relecture.html` (cocher, copier). La sauvegarde porte l'`id` du donjon ; les
  donjons gagnés sont dans `crypte:faits`. Les monstres des salles (1.5.0) : trois par rang (`RANGS` de `generateur.js`,
  points 2, 3, 4 ; la salle 2 en a quatre depuis 1.6.0 avec le Squelette, `monstreDeSalle` suit la longueur du rang), choisis par `monstreDeSalle(salle, tour)` où `tour` est le rang du donjon dans le
  pack ; un nom de `RANGS` doit être une clé de `MONSTRES` de `ui/dessins.js` (`Gelée` avec
  l'accent : le nom affiché EST la clé), `generateur.test.js` le vérifie. Planche :
  `docs/crypte-monstres.png`. Les gardiens (1.6.0) : 16 dessinés (`GARDIENS` de `pack.mjs`, 6 à 10 lettres, chacun
  une clé de `MONSTRES` et une ligne de `enigmes.tsv`, `generateur.test.js` le vérifie ; planche
  `docs/crypte-gardiens.png`). Un gardien BATTU en campagne revient en monstre de salle :
  `nomBete(k)` de `app.js` habille UNE salle par donjon (`hache(id) % salles`) d'un gardien de
  `crypte:faits`, jamais celui du donjon ; seuls le nom et le dessin changent, pas les points
  (banc `gardiens-en-salle.mjs`). ⚠️ Changer `GARDIENS` change des grilles sous le MÊME id :
  `restaurer` rejette une sauvegarde dont une lettre gravée n'est plus la bonne. SQUELETTE et KRAKEN
  restent dans `GARDIENS` sans jamais sortir : les retirer changerait 19 grilles. Les quadrupèdes
  partagent `corpsAssis` (assis de face, pattes griffues), les serpents `serpent`/`teteSerpent`
  (toujours DE PROFIL, choix de Julie).
  **Gardiens PEINTS** (1.6.0, planches de Julie dans `tools/crypte/donnees/gardiens/`, JAMAIS
  redessinés en SVG ni en Canvas : règle de Julie) : `node tools/crypte/decoupe-gardiens.mjs`
  (Playwright, aucune dépendance de plus) écrit `crypte/gardiens/<id>-normal|battu|ombre.png`,
  même toile et même échelle pour les trois états, posés en bas au centre. L'ombre est la
  silhouette noire de l'image normale (pas le cadenas peint, choix de Julie), la lueur vient du
  CSS. `PORTRAITS` (`ui/dessins.js`) liste les gardiens peints, `poserBete` (`app.js`) pose
  l'image ou le SVG, et remet le SVG si l'image ne charge pas. Chaque PNG doit être dans SHELL.
  Résolution : une figure de ~200 px est agrandie ~×2,2 sur un Pixel ; viser 450 à 500 px.
  Depuis 1.7.0 TOUT est peint (16 gardiens + 9 monstres de salle, `PORTRAITS`) ; le SVG ne sert
  plus qu'en secours. Planches 3 et 4 : une créature par COLONNE (mode `'col'`), PNG avec un voile
  à moitié transparent effacé par `SEUILS` (les webp gardent l'ancien seuil : leurs découpes ne
  bougent pas). Planche en jeu : `planche-peints.mjs [id,id]`. Un BATTU dont un objet tombé (os, hache) touche le bas à la place
  du corps descend de `CHUTES` (dessins.js, % de sa hauteur, mesuré par `decoupe-gardiens.mjs` : bas du
  plus grand morceau d'un seul tenant), sinon il flottait au-dessus de son ombre (Julie, 1.8.1).
  **Définitions longues** (1.6.0) : `donnees/definitions-longues.tsv` (MOT, puis des définitions
  séparées par `|`, écrites à la main, jamais le mot dedans) ; `pack.mjs` met dans `w.long` la
  suivante à chaque apparition du mot dans le pack, la barre `#indice` l'affiche (la case garde
  `clue`). Pour les mots qui reviennent le plus (une grille de 7 × 7 a besoin de ES, ET, SE…) :
  varier la devinette, pas la grille. La barre ne change jamais de hauteur (deux lignes au plus) :
  banc `barre-definitions.mjs` (toutes les longues posées dans la vraie barre, deux écrans).
  Décor peint à l'essai (pas dans le jeu) : `decor-peint.mjs` (`AMBIANCES`, tirage à graine),
  `maquette-decor.mjs`, et la salle vide à repeindre par Julie avec son gabarit :
  `salle-vierge.mjs` (zones mesurées par `mesure-vue.mjs` : toujours visible x 65 à 295 sur 360).
  **Donjon PEINT** (1.8.0, planches de Julie repeintes par son générateur d'images) :
  `node tools/crypte/decoupe-decors.mjs` découpe `donnees/decors/` vers `crypte/decors/` (un fond par
  difficulté, `AMBIANCE` de dessins.js : caves, crypte, catacombes, abime ; `salle` à l'écran titre ;
  trois portes), `crypte/icones/` (fond gris détouré par remplissage depuis le bord) et `crypte/murs/`,
  et refait les icônes de l'app. Les ouvertures des arches sont MESURÉES à l'œil (`OUVERTURES`) : les
  fonds sont sombres partout, un remplissage automatique débordait sur tout le mur. Une porte se pose à
  la largeur de l'arche, pied au bas des jambages, coupée par la voûte (`couloir`). Icônes et cases
  sont une `<image>` DANS un SVG : tout le CSS d'avant s'applique. Planches en jeu et contrôle des
  images chargées : `planche-decors.mjs`. Objets de décor (`objets.png`) pas encore posés.
  **Combat du gardien** (1.9.0, maquette validée `docs/crypte-maquette-gardien.png`) : le nom
  trouvé le DÉMASQUE (`demasque`), puis trois sceaux un par un (`sceau`, `sceauT`), le 3e avec une
  lettre d'or (`impose`). Les sceaux et le pouvoir vivent dans `engine/gardiens.js` (`GARDIENS`),
  ajoutés au chargement par `avecSceaux` : les JSON du pack ne changent pas, ni les grilles ni les
  ids. Pouvoirs (sur une erreur) : `pierre`, `chant`, `feu`, `sang` (soif continue, action
  `temps` envoyée chaque seconde par `app.js`), `rebours`, `poison`, `reforge` ; tous remis à zéro
  par `sceauSuivant`. Depuis 1.10.0 chacun des 16 a le sien, jamais deux fois le même (test) :
  `fausse` (leurre écrit dans `leurre`), `crapaud` (action `crapaud`), `invisible`, `fige` (dégel par
  `temps`), `vol` (pas remis à zéro : rendu au sceau SUIVANT sans erreur), `or` (`sansOr`, tout le
  combat), `encre` (calque `#encre` frotté, action `essuyer` ; classe `.tache-encre` : `.encre` est
  prise par la ligne du bas), `releve` (4e sceau `boss.releve`, `nbSceaux`), `toile`. Soif du
  vampire : 15 s (choix de Julie). Le curseur se pose SEUL
  (`selBoss`, 1.8.2 : il fallait toucher une case avant de taper). ⚠️ La zone peinte et le panneau
  des sceaux gardent la MÊME hauteur à chaque étape (demande de Julie) : `.boss` est une grille à
  rangées fixes, banc `combat-gardien.mjs`. Accords au féminin : `FEMININS`/`accord` de `app.js`.
  Essai local d'un combat (jamais en ligne) : `node tools/crypte/serveur-essai.mjs` puis
  `tools/crypte/essai-gardiens.html` (ce serveur prête un donjon au Kraken et au Squelette). Tests `sceaux.test.js`.
  Le donjon d'exemple ne vit plus que dans les tests
  (`tools/crypte/exemple.json`).
  **Donjon du jour, statistiques, partage, réglages** (étape 5, 1.4.0) : tout le calcul est
  PUR dans `engine/jour.js` (la date est toujours passée ; `donjonDuJour` : difficulté par jour
  de la semaine, jamais deux fois le même deux jours de suite ; `serie`, `noterPartie`,
  `texteResultat` sans aucune lettre), testé par `tools/crypte/jour.test.js`. Deux parties
  rangées à part : la campagne (`crypte:partie`) et le jour (`crypte:jour`, avec sa date ;
  une seule tentative, pas de « Recommencer »). `mode` dit laquelle se joue. Statistiques
  `crypte:stats`, réglages `crypte:reglages` (pénalité douce, lue par `cfg()` ; les vibrations sont
  RETIRÉES depuis 1.5.2, choix de Julie : son Pixel ne les rendait pas).
  **Fabrication des donjons** (étape 3) : `mots.mjs` (fréquences wordfreq dans
  `tools/crypte/donnees/frequences-fr.tsv`, CC BY-SA, croisées avec le dictionnaire
  an-array-of-french-words, moins `donnees/refuses.txt`), `generateur.js` (PUR, graine :
  aucune horloge, la recherche s'arrête après un nombre de PAS), `generer.mjs`
  (`--mesure` : réussite, temps, part de mots rares par difficulté), planche
  `planche-generateur.mjs` -> `docs/crypte-etape3.png`. Un mot refusé à la relecture va
  dans `refuses.txt`. Licences : `donnees/LISEZMOI.md`. Un brouillon (définitions vides)
  se valide avec `validerNiveau(n, { brouillon: true })`.

- **`dig/`** : « Dig Zen », fouilles en voxels. SEUL jeu avec une dépendance :
  Three.js r128, recopié dans `dig/lib/` (licence à côté), jamais par CDN.
  `VERSION` n'existe qu'une fois, dans `sw.js`. Deux scripts classiques :
  `modeles.js` (les trouvailles, `DIG_NIVEAUX`, requérable en Node) puis `jeu.js`.
  ⚠️ Le joueur lit « EXPÉDITION » et « GALERIE » (mots choisis par Julie) ; le code
  dit encore `chaine` et `etagere`. Ne jamais écrire « chaîne » ni « étagère » dans
  un texte affiché.
  Une trouvaille est une `Map` de voxels avec un `part` chacun ; une CHAÎNE est
  une suite de niveaux où le précédent est posé en `mini` à l'échelle 1/k (c'est
  le bout qui dépasse de la fosse). Les fouilles d'une chaîne portent le même
  `chaine` et se SUIVENT dans `DIG_NIVEAUX`, de la plus petite à la plus grande ;
  `DIG_CHAINES` donne leur nom et leur ordre sur l'étagère. La sauvegarde compte
  les fouilles finies par chaîne (`fait`), jamais par numéro de niveau. Juger un
  modèle sans jouer : `dig-vues.mjs <chaîne>`. Ce qui est fragile : un morceau ne se coche
  qu'à 60 % de sa surface DÉGAGEABLE (`decPart` : un sol caché sous un mur ne
  compte pas, sinon « Sortir » n'apparaît jamais) ; la terre ne dessine que ses
  cubes à l'air (`montrer`/`cacher`, sinon la ville tombe à 32 images/s) ; le
  lancer de rayon va de case en case (`viser`). La dernière fouille d'une chaîne
  déclare `fin` (textes du grand retour) et `vivant` (fumée, lumières, braise,
  flammes, néons, ce qui flotte, ce qui roule, et `ciel`). Un bloc bas et large
  sort de l'écran : lui donner `recul`. Un dessous en retrait sous un bord (le
  bol de ramen) ne se lave pas : élargir `jetR`, le robot s'y était bloqué à 90 %. Bancs : `dig-essai.mjs` (un robot joue tout au doigt, 10 min ;
  `libres` pour les fouilles libres, `dite`, `tokyo`, `atlantide`, `labyrinthe`, `montreal`, `dracula`, `camelot`, `lisbonne`, `eldorado`, `babylone`, `petra` ou `uruk` pour une expédition ; il RETIRE la terre par triche, ses temps de
  fouille ne valent rien), `dig-cent.mjs` (100 % atteignable au jet),
  `dig-fin.mjs` (fin de chaîne), `dig-pwa.mjs` (hors ligne), `dig-modeles.test.js`,
  `dig-sable.mjs` (le sable fin : rien ne reste en l'air, tout se dégage),
  `dig-outils.mjs` (le rôle de chaque outil : la pioche s'arrête à la dernière
  couche, le pinceau n'enlève QUE celle-là ; sinon le pinceau remplace la pioche).
  **Le menu** (`#etagere`, quatre vues `data-vue` : accueil, chaînes, libres,
  étagère ; `ouvrirEtagere(vue)`) couvre TOUT, outils compris (Julie : la pioche
  et le pinceau « ne font pas de sens » dans un menu). On arrive sur l'accueil (visible d'emblée dans la page, la carte de fouille cachée, sinon elle restait seule à l'écran le temps du chargement ; les vignettes ne se dessinent qu'à l'ouverture de leur vue, elles retardaient l'accueil de 2,5 s ; banc `dig-demarrage.mjs`) ;
  le bouton du bas reprend la dernière chaîne jouée (`dernier`, sauvé). La GALERIE
  (mot choisi par Julie ; le code dit encore « etagere ») ne montre que ce qui est trouvé ; une vitrine propose « Rejouer », qui ne retire
  rien, et « Remettre sous terre » (deux touchers), qui retire la trouvaille pour
  laisser la surprise à un autre joueur : dans une expédition, les suivantes
  partent avec elle (la progression est un compte). La dernière trouvaille d'une
  expédition (celle qui porte `vivant`) s'ouvre en SCÈNE ANIMÉE (`ouvrirScene` :
  la fouille rebâtie, vidée de sa terre, puis `vivre`), pas en vitrine figée.
  Une fouille LIBRE peut porter `vivant` aussi (1.12.0) : son bouton de fin devient
  « Et maintenant ? » et lance sa scène, sans grand retour. `bouge` y décrit ce qui
  s'articule (une entrée = un filtre `f`, un pivot `p`, puis `axe`/`amp` pour tourner,
  `s` pour respirer, `dy`/`monte` pour se soulever, `flotte`, `dans` pour suivre une
  autre entrée) ; un cube suit la PREMIÈRE entrée qui le prend. Bancs :
  `dig-libres-vivants.mjs`, `dig-libres-video.mjs`.
  Le menu n'affiche le vrai nom
  d'une expédition qu'une fois terminée (`nomExp`) ; avant, son nom de terrain
  (`DIG_TERRAINS`) : toute nouvelle expédition doit avoir le sien. Banc : `dig-menu.mjs` (au doigt, captures `menu-*.png`). Le menu change d'écran AVANT les
  vignettes : elles se dessinent ensuite (`remplirVignettes`, un seul moteur `rendVig`) ; les fabriquer d'abord
  coûtait 5 s (`dig-menu-vitesse.mjs`).
  Le cercle sous le doigt (`montrerDoigt`, appelé par la boucle) est CRÉÉ par `jeu.js`,
  pas écrit dans la page : Pages peut servir l'ancienne page avec le nouveau script.
  Banc : `dig-doigt.mjs`. Les messages de fouille (1.16.0) : `conseil(id, html, outil)`
  au-dessus des outils, UNE fois par fouille, jusqu'à ce qu'on prenne l'outil (jamais sous
  le doigt : la bulle d'avant naissait à 22 px de lui) ; `annonce` allume la pastille et
  REGROUPE en un bandeau sous les pastilles ce qui se découvre ensemble. Créés par `jeu.js`.
  `#calque` reste dans la page pour l'ancien script. Banc : `dig-messages.mjs`. Audit d'interface (cibles, contrastes sur le vrai fond, petits
  textes, mouvements réduits) : `dig-audit-ui.mjs`. Deux oranges : `--ocre` (fonds de
  boutons, texte blanc 5:1) et `--ocre-texte` (texte orange sur crème). Les icônes
  d'outils sont des SVG (`.pic`), jamais des emojis. `reduit` (jeu.js) suit le réglage
  « mouvements réduits » du téléphone : pas de secousse, moins d'éclats, survols courts.
  **Le dessus du bloc** (`construire`) : jamais une dalle plate percée d'un
  rectangle (Julie : « trop carré, trop propre »). `H` donne la hauteur du sol par
  colonne (bosses, bords éboulés, tirés au hasard à chaque partie), la fosse est
  élargie par endroits (`trou`), avec éboulis et tas de déblais, et `SURFACES`
  habille le dessus selon le lieu (`surface`, sinon déduit de `dessus`). Deux
  garde-fous : une colonne ne descend jamais sous ce qu'elle recouvre, et la fosse
  ne s'élargit jamais contre la trouvaille. Dans un sol qui coule, ce qui habille
  le dessus doit couler aussi. Planche : `dig-debuts.mjs`.
  **La variété vient du sol, pas d'une boutique** (décidé avec Julie : ni argent
  ni améliorations à acheter, une matière propre à une chaîne). Une terre de
  `SOLS` marquée `coule` tombe et glisse (`couler`, quelques colonnes par image)
  dès qu'un niveau porte `coule: true` ; il avance d'un pas toutes les `PAS_COULE`
  secondes et chaque cube déplacé GLISSE vers sa case (`glissants`, `glisser`) : en
  sautant de case en case il se lisait comme un bug (banc `dig-sable-fluide.mjs`, zéro
  téléportation) ; un cube déplacé passe par `deplacer`,
  qui tient à jour la grille ET ce qui est dessiné. Un caillou dur posé dans du
  sable doit couler aussi, sinon il reste en l'air. Depuis 1.20.0, Babylone, Uruk et Pétra ont aussi un sable qui
  coule (`dune`, `duner` rosé, surfaces `dunes`/`dunesr`) : `construire` n'y met AUCUN caillou fixe (`def.caillou`
  non `coule`), et `dig-sable.mjs` vérifie les neuf fouilles de sable. Le pavé de Lisbonne (`calcada`) dessine des
  vagues : une surface peut donner `vagues` (la matière des bandes) au lieu de
  `tache`. Montréal se creuse dans la
  neige : `couches` y rend `glace` (dure, 3 coups) pour UNE hauteur, ce qui fait
  une croûte que seule la pioche traverse.
  Aucune licence : pas de personnage ni de vaisseau d'une œuvre existante, même
  renommé ; un univers à nous à la place.
  Les héros des AUTRES jeux de l'arcade sont permis aussi (ce sont les siens) : la
  requin de `toto/` (habit d'ombre, d'après `HAB` et `drawShark`) ; son titre n'étant
  pas définitif, aucun texte de Dig Zen ne le nomme.
  Les expéditions de l'Eldorado, Babylone, Pétra et Uruk vivent dans `LEGENDES`, une portée
  à part dans modeles.js (leurs noms ne se mêlent pas au reste). Un relief se dessine avec
  `solide` : il trace AUSSI les flancs extérieurs (sinon les bords flottent dans le vide,
  vu par Julie). Une maquette posée dans un relief doit être au niveau du sol (le lac sur
  l'herbe semblait voler). Un lieu réel se dessine d'après de VRAIES photos (Pétra).
  Ce qui est permis : le DOMAINE PUBLIC (Dracula d'après le roman de Stoker, Camelot
  d'après la légende arthurienne) et les IDÉES (un carnet codé, un géant endormi, le
  repaire dans un volcan), jamais le dessin, le nom ou un personnage d'une œuvre.
  Une fouille à l'essai se photographie SANS entrer dans le jeu : la mettre dans
  `tools/dig-maquettes-libres.js` et lancer `tools/dig-maquettes.mjs`.

- **`carreau/`** : puzzle de blocs 8 × 8 né d'une POC. `engine.js` est PUR (plateau en deux
  entiers 32 bits, tirage à graine : annuler ne change jamais la main) et ne reçoit ni le
  score ni le record ; `jeu.js` porte l'écran. `VERSION` n'existe que dans `sw.js`. Au doigt,
  la pièce flotte ENTIÈRE au-dessus de lui, et relâchée dans la réserve elle ne joue rien.
  La consigne (`say`) prend la place du record : une ligne, 32 caractères au plus. PAS dans
  l'Arcade (choix de Julie, 2026-12-28). Polices Bowlby One et Figtree (SIL OFL). Bancs :
  `node tools/carreau-moteur.cjs` (chaque main et chaque niveau jouables),
  `node tools/carreau-pwa.mjs` (au doigt, fins de partie, hors ligne ; `--enligne`).
  **Bestioles et Azulejos** (1.1.0) : `best()`/`azul()` dans `jeu.js`. Une pièce posée garde son
  numéro par case (`S.pid`, absent des vieilles parties : chaque case est alors une petite bestiole).
  Le décor se choisit à l'accueil (`echantillons`, créé par le script). Azulejos n'a pas de bouton
  « Motifs ». Un nouveau décor = `NAMES`, `SKINS`, couleur de `skin()`, variables CSS (dont
  `--titre`) et son échantillon. Banc : `node tools/carreau-themes.mjs`.

## L'arcade (la page d'accueil)

`index.html` à la racine est une app installable, « Arcade », qui réunit les jeux :
UNE installation, tous les jeux hors ligne (voulu par Julie le 2026-10-05,
direction « mosaïque »).

- **Elle ne contient aucun jeu.** Elle enregistre elle-même le service de chaque
  jeu (`register('./<jeu>/sw.js', {scope})`), et chacun range ses propres fichiers.
  Les jeux restent autonomes : mêmes adresses, mêmes caches, mêmes mises à jour,
  et chacun reste installable seul.
- **Son service (`sw.js` racine) ne répond QUE pour la page d'accueil**, ses polices
  et les icônes des jeux. Tout autre fichier d'un dossier de jeu appartient au
  service de ce jeu : sans cette garde, hors ligne, l'arcade servirait sa propre
  page à la place d'un jeu.
- **« hors ligne » ne s'affiche que si son propre service est actif aussi.** Une
  faute de syntaxe dans `sw.js` l'empêchait de s'enregistrer sans rien dire, et la
  page annonçait quand même que tout était prêt.
- **La grande tuile est le dernier jeu joué** (`arcade-dernier`). L'arcade partage
  l'adresse des jeux, donc elle peut lire leurs sauvegardes (`encours`).
- **La pastille « Update »** (arcade-1.4.0, mot choisi par Julie : « Nouveau » ferait
  croire à un jeu nouveau) : l'arcade lit la version de chaque jeu dans le NOM de sa
  réserve hors ligne (`<jeu>:<portée>:<VERSION>`, trois chiffres à la fin) et la
  compare à `arcade-vu`, retenue quand on ouvre le jeu d'ici. Elle ne s'allume que
  si le 1er ou le 2e chiffre change. Aucune phrase sur ce
  qui change (Julie : on joue pour la surprise) : rien à écrire quand un jeu sort. Banc `arcade-updates.mjs`.
- **Petit Plus contre Petit Minus n'y entre JAMAIS** (dit par Julie) : c'est un
  outil pour un enfant, il garde sa propre icône et son adresse.
- `VERSION` (`arcade-x.y.z`) n'existe que dans le `sw.js` racine. Banc :
  `arcade-pwa.mjs` (`--enligne` pour la production).

## Carte de `toto/index.html`

Un seul fichier d'environ 3 000 lignes : pour s'y retrouver, chercher le NOM de
fonction ou de table, jamais un numéro de ligne. Chaque système, où il vit, et le
banc qui le vérifie (tous dans `tools/`).

- **Monde dehors** : `WORLD`, `FP`/`floorY` (le fond), `GATES` (écluse, digue,
  barrière), `GROTTOS`. **Les zones se déclarent dans `ZL`** : `zoneAt`, `zw`,
  `zoneFill` et tous les tableaux par zone (`DEEP`, `SPAWN`, `N.zone`) suivent ;
  ajouter une zone = une limite dans `ZL` et une entrée de plus dans chacun.
  Chaque verrou exige l'alpha de SA zone. Bancs `toto-golfe`, `toto-cadres`.
- **La requin** : `updPlayer` (nage, faim, pression, portes, parois), `bite` et
  `preyInMouth` (morsure automatique au contact), `dash`, `taille` (+4 % par
  niveau), `drawShark` (habits `HAB`, 4e niveau propre à chaque habit). Mutations
  `EVOS`, `cost`, `evMax` (4e niveau après le Grand Bassin), bonus d'habit
  `HABIT_BONUS`/`habitPorte`. Bancs `toto-requin`, `toto-bonus`, `toto-niveaux`.
  Habit de feu « Sang de lave » : `verrou` (alpha OU niveau `niv`), `allumer`/`bruler`
  (brûlure de 3 s, niveau 4 qui saute aux voisines), `drawFeu` dessiné par-dessus la
  requin. Une bête qui brûle est TEINTÉE (toile `toileFeu`, source-atop, dans `drawEnt`), à
  la taille de son dessin (`TOILE_FEU`, en rayons) et au plus six par image (`choisirTeints`) :
  plus grande ou pour toute la foule, la teinte coûtait 9 images/s. Bancs `toto-feu`,
  `toto-feu-foule`, maquette `toto-maquette-feu`.
  Le mosasaure (`mosa`, gagné à la 25e vague, `drawMosa`/`drawMosaJoueur`) : un habit
  dont la seule différence de jeu est la morsure ×4 (`pDmg`) (760 de long, le museau là où mord la requin) ;
  jamais en intérieur (absent des poches d'air, brèche fermée : `mosaBreche`). Aucun
  `clip` dans son dessin : ils coûtaient 12 images/s. Banc `toto-mosa`.
- **Bêtes et alphas** : `TYPES`, `mkEnt`, `updEnt` puis `bossAI` (cercle,
  élan, charge, étourdi, se débat), `BOSSES` (un alpha d'intérieur a `lieu` et
  `tile`), `hurt`/`kill`, `facteurAlpha`. Une bête plus petite que `.75 × P.r`
  est AVALÉE d'un coup : tout ce qui doit survivre à son apparition doit être
  plus gros, ou `intouchable` un instant. Bancs `toto-boss`, `toto-bestiaire`.
- **Intérieurs** (épave, égouts, Grand Bassin, labo) : `PLANS` (plans en grille,
  lettre par lettre, `portes` lettre -> [lieu, arrivée]), `creerInt`, `allerA`,
  `passerBreche`, `murInt`/`resoudreMurs`, `peuplerInt`, `drawInterieur`,
  `noirInt`/`lueursInt`. Chaque plan se vérifie atteignable (BFS) avant d'être
  collé. Bancs `toto-epave`, `toto-veuve`, `toto-egouts`.
- **Ce qui se casse** : `CASSABLES` (grille et vitre à la morsure d'os ;
  bocaux, cuves, vitre du Spécimen au SPRINT), `briser`, `sprintCasse`,
  `ancre` (les coups se comptent par objet, pas par case). Ce qui est cassé et
  qui ouvre un passage est sauvé dans `P.monde.casse`.
- **Grand Bassin** : `VAGUES` (25 vagues nommées, puis 11 à 25 en boucle),
  `lancerVague`, `updArene`, décor `bassinFond`/`bassinDessus`, public
  `spectateur`/`drawVitre`. Un alpha de spectacle se règle par `arene` (BOSSES) ou `pv` (vague). Bancs `toto-arene`, `toto-aquarium`, `toto-alphas-arene` (la requin parfaite doit survivre à chaque alpha), `toto-25-vagues` (tout le Bassin d'affilée, `vagueDe(n+1).a` = vie pleine avant un alpha, `pv`/`dg` d'une vague).
- **Labo et Spécimen Zéro** : `drawLabo` (cuves `EXPOS`, `CAPTIFS`),
  `alerter`/`gardes`, `updLabo`, `specimen` (3 phases : vitre, miroir de
  l'habit, plafond qui descend et alliés), `updOnde`/`drawOnde`, `finJeu`.
  Banc `toto-labo` (robot équipé en fin de partie, 4es niveaux).
- **Les géants** (ni proies ni ennemis, aucun objectif ne les annonce) : la Grande
  Blanche pendue à la jetée du port (`POTENCE`, `potence`, `drawBlanche`) et le
  mégalodon qui passe au fond du golfe sombre (`megaZone`, `updGeants`, `drawMega`,
  dessiné AVANT le sol pour passer derrière le relief ; sa forme `megaForme` est
  le contour de notre requin, d'un seul trait). Le narrateur n'en parle qu'une
  fois (`P.vus.blanche`, `P.vus.mega`, sauvés). Banc `toto-geants`.
- **Narrateur** : `N` (répliques, souvent des listes), `dire(sujet)` (au hasard,
  jamais deux fois de suite, délai par sujet dans `DELAI`), `say`, `sayApres`.
  Objectifs `OBJ` et `objectiveId` (`objectiveId(true)` = l'étape de l'histoire,
  sans « muter », pour le guidage).
- **Palmarès et parties** : `EXPLOITS`, `exploit`, `TROPHEES`/`drawTrophees`. Trois
  parties (`NPARTIES`, `choisirPartie`, panneau `#parties`) : chacune sa sauvegarde
  (`cleSave`) et son palmarès (`clePalm`) ; la partie 1 garde les clés d'avant
  `toto-save`/`toto-palmares`, la dernière jouée est dans `toto-partie`. Une mort
  n'efface rien ; une partie neuve ou effacée ne touche pas aux autres. Bancs
  `toto-nouvelle`, `toto-trophees`. Les bancs qui veulent repartir de zéro effacent
  `toto-save` puis cliquent `#bNew` (« Plonger » démarre quand aucune partie n'existe).
- **Interface** : `updHud` (panneau d'état réduit : pictos `i-vie`/`i-ventre`/`i-pousse` nommés par `aria-label`, AUCUN nutriment pendant le jeu, badge « Muter »), `renderEvo` (habits en cartes), `onglet`
  (Mutations, Nutriments, Palmarès), `drawMini`. Bancs `toto-ui`,
  `toto-nutriments`, `toto-habits-grotte`.
- **La boucle** : `frame` relance `requestAnimationFrame` EN PREMIER (une
  erreur dans une image ne fige plus le jeu). Jamais de `ctx.filter` (images de
  300 ms) : un voile clair pour les flashs. Images/s : `toto-decor` (avec la
  carte graphique). Chasse aux bugs : `toto-chaos` (robot au hasard partout).

## Vérifier

Les contrôles vivent dans `tools/`, en Node, sans rien à installer :

```bash
node tools/perft.js
node tools/perft-dames.js
```

`perft` compte les coups légaux à plusieurs profondeurs et les compare à des
références connues : c'est ce qui prouve un moteur, pas une partie jouée à la
main. Les scripts `chevalier-*.mjs` et `echecs-*.mjs` couvrent le reste
(parcours, PWA en ligne, difficulté, icônes).

**Un service worker refuse `file://`.** Toute vérification passe donc par
`tools/serveur.mjs`, qui sert le dépôt sur `127.0.0.1`.

**Rien ne se règle au jugé.** Une difficulté, une vitesse, un équilibrage se
mesurent avec un banc. Et un banc ment tant qu'on n'a pas vérifié où il pose
sa cible : contrôler le banc avant de croire ses chiffres.

## Ajouter un jeu

Un dossier à la racine avec ses `index.html`, `manifest.json` et `sw.js`,
**plus** une ligne dans le tableau du `README.md`, une ligne dans `JEUX` de
l'`index.html` racine (nom, couleur du jeu, couleur de son texte), son icône dans
`SHELL` du `sw.js` racine, et `VERSION` de l'arcade augmentée. `arcade-pwa.mjs`
attend la liste des jeux : l'y ajouter aussi. Sa version commence à `1.0.0`, avec
son `docs/<jeu>-versions.md` et une ligne dans `JEUX` de `tools/versions.test.mjs`.

## Écriture

Textes en français. Les messages de commit disent **ce qui cassait** avant de
dire ce qui change.
