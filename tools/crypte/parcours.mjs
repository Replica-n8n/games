// Banc du jeu : un robot joue le premier donjon Facile ENTIER au doigt (page.tap), sur
// plusieurs écrans, et vérifie ce qu'un joueur verrait. Captures dans docs/crypte-jeu/.
// Usage : node tools/crypte/parcours.mjs
// Ce qu'il exerce : une erreur (un cœur de moins), la lanterne, la confirmation avant de
// quitter une salle inachevée (Rester), les deux cadenas de la flèche, le cadenas de la salle refermée, un rechargement en pleine partie, le gardien
// (une erreur puis son nom), l'écran de fin. Échoue sur une erreur de page, une page qui
// déborde, un bouton sous 44 px hors grille et clavier, un score inattendu.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '../..');
const sortie = path.join(racine, 'docs/crypte-jeu');
fs.mkdirSync(sortie, { recursive: true });

const ECRANS = [
  { nom: 'pixel9', vp: { width: 360, height: 732 }, captures: true },
  { nom: 'pixel9-barres', vp: { width: 360, height: 640 } },
  { nom: 'grand', vp: { width: 390, height: 844 } },
  { nom: 'paysage', vp: { width: 732, height: 360 }, captures: true },
  { nom: 'pc', vp: { width: 1916, height: 871 }, captures: true },
];

const srv = await servir(0, racine);
const nav = await chromium.launch({ args: ['--enable-gpu'] });
/** @type {string[]} */
const fautes = [];
const P = (/** @type {number} */ r, /** @type {number} */ c) => r + ',' + c;

