// Maquette du combat contre le gardien (rien n'est branché au moteur) : on joue un vrai donjon
// jusqu'au gardien, puis on injecte ce qui n'existe pas encore.
//   1. trouver son nom (comme aujourd'hui), il est dans l'ombre ;
//   2. démasqué : il apparaît peint, moitié de vie, trois sceaux à briser ;
//   3. chaque sceau est un mot difficile, le dernier a une lettre imposée (en or) ;
//   4. une erreur : le gardien lance SON pouvoir (Méduse, Sirène, Dragon, Vampire).
// Usage : node tools/crypte/maquette-gardien.mjs
//   ->  docs/crypte-maquette-gardien.png (le déroulé) et docs/crypte-maquette-pouvoirs.png (les quatre pouvoirs)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from '../serveur.mjs';

const ici = path.dirname(fileURLToPath(import.meta.url));
const racine = path.join(ici, '../..');
const tmp = path.join(racine, 'docs/crypte-maquette-gardien');
fs.mkdirSync(tmp, { recursive: true });

const CSS = `
.sceaux{display:flex;gap:14px;justify-content:center;align-items:center}
.sceaux svg{width:44px;height:44px;display:block}
.sceaux .ici svg{filter:drop-shadow(0 0 8px #ff6a3a)}
.cases .c.imposee{background:linear-gradient(#ffe7a0,#e0a840);color:#3a2408;box-shadow:inset 0 0 0 2px #8a5a10}
.cases .c.pierre{background:repeating-linear-gradient(35deg,#0000 0 6px,#0002 6px 7px),radial-gradient(circle at 30% 30%,#c9c4ba,#8a857c 70%);color:#4a463f;
 box-shadow:inset 0 0 0 2px #5a564e,inset 2px 2px 0 #e8e4dc66;text-shadow:0 1px 0 #fff6;position:relative}
.cases .c.pierre::after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,#0000 46%,#3a362f 47% 50%,#0000 51%),linear-gradient(60deg,#0000 62%,#3a362faa 63% 65%,#0000 66%)}
.enigme.brule{position:relative;color:#0000;text-shadow:none;border-radius:6px;min-width:260px;min-height:48px;
 background:radial-gradient(ellipse at 20% 60%,#1a0e08 0 30%,#0000 55%),radial-gradient(ellipse at 70% 40%,#22140a 0 34%,#0000 60%),linear-gradient(#3a2414,#1a0e08);
 box-shadow:0 0 0 2px #ff7a2a55,0 0 18px #ff5a1a88,inset 0 -6px 14px #ff6a1a66}
.enigme.brule::after{content:"";position:absolute;left:6%;right:6%;bottom:-2px;height:14px;
 background:radial-gradient(ellipse at 15% 100%,#ffd060 0 20%,#ff6a1a 34%,#0000 60%),radial-gradient(ellipse at 45% 100%,#ffe080 0 18%,#ff5a10 32%,#0000 58%),radial-gradient(ellipse at 78% 100%,#ffd060 0 22%,#ff6a1a 36%,#0000 62%);filter:blur(.6px)}
.cendre{font:600 13px Inter;color:#ffb070;text-align:center;margin-top:-6px}
.clavier.chant [data-k]{background:linear-gradient(#1e5a6a,#123c48);color:#d8fbff;box-shadow:inset 0 0 0 1.5px #5ad8e8}
.clavier.chant .rang:nth-child(1) [data-k]:nth-child(odd){transform:rotate(-4deg) translateY(-1px)}
.clavier.chant .rang:nth-child(2) [data-k]:nth-child(even){transform:rotate(3deg) translateY(1px)}
.clavier.chant .rang:nth-child(3) [data-k]:nth-child(3n){transform:rotate(-3deg)}
.notes{position:absolute;inset:0;pointer-events:none;z-index:3}
.notes span{position:absolute;font:700 22px serif;color:#9af0ff;text-shadow:0 0 8px #3ad0f0,0 1px 2px #000}
.pouvoir{position:absolute;left:8px;bottom:8px;width:44px;height:44px;display:grid;place-items:center;border-radius:50%;z-index:4}
.pouvoir svg{width:26px;height:26px}
.pouvoir.pierre{background:#5a564ee6;box-shadow:0 0 0 1.5px #d8d2c4,0 0 12px #c8c0b0aa}
.pouvoir.chant{background:#1e5a6ae6;box-shadow:0 0 0 1.5px #9af0ff,0 0 12px #3ad0f0aa}
.pouvoir.feu{background:#7a2a0ae6;box-shadow:0 0 0 1.5px #ffb060,0 0 12px #ff6a1aaa}
.pouvoir.sang{background:#5a0a18e6;box-shadow:0 0 0 1.5px #ff8090,0 0 12px #e02040aa}
.pv i.soin{background:linear-gradient(90deg,#ff7a5c,var(--sang) 72%,#ff3a5a 72%,#ff9aaa)}
.goutte{position:absolute;z-index:4;width:14px;height:18px;pointer-events:none}
.coeurs span.bu{filter:drop-shadow(0 0 4px #ff2040)}
`;

