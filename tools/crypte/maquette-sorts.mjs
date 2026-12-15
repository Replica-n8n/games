// Maquette des sorts (Brouillard, Confusion) et du gardien en deux temps (démasqué, trois
// sceaux), posée sur le VRAI jeu : on ouvre un donjon, on grave quelques mots, puis on
// injecte ce qui n'existe pas encore. Rien n'est branché au moteur.
// Usage : node tools/crypte/maquette-sorts.mjs  ->  docs/crypte-maquette-sorts.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '../..');
const tmp = path.join(racine, 'docs/crypte-maquette');  // captures une à une (effacées après la planche)
fs.mkdirSync(tmp, { recursive: true });

const CSS = `
.sort{position:absolute;left:8px;bottom:30px;display:flex;align-items:center;gap:6px;padding:4px 10px 4px 6px;border-radius:14px;font:700 13px Inter;color:#fff;z-index:3}
.sort svg{width:20px;height:20px}
.sort.brume{background:#5a6478e6;box-shadow:0 0 0 1.5px #c8d0e0,0 0 12px #c8d0e0aa}
.sort.confus{background:#6a3a8ae6;box-shadow:0 0 0 1.5px #d8a8f8,0 0 12px #b070f0aa}
.vue.voile-brume::before{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:radial-gradient(ellipse at 20% 80%,#d8e0f040,#0000 60%),radial-gradient(ellipse at 80% 70%,#d8e0f033,#0000 55%)}
.df.brume{position:relative}
.df.brume .cl span{filter:blur(4px);opacity:.25}
.df.brume::after{content:"";position:absolute;inset:-2px;border-radius:3px;background:
 radial-gradient(circle at 25% 35%,#f4f6fa 0 22%,#0000 48%),radial-gradient(circle at 70% 60%,#e8ecf4 0 26%,#0000 52%),
 radial-gradient(circle at 45% 85%,#dde2ec 0 20%,#0000 45%),linear-gradient(#cfd6e2cc,#b8c0d0cc);
 animation:derive 4s ease-in-out infinite alternate}
@keyframes derive{to{background-position:6px 2px,-6px -2px,4px -3px,0 0}}
.clavier.confus [data-k]{background:linear-gradient(#5a3a72,#3a2450);color:#f0d8ff;box-shadow:inset 0 0 0 1.5px #b070f0}
.clavier.confus .rang:nth-child(1) [data-k]:nth-child(odd){transform:rotate(-4deg)}
.clavier.confus .rang:nth-child(2) [data-k]:nth-child(even){transform:rotate(3deg)}
.clavier.confus .rang:nth-child(3) [data-k]:nth-child(3n){transform:rotate(-3deg)}
.sceaux{display:flex;gap:14px;justify-content:center;align-items:center}
.sceaux svg{width:46px;height:46px}
.sceaux .ici svg{filter:drop-shadow(0 0 8px #ff6a3a)}
.cases .c.imposee{background:linear-gradient(#ffe7a0,#e0a840);color:#3a2408;box-shadow:inset 0 0 0 2px #8a5a10}
.etiquette{font:600 13px Inter;color:#cdbf9f;text-align:center;margin-top:-6px}
`;

