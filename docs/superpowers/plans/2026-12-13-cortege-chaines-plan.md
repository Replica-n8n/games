# Cortège 1.7.0 : des réactions en chaîne (tranche 4)

Spec : `docs/superpowers/specs/2026-12-11-cortege-spectacle-design.md`, partie 4.

## Quand une chaîne s'ouvre

Quand la tuile de la classe est cerclée de cuivre (`synergyLevel(...) === 3`, `.chip.max`) :
la classe a un héros de palier 2 ou plus. On suit ce que l'écran montre : trois héros de
palier 1 n'ont qu'un anneau doré fin, ils ne déclenchent rien. `chaineOuverte(S, cls)`
dans `core/chaines.js`.

## Qui a tué

`hurt` ne sait pas d'où vient le coup. `S.par` (classe qui frappe en ce moment, '' sinon)
est posé par `heroesAttack`, `updateShots` (classe du tir) et par les chaînes elles-mêmes ;
`hurt` le recopie dans `e.par` avec `e.chId` (chaîne en cours) et `e.gen` (son rang).
Les pouvoirs, la traîne en feu, les épines, l'encerclement posent `S.par = ''` : pas de
chaîne (« les morts explosent » pour tous, c'est l'étape 2).

## Les quatre chaînes (`core/chaines.js`, appelé par `reap` pour chaque mort)

`unite(S)` = vie d'un slime à cette vague (comme les pouvoirs). `poids = clamp(e.max / unite, 0.15, 3)` :
un fretin fait une étincelle, un orc une vraie déflagration.

| Classe | Effet | Se propage |
|---|---|---|
| Mage | explosion de rayon `r0 + rK·√poids`, dégâts `part × e.max` (au moins 1) aux voisins | oui : un voisin tué explose à son tour |
| Archère | la flèche qui tue repart vers le plus proche pas encore touché, mêmes dégâts × `garde` | oui : jusqu'à la limite |
| Chevalier | onde : repousse (recul) et sonne `sonne` s (`e.sonne` : ni pas, ni coup) les voisins | non (aucun dégât) |
| Clerc | une lueur (`S.lueurs`) file vers le héros le plus blessé, soigne à l'arrivée | non |

- Rang : la mort d'origine est au rang 0 ; on s'arrête après `rebonds` (3, ou 4 si la classe
  a un palier 3). Un monstre ne compte qu'une fois par chaîne (`e.chId`).
- Événements : `EV.chaine` (x, y, n = rayon ×10, cls = classe, f = rang) et `EV.trait`
  (de x, y vers la cible : fx garde la ligne) ; lumière : chaque explosion, onde et lueur
  éclaire le plateau (`lumieres()` lit `S.lueurs` et une liste courte `S.eclairs`).
- Annonce : la première fois qu'une classe ouvre sa chaîne dans la partie, un bandeau
  « Réaction en chaîne : <ce qu'elle fait> » (une fonction que rien n'annonce n'existe pas),
  et la description de la tuile la mentionne.

## Équilibre (robot)

- `cortege-simulation --controle` : vague moyenne autour de 21 (1.6.0 : 20,7).
- `cortege-puissance --controle` : rond puni, esquive payante.
- NOUVEAU `cortege-chaines.mjs --controle` : mêmes graines, robot « esquive fusion » avec et
  sans chaînes (`CHAINES.actif`) : les chaînes doivent rapporter NETTEMENT (au moins +2
  vagues en moyenne) ; et le robot qui mise sur une classe (`focus`) atteint le cuivre plus
  tôt que celui qui disperse. Il dit aussi la part des morts dues aux chaînes par classe.
- Si les chaînes rendent le jeu trop facile : reprendre sur `dmgLate`, pas sur les chaînes.

## Tests (avant le code) : `tools/cortege-moteur.test.mjs`

Pas de chaîne sans cuivre ; mage : la mort d'un orc tue un voisin à 1 PV, qui explose à son
tour ; limite de rang (3, et 4 avec un palier 3) ; un monstre touché une fois par chaîne ;
chevalier : voisin sonné ne bouge pas et ne frappe pas ; clerc : la lueur soigne le plus
blessé à l'arrivée ; un pouvoir qui tue ne déclenche rien ; fretin = petit rayon.

## Dessin (`render/fx.js`)

Mage : boule de flammes (étoile orange + éclats chauds) ; chevalier : anneau bleu qui
s'élargit ; archère : trait vert lumineux entre deux monstres ; clerc : lueur dorée qui file.
Animations réduites : pas de secousse, anneaux et traits gardés (ce sont des informations).
Planche `tools/cortege-chaines-voir.mjs` (fond clair, chaque chaîne en trois instants,
images/s au plafond avec chaînes).

## Livrer

`sw.js` `cortege-1.7.0`, ligne dans `docs/cortege-versions.md`, bancs verts, commit local ;
en ligne seulement sur « go prod ».
