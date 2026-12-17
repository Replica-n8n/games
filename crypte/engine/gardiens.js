// Le combat contre chaque gardien (1.9.0) : son nom trouvé, il se démasque, puis trois SCEAUX à
// briser, trois mots écrits pour lui (jamais son nom dedans). Le dernier porte une lettre imposée
// (`impose` : [position, lettre]), donnée pour aider à finir. `pouvoir` : ce qu'il fait quand on
// se trompe (pierre, chant, feu, rebours, poison, reforge, fausse, crapaud, invisible, fige, vol, or,
// encre, releve, toile) ou pendant tout le combat (sang). Un gardien sans pouvoir frappe seulement
// (un cœur). `leurre` : la fausse définition de la Chimère (écrite pour un mot de même longueur,
// pour qu'on ne la démasque pas en comptant). `releve` : le sceau court du Squelette relevé.
// Données pures : le moteur les reçoit dans `niveau.boss` (voir `avecSceaux`).

/** @typedef {import('./types.js').Sceau} Sceau */
/** @typedef {import('./types.js').Pouvoir} Pouvoir */

/** @type {Record<string, {sceaux: Sceau[], pouvoir?: Pouvoir, releve?: Sceau}>} */
export const GARDIENS = {
  MEDUSE: { pouvoir: 'pierre', sceaux: [
    { answer: 'STATUE', clue: 'Elle se fige au jardin, sans jamais cligner' },
    { answer: 'BOUCLIER', clue: 'Le miroir poli de Persée' },
    { answer: 'SERPENTS', clue: 'Sa coiffure siffle', impose: [3, 'P'] },
  ] },
  SIRENE: { pouvoir: 'chant', sceaux: [
    { answer: 'MELODIE', clue: 'Le marin la redoute, elle le berce' },
    { answer: 'ECUEIL', clue: 'Rocher qui guette les navires' },
    { answer: 'NAUFRAGE', clue: 'La fin du voyage, au fond de l’eau', impose: [3, 'F'] },
  ] },
  DRAGON: { pouvoir: 'feu', sceaux: [
    { answer: 'TRESOR', clue: 'Il dort dessus et le compte chaque nuit' },
    { answer: 'BRASIER', clue: 'Ce qu’il souffle n’a rien d’une brise' },
    { answer: 'ECAILLES', clue: 'Son armure, il la porte sur la peau', impose: [2, 'A'] },
  ] },
  VAMPIRE: { pouvoir: 'sang', sceaux: [
    { answer: 'SEUIL', clue: 'Il ne le franchit jamais sans être invité' },
    { answer: 'CERCUEIL', clue: 'Il y dort le jour, couvercle fermé' },
    { answer: 'LUMIERE', clue: 'Ce qu’il fuit avant l’aube', impose: [3, 'I'] },
  ] },
  CERBERE: { pouvoir: 'reforge', sceaux: [
    { answer: 'ENFERS', clue: 'Le royaume dont il garde la porte' },
    { answer: 'MUSELIERE', clue: 'Il lui en faudrait trois' },
    { answer: 'HURLEMENT', clue: 'Ce qu’il pousse à trois voix', impose: [4, 'E'] },
  ] },
  CHIMERE: { pouvoir: 'fausse', sceaux: [
    { answer: 'CHEVRE', clue: 'Sa tête du milieu bêle', leurre: 'Ce que crache sa gueule de lion' },
    { answer: 'CRINIERE', clue: 'Sa tête de lion la porte', leurre: 'Ce que sa tête de bouc porte au menton' },
    { answer: 'ILLUSION', clue: 'Ce que son nom veut dire, au fond', impose: [3, 'U'], leurre: 'L’arme lancée du haut de Pégase' },
  ] },
  SORCIERE: { pouvoir: 'crapaud', sceaux: [
    { answer: 'CHAUDRON', clue: 'Elle y fait bouillir ses potions' },
    { answer: 'BALAI', clue: 'Elle l’enfourche à la nuit tombée' },
    { answer: 'GRIMOIRE', clue: 'Le livre de ses formules', impose: [3, 'M'] },
  ] },
  FANTOME: { pouvoir: 'invisible', sceaux: [
    { answer: 'CHAINES', clue: 'Il les traîne en grinçant dans les couloirs' },
    { answer: 'LINCEUL', clue: 'Son drap, au cimetière' },
    { answer: 'MINUIT', clue: 'L’heure où il sort', impose: [2, 'N'] },
  ] },
  BASILIC: { pouvoir: 'fige', sceaux: [
    { answer: 'REGARD', clue: 'Le sien tue mieux qu’une épée' },
    { answer: 'VENIN', clue: 'Ce qui coule de ses crocs' },
    { answer: 'MIROIR', clue: 'Lui en tendre un, c’est le vaincre', impose: [2, 'R'] },
  ] },
  HARPIE: { pouvoir: 'vol', sceaux: [
    { answer: 'SERRES', clue: 'Ses griffes d’oiseau de proie' },
    { answer: 'TEMPETE', clue: 'Elle arrive avec, en rafales' },
    { answer: 'PLUMES', clue: 'Ce qui couvre ses ailes', impose: [2, 'U'] },
  ] },
  GRIFFON: { pouvoir: 'or', sceaux: [
    { answer: 'AIGLE', clue: 'Il lui doit sa tête et ses ailes' },
    { answer: 'PEPITES', clue: 'L’or qu’il garde dans ses montagnes' },
    { answer: 'PLUMAGE', clue: 'Sa moitié de devant en est couverte', impose: [3, 'M'] },
  ] },
  MANTICORE: { pouvoir: 'poison', sceaux: [
    { answer: 'SCORPION', clue: 'Sa queue lui vient de lui' },
    { answer: 'MACHOIRE', clue: 'La sienne a trois rangées de dents' },
    { answer: 'PERSE', clue: 'Le pays de sa légende', impose: [2, 'R'] },
  ] },
  MINOTAURE: { pouvoir: 'rebours', sceaux: [
    { answer: 'ARIANE', clue: 'Elle tenait le fil' },
    { answer: 'CORNES', clue: 'Elles sortent de son front' },
    { answer: 'DEDALE', clue: 'L’architecte de sa prison', impose: [2, 'D'] },
  ] },
  KRAKEN: { pouvoir: 'encre', sceaux: [
    { answer: 'TENTACULE', clue: 'Il en enroule un autour du navire' },
    { answer: 'ABYSSES', clue: 'Là où il dort' },
    { answer: 'ENCRE', clue: 'Ce qu’il crache pour se cacher', impose: [2, 'C'] },
  ] },
  SQUELETTE: { pouvoir: 'releve', releve: { answer: 'TOMBE', clue: 'Il en ressort une dernière fois' }, sceaux: [
    { answer: 'OSSEMENTS', clue: 'Tout ce qui reste de lui' },
    { answer: 'CRANE', clue: 'Il sourit sans lèvres' },
    { answer: 'TIBIA', clue: 'L’os de la jambe', impose: [2, 'B'] },
  ] },
  ARAIGNEE: { pouvoir: 'toile', sceaux: [
    { answer: 'TOILE', clue: 'Son piège tissé' },
    { answer: 'COCON', clue: 'Elle y enroule sa proie' },
    { answer: 'PATTES', clue: 'Elle en a huit', impose: [2, 'T'] },
  ] },
};

/**
 * Le gardien du donjon avec ses sceaux et son pouvoir (un donjon n'en porte pas : on les ajoute
 * au chargement, les grilles et leurs ids ne changent pas).
 * @param {import('./types.js').Niveau} niveau
 * @returns {import('./types.js').Niveau}
 */
export function avecSceaux(niveau) {
  const g = GARDIENS[niveau.boss.answer];
  if (!g || niveau.boss.sceaux) return niveau;
  return { ...niveau, boss: { ...niveau.boss, sceaux: g.sceaux, pouvoir: g.pouvoir, releve: g.releve } };
}
