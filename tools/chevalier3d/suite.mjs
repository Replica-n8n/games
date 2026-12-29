// La suite des temps, les fondus, le cadran, la pause. node suite.mjs [largeur hauteur]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = await import('playwright');
const CAP = fileURLToPath(new URL('../captures/', import.meta.url)); fs.mkdirSync(CAP, { recursive: true });
const revue = process.argv[2] === 'revue', [L, H, DUREE, TOURS, GR] = revue ? [1200, 760, 0, 1, 7] : [+(process.argv[2] || 412), +(process.argv[3] || 838), +(process.argv[4] || 30), +(process.argv[5] || 1), +(process.argv[6] || 7)];
const rac = fileURLToPath(new URL('../../serpentin/', import.meta.url)), ty = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const s = http.createServer((q, r) => fs.readFile(path.join(rac, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': ty[path.extname(q.url.split('?')[0]) || '.html'] || 'text/plain' }); r.end(d); })); await new Promise((r) => s.listen(0, '127.0.0.1', r));
const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }), p = await nav.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: revue ? 1 : 2 }), err = [];
p.on('pageerror', (e) => err.push(e.message + (e.stack || '').slice(0, 300))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/favicon|status of 404|GPU stall/i.test(m.text())) err.push(m.text().slice(0, 5000)); });
const photo = (n) => p.screenshot({ path: path.join(CAP, `suite${L}-${n}.png`) });
try {
  await p.goto(`http://127.0.0.1:${s.address().port}/?banc=1&graine=${GR}&muet=1`); await p.waitForFunction(() => window.__essai && !document.getElementById('jouer').disabled, null, { timeout: 25000 }); await p.waitForTimeout(900);

  const dit = (m, ok) => { console.log(ok ? 'ok  ' : 'RATÉ', m); if (!ok) err.push(m); }, lire = () => p.evaluate(() => ({ etat: __essai.etat, x: __essai.P.joueur.x, y: __essai.P.joueur.y, t: __essai.P.temps, fini: __essai.P.fini, fin: !document.getElementById('fin').hidden }));
  await p.click('#jouer'); await p.waitForTimeout(1500); await p.click('#pause'); await p.waitForTimeout(200); await photo('menu');
  const cad = await p.evaluate(() => [...document.querySelectorAll('#menu button')].filter((b) => b.offsetWidth).map((b) => b.getBoundingClientRect()).map((r) => [Math.round(r.width), Math.round(r.height), r.top >= 0 && r.bottom <= innerHeight])); dit('boutons de la pause entiers et assez grands ' + JSON.stringify(cad.at(-1)), cad.length === 9 && cad.every((c) => c[0] >= 44 && c[1] >= 44 && c[2]));
  await p.click('#labo-ouvrir'); await p.locator('#temps-essai button', { hasText: 'Neige' }).click(); await p.waitForTimeout(3000); dit('choisir la neige depuis la pause', await p.evaluate(() => __essai.etat === 'jeu' && __essai.P.meteo.nom === 'neige' && /Neige/.test(document.getElementById('cadran').getAttribute('aria-label'))));
  await p.click('#pause'); await p.click('#recommencer'); await p.waitForTimeout(300);
  await p.evaluate(() => { window.__vus = []; window.__an = 0; const P = __essai.P; P.toucher = 0; let c = null; const f = () => { const Q = __essai.P; Q.joueur.invincibleJusqua = 1e9; Q.joueur.coeurs = Q.joueur.coeursMax; if (Q.meteo !== c) { c = Q.meteo; __vus.push([c.nom, Math.round(Q.temps)]); } if (Q.meteoProchaine) __an++; if (__essai.etat === 'choix') document.querySelector('.carte').click(); requestAnimationFrame(f); }; f(); __essai.tours = 5; });
  const t0 = Date.now(), pris = {}; while (Date.now() - t0 < 45000) { const e = await p.evaluate(() => ({ t: __essai.P.temps, n: __essai.P.meteo.nom, a: __essai.P.meteo.avant, f: __essai.P.meteo.fondu })); const c = e.a + '-' + e.n; if (e.f > .3 && e.f < .75 && !pris[c]) { pris[c] = 1; await photo(c); } if (e.t > 146) break; await p.waitForTimeout(50); }
  const vus = await p.evaluate(() => __vus); console.log(JSON.stringify(vus)); dit('les six temps passent dans une partie', new Set(vus.map((v) => v[0])).size === 6); dit('le cadran les annonce', await p.evaluate(() => __an > 5));
} catch (e) { err.push(String(e).slice(0, 500)); await photo('erreur').catch(() => {}); }
console.log(err.length ? [...new Set(err)].slice(0, 6) : 'aucune erreur'); await nav.close(); s.close(); process.exit(err.length ? 1 : 0);
