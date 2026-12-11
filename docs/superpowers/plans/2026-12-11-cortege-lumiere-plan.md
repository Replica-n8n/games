# Cortège 1.4.0 : la lumière « A net », plan de construction

Tranche 1 de [la spec du spectacle](../specs/2026-12-11-cortege-spectacle-design.md).
Branche `cortege`, worktree `games-cortege`. Rien ne part sur `main` sans son « go prod ».

But : le plateau passe dans la pénombre, chaque héros porte sa lumière (plus grande
au palier supérieur), le feu, les sorts, les gemmes et les pouvoirs éclairent le sol,
le cadre de borne disparaît. Aucun flou, des images/s au moins égales à la 1.3.1.

## Comment ça marche (décidé ici)

- **Deux petites toiles de lumière**, à 8 pixels par case (13 × 19 cases = 104 × 152) :
  - `nuit` : remplie de la teinte du monde, puis chaque lumière y est COLLÉE en
    `lighter` (une vignette ronde dessinée une fois par couleur) ;
  - `lueur` : les mêmes lumières, plus petites, pour la lueur colorée.
  - Chaque image : `nuit` est posée sur le plateau en `multiply`, agrandie avec
    lissage (la lumière est douce, les sprites restent nets car ils sont déjà
    dessinés) ; `lueur` est posée en `screen` à 0,15. C'est le même calcul que la
    maquette « A net », sans calque CSS ni `mix-blend-mode`.
- **Ce qui reste hors de la nuit** (dessiné APRÈS elle, pour rester lisible) :
  chiffres de dégâts et textes, barres de vie, couronne du meneur, flèche de
  direction, et les reflets des monstres (yeux et éclats blancs, lettre `o` de
  `pixels16.js`, déjà là dans chaque sprite).
- **Contour des monstres** : un liseré froid de 1 pixel autour de la silhouette,
  posé après la nuit à faible opacité, pour qu'un monstre loin des lumières se
  détache de son sol.
- **La liste des lumières est PURE** (`render/lumieres.js`, sans DOM) : elle se teste
  dans Node. Le dessin (`render/lumiere.js`) ne fait que la peindre.

## Fichiers

| Fichier | Rôle |
|---|---|
| `cortege/src/render/lumieres.js` (nouveau, pur) | `TEINTES` par monde, `LUMIERE` (rayons, couleurs), `lumieres(S, tt, now, reduit)` : liste `{x, y, r, col, a}` |
| `cortege/src/render/lumiere.js` (nouveau) | toiles `nuit` et `lueur`, vignettes rondes par couleur, `peindreLumiere(ctx, liste, monde, T, W, H)` |
| `cortege/src/render/sprites.js` | `REFLET[k]` (pixels `o` seuls) et `CONTOUR[k]` (liseré) pour chaque monstre |
| `cortege/src/render/draw.js` | ordre des calques ; barres, couronne, flèche passées après la nuit |
| `cortege/src/render/fx.js` | `drawFx` sans les textes ; `drawTextes` à part, appelé après la nuit |
| `cortege/style.css` | `.borne` et `.crt` sans cadre, sans lignes d'écran |
| `cortege/src/render/draw.js` `layout` | marge `36` ramenée à ce que prend encore la page (plateau un peu plus grand) |
| `cortege/sw.js` | `VERSION = "cortege-1.4.0"`, les deux nouveaux fichiers dans `SHELL` |
| `docs/cortege-versions.md` | ligne 1.4.0 |
| `tools/cortege-moteur.test.mjs` | essais de `lumieres` |
| `tools/cortege-lumiere-voir.mjs` (nouveau) | planche avant/après, contrastes, images/s |

## Étapes

### 1. La liste des lumières, pure et testée

Écrire d'abord les essais dans `tools/cortege-moteur.test.mjs`, les voir échouer :

