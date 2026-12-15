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
.sort{position:absolute;left:8px;bottom:8px;width:40px;height:40px;display:grid;place-items:center;border-radius:50%;font-size:0;color:#fff;z-index:3}
.sort svg{width:24px;height:24px}
.sort.glu{background:#3e7a1ee6;box-shadow:0 0 0 1.5px #c8f878,0 0 12px #9be04aaa}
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

const GOUTTE = '<svg viewBox="0 0 24 24"><path d="M12 3 C16 9 19 12 19 15.5 A7 7 0 0 1 5 15.5 C5 12 8 9 12 3 Z" fill="#c8f878" stroke="#1c1410" stroke-width="1.5"/><ellipse cx="9.5" cy="14" rx="1.6" ry="2.6" fill="#fff" opacity=".6"/></svg>';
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
  document.getElementById('cible')?.classList.add('cache');
}, [t, ton]);
const photo = async (/** @type {string} */ n) => (await page.waitForTimeout(400), page.screenshot({ path: path.join(tmp, n + '.png') }));

// --- 1. Éclaboussure : la gelée couvre la grille de taches (le Brouillard laissait lire les définitions)
await poser('Gelée', 70);
/** Des éclaboussures de gelée posées SUR la grille (définitions et lettres), à la façon de l'encre. */
const eclabousser = (/** @type {number[][]} */ taches) => page.evaluate((taches) => {
  const pl = /** @type {HTMLElement} */ (document.getElementById('plateau'));
  pl.style.position = 'relative';
  document.getElementById('gluMq')?.remove();
  const w = pl.clientWidth, h = pl.clientHeight;
  let g = 11;
  const alea = () => ((g = (g * 16807) % 2147483647) / 2147483647);
  const tache = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ R, /** @type {number} */ op, /** @type {number} */ k) => {
    const n = 22, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = R * (i % 5 === 2 ? 1.25 + alea() * 0.3 : 0.78 + alea() * 0.22);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    let d = `M${(pts[0][0] + pts[n - 1][0]) / 2} ${(pts[0][1] + pts[n - 1][1]) / 2}`;
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; d += ` Q${p[0]} ${p[1]} ${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2}`; }
    let gouttes = '';
    for (let i = 0; i < 6; i++) {
      const a = alea() * Math.PI * 2, r = R * (1.35 + alea() * 0.5), s = 3 + alea() * R * 0.12;
      gouttes += `<circle cx="${cx + Math.cos(a) * r}" cy="${cy + Math.sin(a) * r}" r="${s}"/>`;
    }
    const coulures = [-0.35, 0.2].map((f) => `<rect x="${cx + f * R - 5}" y="${cy + R * 0.5}" width="10" height="${R * (0.6 + alea() * 0.5)}" rx="5"/>`).join('');
    return `<g opacity="${op}"><g fill="#1c1410" stroke="#1c1410" stroke-width="5" stroke-linejoin="round"><path d="${d}"/>${gouttes}${coulures}</g>
<g fill="url(#glu${k})"><path d="${d}"/>${gouttes}${coulures}</g>
<ellipse cx="${cx - R * 0.3}" cy="${cy - R * 0.35}" rx="${R * 0.28}" ry="${R * 0.14}" transform="rotate(-25 ${cx - R * 0.3} ${cy - R * 0.35})" fill="#fff" opacity=".5"/>
<circle cx="${cx + R * 0.25}" cy="${cy + R * 0.1}" r="${R * 0.09}" fill="none" stroke="#e8ffd0" stroke-width="2" opacity=".6"/></g>`;
  };
  const defs = taches.map((_, k) => `<radialGradient id="glu${k}" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#c8f878"/><stop offset=".55" stop-color="#6cc030"/><stop offset="1" stop-color="#2e7018"/></radialGradient>`).join('');
  pl.insertAdjacentHTML('beforeend', `<svg id="gluMq" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2"><defs>${defs}</defs>${
    taches.map(([fx, fy, fr, op], k) => tache(fx * w, fy * h, fr * w, op, k)).join('')}</svg>`);
}, taches);
await eclabousser([[0.3, 0.22, 0.17, 1], [0.74, 0.42, 0.2, 1], [0.24, 0.7, 0.15, 1], [0.66, 0.84, 0.13, 1]]);
await page.evaluate((GOUTTE) => {
  document.getElementById('vue')?.insertAdjacentHTML('beforeend', `<div class="sort glu" id="sortMq">${GOUTTE}Éclaboussure</div>`);
}, GOUTTE);
await bulle('La Gelée vous éclabousse');
await photo('1-eclaboussure');

// après deux mots gravés : deux taches ont coulé, une s'efface
await poser('Gelée', 40);
await eclabousser([[0.3, 0.22, 0.17, 0.25], [0.74, 0.42, 0.2, 1], [0.66, 0.84, 0.13, 1]]);
await bulle('Mot gravé : une tache s’efface', 'bien');
await photo('1b-eclaboussure-suite');

// --- 2. Confusion : le clavier se mélange jusqu'au prochain mot gravé
await page.evaluate(() => {
  document.getElementById('gluMq')?.remove();
  document.getElementById('sortMq')?.remove();
  const ind = /** @type {HTMLElement} */ (document.getElementById('indice'));
  const fl = ind.querySelector('.vide');
  if (fl) { fl.className = ''; fl.textContent = 'On les bat'; }
});
await poser('Chauve-souris', 55);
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
await bulle('La Chauve-souris vous donne le tournis');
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
  ['1-eclaboussure', 'Éclaboussure', 'La gelée frappe : quatre taches couvrent la grille, définitions et lettres'],
  ['1b-eclaboussure-suite', 'Elle s’efface', 'Chaque mot gravé efface une tache, qui coule puis disparaît'],
  ['2-confusion', 'Confusion', 'La chauve-souris frappe : le clavier se mélange jusqu’au prochain mot gravé'],
  ['3-demasque', 'Gardien démasqué', 'Son nom trouvé : il apparaît, moitié de vie. Trois sceaux à briser'],
  ['4-dernier-sceau', 'Dernier sceau', 'Deux sceaux brisés. Le dernier mot a une lettre imposée (en or)'],
];
const img = (/** @type {string} */ n) => 'data:image/png;base64,' + fs.readFileSync(path.join(tmp, n + '.png')).toString('base64');
const html = `<body style="margin:0;padding:20px;background:#0c0806;font-family:Inter,sans-serif;color:#e8dcc4;display:flex;gap:18px">
${ECRANS.map(([n, t, d]) => `<figure style="margin:0;width:360px"><h2 style="font:700 20px Cinzel,serif;color:#f0a24a;margin:0 0 4px">${t}</h2><p style="margin:0 0 10px;font-size:14px;line-height:1.35;min-height:38px">${d}</p><img src="${img(n)}" style="width:360px;border-radius:14px;box-shadow:0 0 0 1px #3a3028"></figure>`).join('')}</body>`;
const p2 = await nav.newPage({ viewport: { width: 1920, height: 900 } });
await p2.setContent(html);
await p2.screenshot({ path: path.join(racine, 'docs/crypte-maquette-sorts.png'), fullPage: true });
await nav.close();
srv.arreter();
console.log('docs/crypte-maquette-sorts.png');
