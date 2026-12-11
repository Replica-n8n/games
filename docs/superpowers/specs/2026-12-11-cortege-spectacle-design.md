# Cortège, étape 1 : le spectacle

Date : 2026-12-11. Validé partie par partie avec Julie.

## Pourquoi

Julie a joué la 1.3.1 : « pas fou ni fun », pas au niveau d'une app 2026-27. Ce qui
l'ennuie : on sent un jeu inspiré de 2016, il n'y a pas de sensation de puissance, et
le look fait daté. Direction choisie : la couche « Ball x Pit » (évolutions, choix qui
changent les règles, camp entre les parties), en trois étapes :

1. **le spectacle** (cette spec) ;
2. les évolutions (héros + objet = nouvelle classe, choix qui changent les règles) ;
3. le camp et la progression entre les parties.

Le son vient plus tard (de vrais enregistrements CC0, jamais de synthèse).

## La règle qui tient tout

La puissance se MÉRITE. Les mots de Julie : « je ne veux pas dès le début faire de gros
dégâts si on ne l'a pas mérité ». Chaque effet de cette spec est proportionnel à ce que
le joueur a construit (palier, synergie, taille du monstre tué). Rien n'est offert aux
vagues 1 à 3. Le style reste le pixel art 16×16 : on ajoute de la lumière, pas un autre
dessin.

## Partie 1 : la lumière (« A net »)

Maquette choisie : `docs/cortege/spectacle/planche-veillee.png`, colonne « A net »
(outil `tools/cortege-spectacle-planche.mjs veillee`).

- Le cadre d'arcade et les lignes d'écran cathodique disparaissent.
- Chaque monde a sa teinte de nuit (ambiance `#3c4478` pour le premier), posée en
  multiplication sur le plateau.
- Chaque héros porte une lumière chaude (`#fff1d6`, rayon 3,2 cases au palier 1) qui
  grandit avec son palier : la lumière dit la puissance.
- Le feu, les sorts, les flèches, les gemmes, les météores et la vague de feu éclairent
  le sol (feu ×2,2, tirs ×0,9).
- Aucun halo flou (bloom 0) : lueur douce à 0,15, sprites nets. Julie a refusé « trop
  de blur ».
- Les monstres restent lisibles : contour discret et yeux qui brillent. Contraste
  mesuré sur les pixels des captures (≥ 3:1 pour un monstre sur son sol).
- Lumières en vignettes dessinées une fois et collées (`lighter`), jamais de
  `ctx.filter` ni de flou par image.
- Images/s mesurées avec la carte graphique, sur le Pixel 9 et le banc : jamais sous
  le niveau de la 1.3.1.
- Animations réduites : la lumière reste, rien ne clignote.

## Partie 2 : des coups qui claquent