const svgs = {
  pierre: '<svg viewBox="0 0 24 24"><path d="M5 18 L7 9 L12 5 L18 8 L20 17 L13 20 Z" fill="#c9c4ba" stroke="#1c1410" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 9 L12 13 L10 17 M12 13 L16 12" fill="none" stroke="#4a463f" stroke-width="1.4"/></svg>',
  chant: '<svg viewBox="0 0 24 24"><path d="M9 18 V6 L19 4 V15" fill="none" stroke="#d8fbff" stroke-width="2" stroke-linejoin="round"/><ellipse cx="7" cy="18" rx="2.6" ry="2" fill="#d8fbff"/><ellipse cx="17" cy="15.5" rx="2.6" ry="2" fill="#d8fbff"/></svg>',
  feu: '<svg viewBox="0 0 24 24"><path d="M12 3 C13 7 17 8 17 13 A5 5 0 0 1 7 13 C7 10 9 9 9 6 C10 8 11 8 12 3 Z" fill="#ffb060" stroke="#1c1410" stroke-width="1.4"/><path d="M12 11 C13 13 14 13.5 14 15 A2 2 0 0 1 10 15 C10 13.8 11 13 12 11 Z" fill="#fff2b0"/></svg>',
  sang: '<svg viewBox="0 0 24 24"><path d="M12 3 C16 9 18 12 18 15 A6 6 0 0 1 6 15 C6 12 8 9 12 3 Z" fill="#e02040" stroke="#1c1410" stroke-width="1.5"/><ellipse cx="10" cy="14" rx="1.4" ry="2.2" fill="#fff" opacity=".5"/></svg>',
};
/** Un sceau de cire : intact (rune), brisé (fendu, gris) ou à briser (lueur). */
const sceau = (/** @type {'intact'|'brise'|'ici'} */ e) => e === 'brise'
  ? '<span><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="19" fill="#4a3f35" stroke="#1c1410" stroke-width="3"/><path d="M22 5 L26 18 L20 26 L27 34 L23 43" fill="none" stroke="#1c1410" stroke-width="3.5" stroke-linejoin="round"/><path d="M12 16 A13 13 0 0 1 20 11" fill="none" stroke="#7a6a5a" stroke-width="2" stroke-linecap="round"/></svg></span>'
  : `<span class="${e === 'ici' ? 'ici' : ''}"><svg viewBox="0 0 48 48"><path d="M24 3 C30 6 33 4 37 8 C40 12 44 14 44 20 C45 26 42 30 42 34 C40 40 34 41 30 44 C26 46 21 45 17 43 C12 41 7 39 5 33 C3 28 5 23 4 18 C5 12 9 9 14 6 C17 4 20 3 24 3 Z" fill="#a8201a" stroke="#1c1410" stroke-width="3"/><circle cx="24" cy="24" r="12" fill="#c8302a" stroke="#6a1008" stroke-width="2"/><path d="M24 16 V32 M18 20 L24 24 L30 20 M19 30 H29" fill="none" stroke="#ffcdb0" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 14 A14 14 0 0 1 20 9" fill="none" stroke="#ff9a80" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg></span>`;