const NUAGE = '<svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 9.6 4.2 4.2 0 0 0 7 18z" fill="#eef2f8"/><path d="M4 21h9M8 15h12" stroke="#eef2f8" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></svg>';
const SPIRALE = '<svg viewBox="0 0 24 24"><path d="M12 12a1.5 1.5 0 1 1 1.5-1.5A3.5 3.5 0 1 1 9 14a5.5 5.5 0 1 1 9-4.5A7.5 7.5 0 1 1 5 17" fill="none" stroke="#f0d8ff" stroke-width="2" stroke-linecap="round"/></svg>';
/** Un sceau de cire : intact (rune), brisé (fendu, gris) ou à briser (lueur). */
const sceau = (/** @type {'intact'|'brise'|'ici'} */ e) => e === 'brise'
  ? '<span><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#4a3f35" stroke="#1c1410" stroke-width="3"/><path d="M22 5 L26 18 L20 26 L27 34 L23 43" fill="none" stroke="#1c1410" stroke-width="3.5" stroke-linejoin="round"/><path d="M12 16 A13 13 0 0 1 20 11" fill="none" stroke="#7a6a5a" stroke-width="2" stroke-linecap="round"/></svg></span>'
  : `<span class="${e === 'ici' ? 'ici' : ''}"><svg viewBox="0 0 48 48"><path d="M24 3 C30 6 33 4 37 8 C40 12 44 14 44 20 C45 26 42 30 42 34 C40 40 34 41 30 44 C26 46 21 45 17 43 C12 41 7 39 5 33 C3 28 5 23 4 18 C5 12 9 9 14 6 C17 4 20 3 24 3 Z" fill="#a8201a" stroke="#1c1410" stroke-width="3"/><circle cx="24" cy="24" r="12" fill="#c8302a" stroke="#6a1008" stroke-width="2"/><path d="M24 16 V32 M18 20 L24 24 L30 20 M19 30 H29" fill="none" stroke="#ffcdb0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 14 A14 14 0 0 1 20 9" fill="none" stroke="#ff9a80" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg></span>`;

