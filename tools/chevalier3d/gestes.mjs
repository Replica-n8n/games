// Le doigt, la pause, la défaite et Rejouer. node gestes.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = await import('playwright');
const CAP = fileURLToPath(new URL('../captures/', import.meta.url)); fs.mkdirSync(CAP, { recursive: true });
const revue = process.argv[2] === 'revue', [L, H, DUREE, TOURS, GR] = revue ? [1200, 760, 0, 1, 7] : [+(process.argv[2] || 412), +(process.argv[3] || 838), +(process.argv[4] || 30), +(process.argv[5] || 1), +(process.argv[6] || 7)];
const rac = fileURLToPath(new URL('../../serpentin/', import.meta.url)), ty = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const s = http.createServer((q, r) => fs.readFile(path.join(rac, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': ty[path.extname(q.url.split('?')[0]) || '.html'] || 'text/plain' }); r.end(d); })); await new Promise((r) => s.listen(0, '127.0.0.1', r));
const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }), p = await nav.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: revue ? 1 : 2 }), err = [];
p.on('pageerror', (e) => err.push(e.message + (e.stack || '').slice(0, 300))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/favicon|status of 404|GPU stall/i.test(m.text())) err.push(m.text().slice(0, 5000)); });
const photo = (n) => p.screenshot({ path: path.join(CAP, `gestes-${n}.png`) });
try {
  await p.goto(`http://127.0.0.1:${s.address().port}/?banc=1&graine=${GR}&muet=1`); await p.waitForFunction(() => window.__essai && !document.getElementById('jouer').disabled, null, { timeout: 25000 }); await p.waitForTimeout(900);

  const dit = (m, ok) => { console.log(ok ? 'ok  ' : 'RATÉ', m); if (!ok) err.push(m); }, lire = () => p.evaluate(() => ({ etat: __essai.etat, x: __essai.P.joueur.x, y: __essai.P.joueur.y, t: __essai.P.temps, fini: __essai.P.fini, fin: !document.getElementById('fin').hidden }));
  await p.click('#jouer'); await p.waitForTimeout(1400); await p.mouse.move(200, 600); await p.mouse.down(); await p.mouse.move(270, 600, { steps: 4 }); const a = await lire(); await p.waitForTimeout(800); const b = await lire(); dit('le doigt vers la droite le fait courir à droite', b.x - a.x > 70 && Math.abs(b.y - a.y) < 10); await photo('manche'); await p.mouse.move(200, 520, { steps: 4 }); await p.waitForTimeout(500); const c = await lire(); dit('puis vers le haut', c.y < b.y - 40); await p.mouse.up(); await p.waitForTimeout(150); const d = await lire(); await p.waitForTimeout(300); const e = await lire(); dit('doigt levé : il s’arrête', Math.hypot(d.x - e.x, d.y - e.y) < 3);
  await p.click('#pause'); const f = await lire(); await photo('pause'); await p.waitForTimeout(400); dit('la pause arrête le temps', (await lire()).t === f.t && f.etat === 'pause'); await p.click('#continuer'); await p.waitForTimeout(300); dit('et il repart', (await lire()).t > f.t);
  await p.evaluate(() => { __essai.tours = 8; }); const t0 = Date.now(); let z; while (Date.now() - t0 < 30000) { z = await lire(); if (z.fin) break; if (z.etat === 'choix') await p.locator('.carte').last().click(); await p.waitForTimeout(40); } await p.waitForTimeout(200); await photo('defaite'); dit(`sans bouger, il perd (à ${Math.round(z.t)} s) et l’écran de fin arrive`, z.fin && !(await p.evaluate(() => __essai.P.gagne)));
  await p.evaluate(() => { __essai.tours = 1; }); await p.click('#rejouer'); await p.waitForTimeout(1500); z = await lire(); dit('Rejouer : partie neuve', z.etat === 'jeu' && z.t < 3 && !z.fini);
} catch (e) { err.push(String(e).slice(0, 500)); await photo('erreur').catch(() => {}); }
console.log(err.length ? [...new Set(err)].slice(0, 6) : 'aucune erreur'); await nav.close(); s.close(); process.exit(err.length ? 1 : 0);