const rangSceaux = (/** @type {number} */ brises) => `<div class="sceaux">${[0, 1, 2].map((i) => sceau(i < brises ? 'brise' : i === brises ? 'ici' : 'intact')).join('')}</div>`;
/** Les cases d'un sceau : lettres déjà tapées, lettre imposée (or), lettre pétrifiée, case courante. */
const cases = (/** @type {string} */ mot, /** @type {{tape?: number, imposees?: Record<number,string>, pierre?: number}} */ o = {}) =>
  `<div class="cases" style="--n:${mot.length}">${[...mot].map((l, i) => {
    if (o.imposees && o.imposees[i]) return `<button class="c lt imposee">${o.imposees[i]}</button>`;
    if (o.pierre === i) return '<button class="c lt pierre"></button>';
    const tape = i < (o.tape || 0);
    const cur = i === (o.tape || 0);
    return `<button class="c lt ${cur ? 'cur' : 'hl'}">${tape ? l : ''}</button>`;
  }).join('')}</div>`;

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
await page.tap('[data-dif="1"]');
await page.waitForSelector('#voile:not([hidden])');
await page.tap('#carte [data-b="0"]');

// --- on joue le donjon jusqu'au gardien, au doigt
const N = await page.evaluate(() => /** @type {any} */ (window).__crypte.niveau());
const etat = () => page.evaluate(() => /** @type {any} */ (window).__crypte.etat());
async function choisir(/** @type {number} */ k, /** @type {number} */ wi) {
  const m = N.rooms[k].words[wi];
  const [r, c] = m.d === 'H' ? [m.r, m.c - 1] : [m.r - 1, m.c];
  for (let i = 0; i < 2; i++) {
    const s = await etat();
    if (s.sel && s.sel.k === k && s.sel.wi === wi) return;
    await page.tap(`#plateau [data-r="${r}"][data-c="${c}"]`);
  }
}
for (let k = 0; k < N.rooms.length; k++) {
  for (let wi = 0; wi < N.rooms[k].words.length; wi++) {
    if ((await etat()).solved[k][wi]) continue;
    await choisir(k, wi);
    const m = N.rooms[k].words[wi], s = await etat();
    for (let i = 0; i < m.answer.length; i++) {
      const [r, c] = m.d === 'H' ? [m.r, m.c + i] : [m.r + i, m.c];
      if (s.lock[k][r + ',' + c]) continue;
      await page.tap(`[data-k="${m.answer[i]}"]`);
    }
  }
  await page.waitForTimeout(300);
  if (await page.isVisible('#voile:not([hidden])')) await page.tap('#carte [data-b="0"]');
  await page.tap('[data-suite]');
}
await page.waitForTimeout(600);
await page.addStyleTag({ content: CSS });
if (!(await page.$('[data-boss]'))) throw new Error('on n’est pas arrivé devant le gardien');

/** Pose un gardien peint (ombre, normal ou battu) et sa barre de vie. */
const gardien = (/** @type {string} */ nom, /** @type {'ombre'|'normal'|'battu'} */ e, /** @type {number|null} */ pv, soin = false) => page.evaluate(async ([nom, e, pv, soin]) => {
  const D = await import('./ui/dessins.js');
  const b = /** @type {HTMLElement} */ (document.getElementById('bete'));
  b.innerHTML = D.portrait(nom, e) || '';
  b.className = 'bete peinte ' + (e === 'ombre' ? 'ombre' : 'revele');
  const f = D.format(nom); b.style.aspectRatio = f ? String(f) : '';
  const img = b.querySelector('img.peint');
  if (img instanceof HTMLElement && e === 'battu' && D.chute(nom)) img.style.transform = `translateY(${D.chute(nom)}%)`;
  if (img instanceof HTMLImageElement) await img.decode().catch(() => {});
  const c = /** @type {HTMLElement} */ (document.getElementById('cible'));
  c.classList.remove('cache');
  c.innerHTML = `<div class="nom">${e === 'ombre' ? 'Le gardien' : nom}</div>` + (pv == null ? '' : `<div class="pv"><i class="${soin ? 'soin' : ''}" style="width:${pv}%"></i></div>`);
}, [nom, e, pv, soin]);
const bulle = (/** @type {string} */ t, ton = 'mal') => page.evaluate(([t, ton]) => {
  const b = /** @type {HTMLElement} */ (document.getElementById('bulle'));
  b.textContent = t; b.className = 'bulle vu ' + ton;
}, [t, ton]);
const panneau = (/** @type {string} */ html) => page.evaluate((html) => { /** @type {HTMLElement} */ (document.getElementById('plateau')).innerHTML = html; }, html);
const barre = (/** @type {string} */ html) => page.evaluate((html) => { /** @type {HTMLElement} */ (document.getElementById('indice')).innerHTML = html; }, html);
const nettoyer = () => page.evaluate(() => {
  document.querySelectorAll('.pouvoir,.notes,.goutte').forEach((e) => e.remove());
  const cl = /** @type {HTMLElement} */ (document.getElementById('clavier'));
  cl.classList.remove('chant', 'inactif');
  cl.querySelectorAll('[data-k]').forEach((b) => { const k = /** @type {HTMLElement} */ (b).dataset.k || ''; if (k !== '⌫') b.textContent = k; });
  document.querySelectorAll('#coeurs span').forEach((s) => s.classList.remove('bu'));
});
const pouvoir = (/** @type {string} */ sorte) => page.evaluate(([sorte, svg]) => {
  document.getElementById('vue')?.insertAdjacentHTML('beforeend', `<div class="pouvoir ${sorte}">${svg}</div>`);
}, [sorte, svgs[/** @type {keyof typeof svgs} */ (sorte)]]);
const coeurs = (/** @type {number} */ pleins) => page.evaluate(async (pleins) => {
  const D = await import('./ui/dessins.js');
  /** @type {HTMLElement} */ (document.getElementById('coeurs')).innerHTML = [0, 1, 2, 3, 4].map((i) => `<span>${D.coeur(i < pleins)}</span>`).join('');
}, pleins);
const photo = async (/** @type {string} */ n) => (await page.waitForTimeout(350), page.screenshot({ path: path.join(tmp, n + '.png') }));

