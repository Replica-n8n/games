// Le piège : ouvert, fermé tout seul, bestiole qui approche, morsure, puis sa carte. node piege.mjs [largeur hauteur]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = await import('playwright');
const CAP = fileURLToPath(new URL('../captures/', import.meta.url)); fs.mkdirSync(CAP, { recursive: true });
const L = +(process.argv[2] || 412), H = +(process.argv[3] || 838), rac = fileURLToPath(new URL('../../serpentin/', import.meta.url)), ty = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const s = http.createServer((q, r) => fs.readFile(path.join(rac, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': ty[path.extname(q.url.split('?')[0]) || '.html'] || 'text/plain' }); r.end(d); })); await new Promise((r) => s.listen(0, '127.0.0.1', r));
const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }), p = await nav.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: 2 }), err = [];
p.on('pageerror', (e) => err.push(e.message + (e.stack || '').slice(0, 300))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/favicon|status of 404|GPU stall/i.test(m.text())) err.push(m.text().slice(0, 900)); });
const photo = (n) => p.screenshot({ path: path.join(CAP, `piege${L}-${n}.png`) }), at = (ms) => p.waitForTimeout(ms);
try {
  await p.goto(`http://127.0.0.1:${s.address().port}/?banc=1&graine=7&muet=1`); await p.waitForFunction(() => window.__essai && !document.getElementById('jouer').disabled, null, { timeout: 25000 }); 
  await p.click('#jouer'); await at(900);
  await p.evaluate(() => { const P = __essai.P, A = __essai.A; P.xpProchain = 1e9; P.joueur.invincibleJusqua = 1e9; for (const b of P.bestioles) b.x += 5000; A.armes.length = 0; A.donner('trappe'); });
  const clip = { x: L / 2 - 130, y: H / 2 - 120, width: 260, height: 240 }, gros = (n) => p.screenshot({ path: path.join(CAP, `piege${L}-${n}.png`), clip });
  /* on marche pour en semer trois */
  await p.keyboard.down('ArrowRight'); await at(1500); await p.keyboard.up('ArrowRight'); await photo('semes');
  for (let i = 0; i < 6; i++) { await gros('repos' + i); await at(180); }
  const r = await p.evaluate(async () => { const P = __essai.P, A = __essai.A, l = A.projectiles.filter((q) => q.forme === 'trappe'); return { poses: l.length, r: l[0] && l[0].r }; }); console.log(JSON.stringify(r));
  await p.evaluate(() => { const P = __essai.P, A = __essai.A, q = A.projectiles.filter((v) => v.forme === 'trappe').pop(); let b = P.bestioles.find((v) => v.nom === 'escargot') || P.bestioles[0]; window.__b = b; b.x = q.x - 95; b.y = q.y; b.pv = b.vie = 30; q.vie = 6; });
  for (let i = 0; i < 9; i++) { await gros('mord' + i); await at(90); }
  console.log(JSON.stringify(await p.evaluate(() => ({ restent: __essai.A.projectiles.filter((v) => v.forme === 'trappe').length }))));
  await p.evaluate(() => { for (let i = 0; i < 60 && !document.querySelector('.clac'); i++) { __essai.etat = 'jeu'; __essai.choisir(); } }); for (const i of [0, 1, 2]) { await photo('carte' + i); await at(420); }
} catch (e) { err.push(String(e).slice(0, 500)); await photo('erreur').catch(() => {}); }
console.log(err.length ? [...new Set(err)].slice(0, 6) : 'aucune erreur'); await nav.close(); s.close(); process.exit(err.length ? 1 : 0);
