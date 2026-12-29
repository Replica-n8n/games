// Chaque temps a la distance du jeu, avec et sans gel. node meteo.mjs [largeur hauteur]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = await import('playwright');
const CAP = fileURLToPath(new URL('../captures/', import.meta.url)); fs.mkdirSync(CAP, { recursive: true });
const revue = process.argv[2] === 'revue', [L, H, DUREE, TOURS, GR] = revue ? [1200, 760, 0, 1, 7] : [+(process.argv[2] || 412), +(process.argv[3] || 838), +(process.argv[4] || 30), +(process.argv[5] || 1), +(process.argv[6] || 7)];
const rac = fileURLToPath(new URL('../../serpentin/', import.meta.url)), ty = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const s = http.createServer((q, r) => fs.readFile(path.join(rac, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': ty[path.extname(q.url.split('?')[0]) || '.html'] || 'text/plain' }); r.end(d); })); await new Promise((r) => s.listen(0, '127.0.0.1', r));
const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }), p = await nav.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: revue ? 1 : 2 }), err = [];
p.on('pageerror', (e) => err.push(e.message + (e.stack || '').slice(0, 300))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/favicon|status of 404|GPU stall/i.test(m.text())) err.push(m.text().slice(0, 5000)); });
const photo = async (n) => {  await p.screenshot({ path: path.join(CAP, `met${L}-${n}.png`) }); await p.evaluate(() => { __essai.P.joueur.invincibleJusqua = 1e9; }); };
try {
  await p.goto(`http://127.0.0.1:${s.address().port}/?banc=1&graine=${GR}&muet=1`); await p.waitForFunction(() => window.__essai && !document.getElementById('jouer').disabled, null, { timeout: 25000 }); await p.waitForTimeout(900);

  await p.click('#jouer'); await p.waitForTimeout(1600);
  const scene3d = (t) => p.evaluate((t) => { const x = __essai, P = x.P, j = P.joueur; P.temps = t; P.duree = t + 146; P.xp = 0; P.xpNiveau = 0; P.xpProchain = 1e9; document.getElementById('annonce').style.visibility = 'hidden'; P.bestioles.length = P.plaques.length = P.tirs.length = P.toiles.length = P.nuees.length = P.graines.length = P.objets.length = 0; P.gelJusqua = -1; j.x = j.y = 0; j.invincibleJusqua = 1e9; x.A.armes.length = 0; x.A.projectiles.length = 0;
    [['escargot', -110, -130], ['escargot', -60, 100], ['abeille', 120, -60], ['herisson', 40, -190], ['crapaud', -120, 20], ['papillon', 110, 90], ['pissenlit', 130, -250], ['lucane', -50, -290]].forEach(([n, X, Y], i) => { const v = Bestioles.ESPECES[n], q = v.individu; v.individu = false; const b = P.naitre(n); v.individu = q; if (b) Object.assign(b, { x: X, y: Y, angle: Math.atan2(-Y, -X), etatJusqua: 1e9 }); else console.error('pas nee : ' + n); });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 30 + i * 8; P.graines.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 1.25 + 30, valeur: [1, 1, 2, 5, 16][i % 5], r: 5, attiree: false }); } j.aimant = 0; }, t);
  const cas = async (n, f, ms = 450) => { await p.evaluate(f); await p.waitForTimeout(ms); await photo(n); };

  const ciel = async (n) => { await scene3d(5); await p.evaluate((n) => { const P = __essai.P; __essai.suivre = false; P.meteoProchaine = null; P.changerMeteo('beau'); P.meteo.fonduDuree = .01; P.changerMeteo(n); P.meteo.fonduDuree = .01; P.meteo.jusqua = 1e9; P.plaques.length = 0; if (n === 'neige') P.plaques.push({ x: 60, y: 190, r: 90, rPlein: 90, i: 1, adherence: .12 }, { x: -130, y: -60, r: 70, rPlein: 70, i: 3, adherence: .12 }); }, n); await p.waitForTimeout(1900); };
  for (const n of (process.argv[4] || 'beau,nuageux,pluie,orage,neige,nuit').split(',')) {
    await ciel(n);
    if (n === 'orage') { await p.evaluate(() => { const P = __essai.P; P.foudres.push({ x: 110, y: 230, rayon: 95, tombe: P.temps + 1, frappee: false }); }); await p.waitForTimeout(560); await photo('orage'); await p.waitForFunction(() => __essai.P.foudres.some((f) => f.frappee), null, { polling: 'raf' }); await photo('foudre'); await scene3d(5); await p.waitForTimeout(400); } else await photo(n);
    await p.evaluate(() => { const P = __essai.P; P.foudres.length = 0; P.gelJusqua = P.temps + 10; }); await p.waitForTimeout(500); await photo(n + '-gel');
  }
} catch (e) { err.push(String(e).slice(0, 500)); await photo('erreur').catch(() => {}); }
console.log(err.length ? [...new Set(err)].slice(0, 6) : 'aucune erreur'); await nav.close(); s.close(); process.exit(err.length ? 1 : 0);
