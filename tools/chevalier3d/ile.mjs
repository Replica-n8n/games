// L'île : décor, cocotiers, roi crabe et ses vagues. node ile.mjs [largeur hauteur jour|nuit]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = await import('playwright');
const CAP = fileURLToPath(new URL('../captures/', import.meta.url)); fs.mkdirSync(CAP, { recursive: true });
const L = +(process.argv[2] || 412), H = +(process.argv[3] || 838), NUIT = process.argv[4] === 'nuit';
const rac = fileURLToPath(new URL('../../serpentin/', import.meta.url)), ty = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const s = http.createServer((q, r) => fs.readFile(path.join(rac, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': ty[path.extname(q.url.split('?')[0]) || '.html'] || 'text/plain' }); r.end(d); })); await new Promise((r) => s.listen(0, '127.0.0.1', r));
const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }), p = await nav.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: 2 }), err = [];
p.on('pageerror', (e) => err.push(e.message + (e.stack || '').slice(0, 300))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/favicon|status of 404|GPU stall/i.test(m.text())) err.push(m.text().slice(0, 1500)); });
const photo = (n) => p.screenshot({ path: path.join(CAP, `ile${L}${NUIT ? 'n' : ''}-${n}.png`) }), dit = (t, ok) => { console.log((ok ? 'OK   ' : 'RATE ') + t); if (!ok) err.push(t); };
const at = (ms) => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
try {
  await p.goto(`http://127.0.0.1:${s.address().port}/?banc=1&graine=7&muet=1`); await p.waitForFunction(() => window.__essai && !document.getElementById('jouer').disabled, null, { timeout: 25000 }); await at(600);
  if (!NUIT) { await photo('0-prairie'); const c = await ev(() => [...document.querySelectorAll('#titre button')].map((b) => { const q = b.getBoundingClientRect(); return [b.textContent.slice(0, 12), Math.round(q.width), Math.round(q.height), q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth]; })); dit("boutons de l'accueil " + JSON.stringify(c), c.length >= 9 && c.every((x) => x[1] >= 44 && x[2] >= 44 && x[3])); }
  await p.click('.monde[data-monde=ile]'); await at(700); await photo('1-titre'); await p.click('#jouer'); await at(1500);
  await ev((nuit) => { const P = __essai.P; P.duree = 1e6; P.xpProchain = 1e9; __essai.suivre = false; P.changerMeteo(nuit ? 'nuit' : 'beau'); P.meteo.fonduDuree = .01; P.meteo.jusqua = 1e9; P.joueur.invincibleJusqua = 1e9; __essai.A.armes.length = 0; window.vide = () => { P.bestioles.length = P.graines.length = P.objets.length = P.anneaux.length = 0; }; }, NUIT);
  const temps = (n) => ev((n) => { __essai.P.changerMeteo(n); __essai.P.meteo.fonduDuree = .01; __essai.P.meteo.jusqua = 1e9; }, n);
  /* un cocotier au milieu, le héros derrière, à côté, devant */
  const pose = (dx, dy) => ev(([dx, dy]) => { vide(); const P = __essai.P, o = P.obstacles.filter((o) => Math.hypot(o.x, o.y) < 900).sort((a, b) => b.r - a.r)[0]; window.__o = o; P.joueur.x = o.x + dx; P.joueur.y = o.y + dy; const f = (n, x, y) => Object.assign(P.naitre(n) || {}, { x: o.x + x, y: o.y + y }); f('escargot', -150, 40); f('abeille', 130, -120); f('crapaud', 60, -200); for (let i = 0; i < 14; i++) P.graines.push({ x: o.x + Math.cos(i * 2.4) * (50 + i * 9), y: o.y + Math.sin(i * 2.4) * (50 + i * 12), valeur: [1, 2, 5, 16][i % 4], r: 5, attiree: false }); P.objets.push({ sorte: 'coeur', x: o.x - 80, y: o.y - 90, r: 12, ne: P.temps }, { sorte: 'coffre', x: o.x + 100, y: o.y + 50, r: 12, ne: P.temps }); }, [dx, dy]);
  await pose(20, 90); await at(900); await photo('2-devant'); await pose(4, -75); await at(900); await photo('3-derriere'); const v = await ev(() => __o.voir); dit('le cocotier s’efface devant le héros ' + v.toFixed(2), v < .35);
  if (NUIT) { await pose(20, 90); }
  /* solide : on pousse dedans deux secondes */
  { const r = await ev(async () => { vide(); const P = __essai.P, o = __o, j = P.joueur; j.x = o.x - 90; j.y = o.y; Object.assign(__essai.manche, { actif: true, tire: 40, angle: 0, va: 0 }); let m = 1e9; for (let i = 0; i < 60; i++) { await new Promise((r) => requestAnimationFrame(r)); m = Math.min(m, Math.hypot(j.x - o.x, j.y - o.y)); } __essai.manche.actif = false; return [m, o.r + j.rayon]; }); dit('on bute sur le tronc : ' + r.map((x) => x.toFixed(1)).join(' pour '), r[0] >= r[1] - 1.5); }
  await ev(() => { vide(); const j = __essai.P.joueur; j.x = 1250; j.y = -350; }); await at(900); await photo('4-rivage');
  await ev(() => { vide(); const j = __essai.P.joueur; j.x = 0; j.y = 1300; }); await at(700); await photo('5-rivage-sud');
  /* le crabe */
  await ev(() => { vide(); const P = __essai.P; P.joueur.x = 0; P.joueur.y = 60; P.duree = P.temps; }); await p.waitForFunction(() => __essai.P.boss, null, { timeout: 9000 }); await at(500); await photo('6-arrive');
  await ev(() => { const P = __essai.P, b = P.boss; P.bestioles.length = 0; P.bestioles.push(b); b.x = P.joueur.x + 40; b.y = P.joueur.y - 210; b.vie = b.vieMax = 1e5; b.pv = 1e5; b.prochain = P.temps + 2.2; b.vu = P.temps - 5; }); await at(700); await photo('7-marche'); console.log('titre du gardien :', await ev(() => document.getElementById('boss').innerText.trim()));
  await p.waitForFunction(() => __essai.P.boss.etat === 'leve', null, { timeout: 8000 }); await at(560); await photo('8-leve');
  await p.waitForFunction(() => __essai.P.anneaux.length, null, { timeout: 8000 }); await at(90); await photo('9-vague-a'); await at(230); await photo('9-vague-b'); await at(500); await photo('9-vague-c');
  /* la porte dessinée est la vraie : dedans on passe, dehors on est touché */
  const essai = (dehors) => ev(async (dehors) => { const P = __essai.P, b = P.boss, j = P.joueur; P.anneaux.length = 0; b.prochain = P.temps + 50; const a = { x: 0, y: 0, r: 74, touche: false, trou: -1.2, demiTrou: Moteur.REGLAGES.anneauTrou }; b.x = 0; b.y = 500; j.invincibleJusqua = 0; j.coeurs = j.coeursMax; j.x = Math.cos(a.trou + dehors) * 200; j.y = Math.sin(a.trou + dehors) * 200; P.anneaux.push(a); const c = j.coeurs; while (P.anneaux.includes(a) && a.r < 330) await new Promise((r) => requestAnimationFrame(r)); const t = c - j.coeurs; j.invincibleJusqua = 1e9; return t; }, dehors);
  dit('dans la porte, rien', await essai(.45) === 0); dit('à côté de la porte, un cœur', await essai(.85) === 1);
  if (!NUIT) { const scene = async (t, n, plus) => { await temps(t); await pose(-90, 40); if (plus) await ev(plus); await at(t === 'neige' ? 1600 : 800); await photo(n); };
    await scene('neige', '10-neige', () => { const P = __essai.P; P.plaques.push({ x: __o.x + 70, y: __o.y + 110, r: 80, rPlein: 80, i: 1, adherence: .12 }); }); await scene('orage', '11-orage'); await scene('beau', '12-gel', () => { __essai.P.gelJusqua = __essai.P.temps + 6; }); }
} catch (e) { err.push(String(e).slice(0, 500)); await photo('erreur').catch(() => {}); }
console.log(err.length ? [...new Set(err)].slice(0, 6) : 'aucune erreur'); await nav.close(); s.close(); process.exit(err.length ? 1 : 0);