- un héros de palier 1 donne une lumière de rayon `LUMIERE.heros[1]` (3,2), palier 2
  plus grand, palier 3 plus grand encore (valeurs de départ 3,2 / 3,8 / 4,6, à régler
  à l'étape 6 sur la planche) ;
- un monstre en feu n'éclaire qu'une fois la vague de feu arrivée (`fire > 0` et pas
  `fireWait > 0`), rayon `LUMIERE.feu` (2,2) ;
- un tir, une gemme, un météore ou une boule de feu en vol donnent leur lumière ;
- aucune lumière pour un monstre mort ;
- la liste est plafonnée (`LUMIERE.max`, 120) en gardant d'abord héros, pouvoirs et feu ;
- `reduit = true` : même liste, mais aucune variation dans le temps (le feu ne
  vacille pas) ;
- une partie à l'arrêt (`S` nul, menu) : liste vide.

Puis `render/lumieres.js` :

```js
// Les lumières d'une image. PUR : aucun DOM, testé dans Node.
export const TEINTES = { plaine: '#3c4478', crypte: '#2e2f5c', marais: '#2f4a52' };
export const LUMIERE = {
  heros: { 1: 3.2, 2: 3.8, 3: 4.6 }, chaud: '#fff1d6',
  feu: 2.2, feuCol: '#ffb070', tirs: 0.9, tirCol: '#ffffff',
  gemme: 1, gemmeCol: '#9ef0ff', pouvoir: 2.5, pouvoirCol: '#ffc080',
  lueur: 0.15, max: 120,
};
export function lumieres(S, tt, now, reduit) { /* héros (position glissée par tt), pouvoirs, feu, tirs, gemmes */ }
```

Les teintes de la crypte et du marais sont des valeurs de départ : elles se règlent
sur la planche (étape 6), pas au jugé, avec la même mesure de contraste.

`node --test tools/cortege-moteur.test.mjs` : tout vert.

### 2. La peinture de la lumière

`render/lumiere.js` :

- deux toiles hors écran de `cols × 8` sur `rows × 8`, recréées seulement quand la
  grille change ;
- une vignette ronde (dégradé radial vers transparent) par couleur, de 64 px,
  dessinée UNE fois et rangée dans une `Map` ;
- `peindreLumiere` : remplit `nuit` de `TEINTES[monde]`, colle chaque lumière en
  `lighter` (taille = `2 r × 8`), fait de même dans `lueur` avec `r × 0,45` ;
  puis sur le plateau : `imageSmoothingEnabled = true`, `multiply` avec `nuit`,
  `screen` à `LUMIERE.lueur` avec `lueur`, et retour à `source-over` sans lissage.
- Jamais de `ctx.filter`, jamais de flou, rien de recréé à chaque image.

### 3. Ce qui reste au-dessus de la nuit

- `sprites.js` : pour chaque monstre (`slime`, `bat`, `wisp`, `frog`, `orc` et le
  boss), `REFLET[k]` (seulement les pixels `o`, et leur version blanche) et
  `CONTOUR[k]` (les pixels voisins de la silhouette, en `#9ec9ff`).
- `draw.js` : l'ordre devient sol, gemmes, `drawSol`, ombres de météores, héros,
  monstres, tirs, orbes, pouvoirs, `drawFx` (sans textes), **puis la nuit**, puis
  contours (opacité 0,35) et reflets des monstres, barres de vie, couronne, flèche
  de direction, `drawTextes`. Les barres et la couronne sont rangées dans une liste
  pendant la boucle des personnages et dessinées après.
- `fx.js` : `drawFx` saute `K_TXT` ; `drawTextes(ctx, T)` les dessine. L'éclair
  `K_FLASH` reste sous la nuit (il en est éclairé, il ne l'efface pas).
- Le menu (`S` nul) garde son sol sans nuit.

### 4. Plus de borne d'arcade

- `style.css` : `.borne` sans padding, sans fond ni ombres ; `.crt` sans halo cyan,
  coins à 6 px ; `.crt::after` (lignes de balayage, vignette, reflet) supprimé.
- `layout` : la marge `box.width - 36` / `box.height - 40` tenait compte du cadre ;
  la ramener à la marge réelle de l'arène, mesurée à l'écran (le plateau grandit un
  peu). Vérifier que le geste, la manche et les fenêtres restent à leur place.
- Le dehors (`#dehors`) ne change pas.

### 5. Version

`VERSION = "cortege-1.4.0"`, `lumieres.js` et `lumiere.js` dans `SHELL`, ligne 1.4.0
dans `docs/cortege-versions.md`. `node --test tools/versions.test.mjs`,
`node tools/cortege-pwa.mjs` (SHELL complet, hors ligne).

### 6. Montrer et mesurer : `tools/cortege-lumiere-voir.mjs`

Repris de `cortege-spectacle-planche.mjs` (même scène figée : 8 héros, 35 monstres,
Embrasement lancé, figé à 1 400 ms, taille Pixel 9), mais sur le VRAI jeu cette fois :

- **Planche** `docs/cortege/lumiere/planche.png`, fond clair : 1.3.1 à gauche, 1.4.0
  à droite, pour les trois mondes (plaine, crypte, marais), plus un gros plan d'un
  héros de chaque palier pour voir la lumière grandir. Avant = `git show
  26f1f31:<fichier>` servi depuis un dossier temporaire, jamais un `git stash`.
- **Contrastes sur les pixels** : pour chaque monstre de la scène, luminance
  moyenne de son sprite contre l'anneau de sol autour de lui ; échec si un monstre
  tombe sous 3:1. Les teintes de monde et les rayons de l'étape 1 se règlent ici.
- **Images/s** avec `--enable-gpu --ignore-gpu-blocklist`, 10 s de vraie partie
  dense (robot `cortege-bot.mjs`), 1.3.1 contre 1.4.0 ; échec si la 1.4.0 fait
  moins bien. Avec `--cpu4` : processeur ralenti 4 fois, pour un téléphone moyen.
- **Animations réduites** : capture avec `reducedMotion: 'reduce'`, la lumière est
  là, deux captures à 200 ms d'écart ont la même lumière.

Je regarde la planche AVANT de l'envoyer.

### 7. Contrôles complets puis livraison à Julie

- `node --test tools/cortege-moteur.test.mjs`
- `node tools/cortege-simulation.mjs --controle` et
  `node tools/cortege-puissance.mjs --controle` (la lumière ne change aucune règle :
  ils doivent donner les mêmes chiffres qu'en 1.3.1)
- `node tools/cortege-ui.mjs`, `node tools/cortege-pwa.mjs`,
  `node --test tools/versions.test.mjs`
- Commit en local (« ce qui cassait : un look daté, aucune sensation de lumière ;
  ce qui change : … »). Envoi de la planche et de quelques captures en jeu à Julie.
- Publication seulement sur son « go prod » : `git fetch`, 0 commit de retard,
  `git push origin HEAD:main`, puis vérifier `VERSION` servie en ligne.

## Ce qui n'est PAS dans cette tranche

Critiques, arrêt sur image, éclats (tranche 2), fretin et compteur de fauche
(tranche 3), chaînes (tranche 4), son. Les lumières des chaînes se brancheront sur
`lumieres()` à la tranche 4.

## Risques

- **Images/s** : le `multiply` plein écran à chaque image est la seule dépense
  nouvelle. S'il coûte trop sur le Pixel, repli : `nuit` posée sur le SOL seulement
  (avant les personnages), et les personnages éclairés par leur seule vignette.
  Mesuré à l'étape 6 avant de choisir.
- **Lisibilité dans la crypte** (déjà sombre) : réglée par la mesure de contraste,
  pas à l'œil.