// Les sceaux de chaque gardien : trois mots difficiles écrits pour lui (le 3e porte une lettre imposée).
const SCEAUX = {
  'Méduse': [['Elle se fige au jardin, sans jamais cligner', 'STATUE'], ['Le miroir poli de Persée', 'BOUCLIER'], ['Coiffure qui siffle', 'SERPENTS', { 3: 'P' }]],
  'Sirène': [['Le marin la redoute, elle le berce', 'MELODIE'], ['Rocher où l’on chante pour perdre les navires', 'ECUEIL'], ['Ce qui reste de l’équipage', 'NAUFRAGE', { 4: 'F' }]],
  'Dragon': [['Il dort dessus, et le compte chaque nuit', 'TRESOR'], ['Ce que l’on souffle, ici, ce n’est pas du vent', 'BRASIER'], ['Armure qu’il porte sur la peau', 'ECAILLES', { 2: 'A' }]],
  'Vampire': [['Il ne la franchit jamais sans y être invité', 'SEUIL'], ['Il y dort le jour, couvercle fermé', 'CERCUEIL'], ['Ce qu’il fuit avant l’aube', 'LUMIERE', { 3: 'I' }]],
};

// ============ Le déroulé, avec Méduse ============
await nettoyer(); await coeurs(5);
await gardien('Méduse', 'ombre', null);
await panneau('<div class="boss"><p class="enigme">Son regard change les hommes en pierre</p><div class="cases" style="--n:6"><button class="c lt cur"></button>' + '<button class="c lt hl"></button>'.repeat(5) + '</div><div class="gemmes"><span>D</span><span>E</span><span>M</span><span>S</span><span>U</span><span>E</span></div></div>');
await barre('<span class="fl">☠</span><span>Son nom</span><span class="nb">6 lettres</span>');
await bulle('Trouvez son nom grâce aux gemmes', 'bien');
await photo('1-nom');

await gardien('Méduse', 'normal', 100);
await panneau(`<div class="boss">${rangSceaux(0)}<p class="enigme">${SCEAUX['Méduse'][0][0]}</p>${cases(SCEAUX['Méduse'][0][1])}</div>`);
await barre('<span class="fl">◆</span><span>Premier sceau</span><span class="nb">6 lettres</span>');
await bulle('Méduse démasquée ! Brisez ses trois sceaux', 'bien');
await photo('2-demasquee');

await gardien('Méduse', 'normal', 66);
await panneau(`<div class="boss">${rangSceaux(1)}<p class="enigme">${SCEAUX['Méduse'][1][0]}</p>${cases(SCEAUX['Méduse'][1][1], { tape: 3 })}</div>`);
await barre('<span class="fl">◆</span><span>Deuxième sceau</span><span class="nb">8 lettres</span>');
await page.evaluate(() => document.getElementById('bulle')?.classList.remove('vu'));
await photo('3-sceau');

