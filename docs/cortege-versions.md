# Cortège : versions

Numéro en trois chiffres, `majeur.mineur.correctif`, écrit UNE fois dans
`cortege/sw.js` (`VERSION = "cortege-x.y.z"`) : il nomme le cache hors ligne et
s'affiche en bas du menu (« Version x.y.z »).

- **majeur** : une ancienne sauvegarde ne marcherait plus ;
- **mineur** : du nouveau (arène, classe, mécanique) ;
- **correctif** : corrections et retouches.

| Version | Date | Contenu |
|---|---|---|
| 1.0.0 | 2026-12-09 | Première version : la POC rendue installable et jouable hors ligne |
| 1.1.0 | 2026-12-10 | Super pouvoirs : les monstres lâchent des gemmes, une jauge commune ; pleine, chaque tuile de classe lance son pouvoir selon son palier (Rempart, Charge, Forteresse ; Volée, Pluie de flèches, Tempête ; Boule de feu, Embrasement, Météores ; Soin, Résurrection, Sanctuaire). Aussi : palette Sous-bois, héros et décor redessinés en 16 bits, nouvelle icône |
| 1.1.1 | 2026-12-10 | Les tuiles du bas étaient coupées sur téléphone depuis la jauge : la page se mesurait en 100dvh, qui compte la barre de navigation d’Android sur le Pixel 9 ; elle se mesure maintenant sur la fenêtre, comme Dig |
| 1.2.0 | 2026-12-10 | Le manche (joystick) : il apparaît sous le pouce, n’importe où sur l’arène ; tenu, la file tourne dès qu’elle peut, et tenu vers l’arrière elle fait demi-tour (aussi à la flèche du clavier). Le petit décor revient dans les bandes autour du plateau sur téléphone |
| 1.2.1 | 2026-12-10 | Une recrue ramassée sur l’arène se range près des siens, comme une recrue choisie : trois pareils fusionnent (avant, elle entrait en queue, et chevalier, archère, chevalier, chevalier ne fusionnait jamais). Petit décor aussi dans les bandes de 21 px du Pixel 9 |
| 1.2.2 | 2026-12-10 | Une tuile de classe au plus fort de sa synergie n’est plus remplie de cuivre (elle se lisait « prête » après un pouvoir) : un anneau cuivre, le nom en cuivre ; seule la jauge pleine fait briller les tuiles |
| 1.3.0 | 2026-12-10 | Les trois clercs se confondaient : le Clerc porte une bure brune, le Grand prêtre la robe blanche, le Saint une robe d’or. Pouvoirs plus imposants : l’Embrasement est une onde de feu qui part du cortège et traverse l’écran (chaque monstre s’embrase quand elle l’atteint, le sol brûle derrière) ; la Pluie de flèches dure 1,5 s, assombrit le ciel, ses flèches sont plus grandes et restent plantées ; les Météores sont gros, tombent plus lentement avec une traîne de feu et laissent des cratères |
| 1.3.1 | 2026-12-11 | Rééquilibrage du début de partie : depuis que les recrues fusionnent (1.2.1), la file courte et solide ne craignait plus rien en tournant en rond (0,12 héros perdu par vague, contre 0,57 avant). Des vagues 3 à 8 seulement, les monstres frappent de 45 % en plus et les orcs sont plus nombreux ; ensuite la courbe d’avant reprend (vague moyenne du robot inchangée, 22,3) |
| 1.4.0 | 2026-12-11 | La lumière « A net » (étape 1 du spectacle) : plus de borne d’arcade ni de lignes d’écran, le plateau dans la nuit de son monde, chaque héros porte une lumière chaude qui grandit avec son palier, le feu, les tirs, les gemmes, les recrues et les pouvoirs éclairent le sol ; chiffres, barres de vie et couronne restent au-dessus de la nuit, les monstres gardent leurs yeux qui brillent et un liseré de lune. Aucun flou |
| 1.5.0 | 2026-12-11 | Des coups qui claquent (étape 1 du spectacle) : critiques seulement aux paliers 2 (8 %) et 3 (15 %), coup ×2 avec « n! » et une étoile ; le chiffre grossit avec la part de vie ôtée ; un gros coup d’un héros de palier 2 ou 3 repousse le monstre ; les monstres éclatent en morceaux de leurs couleurs ; arrêt sur image bref aux grands moments (chef vaincu, critique qui tue un orc, impact d’un pouvoir, 8 monstres d’un coup), jamais en animations réduites. Dégâts des paliers 2 et 3 repris (2,4 et 7,5) : même durée de partie au robot (vague moyenne 21,9) |
| 1.6.0 | 2026-12-13 | Des hordes à faucher (étape 1 du spectacle) : en fin de partie les monstres ne mouraient plus (PV au carré : 18 s pour vider l’écran à la vague 21, l’arène bouchée). Dès la vague 7, des essaims de 6 à 15 petits monstres d’un coup (petits slimes, flammèches, têtards selon le monde), plafond de 110 monstres ; la montée des PV divisée par deux, les coups des monstres montent plus vite à la place (vague 21 : 3,6 s pour tout tuer, 81 % d’arène libre au lieu de 72 %). Le compteur de fauche se tient en haut de l’arène, grossit et change de couleur à 10, 25 et 50. Gemmes par vague inchangées, vague moyenne du robot 20,7 (1.5.0 : 21,9), médiane 18 inchangée |
