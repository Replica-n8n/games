// Banc du combat contre le gardien (1.9.0), joué au doigt dans le vrai jeu : son nom, démasqué,
// une erreur (son pouvoir), les trois sceaux, la victoire. Pour Méduse, la Sirène, le Dragon et le
// Vampire. Vérifie que le couloir peint ET le panneau gardent la même hauteur à chaque étape
// (Julie : « ça doit rester fixe et constant »), sur deux hauteurs d'écran.
// Usage : node tools/crypte/combat-gardien.mjs   ->  docs/crypte-combat-gardien.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '../..');
const tmp = path.join(racine, 'docs/crypte-combat');
fs.mkdirSync(tmp, { recursive: true });

const CAS = [
  { id: 'crypte-1-3', nom: 'Méduse' },
  { id: 'crypte-1-8', nom: 'Sirène' },
  { id: 'crypte-2-5', nom: 'Dragon' },
  { id: 'crypte-1-2', nom: 'Vampire' },
];
const ECRANS = [{ nom: 'pixel9', vp: { width: 360, height: 732 }, captures: true }, { nom: 'petit', vp: { width: 360, height: 640 } }];

const srv = await servir(0, racine);
const nav = await chromium.launch({ args: ['--enable-gpu'] });
/** @type {string[]} */
const fautes = [];