- Le chiffre de dégâts grossit avec la PART de vie retirée (un coup qui ôte 80 % d'un
  orc s'écrit gros, un coup sur un boss reste petit).
- Coups critiques seulement à partir du palier 2 (petite chance), plus au palier 3.
  Un critique s'écrit en grand, avec un éclair blanc sur la cible.
- Arrêt sur image de 30 à 80 ms, réservé aux grands moments : mort d'un boss, critique
  qui tue un orc, impact d'un pouvoir, 8 monstres fauchés ou plus d'un coup.
- Recul proportionnel aux gros coups, sans dégât en plus.
- Les monstres éclatent en morceaux de leurs couleurs.
- Animations réduites : ni arrêt sur image ni secousse.
- Équilibre : les critiques ajoutent de la force ; le robot doit garder la vague
  moyenne (autour de 22). Si besoin, baisser un peu les dégâts de base des paliers 2
  et 3 (`TIERS`).

## Partie 3 : des hordes à faucher

- Un nouveau « menu fretin » par monde (petits slimes, mini feux follets, têtards) :
  meurt d'un coup, arrive en essaims de 6 à 15 dès la vague 4, jusqu'à une centaine
  à l'écran en fin de partie.
- Vagues 1 à 3 inchangées.
- Le danger total d'une vague ne change pas : le fretin remplace une part des monstres,
  il ne s'ajoute pas.
- Le compteur de fauche devient la vedette : il grossit et change de couleur à 10, 25
  et 50.
- Les gemmes par vague ne changent pas.
- Plafond de monstres à l'écran, fixé par la mesure des images/s.
- Lisibilité : le fretin est petit et sombre, les orcs et les boss grands et clairs.
- Robot : vague moyenne autour de 22, tourner en rond puni aux vagues 4 à 6, esquiver
  payant (les bancs `cortege-simulation.mjs --controle` et
  `cortege-puissance.mjs --controle` restent verts).

## Partie 4 : des réactions en chaîne, qui se gagnent

Une chaîne se débloque quand une classe atteint sa synergie la plus forte (la tuile
cerclée de cuivre : le poids de trois héros de la classe, `SYNERGY` dans `core/synergies.js`). Jamais avant.

| Classe | Quand un monstre meurt sous ses coups | Couleur, forme |
|---|---|---|
| Mage | il explose et brûle ses voisins ; un voisin tué explose à son tour | flammes |
| Chevalier | onde de choc : repousse et sonne ses voisins 1 s | anneau bleu |
| Archère | les rebonds existants se voient (trait lumineux) ; la flèche qui tue repart | traits verts |
| Clerc | une lueur file soigner le héros le plus blessé | lueurs dorées |

- La force d'une explosion ou d'une onde dépend du monstre qui meurt : un fretin fait
  une étincelle, un orc une vraie déflagration (proportionnel à sa vie maximale).
- Une chaîne s'arrête d'elle-même : 3 rebonds au plus, 4 si la classe a un héros de
  palier 3. Un monstre ne compte qu'une fois par chaîne.
- Chaque chaîne éclaire le plateau (partie 1) : on voit d'où elle part et jusqu'où
  elle va.
- Équilibre : mêmes repères que les hordes, plus un : le robot qui range sa file pour
  atteindre une synergie doit faire NETTEMENT mieux que celui qui ne le fait pas (écart
  mesuré et gardé par un `--controle`).
- Hors de cette étape : les choix qui changent les règles pour tout le cortège (« tes
  morts explosent ») sont l'étape 2.

## Où ça vit

- Règles (pures, déterministes, hasard par `S.rng`) : `core/combat.js` (critiques,
  recul), `core/waves.js` et `core/balance.js` (fretin, essaims, plafond), un nouveau
  `core/chaines.js` (les quatre chaînes), qui émet des événements comme le reste.
- Dessin : un nouveau `render/lumiere.js` (calque de nuit, vignettes de lumière),
  `render/fx.js` (chiffres, éclats, traits et anneaux des chaînes), `render/draw.js`
  (ordre des calques, retrait du cadre), `render/pixels16.js` (sprites du fretin).
- L'arrêt sur image se fait dans la boucle (la logique attend, le dessin continue).
- Les constantes nouvelles vont dans `balance.js` avec un commentaire qui dit pourquoi.

## Vérifier

- `node --test tools/cortege-moteur.test.mjs` : critiques seulement aux paliers 2-3,
  chaînes seulement à la synergie complète, plafond de rebonds, fretin absent des
  vagues 1 à 3, danger par vague inchangé.
- Bancs robot : vague moyenne autour de 22, rond puni, esquive payante, synergie payante.
- Captures avant / après sur fond clair (planche), regardées avant envoi, et images/s
  avec la carte graphique.
- Animations réduites vérifiées à l'écran.

## Livraison

Par tranches, chacune montrée à Julie avant de passer à la suivante : (1) lumière,
(2) coups, (3) hordes, (4) chaînes. Une version mineure par tranche publiée
(1.4.0, 1.5.0…), rien en ligne sans son « go prod ».
