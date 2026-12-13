# Cortège 1.6.0 : des hordes à faucher (tranche 3)

Spec : `docs/superpowers/specs/2026-12-11-cortege-spectacle-design.md`, partie 3.

## Pourquoi, mesuré

Retour de Julie (vague 21, crypte 2e tour) : « tellement de mobs et peu d'espace qu'on est
obligé de foncer dans le tas, on perd sa vie en peu de temps même avec des persos de palier 3 ».
Banc `tools/cortege-foule.mjs` (robot « esquive fusion », 40 parties) :

| Vague | À l'écran (pointe) | Secondes pour tout tuer | Encaissé par seconde | Héros perdus |
|---|---|---|---|---|
| 11 | 8 (19) | 1,5 | 0,5 % | 0,1 |
| 15 | 9 (32) | 4,7 | 0,7 % | 1,1 |
| 21 | 25 (53) | 18,4 | 2,7 % | 2,8 |
| 24 | 31 (65) | 18,9 | 3,5 % | 6,0 |

La cause : `hpScale` monte au carré après la vague 10 (×15,6 à la vague 21), plus vite que la
force du cortège. Les monstres ne meurent plus, s'entassent et bouchent l'arène. Essai
`hpLate` 0,03 : 4 s pour tout tuer à la vague 21, mais le meilleur robot atteint presque
toujours la vague 30 (trop facile seul). Décision de Julie (2026-12-13) : moins de PV,
plus de petits monstres à faucher.

## Ce qui change

1. **Fretin**, un par monde (`WORLDS[].fretin`) : `mini` (petit slime, plaine), `flammeche`
   (mini feu follet, crypte, ne tire pas), `tetard` (marais). `ENEMIES` avec `fretin: true` :
   1 PV jamais multiplié (meurt d'un coup, toujours), petit (`sz` 0,6 : il se serre), rapide,
   peu de points. Ses coups suivent `dmgScale`.
2. **Essaims** (`updateSpawns`) : dès `WAVES.fretinFrom` (4), une meute devient un essaim avec
   la chance `fretinPart(w)` ; il coûte `fretinCout` places de la vague (`toSpawn`) et compte
   `essaim(w)` fretins (6 à 15). Vagues 1 à 3 inchangées.
3. **Montée des PV adoucie** : `hpLate` baissé (réglé au robot, entre 0,03 et 0,05).
4. **Plafond** `WAVES.plafond` monstres vivants : au-dessus, la meute suivante attend.
   Fixé par la mesure des images/s.
5. **Gemmes par vague inchangées** : un fretin lâche avec le poids `fretinCout / essaim(w)`.
6. **Compteur de fauche vedette** (`fx.js`) : fixe en haut de l'arène, il grossit et change de
   couleur à 10, 25 et 50, avec un éclat au passage d'un palier. Le fretin n'affiche pas de
   chiffre de dégâts (`EV.dmg` cls `fretin`), éclate en 4 morceaux.
7. **Lisibilité** : fretin petit et sombre (liseré de lune à moitié), orcs et chefs grands et
   clairs. Sprites 16 bits à la MÊME échelle de pixel que les autres (dessinés petits dans la
   grille de 16, pas réduits).

## Repères (robot)

- `cortege-foule.mjs` : moins de 6 s pour tout tuer jusqu'à la vague 25 ; plus de monstres
  à l'écran qu'avant, mais l'arène libre ne descend pas sous celle de 1.5.0.
- `cortege-simulation.mjs --controle` : vague moyenne autour de 22 (1.5.0 : 21,9).
- `cortege-puissance.mjs --controle` : tourner en rond puni aux vagues 4 à 6, esquiver payant.

## Tests (avant le code)

`tools/cortege-moteur.test.mjs` : pas de fretin aux vagues 1 à 3 ; un fretin meurt du plus
petit coup à la vague 30 ; un essaim retire `fretinCout` places ; le plafond retient la meute ;
les gemmes attendues par vague restent les mêmes ; chaque monde a son fretin et son sprite.

## Vérifier et livrer

Moteur et versions, les trois bancs robot, planche (fretin dans les trois mondes, compteur aux
quatre paliers, sur fond clair), images/s avec la carte graphique au plafond, animations
réduites, `cortege-ui`, `cortege-pwa`. `sw.js` `cortege-1.6.0`, ligne dans
`docs/cortege-versions.md`. Commit local ; en ligne seulement sur « go prod ».