const [e3, m3, imp3] = /** @type {[string,string,Record<number,string>]} */ (SCEAUX['Méduse'][2]);
await gardien('Méduse', 'normal', 33);
await panneau(`<div class="boss">${rangSceaux(2)}<p class="enigme">${e3}</p>${cases(m3, { imposees: imp3 })}</div>`);
await barre('<span class="fl">◆</span><span>Dernier sceau</span><span class="nb">8 lettres, une imposée</span>');
await photo('4-dernier');

await gardien('Méduse', 'battu', 0);
await panneau(`<div class="boss"><div class="sceaux">${sceau('brise')}${sceau('brise')}${sceau('brise')}</div><p class="enigme">Méduse est vaincue</p></div>`);
await barre('<span class="fl">◆</span><span>Victoire</span><span class="nb"></span>');
await bulle('Les trois sceaux sont brisés : Méduse est vaincue', 'bien');
await photo('5-victoire');

// ============ Les quatre pouvoirs (sur une erreur) ============
// Méduse pétrifie une lettre déjà tapée : elle devient pierre, il faut la retaper.
await nettoyer(); await coeurs(4);
await gardien('Méduse', 'normal', 66);
await panneau(`<div class="boss">${rangSceaux(1)}<p class="enigme">${SCEAUX['Méduse'][1][0]}</p>${cases(SCEAUX['Méduse'][1][1], { tape: 4, pierre: 1 })}</div>`);
await barre('<span class="fl">◆</span><span>Deuxième sceau</span><span class="nb">8 lettres</span>');
await pouvoir('pierre');
await bulle('Méduse vous regarde : une lettre devient pierre');
await photo('p-meduse');

// Sirène chante : le clavier se mélange jusqu'au prochain sceau.
await nettoyer(); await coeurs(4);
await gardien('Sirène', 'normal', 66);
await panneau(`<div class="boss">${rangSceaux(1)}<p class="enigme">${SCEAUX['Sirène'][1][0]}</p>${cases(SCEAUX['Sirène'][1][1], { tape: 2 })}</div>`);
await barre('<span class="fl">◆</span><span>Deuxième sceau</span><span class="nb">6 lettres</span>');
await page.evaluate(() => {
  const cl = /** @type {HTMLElement} */ (document.getElementById('clavier'));
  cl.classList.add('chant');
  const t = [...cl.querySelectorAll('[data-k]')].filter((b) => /** @type {HTMLElement} */ (b).dataset.k !== '⌫');
  let g = 7; const alea = () => ((g = (g * 16807) % 2147483647) / 2147483647);
  const l = t.map((b) => /** @type {HTMLElement} */ (b).dataset.k);
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  t.forEach((b, i) => { b.textContent = /** @type {string} */ (l[i]); });
  document.getElementById('vue')?.insertAdjacentHTML('beforeend', '<div class="notes">' +
    [[22, 30, '♪', -12], [70, 22, '♫', 10], [28, 58, '♫', 8], [76, 52, '♪', -8], [60, 70, '♪', 14]].map(([x, y, n, r]) => `<span style="left:${x}%;top:${y}%;transform:rotate(${r}deg)">${n}</span>`).join('') + '</div>');
});
await pouvoir('chant');
await bulle('La Sirène chante : le clavier se mélange');
await photo('p-sirene');

// Dragon brûle la définition : il faut trouver le mot sans elle (sa longueur et ses lettres déjà là restent).
await nettoyer(); await coeurs(4);
await gardien('Dragon', 'normal', 66);
await panneau(`<div class="boss">${rangSceaux(1)}<p class="enigme brule">${SCEAUX['Dragon'][1][0]}</p><p class="cendre">La définition est en cendres</p>${cases(SCEAUX['Dragon'][1][1], { tape: 2 })}</div>`);
await barre('<span class="fl">◆</span><span>Deuxième sceau</span><span class="nb">7 lettres</span>');
await pouvoir('feu');
await bulle('Le Dragon crache : la définition brûle');
await photo('p-dragon');

