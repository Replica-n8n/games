# toto : versions

Numéro en trois chiffres, `majeur.mineur.correctif`, écrit UNE fois dans
`toto/sw.js` (`VERSION = "toto-x.y.z"`) : il nomme le cache hors ligne. Le jeu
ne l'affiche nulle part.

- **majeur** : une ancienne sauvegarde ne marcherait plus (aucun jusqu'ici) ;
- **mineur** : du nouveau (zones, créatures, habits, écrans) ;
- **correctif** : corrections et retouches, y compris une créature redessinée.

Jusqu'au 2026-10-17, le numéro était un compteur (`toto-1` à `toto-34`),
augmenté à chaque publication. Correspondance, reconstruite d'après
l'historique :

| Version | Ancien compteur | Date | Contenu |
|---|---|---|---|
| 1.0.0 | 1 | 2026-09-28 | Le prototype « Mâchoires » devient une PWA installable |
| 1.1.0 | 2 | 2026-09-28 | La morsure part toute seule au contact |
| 1.2.0 | 3 | 2026-09-28 | Pause, installation dans le jeu, niveau et mutation visibles |
| 1.3.0 | 4 | 2026-09-28 | Un décor reconnaissable, en parallaxe |
| 1.3.1 | 5 | 2026-09-28 | Verrous mérités, nageurs stables, zones fondues |
| 1.4.0 | 6 | 2026-09-28 | Un lieu reconnaissable à chaque passage de zone |
| 1.5.0 | 7 | 2026-09-28 | L'interface devient des panneaux de plage |
| 1.6.0 | 8 | 2026-09-28 | Boss mérités, mutations visibles, palmarès et marques |
| 1.6.1 | 9 | 2026-09-28 | Narrateur en bas, niveaux d'habit lisibles |
| 1.6.2 | 10 | 2026-09-28 | L'alligator et Ti-Croc redessinés |
| 1.6.3 | 11 | 2026-09-28 | Les créatures de la plage redessinées |
| 1.6.4 | 12 | 2026-09-28 | Les créatures du Grand Large redessinées |
| 1.6.5 | 13 | 2026-09-28 | Le creux d'images par seconde venait du banc |
| 1.7.0 | 14 | 2026-09-29 | Guidage vers les verrous et les alphas, narrateur varié |
| 1.8.0 | 15 | 2026-09-29 | Nouveaux bateaux |
| 1.9.0 | 16 | 2026-09-29 | Décors redessinés |
| 1.10.0 | 17 | 2026-09-29 | Nouvelle requin |
| 1.11.0 | 18 | 2026-09-29 | Le golfe profond |
| 1.11.1 | 19 | 2026-09-29 | Une Ancienne enfin puissante et imposante |
| 1.12.0 | 20 | 2026-09-30 | Trophées visibles, paliers à la mesure d'une partie |
| 1.12.1 | 21 | 2026-09-30 | Le cadre rouge des verrous ne disparaît plus |
| 1.13.0 | 22 | 2026-09-30 | L'épave du Léviathan |
| 1.14.0 | 23 | 2026-09-30 | Bonus d'habit et la Veuve du Léviathan |
| 1.15.0 | 24 | 2026-09-30 | Les égouts et le Grand Bassin |
| 1.16.0 | 25 | 2026-09-30 | Le laboratoire et la vraie fin |
| 1.17.0 | 26 | 2026-09-30 | La grotte explique nutriments et habits |
| 1.17.1 | 27 | 2026-09-30 | Gardes et plongeurs lisibles, 25 vagues au Grand Bassin |
| 1.18.0 | 28 | 2026-09-30 | Le Grand Bassin redessiné |
| 1.19.0 | 29 | 2026-09-30 | Le nouveau labo et le Spécimen Zéro en trois temps |
| 1.20.0 | 30 | 2026-09-30 | Un 4e niveau propre à chaque habit |
| 1.20.1 | 31 | 2026-10-01 | Onglet Nutriments allégé |
| 1.20.2 | 32 | 2026-10-01 | Trois bugs corrigés, code mort retiré |
| 1.20.3 | 33 | 2026-10-01 | Une nouvelle partie remet le palmarès à zéro |
| 1.21.0 | 34 | 2026-10-02 | La Grande Blanche du port et le mégalodon du golfe |
| 1.21.1 | (aucun) | 2026-10-17 | Le numéro passe en trois chiffres |
| 1.21.2 | (aucun) | 2026-11-13 | Règle de sécurité : la page ne charge que ses propres fichiers et ne contacte aucun autre serveur; le geste retour d'Android en pleine partie met en pause au lieu de ramener à l'arcade (la partie était perdue), un second reprend |
| 1.22.0 | (aucun) | 2026-11-20 | Habit de feu « Sang de lave » : la morsure brûle 3 s (plus fort à chaque niveau), au niveau 4 le feu saute aux bêtes voisines, habit porté : ce qui la mord prend feu ; s'ouvre en battant Vieux-Borgne OU au niveau 20 |
| 1.22.1 | (aucun) | 2026-11-20 | Une bête qui brûle se voit enfin : halo orange qui pulse, anneau et étincelles (au lieu de bulles orange) |
| 1.23.0 | (aucun) | 2026-11-26 | Le mosasaure : gagné en finissant la 25e vague du Grand Bassin, il se choisit dans une grotte de l'océan ; aucun pouvoir, trop gros pour les intérieurs (la brèche de l'épave lui reste fermée) |
| 1.23.1 | (aucun) | 2026-11-26 | Le mosasaure mord 4 fois plus fort que la requin (il est 4 fois plus long) |
| 1.23.2 | (aucun) | 2026-11-27 | Grand Bassin : la Veuve (vague 20) et le duo Matriarche et Vieux-Borgne (vague 24) tuaient une requin niveau 20 parfaite avant de tomber ; moitié de vie pour la Veuve, 60 % pour le duo ; vie pleine avant chaque vague d'alpha ; vague 23 : trois orques enragées au lieu de quatre, moins solides et moins mordantes. Un robot niveau 20 gagne le mosasaure d'une traite (mutations au 3e niveau comme au 4e) |
| 1.23.3 | (aucun) | 2026-12-04 | Une bête qui brûle n'a plus d'ovale ni de halo : une teinte orange qui varie, sur la bête seulement (étincelles gardées) |
| 1.24.0 | (aucun) | 2026-12-04 | Trois parties, chacune sa requin et son palmarès (montrer le jeu sans toucher la sienne) : « Parties » sur l'écran titre, effacer se confirme, la partie d'avant devient la partie 1. Feu : la teinte orange coûtait 9 images/s quand une foule brûlait ; toile à la taille du dessin, six bêtes teintes au plus |
| 1.25.0 | (aucun) | 2026-12-04 | Panneau d'état réduit (196 × 167 → 150 × 105) : pictogrammes cœur, poisson et flèche à la place des mots, nutriments seulement dans la grotte, badge « Muter » |
