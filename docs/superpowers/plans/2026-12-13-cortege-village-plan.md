# Cortège 1.8.0 : le village (tranche 1 du voyage)

Spec : `docs/superpowers/specs/2026-12-13-cortege-voyage-design.md`.

## Ce que fait la tranche

1. **Route** (`core/worlds.js`) : `WORLDS` = village, plaine, marais, crypte (le marais
   passe avant la crypte), chaque lieu gagne `chef`. `CARTE` donne les 7 lieux de la
   spec dans l'ordre (ceux pas encore construits n'apparaissent que sur la carte, dans le
   brouillard). Après la crypte, la boucle repart au village comme aujourd'hui.
2. **Village** : murs de ruines peu nombreux, loin du centre et du chemin de réentrée (un
   choc coûte le meneur, et c'est le premier lieu) ; sol (`floor.js` : terre battue, paille,
   cendres), ruines dessinées sur leurs cases, dehors (`outside.js` : maisons brûlées, puits,
   charrette, braises), nuit (`TEINTES`).
3. **Monstres** : `torche` (orc à torche, rapide et fragile, sa torche éclaire la nuit),
   `rat` (fretin, visible au 2e tour : le fretin commence vague 7).
4. **Chef pillard** (`CHEFS` dans `balance.js`, `e.chef`) : toutes les `feuEvery` s il lance
   une torche sur une case devant le meneur (vol annoncé, case marquée), qui BRÛLE `dure` s
   (`S.braises`) : un héros sur une case qui brûle perd des PV. Les autres lieux gardent
   l'orc.
5. **Carte** (`render/carte.js`, écran `#carte`) : après un chef, quand le lieu change (pas
   au retour au village), 3 s, toucher passe ; le cortège marche d'un lieu au suivant,
   brouillard au-delà du plus loin atteint, forteresse toujours visible et fumante. Animations
   réduites : le cortège posé à l'arrivée.
6. **Horizon** (`outside.js`) : la silhouette de la forteresse dans la bande du haut, de plus
   en plus grande selon le rang du lieu dans `CARTE`.
7. **Mémoire** (`storage.js`) : `loin` = rang le plus loin atteint dans `CARTE`.
8. Version 1.8.0, ligne dans `docs/cortege-versions.md`, SHELL de `sw.js`.

## Vérifications

- Tests moteur (ordre de la route, murs hors du chemin de réentrée, braises qui blessent,
  chef pillard qui lance, `loin` normalisé).
- `cortege-simulation --controle`, `cortege-puissance --controle`, `cortege-chaines --controle`,
  `cortege-chaos` : la médiane reste vers 17.
- Planche `tools/cortege-village-voir.mjs` : sprites, sol, dehors avec horizon, chef qui
  lance, braises de nuit, carte ; images/s avec la carte graphique ; contrastes.
- `cortege-ui`, `cortege-pwa`, `versions.test`.