// Vampire boit un cœur et reprend de la vie (la barre remonte).
await nettoyer(); await coeurs(3);
await gardien('Vampire', 'normal', 50, true);
await panneau(`<div class="boss">${rangSceaux(1)}<p class="enigme">${SCEAUX['Vampire'][1][0]}</p>${cases(SCEAUX['Vampire'][1][1], { tape: 3 })}</div>`);
await barre('<span class="fl">◆</span><span>Deuxième sceau</span><span class="nb">8 lettres</span>');
await page.evaluate((goutte) => {
  const c = document.querySelectorAll('#coeurs span')[1];
  if (c) c.classList.add('bu');
  const v = /** @type {HTMLElement} */ (document.getElementById('vue')), r = v.getBoundingClientRect();
  const q = c ? c.getBoundingClientRect() : r;
  [[0.35, 0.3], [0.55, 0.45], [0.7, 0.62]].forEach(([fx, fy]) => {
    const x = q.left - r.left + (r.width / 2 - (q.left - r.left)) * fx * 1.4, y = q.top - r.top + 22 + (r.height * 0.35) * fy;
    v.insertAdjacentHTML('beforeend', `<div class="goutte" style="left:${x}px;top:${y}px">${goutte}</div>`);
  });
}, svgs.sang);
await pouvoir('sang');
await page.evaluate(() => document.getElementById('bulle')?.classList.remove('vu'));
await photo('p-vampire');

// --- planches
const img = (/** @type {string} */ n) => 'data:image/png;base64,' + fs.readFileSync(path.join(tmp, n + '.png')).toString('base64');
const planche = async (/** @type {string[][]} */ ecrans, /** @type {string} */ titre, /** @type {string} */ sortie) => {
  const html = `<body style="margin:0;padding:22px;background:#0c0806;font-family:Inter,sans-serif;color:#e8dcc4">
<h1 style="font:700 26px Cinzel,serif;color:#f0a24a;margin:0 0 16px">${titre}</h1><div style="display:flex;gap:18px">
${ecrans.map(([n, t, d]) => `<figure style="margin:0;width:330px"><h2 style="font:700 19px Cinzel,serif;color:#f0a24a;margin:0 0 4px">${t}</h2><p style="margin:0 0 10px;font-size:14px;line-height:1.35;min-height:57px">${d}</p><img src="${img(n)}" style="width:330px;border-radius:14px;box-shadow:0 0 0 1px #3a3028"></figure>`).join('')}</div></body>`;
  const p = await nav.newPage({ viewport: { width: 22 * 2 + ecrans.length * 348, height: 900 } });
  await p.setContent(html);
  await p.screenshot({ path: path.join(racine, sortie), fullPage: true });
  await p.close();
};
await planche([
  ['1-nom', '1. Son nom', 'Comme aujourd’hui : les gemmes des salles donnent les lettres. Il reste dans l’ombre.'],
  ['2-demasquee', '2. Démasquée', 'Le nom trouvé, le gardien apparaît, vie pleine. Trois sceaux à briser.'],
  ['3-sceau', '3. Les sceaux', 'Chaque sceau est un mot difficile, écrit pour CE gardien. Un sceau brisé = un tiers de sa vie.'],
  ['4-dernier', '4. Dernier sceau', 'Le dernier mot a une lettre imposée (en or) pour aider à finir.'],
  ['5-victoire', '5. Victoire', 'Le troisième sceau brisé, il tombe.'],
], 'Combat du gardien : le déroulé', 'docs/crypte-maquette-gardien.png');
await planche([
  ['p-meduse', 'Méduse pétrifie', 'Sur une erreur, une lettre déjà tapée devient pierre et s’efface : il faut la retaper.'],
  ['p-sirene', 'La Sirène chante', 'Le clavier se mélange jusqu’au prochain sceau brisé.'],
  ['p-dragon', 'Le Dragon brûle', 'La définition part en cendres : il reste la longueur et les lettres déjà posées.'],
  ['p-vampire', 'Le Vampire boit', 'Il prend un cœur et regagne un sixième de sa vie.'],
], 'Combat du gardien : un pouvoir par gardien, lancé sur une erreur', 'docs/crypte-maquette-pouvoirs.png');
await nav.close();
srv.arreter();
fs.rmSync(tmp, { recursive: true, force: true });
console.log('docs/crypte-maquette-gardien.png, docs/crypte-maquette-pouvoirs.png');
