// Banc du jeu : un robot joue le donjon d'exemple ENTIER au doigt (page.tap), sur
// plusieurs écrans, et vérifie ce qu'un joueur verrait. Captures dans docs/crypte-jeu/.
// Usage : node tools/crypte/parcours.mjs
// Ce qu'il exerce : une erreur (un cœur de moins), la lanterne, la confirmation avant de
// refermer une salle (Rester puis Entrer), un rechargement en pleine partie, le gardien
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
  await page.tap('#bJouer');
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

  // La porte est fermée tant que la clé n'est pas gravée : la toucher montre la case clé.
  await page.tap('#porte');
  if ((await page.evaluate(() => /** @type {any} */ (window).__crypte.vue())) !== 0) faute('la porte fermée laisse passer');
  if (!(await page.isVisible('#plateau .lt.montre'))) faute('la porte fermée ne montre pas la case clé');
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
  // Le rat (8 PV) meurt avant la fin des 11 mots : les derniers ne doivent plus le frapper.
  if ((await page.getAttribute('#bete', 'class'))?.includes('touche')) faute('le rat battu prend encore des coups');
  await page.waitForTimeout(300);
  await controler('salle 1 finie');
  await choisir(0, 0);
  await controler('salle 1');
  await photo('4-salle1-finie');

  // Salle 2 : à moitié, puis on tente la salle 3. On y va par la porte, ouverte par la clé.
  if (!(await page.isVisible('#porte.ouverte'))) faute('salle 1 finie : la porte n’est pas ouverte');
  await page.tap('#porte');
  if ((await page.evaluate(() => /** @type {any} */ (window).__crypte.vue())) !== 1) faute('la porte ne mène pas à la salle 2');
  await choisir(1, 0);
  await taper(1, 0);
  // Rechargement en pleine partie : la saisie et la salle regardée reviennent.
  await page.reload();
  await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
  if ((await page.textContent('#bJouer')) !== 'Reprendre') faute('l’accueil ne propose pas de reprendre');
  await page.tap('#bJouer');
  if ((await page.evaluate(() => /** @type {any} */ (window).__crypte.vue())) !== 1) faute('la salle regardée est perdue au rechargement');
  if (!(await etat()).solved[1][0]) faute('le mot gravé est perdu au rechargement');
  // Finir juste ce qu'il faut pour ouvrir la porte (la clé), sans tout résoudre.
  const prep = await page.evaluate(() => {
    const w = /** @type {any} */ (window).__crypte;
    return w.niveau().rooms[1].key;
  });
  for (let wi = 0; wi < N.rooms[1].words.length && !(await page.getAttribute('#porte', 'class'))?.includes('sans-cadenas'); wi++) {
    const m = N.rooms[1].words[wi];
    const cells = Array.from({ length: m.answer.length }, (_, i) => (m.d === 'H' ? [m.r, m.c + i] : [m.r + i, m.c]));
    if (!cells.some(([r, c]) => r === prep[0] && c === prep[1])) continue;
    await choisir(1, wi);
    await taper(1, wi);
  }
  // La clé fait tomber le cadenas ; le gobelin, debout, garde encore la porte.
  if ((await etat()).mon[1] <= 0) faute('banc : le gobelin est tombé avant la clé, le cas « gardée » n’est pas essayé');
  if (!(await page.getAttribute('#porte', 'class'))?.includes('deverrouille')) faute('la clé ne fait pas tomber le cadenas');
  await page.waitForTimeout(200);
  await photo('5a-cadenas');
  await page.tap('#porte');
  if ((await page.evaluate(() => /** @type {any} */ (window).__crypte.vue())) !== 1) faute('on passe devant un monstre debout');
  await page.waitForTimeout(400);
  await photo('5a-gardee');
  // On bat le gobelin sans finir la salle : la porte s'ouvre alors.
  for (let wi = 0; wi < N.rooms[1].words.length && (await etat()).mon[1] > 0; wi++) {
    if ((await etat()).solved[1][wi]) continue;
    await choisir(1, wi);
    await taper(1, wi);
  }
  if ((await etat()).open < 2) faute('clé et monstre vaincu n’ouvrent pas la porte');
  if (!(await page.getAttribute('#porte', 'class'))?.includes('ouvre-battant')) faute('la porte ne s’ouvre pas en animation');
  await page.waitForTimeout(600);
  await photo('5b-porte-ouvre');
  await page.waitForTimeout(1200);
  await photo('5c-porte-ouverte');
  if ((await etat()).solved[1].every(Boolean)) faute('banc : la salle 2 est finie, la confirmation n’est pas essayée');
  await page.tap('#porte');
  await page.tap('#plateau .lt');
  if (!(await page.isVisible('#voile:not([hidden])'))) faute('pas de confirmation avant de refermer la salle 2');
  await photo('5-confirmation');
  await page.tap('#carte [data-b="1"]');
  if ((await etat()).room !== 1) faute('« Rester » a quand même refermé la salle');
  await page.tap('#reculer');
  await resoudreSalle(1);
  await page.tap('#porte');

  // Salle 3, puis le gardien.
  await resoudreSalle(2);
  await page.waitForTimeout(300);
  await photo('6-salle3-finie');
  await page.tap('#porte');
  await controler('gardien');
  await page.tap('[data-boss="0"]');
  for (let i = 0; i < N.boss.answer.length; i++) await page.tap(`[data-k="${i === 0 ? (N.boss.answer[0] === 'Z' ? 'Y' : 'Z') : N.boss.answer[i]}"]`);
  if ((await etat()).pv !== 3) faute('une erreur sur le gardien devrait coûter un cœur');
  await page.tap('[data-boss="0"]');
  await page.waitForTimeout(150);
  await photo('7-gardien');
  for (const l of N.boss.answer) await page.tap(`[data-k="${l}"]`);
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
  await page.tap('#carte [data-b="1"]');
  if ((await page.textContent('#bJouer')) !== 'Rejouer') faute('après la victoire, l’accueil devrait proposer de rejouer');
  console.log(`${ecran.nom} : joué jusqu’au bout, score ${total}`);
  await ctx.close();
}

// La planche de l'étape : quatre moments en portrait, deux en paysage.
const img = (/** @type {string} */ f) => 'data:image/png;base64,' + fs.readFileSync(path.join(sortie, f)).toString('base64');
const pl = await nav.newPage({ viewport: { width: 1600, height: 1200 } });
await pl.setContent(`<body style="margin:0;background:#ece7dc;padding:24px;display:grid;gap:24px">
<div style="display:flex;gap:20px">${['3-erreur', '4-salle1-finie', '5a-cadenas', '5a-gardee', '5b-porte-ouvre', '5c-porte-ouverte'].map((n) => `<img src="${img(`pixel9-${n}.png`)}" style="width:245px;border-radius:18px">`).join('')}</div>
<div style="display:flex;gap:20px">${['3-erreur', '7-gardien'].map((n) => `<img src="${img(`paysage-${n}.png`)}" style="width:732px;border-radius:18px">`).join('')}</div></body>`);
await pl.screenshot({ path: path.join(racine, 'docs/crypte-etape2.png'), fullPage: true });

await nav.close();
srv.arreter();
if (fautes.length) {
  console.log('\n' + fautes.join('\n'));
  process.exit(1);
}
console.log('Aucune faute.');