const srv = await servir(0, racine);
const nav = await chromium.launch({ args: ['--enable-gpu'] });
const ctx = await nav.newContext({ viewport: { width: 360, height: 732 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log('erreur de page', e.message));
await page.goto(srv.base + 'crypte/index.html');
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector('body[data-pret="1"]', { state: 'attached' });
await page.tap('[data-dif="3"]');
await page.waitForSelector('#voile:not([hidden])');
await page.tap('#carte [data-b="0"]');
await page.addStyleTag({ content: CSS });

const N = await page.evaluate(() => /** @type {any} */ (window).__crypte.niveau());
/** Grave le mot wi de la salle 1 au doigt (comme parcours.mjs). */
async function graver(/** @type {number} */ wi) {
  const m = N.rooms[0].words[wi];
  const [r, c] = m.d === 'H' ? [m.r, m.c - 1] : [m.r - 1, m.c];
  await page.tap(`#plateau [data-r="${r}"][data-c="${c}"]`);
  const s = await page.evaluate(() => /** @type {any} */ (window).__crypte.etat());
  if (!(s.sel && s.sel.wi === wi)) await page.tap(`#plateau [data-r="${r}"][data-c="${c}"]`);
  const s2 = await page.evaluate(() => /** @type {any} */ (window).__crypte.etat());
  for (let i = 0; i < m.answer.length; i++) {
    const [a, b] = m.d === 'H' ? [m.r, m.c + i] : [m.r + i, m.c];
    if (s2.lock[0][a + ',' + b]) continue;
    await page.tap(`[data-k="${m.answer[i]}"]`);
  }
}
for (const wi of [0, 2, 4, 6]) await graver(wi);
await page.waitForTimeout(2800);

/** Le monstre et sa barre, sans passer par le moteur. */
const poser = (/** @type {string} */ nom, /** @type {number} */ pv, /** @type {string} */ cls = '') => page.evaluate(async ([nom, pv, cls]) => {
  const D = await import('./ui/dessins.js');
  const b = /** @type {HTMLElement} */ (document.getElementById('bete'));
  b.className = 'bete ' + cls;
  b.innerHTML = D.monstre(/** @type {string} */ (nom), {});
  /** @type {HTMLElement} */ (document.getElementById('cible')).innerHTML = `<div class="nom">${nom}</div><div class="pv"><i style="width:${pv}%"></i></div>`;
}, [nom, pv, cls]);
const bulle = (/** @type {string} */ t, ton = 'mal') => page.evaluate(([t, ton]) => {
  const b = /** @type {HTMLElement} */ (document.getElementById('bulle'));
  b.textContent = t; b.className = 'bulle vu ' + ton;
}, [t, ton]);
const photo = (/** @type {string} */ n) => page.screenshot({ path: path.join(tmp, n + '.png') });

// --- 1. Brouillard : trois définitions pas encore trouvées sous la brume
await poser('Chauve-souris', 70);
const choix = await page.evaluate(() => {
  const libres = [...document.querySelectorAll('#plateau .df')].filter((d) => d.querySelector('.cl:not(.fait)'));
  // on prend trois cases de définition voisines de lettres déjà posées, réparties dans la grille
  return [1, 3, 5].map((i) => libres[Math.min(i, libres.length - 1)]?.getAttribute('data-r') + ',' + libres[Math.min(i, libres.length - 1)]?.getAttribute('data-c'));
});
// on choisit un mot caché : l'indice ne dit plus que sa longueur
const [r0, c0] = choix[0].split(',');
await page.tap(`#plateau .df[data-r="${r0}"][data-c="${c0}"]`);
await page.evaluate(([choix, NUAGE]) => {
  for (const rc of /** @type {string[]} */ (choix)) {
    const [r, c] = rc.split(',');
    document.querySelector(`#plateau .df[data-r="${r}"][data-c="${c}"]`)?.classList.add('brume');
  }
  const v = /** @type {HTMLElement} */ (document.getElementById('vue'));
  v.classList.add('voile-brume');
  v.insertAdjacentHTML('beforeend', `<div class="sort brume" id="sortMq">${NUAGE}Brouillard</div>`);
}, [choix, NUAGE]);
await page.evaluate(() => {
  const ind = /** @type {HTMLElement} */ (document.getElementById('indice'));
  const nb = ind.querySelector('.nb')?.textContent || '';
  ind.innerHTML = `<span class="fl">→</span><span class="vide">Dans le brouillard</span><span class="nb">${nb}</span>`;
});
await bulle('La Chauve-souris souffle un brouillard');
await photo('1-brouillard');

// --- 2. Confusion : le clavier se mélange jusqu'au prochain mot gravé
await page.evaluate(() => {
  document.querySelectorAll('.df.brume').forEach((d) => d.classList.remove('brume'));
  document.getElementById('vue')?.classList.remove('voile-brume');
  document.getElementById('sortMq')?.remove();
  const ind = /** @type {HTMLElement} */ (document.getElementById('indice'));
  const fl = ind.querySelector('.vide');
  if (fl) { fl.className = ''; fl.textContent = 'On les bat'; }
});
await poser('Gelée', 55);
await page.evaluate((SPIRALE) => {
  const v = /** @type {HTMLElement} */ (document.getElementById('vue'));
  v.insertAdjacentHTML('beforeend', `<div class="sort confus" id="sortMq">${SPIRALE}Confusion</div>`);
  const cl = /** @type {HTMLElement} */ (document.getElementById('clavier'));
  cl.classList.add('confus');
  const touches = [...cl.querySelectorAll('[data-k]')].filter((b) => /** @type {HTMLElement} */ (b).dataset.k !== '⌫');
  // mélange fixe (graine) : même maquette à chaque fois
  let g = 7;
  const alea = () => ((g = (g * 16807) % 2147483647) / 2147483647);
  const lettres = touches.map((b) => /** @type {HTMLElement} */ (b).dataset.k);
  for (let i = lettres.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [lettres[i], lettres[j]] = [lettres[j], lettres[i]]; }
  touches.forEach((b, i) => { /** @type {HTMLElement} */ (b).textContent = /** @type {string} */ (lettres[i]); });
}, SPIRALE);
await bulle('La Gelée vous embrouille');
await photo('2-confusion');

// --- 3 et 4. Le gardien : démasqué, puis ses trois sceaux
await page.evaluate(() => {
  document.getElementById('sortMq')?.remove();
  document.getElementById('clavier')?.classList.remove('confus');
  document.querySelectorAll('#clavier [data-k]').forEach((b) => { if (/** @type {HTMLElement} */ (b).dataset.k !== '⌫') b.textContent = /** @type {HTMLElement} */ (b).dataset.k || ''; });
});
const panneau = (/** @type {string} */ html) => page.evaluate((html) => {
  /** @type {HTMLElement} */ (document.getElementById('plateau')).innerHTML = html;
}, html);
const cases = (/** @type {string} */ mot, /** @type {Record<number, string>} */ imposees = {}, cur = 0) =>
  `<div class="cases" style="--n:${mot.length}">${[...mot].map((_, i) => imposees[i]
    ? `<button class="c lt imposee">${imposees[i]}</button>`
    : `<button class="c lt ${i === cur ? 'cur' : 'hl'}"></button>`).join('')}</div>`;

await poser('Minotaure', 50, 'revele');
await panneau(`<div class="boss"><div class="sceaux">${sceau('ici')}${sceau('intact')}${sceau('intact')}</div>
<p class="enigme">Passe sa vie à tourner en rond</p>${cases('MANEGE')}</div>`);
await page.evaluate(() => {
  /** @type {HTMLElement} */ (document.getElementById('indice')).innerHTML = '<span class="fl">◆</span><span>Premier sceau</span><span class="nb">6 lettres</span>';
});
await bulle('Démasqué ! Brisez ses trois sceaux', 'bien');
await photo('3-demasque');

await poser('Minotaure', 16, 'revele');
await panneau(`<div class="boss"><div class="sceaux">${sceau('brise')}${sceau('brise')}${sceau('ici')}</div>
<p class="enigme">Ne manque pas de piquant</p>${cases('OURSIN', { 1: 'U' }, 0)}</div>`);
await page.evaluate(() => {
  /** @type {HTMLElement} */ (document.getElementById('indice')).innerHTML = '<span class="fl">◆</span><span>Dernier sceau</span><span class="nb">6 lettres</span>';
});
await bulle('Plus qu’un sceau', 'bien');
await photo('4-dernier-sceau');

// --- planche
const ECRANS = [
  ['1-brouillard', 'Brouillard', 'La chauve-souris frappe : 3 définitions dans la brume, jusqu’au prochain mot gravé'],
  ['2-confusion', 'Confusion', 'La gelée frappe : le clavier se mélange, jusqu’au prochain mot gravé'],
  ['3-demasque', 'Gardien démasqué', 'Son nom trouvé : il apparaît, moitié de vie. Trois sceaux à briser'],
  ['4-dernier-sceau', 'Dernier sceau', 'Deux sceaux brisés. Le dernier mot a une lettre imposée (en or)'],
];
const img = (/** @type {string} */ n) => 'data:image/png;base64,' + fs.readFileSync(path.join(tmp, n + '.png')).toString('base64');
const html = `<body style="margin:0;padding:20px;background:#0c0806;font-family:Inter,sans-serif;color:#e8dcc4;display:flex;gap:18px">
${ECRANS.map(([n, t, d]) => `<figure style="margin:0;width:360px"><h2 style="font:700 20px Cinzel,serif;color:#f0a24a;margin:0 0 4px">${t}</h2><p style="margin:0 0 10px;font-size:14px;line-height:1.35;min-height:38px">${d}</p><img src="${img(n)}" style="width:360px;border-radius:14px;box-shadow:0 0 0 1px #3a3028"></figure>`).join('')}</body>`;
const p2 = await nav.newPage({ viewport: { width: 1540, height: 900 } });
await p2.setContent(html);
await p2.screenshot({ path: path.join(racine, 'docs/crypte-maquette-sorts.png'), fullPage: true });
await nav.close();
srv.arreter();
console.log('docs/crypte-maquette-sorts.png');