for (const ecran of ECRANS) {
  for (const cas of CAS) {
    const ctx = await nav.newContext({ viewport: ecran.vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const faute = (/** @type {string} */ m) => fautes.push(`${ecran.nom} ${cas.nom} : ${m}`);
    page.on('pageerror', (e) => faute('erreur de page ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') faute('console ' + m.text()); });
    if (cas.nom === 'Vampire') await page.clock.install();
    await page.goto(srv.base + 'crypte/index.html');
    await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
    // Une partie rangée devant le gardien : toutes les salles finies, toutes les gemmes prises.
    await page.evaluate(async (id) => {
      const M = await import('./engine/moteur.js');
      const V = await import('./engine/niveau.js');
      const { CONFIG } = await import('./engine/config.js');
      const d = Number(id.split('-')[1]);
      const pack = await (await fetch(`niveaux/pack-${d}.json`)).json();
      const n = pack.find((/** @type {any} */ x) => x.id === id);
      const s = M.nouvellePartie(n, CONFIG);
      V.preparer(n).forEach((/** @type {any} */ pr, /** @type {number} */ k) => {
        for (const p of Object.keys(pr.sol)) { s.grid[k][p] = pr.sol[p]; s.lock[k][p] = true; }
      });
      s.solved = s.solved.map((/** @type {boolean[]} */ l) => l.map(() => true));
      s.mon = s.mon.map(() => 0);
      s.chest = s.chest.map(() => true);
      s.open = s.room = n.rooms.length;
      localStorage.clear();
      localStorage.setItem('crypte:regles', '1');
      localStorage.setItem('crypte:partie', JSON.stringify({ id, etat: s, vue: n.rooms.length }));
    }, cas.id);
    await page.reload();
    await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
    await page.tap('#bJouer');
    if (await page.isVisible('#voile:not([hidden])')) await page.tap('#carte [data-b="0"]');
    const N = await page.evaluate(() => /** @type {any} */ (window).__crypte.niveau());
    const etat = () => page.evaluate(() => /** @type {any} */ (window).__crypte.etat());
    if (!N.boss.sceaux) { faute('le gardien n’a pas de sceaux'); await ctx.close(); continue; }
    if (N.boss.answer.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase() !== cas.nom.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()) faute('mauvais gardien ' + N.boss.answer);
    /** @type {{quand: string, vue: number, boss: number, bas: number}[]} */
    const hauteurs = [];
    const mesurer = async (/** @type {string} */ quand) => {
      const h = await page.evaluate(() => ({
        vue: document.getElementById('vue')?.getBoundingClientRect().height || 0,
        boss: document.querySelector('#plateau .boss')?.getBoundingClientRect().height || 0,
        bas: Math.max(document.documentElement.scrollHeight, document.getElementById('clavier')?.getBoundingClientRect().bottom || 0),
      }));
      hauteurs.push({ quand, ...h });
      if (h.bas > ecran.vp.height + 1) faute(`${quand} : sort de l’écran (${Math.round(h.bas)})`);
    };
    const photo = async (/** @type {string} */ n) => {
      await mesurer(n);
      if (ecran.captures) { await page.waitForTimeout(300); await page.screenshot({ path: path.join(tmp, `${cas.nom}-${n}.png`) }); }
    };
    const taper = async (/** @type {string} */ mot) => { for (const l of mot) await page.tap(`#clavier [data-k="${l}"]`); };
    /** Tape les lettres libres du sceau en cours (ni imposée, ni pierre). */
    const taperSceau = async (/** @type {string} */ mot) => {
      const s = await etat();
      const sc = N.boss.sceaux[s.sceau];
      for (let i = 0; i < mot.length; i++) {
        if (sc.impose && sc.impose[0] === i) continue;
        if (s.pierre && s.pierre[i]) continue;
        await page.tap(`#clavier [data-k="${mot[i]}"]`);
      }
    };

    await page.tap('[data-boss="0"]');
    await photo('1-nom');
    await taper(N.boss.answer);
    await page.waitForTimeout(200);
    if (!(await etat()).demasque) faute('son nom ne le démasque pas');
    if (await page.$('#bete.ombre')) faute('démasqué, il reste dans l’ombre');
    await photo('2-demasque');
    // Une erreur sur le premier sceau : son pouvoir.
    const faux = N.boss.sceaux[0].answer.split('').map((/** @type {string} */ l) => (l === 'Z' ? 'Y' : 'Z')).join('');
    await taperSceau(faux);
    await page.waitForTimeout(250);
    const s1 = await etat();
    if (cas.nom === 'Méduse' && !Object.keys(s1.pierre || {}).length) faute('Méduse ne pétrifie rien');
    if (cas.nom === 'Sirène') {
      if (!s1.chant) faute('la Sirène ne chante pas');
      const k = await page.evaluate(() => [...document.querySelectorAll('#clavier .k:not(.large)')].map((b) => /** @type {HTMLElement} */ (b).dataset.k).join(''));
      if (k === 'AZERTYUIOPQSDFGHJKLMWXCVBN') faute('le clavier n’est pas mélangé');
      if ([...k].sort().join('') !== 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') faute('le clavier mélangé a perdu des lettres');
    }
    if (cas.nom === 'Dragon' && !(await page.$('.enigme.brule'))) faute('la définition ne brûle pas');
    if (cas.nom === 'Vampire') {
      // La soif se lit dans la partie : son réglage change (45 s, puis 15 s en 1.10.0).
      await page.clock.runFor(1000 * Math.max(0, ((await etat()).soif ?? 0) - 3));
      if ((await etat()).pv !== s1.pv) faute('le vampire a mordu trop tôt');
    }
    await photo('3-pouvoir');
    if (cas.nom === 'Méduse') {
      const i = Number(Object.keys(s1.pierre)[0]);
      await page.tap(`[data-boss="${i}"]`);
      await photo('3b-pierre-fendue');
      for (let n = 1; n < s1.pierre[i]; n++) await page.tap(`[data-boss="${i}"]`);
      if (Object.keys((await etat()).pierre || {}).length) faute('la pierre ne se brise pas');
    }
    if (cas.nom === 'Vampire') {
      const pv = (await etat()).pv;
      await page.clock.runFor(1000 * 4);
      if ((await etat()).pv !== pv - 1) faute('le vampire ne mord pas quand sa soif est à zéro');
      await page.waitForTimeout(100);
      await photo('3b-morsure');
    }
    // Les trois sceaux (le premier est peut-être à moitié pétrifié : on retape tout ce qui est libre).
    await taperSceau(N.boss.sceaux[0].answer);
    if ((await etat()).sceau !== 1) faute('premier sceau pas brisé');
    if (cas.nom === 'Sirène' && (await etat()).chant) faute('le chant dure après le sceau');
    await photo('4-sceau2');
    await taperSceau(N.boss.sceaux[1].answer);
    await photo('5-dernier');
    await taperSceau(N.boss.sceaux[2].answer);
    await page.waitForTimeout(300);
    if (!(await etat()).won) faute('pas de victoire après trois sceaux');
    await page.waitForTimeout(100);
    await photo('6-victoire');
    // La même hauteur partout (au demi-pixel près).
    for (const k of /** @type {const} */ (['vue', 'boss'])) {
      const v = hauteurs.map((h) => h[k]);
      if (Math.max(...v) - Math.min(...v) > 0.5) faute(`${k === 'vue' ? 'le couloir' : 'le panneau'} change de hauteur : ${hauteurs.map((h) => `${h.quand} ${h[k].toFixed(1)}`).join(', ')}`);
    }
    if (ecran.captures) console.log(cas.nom, 'couloir', hauteurs[0].vue.toFixed(1), 'panneau', hauteurs[0].boss.toFixed(1));
    await ctx.close();
  }
}

// La planche : une ligne par gardien.
const img = (/** @type {string} */ n) => 'data:image/png;base64,' + fs.readFileSync(path.join(tmp, n + '.png')).toString('base64');
const ETAPES = [['1-nom', 'Son nom'], ['2-demasque', 'Démasqué'], ['3-pouvoir', 'Une erreur'], ['3b', ''], ['4-sceau2', 'Sceau 2'], ['5-dernier', 'Dernier sceau'], ['6-victoire', 'Victoire']];
const html = `<body style="margin:0;padding:20px;background:#0c0806;font-family:Inter,sans-serif;color:#e8dcc4">
${CAS.map((c) => `<h2 style="font:700 22px Cinzel,serif;color:#f0a24a;margin:14px 0 8px">${c.nom}</h2><div style="display:flex;gap:12px">${ETAPES.map(([n, t]) => {
  const f = n === '3b' ? ['3b-pierre-fendue', '3b-morsure'].find((x) => fs.existsSync(path.join(tmp, `${c.nom}-${x}.png`))) : n;
  if (!f) return '';
  const titre = t || (f === '3b-morsure' ? 'La soif : il mord' : 'Un coup sur la pierre');
  return `<figure style="margin:0;width:240px"><p style="margin:0 0 6px;font-weight:700">${titre}</p><img src="${img(`${c.nom}-${f}`)}" style="width:240px;border-radius:10px"></figure>`;
}).join('')}</div>`).join('')}</body>`;
const p = await nav.newPage({ viewport: { width: 20 * 2 + 7 * 252, height: 900 } });
await p.setContent(html);
await p.screenshot({ path: path.join(racine, 'docs/crypte-combat-gardien.png'), fullPage: true });
await nav.close();
srv.arreter();
fs.rmSync(tmp, { recursive: true, force: true });
if (fautes.length) { console.log(fautes.join('\n')); process.exitCode = 1; } else console.log('Aucune faute. docs/crypte-combat-gardien.png');
