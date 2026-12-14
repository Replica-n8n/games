# Données des outils de Lettres & Dragons

Ces fichiers servent à FABRIQUER les donjons (`generer.mjs`). Aucun n'est envoyé au
téléphone : le jeu ne reçoit que les donjons finis (`crypte/niveaux/*.json`).

| Fichier | Contenu | Origine et licence |
|---|---|---|
| `frequences-fr.tsv` | les 50 000 mots les plus fréquents du français, avec leur fréquence | **wordfreq** 3.1.1 (liste « large »), Robyn Speer et al., https://github.com/rspeer/wordfreq. Code sous licence Apache 2.0, **données sous CC BY-SA 4.0** : attribution obligatoire, et ce fichier, qui en est un extrait, reste sous CC BY-SA 4.0. Refait par `python wordfreq-export.py`. |
| dictionnaire (paquet npm) | 336 000 mots français, pour écarter ce qui n'est pas un mot | **an-array-of-french-words** 2.0.0, licence MIT (Zeke Sikelianos, Titus Wormer), tiré de la liste de mots de Letterpress. Lu le 2026-12-14 avant installation. |
| `refuses.txt` | mots que le générateur ne pose jamais | écrit pour ce jeu |
| `gardiens.txt` | noms possibles du gardien | écrit pour ce jeu (créatures du folklore, domaine public) |

## Partage à l'identique (CC BY-SA) : ce que ça touche

Notre lecture, pas un avis juridique : la clause « partage dans les mêmes conditions »
s'applique à une ADAPTATION des données. `frequences-fr.tsv` en est une copie partielle :
il garde la licence CC BY-SA 4.0 et l'attribution ci-dessus. Un donjon, lui, est une
grille de mots français ordinaires avec des définitions écrites pour le jeu ; la
fréquence n'a servi qu'à CHOISIR des mots, aucune donnée de wordfreq (chiffre, liste,
ordre) n'y est recopiée. Nous ne le traitons donc pas comme une adaptation. L'écran
« Crédits » de l'étape 6 cite quand même wordfreq, par honnêteté.
