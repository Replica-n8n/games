# Cortège 1.5.0 : des coups qui claquent, plan de construction

Tranche 2 de [la spec du spectacle](../specs/2026-12-11-cortege-spectacle-design.md).
Branche `cortege`, worktree `games-cortege`. Rien en ligne sans son « go prod ».

But : chaque coup se SENT, et d'autant plus qu'il a été mérité. Pas de critique avant
le palier 2, l'arrêt sur image est réservé aux grands moments, et la partie garde la
même durée (le robot le vérifie).

## Décidé ici

- **Critiques** (règle du jeu, donc dans `core/`, hasard par `S.rng`) : seulement pour
  un héros de palier 2 (`CRIT.chance[2]` 8 %) ou 3 (`CRIT.chance[3]` 15 %), coup ×2.
  Décidé au moment où le héros frappe (épée, tir, trait de la Vigie) ; un rebond de
  flèche ne critique jamais à son tour. Le clerc ne critique pas (il soigne). Les
  pouvoirs ne critiquent pas.
- **Compensation** : un critique ajoute en moyenne 8 % (palier 2) et 15 % (palier 3)
  de dégâts. Les dégâts de base des paliers baissent d'autant, `TIERS[2].dmg` 2,5 → 2,3
  et `TIERS[3].dmg` 8 → 7, puis le robot décide (étape 5).
- **Recul** (règle, sans dégât) : un coup qui ôte au moins `RECUL.part` (40 %) de la vie
  maximale d'un monstre qui survit, ou un critique, le repousse de
  `RECUL.dist × part` cases (0,6 au plus), à l'opposé du héros ou du tir. Un chef
  recule deux fois moins. Il ne traverse ni pilier ni bord (même règle qu'aujourd'hui).
- **Ce que l'écran reçoit** (événements) : `EV.dmg` porte la part de vie ôtée (nouveau
  champ `f` de la fiche d'événement, 0 à 1) et `cls = 'crit'` ; `EV.kill` porte `n = 1`
  quand le dernier coup était un critique.
- **Chiffres** (`render/fx.js`) : taille = 0,7 + part × 1,0 (au plus 1,7), blanc ; doré
  à partir de la moitié de la vie. Un critique : chiffre grand (1,9) suivi de « ! »,
  le monstre flashe en blanc plus longtemps, une petite étoile de quatre traits.
- **Éclats** (`render/fx.js`) : à sa mort, un monstre éclate en morceaux carrés de SES
  couleurs (trois teintes tirées de son sprite, table `ECLATS`), qui retombent et
  rebondissent une fois. Leur nombre suit sa taille (orc et chef plus que slime).
  Sous la nuit : la lumière les éclaire.
- **Arrêt sur image** (`main.js`) : la logique attend, le dessin continue. Demandé par
  `fx.js` (`view.arret`, en secondes), jamais cumulé (on garde le plus long) :
  mort d'un chef 80 ms ; critique qui tue un orc 50 ms ; impact d'un pouvoir (boule,
  météore, onde, Embrasement) 60 ms ; 8 monstres ou plus tués dans le même pas de
  logique 40 ms. Au plus un arrêt toutes les 0,4 s (sinon les hordes figent le jeu).
- **Animations réduites** : ni arrêt sur image ni secousse (la secousse l'est déjà) ;
  chiffres et éclats restent.

## Étapes

1. **Essais d'abord** (`tools/cortege-moteur.test.mjs`), vus en échec :
   - un héros de palier 1 ne critique jamais (10 000 coups) ;
   - palier 2 et 3 : fréquence de critique dans ±2 points de `CRIT.chance` ;
   - un critique fait `CRIT.mult` fois le coup, `EV.dmg` porte `crit` et la part `f` ;
   - un rebond de flèche ne critique pas ;
   - recul : un gros coup repousse à l'opposé de l'attaquant, un petit ne bouge rien,
     un chef recule moitié moins, aucun recul hors de l'arène ou dans un pilier ;
   - `EV.kill` porte `n = 1` après un critique mortel.
2. **Règles** : `CRIT` et `RECUL` dans `balance.js` (avec le pourquoi), `hurt(S, e, d,
   crit, ax, ay)` dans `combat.js`, le critique tiré dans `heroesAttack` et transporté
   par le tir (`s.crit`), le recul appliqué dans `hurt`. `createEvents`/`emit` gagnent
   le champ `f`.
3. **Écran** : chiffres, étoile, éclats, `view.arret` dans `fx.js` ; l'attente dans la
   boucle de `main.js` (le `tick` n'avance pas tant que `view.arret > 0`, `acc` remis à
   zéro pour ne pas rattraper le retard d'un coup).
4. **Réglage au robot** : `node tools/cortege-simulation.mjs --parties 400` et
   `node tools/cortege-puissance.mjs`, comparés à la 1.4.0 mesurée AVANT de commencer.
   Vague moyenne dans ±1 de la référence, `--controle` verts (« esquiver compte »).
   Si ça s'écarte : régler `TIERS[n].dmg`, jamais la chance de critique (c'est elle
   qu'on voit).
5. **Montrer** : `tools/cortege-coups-voir.mjs`, une planche sur fond clair en images
   successives : un critique d'un héros de palier 3 sur un orc (chiffre, étoile, recul,
   éclats), un fauchage de 8 avec l'arrêt sur image, et un chiffre selon la part de vie
   (petit coup, gros coup). Images/s avec la carte graphique, 1.4.0 à côté. Je la
   regarde avant de l'envoyer.
6. **Version 1.5.0** (`sw.js`, `docs/cortege-versions.md`), contrôles complets
   (`cortege-moteur.test`, `versions.test`, `cortege-simulation --controle`,
   `cortege-puissance --controle`, `cortege-ui`, `cortege-pwa`), commit local, planche
   envoyée à Julie. En ligne seulement sur son « go prod ».

## Hors de cette tranche

Le fretin et le compteur de fauche (tranche 3), les chaînes (tranche 4), le son.