for (const ecran of ECRANS) {
  const ctx = await nav.newContext({ viewport: ecran.vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const faute = (/** @type {string} */ m) => fautes.push(`${ecran.nom} : ${m}`);
  page.on('pageerror', (e) => faute('erreur de page ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') faute('console ' + m.text()); });
  const etat = () => page.evaluate(() => /** @type {any} */ (window).__crypte.etat());
  const photo = async (/** @type {string} */ n) => { if (ecran.captures) await page.screenshot({ path: path.join(sortie, `${ecran.nom}-${n}.png`) }); };

  /** La page tient dans l'écran, et chaque bouton visible (hors grille et clavier) fait 44 px. */
  async function controler(/** @type {string} */ quand) {
    const r = await page.evaluate(() => {
      const d = document.documentElement;
      const petits = [...document.querySelectorAll('button')].filter((b) => {
        if (b.closest('#plateau, #clavier') || !b.offsetParent) return false;
        const q = b.getBoundingClientRect();
        return q.width < 43.5 || q.height < 43.5;
      }).map((b) => b.id || b.className || b.textContent);
      const clav = document.getElementById('clavier');
      const bas = clav && clav.offsetParent ? clav.getBoundingClientRect().bottom : 0;
      const plateau = document.getElementById('plateau');
      const pl = plateau && plateau.offsetParent ? plateau.getBoundingClientRect() : null;
      const bete = document.getElementById('bete'), cible = document.querySelector('#cible .pv') || document.querySelector('#cible .nom');
      const chevauche = bete && cible && bete.offsetParent && !bete.classList.contains('ombre') ? cible.getBoundingClientRect().bottom - bete.getBoundingClientRect().top : 0;
      return { h: d.scrollHeight, w: d.scrollWidth, petits, bas, pl: pl && { b: pl.bottom, r: pl.right }, chevauche };
    });
    if (r.h > ecran.vp.height + 1 || r.w > ecran.vp.width + 1) faute(`${quand} : déborde (${r.w}×${r.h})`);
    if (r.bas > ecran.vp.height + 1) faute(`${quand} : le clavier sort de l'écran (${r.bas})`);
    if (r.pl && (r.pl.b > ecran.vp.height + 1 || r.pl.r > ecran.vp.width + 1)) faute(`${quand} : la grille sort de l'écran`);
    if (r.chevauche > 2) faute(`${quand} : le monstre passe sous son nom (${Math.round(r.chevauche)} px)`);
    if (r.petits.length) faute(`${quand} : boutons sous 44 px : ${r.petits.join(', ')}`);
  }

  await page.goto(srv.base + 'crypte/index.html');
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  await controler('accueil');
  await photo('1-accueil');
  if (await page.isVisible('#bJouer')) faute('rien à reprendre, et l’accueil le propose');
  await page.tap('[data-dif="1"]');
  await page.waitForSelector('#voile:not([hidden])');
  await photo('2-regles');
  await page.tap('#carte [data-b="0"]');

  const N = await page.evaluate(() => /** @type {any} */ (window).__crypte.niveau());
  const nb = N.rooms.length;

  /** Sélectionne le mot wi de la salle k en touchant sa définition. */
  async function choisir(/** @type {number} */ k, /** @type {number} */ wi) {
    const m = N.rooms[k].words[wi];
    const [r, c] = m.d === 'H' ? [m.r, m.c - 1] : [m.r - 1, m.c];
    for (let i = 0; i < 2; i++) {
      const s = await etat();
      if (s.sel && s.sel.k === k && s.sel.wi === wi) return;
      await page.tap(`#plateau [data-r="${r}"][data-c="${c}"]`);
      if (await page.isVisible('#voile:not([hidden])')) return;
    }
    const s = await etat();
    if (!(s.sel && s.sel.wi === wi)) faute(`salle ${k + 1} : impossible de choisir ${m.answer}`);
  }
  /** Tape les lettres des cases libres du mot (fausses si `faux`). */
  async function taper(/** @type {number} */ k, /** @type {number} */ wi, faux = false) {
    const m = N.rooms[k].words[wi];
    const s = await etat();
    for (let i = 0; i < m.answer.length; i++) {
      const [r, c] = m.d === 'H' ? [m.r, m.c + i] : [m.r + i, m.c];
      if (s.lock[k][P(r, c)]) continue;
      const l = faux ? (m.answer[i] === 'Z' ? 'Y' : 'Z') : m.answer[i];
      await page.tap(`[data-k="${l}"]`);
    }
  }
  async function resoudreSalle(/** @type {number} */ k) {
    for (let wi = 0; wi < N.rooms[k].words.length; wi++) {
      if ((await etat()).solved[k][wi]) continue;
      await choisir(k, wi);
      await taper(k, wi);
    }
    const s = await etat();
    if (!s.solved[k].every(Boolean)) faute(`salle ${k + 1} pas finie`);
    if (s.mon[k] > 0) faute(`salle ${k + 1} : monstre encore debout`);
    if (!(await page.getAttribute('#bete', 'class'))?.includes('mort')) faute(`salle ${k + 1} : le monstre battu n'est pas dessiné battu`);
  }

  /** Les mots de la salle k qui passent par sa clé. */
  const motsCle = (/** @type {number} */ k) => N.rooms[k].words.map((/** @type {any} */ m, /** @type {number} */ wi) => ({ m, wi })).filter(({ m }) =>
    Array.from({ length: m.answer.length }, (_, i) => (m.d === 'H' ? [m.r, m.c + i] : [m.r + i, m.c])).some(([r, c]) => r === N.rooms[k].key[0] && c === N.rooms[k].key[1]));
  const vueIci = () => page.evaluate(() => /** @type {any} */ (window).__crypte.vue());
  /** Grave la clé de la salle k (un mot qui passe dessus). */
  async function graverCle(/** @type {number} */ k) {
    const { wi } = motsCle(k)[0];
    if (!(await etat()).solved[k][wi]) { await choisir(k, wi); await taper(k, wi); }
  }
  /** Bat le monstre de la salle k en gravant des mots, sans forcément finir la salle. */
  async function battre(/** @type {number} */ k) {
    for (let wi = 0; wi < N.rooms[k].words.length && (await etat()).mon[k] > 0; wi++) {
      if ((await etat()).solved[k][wi]) continue;
      await choisir(k, wi);
      await taper(k, wi);
    }
  }

  // La flèche porte deux cadenas : la toucher sans la clé montre la case clé.
  if (!(await page.isVisible('#avancer.verrouille #vCle svg'))) faute('la flèche fermée ne montre pas ses cadenas');
  await page.tap('#avancer');
  if ((await vueIci()) !== 0) faute('la flèche fermée laisse passer');
  if (!(await page.isVisible('#plateau .lt.montre'))) faute('la flèche fermée ne montre pas la case clé');
  // Salle 1 : une erreur d'abord.
  await choisir(0, 0);
  await taper(0, 0, true);
  if ((await etat()).pv !== 4) faute('une erreur devrait coûter un cœur');
  await page.waitForTimeout(150);
  await photo('3-erreur');
  // La lanterne sur le mot suivant.
  await choisir(0, 1);
  await page.tap('[data-objet="lanterne"]');
  if ((await etat()).aides !== 1) faute('la lanterne ne compte pas comme aide');
  await resoudreSalle(0);
  // Le monstre meurt avant la fin des mots : les derniers ne doivent plus le frapper.
  if ((await page.getAttribute('#bete', 'class'))?.includes('touche')) faute('le monstre battu prend encore des coups');
  await page.waitForTimeout(900);
  await controler('salle 1 finie');
  await choisir(0, 0);
  await controler('salle 1');
  await photo('4-salle1-finie');

  // Salle 1 finie : le grand bouton « Salle 2 » avance, sans question ; la flèche du haut, qui le
  // doublait, est cachée (choix de Julie).
  if (!(await page.isVisible('[data-suite]'))) faute('salle 1 finie : pas de bouton « Salle 2 »');
  if (await page.isVisible('#avancer')) faute('salle 1 finie : la flèche double le bouton « Salle 2 »');
  await page.tap('[data-suite]');
  if (await page.isVisible('#voile:not([hidden])')) faute('une salle finie ne devrait rien demander');
  if ((await vueIci()) !== 1) faute('la flèche ne mène pas à la salle 2');
  await graverCle(1);
  // Rechargement en pleine partie : la saisie et la salle regardée reviennent.
  await page.reload();
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  if (!(await page.textContent('#bJouer'))?.startsWith('Reprendre')) faute('l’accueil ne propose pas de reprendre');
  await page.tap('#bJouer');
  if ((await vueIci()) !== 1) faute('la salle regardée est perdue au rechargement');
  if (!(await etat()).solved[1][motsCle(1)[0].wi]) faute('le mot gravé est perdu au rechargement');
  // Un autre mot qui touche la clé, gravé pour voir le cadenas de la clé SAUTER.
  const autre = motsCle(1)[1];
  if ((await etat()).mon[1] <= 0) faute('banc : le monstre de la salle 2 est tombé avant la clé');
  if (!(await page.getAttribute('#vCle', 'class'))?.includes('ok')) faute('la clé gravée n’ôte pas son cadenas');
  if (!(await page.isVisible('#avancer.verrouille #vMob svg'))) faute('le cadenas du monstre a disparu avant lui');
  await photo('5a-cle');
  await page.tap('#avancer');
  if ((await vueIci()) !== 1) faute('on passe devant un monstre debout');
  await page.waitForTimeout(400);
  await photo('5b-garde');
  // On bat le monstre sans finir la salle : son cadenas saute, la flèche apparaît.
  await battre(1);
  if ((await etat()).open < 2) faute('clé et monstre vaincu n’ouvrent pas le passage');
  // Le monstre vaincu ne frappe plus : une erreur ne coûte aucun cœur.
  {
    const av = await etat();
    const wi = N.rooms[1].words.findIndex((/** @type {any} */ _m, /** @type {number} */ i) => !av.solved[1][i]);
    await choisir(1, wi);
    await taper(1, wi, true);
    if ((await etat()).pv !== av.pv) faute('le monstre vaincu frappe encore');
    if ((await page.getAttribute('#bete', 'class'))?.includes('frappe')) faute('le monstre vaincu fait le geste de frapper');
  }
  if (!(await page.getAttribute('#vMob', 'class'))?.includes('parti')) faute('le cadenas du monstre ne saute pas');
  await page.waitForTimeout(250);
  await photo('5c-saute');
  await page.waitForTimeout(1200);
  await photo('5d-libre');
  if ((await etat()).solved[1].every(Boolean)) faute('banc : la salle 2 est finie, la confirmation n’est pas essayée');
  // Quitter une salle inachevée : la question vient AVANT de partir.
  await page.tap('#avancer');
  if (!(await page.isVisible('#voile:not([hidden])'))) faute('pas de question avant de quitter la salle 2');
  if ((await vueIci()) !== 1) faute('la question arrive après être parti');
  await photo('5e-quitter');
  await page.tap('#carte [data-b="1"]');
  if ((await etat()).room !== 1 || (await vueIci()) !== 1) faute('« Rester » a quand même quitté la salle');
  void autre;
  await resoudreSalle(1);
  await page.tap('[data-suite]');
  if (await page.isVisible('#voile:not([hidden])')) faute('salle 2 finie : rien ne devrait être demandé');

  // Salle 3, puis le gardien.
  await resoudreSalle(2);
  await page.waitForTimeout(300);
  await photo('6-salle3-finie');
  await page.tap('[data-suite]');
  await controler('gardien');
  await page.tap('[data-boss="0"]');
  for (let i = 0; i < N.boss.answer.length; i++) await page.tap(`[data-k="${i === 0 ? (N.boss.answer[0] === 'Z' ? 'Y' : 'Z') : N.boss.answer[i]}"]`);
  if ((await etat()).pv !== 3) faute('une erreur sur le gardien devrait coûter un cœur');
  await page.tap('[data-boss="0"]');
  await page.waitForTimeout(150);
  await photo('7-gardien');
  for (const l of N.boss.answer) await page.tap(`[data-k="${l}"]`);
  // Démasqué (1.9.0) : ses trois sceaux, sans la lettre d'or déjà posée.
  if (!(await etat()).demasque) faute('son nom ne démasque pas le gardien');
  for (const sc of N.boss.sceaux || []) {
    for (let i = 0; i < sc.answer.length; i++) if (!(sc.impose && sc.impose[0] === i)) await page.tap(`[data-k="${sc.answer[i]}"]`);
  }
  const s = await etat();
  if (!s.won) faute('le gardien n’est pas vaincu');
  if (!(await page.getAttribute('#bete', 'class'))?.includes('revele')) faute('le gardien vaincu ne se montre pas');
  if (ecran.captures) await page.screenshot({ path: path.join(sortie, `${ecran.nom}-7b-revele.png`) });
  await page.waitForSelector('#voile:not([hidden])', { timeout: 4000 });
  await controler('fin');
  await photo('8-victoire');
  const total = await page.evaluate(() => document.querySelector('.carte .total b')?.textContent);
  // Tout est résolu ; aucun coffre ni gemme ne manque ; 3 cœurs au bout.
  const attendu = N.rooms.reduce((/** @type {number} */ a, /** @type {any} */ rm) => a + rm.words.length + 2 + 2 * rm.gems.length + rm.monster.points, 0) + 10 + 2 * 3;
  if (Number(total) !== attendu) faute(`score affiché ${total}, attendu ${attendu}`);
  // « Donjon suivant » : le deuxième Facile. On y quitte la salle 1 inachevée : elle se
  // referme, et la flèche de gauche porte alors un cadenas.
  const partage = await page.evaluate(() => /** @type {any} */ (window).__crypte.resultat());
  if (!partage.startsWith('Lettres & Dragons · Facile, donjon 1') || !partage.includes('🐉') || partage.includes(N.rooms[0].words[0].answer)) faute('texte à partager inattendu : ' + partage);
  if (ecran.nom === 'pixel9') console.log(partage);
  await page.tap('#carte [data-b="0"]');
  const N2 = await page.evaluate(() => /** @type {any} */ (window).__crypte.niveau());
  if (N2.id === N.id || N2.difficulty !== 1) faute('« Donjon suivant » ne mène pas au Facile suivant');
  N.rooms = N2.rooms; N.boss = N2.boss;
  await graverCle(0);
  // La clé tombe en jouant : le cadenas du monstre, seul, revient au centre du rond.
  if ((await etat()).mon[0] > 0) {
    await page.waitForTimeout(1000);
    const ec = await page.evaluate(() => { const a = document.getElementById('avancer')?.getBoundingClientRect(), v = document.getElementById('vMob')?.getBoundingClientRect(); return a && v ? Math.abs((a.left + a.right) / 2 - (v.left + v.right) / 2) : 99; });
    if (ec > 2) faute(`le cadenas restant n’est pas centré dans le rond (${ec.toFixed(1)} px)`);
  } else faute('banc : le monstre est tombé avec la clé, le cadenas seul n’est pas essayé');
  await battre(0);
  if ((await etat()).solved[0].every(Boolean)) faute('banc : la salle 1 du 2e donjon est finie');
  await page.tap('#avancer');
  await page.tap('#carte [data-b="0"]');
  if ((await vueIci()) !== 1 || (await etat()).room !== 1) faute('« Partir » ne mène pas à la salle 2');
  if (!(await page.isVisible('#reculer.scelle #vFerme svg'))) faute('la salle quittée inachevée n’a pas de cadenas');
  await page.tap('#reculer');
  if ((await vueIci()) !== 1) faute('on revient dans une salle refermée');
  await page.waitForTimeout(300);
  await photo('9-scelle');
  await page.tap('#bMenu');
  if (await page.isVisible('#carte button:text-is("Recommencer")') === false) faute('la pause de la campagne n’offre plus de recommencer');
  await page.tap('#carte button:text-is("Accueil")');
  if (!(await page.textContent('[data-dif="1"] small'))?.startsWith('1 /')) faute('l’accueil ne compte pas le donjon gagné');
  if (!(await page.textContent('#bJouer'))?.includes('donjon 2')) faute('l’accueil ne propose pas de reprendre le 2e donjon');
  await photo('10-accueil');

  // Le donjon du jour : une partie à part, qui ne touche pas à la campagne.
  if (!(await page.textContent('#bJour'))?.includes('À jouer')) faute('le donjon du jour n’est pas « À jouer »');
  await page.tap('#bJour');
  if ((await page.evaluate(() => /** @type {any} */ (window).__crypte.mode())) !== 'jour') faute('le donjon du jour ne s’ouvre pas');
  const NJ = await page.evaluate(() => /** @type {any} */ (window).__crypte.niveau());
  N.rooms = NJ.rooms; N.boss = NJ.boss;
  await choisir(0, 0);
  await taper(0, 0);
  await page.tap('#bMenu');
  if (await page.isVisible('#carte button:text-is("Recommencer")')) faute('le donjon du jour se recommence (une seule tentative)');
  await page.tap('#carte button:text-is("Accueil")');
  if (!(await page.textContent('#bJour'))?.includes('En cours')) faute('le donjon du jour commencé n’est pas « En cours »');
  if (!(await page.textContent('#bJouer'))?.includes('donjon 2')) faute('le donjon du jour a écrasé la campagne');
  // Statistiques : une partie gagnée, ses mots.
  await page.tap('#bStats');
  const tuiles = await page.$$eval('.tuile b', (l) => l.map((b) => b.textContent));
  if (tuiles[0] !== '1' || tuiles[1] !== '100 %') faute(`statistiques fausses : ${tuiles.join(', ')}`);
  await controler('statistiques');
  await photo('11-stats');
  await page.tap('#carte [data-b="0"]');
  // Réglages : la bascule se retient.
  await page.tap('#bReglages');
  await page.tap('.bascule:has([data-reglage="douce"])');
  await photo('12-reglages');
  await page.tap('#carte [data-b="0"]');
  const rg = await page.evaluate(() => JSON.parse(localStorage.getItem('crypte:reglages') || '{}'));
  if (rg.douce !== true) faute('la pénalité douce ne se retient pas');
  console.log(`${ecran.nom} : joué jusqu’au bout, score ${total}`);
  await ctx.close();
}

// La planche de l'étape : quatre moments en portrait, deux en paysage.
const img = (/** @type {string} */ f) => 'data:image/png;base64,' + fs.readFileSync(path.join(sortie, f)).toString('base64');
const pl = await nav.newPage({ viewport: { width: 1600, height: 1200 } });
await pl.setContent(`<body style="margin:0;background:#ece7dc;padding:24px;display:grid;gap:24px">
<div style="display:flex;gap:20px">${['1-accueil', '8-victoire', '10-accueil', '11-stats', '12-reglages', '5e-quitter', '9-scelle'].map((n) => `<img src="${img(`pixel9-${n}.png`)}" style="width:245px;border-radius:18px">`).join('')}</div>
<div style="display:flex;gap:20px">${['3-erreur', '7-gardien'].map((n) => `<img src="${img(`paysage-${n}.png`)}" style="width:732px;border-radius:18px">`).join('')}</div></body>`);
await pl.screenshot({ path: path.join(racine, 'docs/crypte-etape5.png'), fullPage: true });

await nav.close();
srv.arreter();
if (fautes.length) {
  console.log('\n' + fautes.join('\n'));
  process.exit(1);
}
console.log('Aucune faute.');
