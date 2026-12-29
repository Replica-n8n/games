// Le gel et les pièces, de jour et au crépuscule, à la distance du jeu. node gel.mjs [largeur hauteur]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = await import('playwright');
const CAP = fileURLToPath(new URL('../captures/', import.meta.url)); fs.mkdirSync(CAP, { recursive: true });
const revue = process.argv[2] === 'revue', [L, H, DUREE, TOURS, GR] = revue ? [1200, 760, 0, 1, 7] : [+(process.argv[2] || 412), +(process.argv[3] || 838), +(process.argv[4] || 30), +(process.argv[5] || 1), +(process.argv[6] || 7)];
const rac = fileURLToPath(new URL('../../serpentin/', import.meta.url)), ty = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const s = http.createServer((q, r) => fs.readFile(path.join(rac, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': ty[path.extname(q.url.split('?')[0]) || '.html'] || 'text/plain' }); r.end(d); })); await new Promise((r) => s.listen(0, '127.0.0.1', r));
const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }), p = await nav.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: revue ? 1 : 2 }), err = [];
p.on('pageerror', (e) => err.push(e.message + (e.stack || '').slice(0, 300))); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/favicon|status of 404|GPU stall/i.test(m.text())) err.push(m.text().slice(0, 5000)); });
const photo = async (n) => {  await p.screenshot({ path: path.join(CAP, `gel${L}-${n}.png`) }); await p.evaluate(() => { __essai.P.joueur.invincibleJusqua = 1e9; }); };
try {
  await p.goto(`http://127.0.0.1:${s.address().port}/?banc=1&graine=${GR}&muet=1`); await p.waitForFunction(() => window.__essai && !document.getElementById('jouer').disabled, null, { timeout: 25000 }); await p.waitForTimeout(900);

  await p.click('#jouer'); await p.waitForTimeout(1600);
  const scene3d = (t) => p.evaluate((t) => { const x = __essai, P = x.P, j = P.joueur; P.temps = t; P.duree = t + 146; P.xp = 0; P.xpNiveau = 0; P.xpProchain = 1e9; document.getElementById('annonce').style.visibility = 'hidden'; P.bestioles.length = P.plaques.length = P.tirs.length = P.toiles.length = P.nuees.length = P.graines.length = P.objets.length = 0; P.gelJusqua = -1; j.x = j.y = 0; j.invincibleJusqua = 1e9; x.A.armes.length = 0; x.A.projectiles.length = 0;
    [['escargot', -110, -130], ['escargot', -60, 100], ['abeille', 120, -60], ['herisson', 40, -190], ['crapaud', -120, 20], ['papillon', 110, 90], ['pissenlit', 130, -250], ['lucane', -50, -290]].forEach(([n, X, Y], i) => { const v = Bestioles.ESPECES[n], q = v.individu; v.individu = false; const b = P.naitre(n); v.individu = q; if (b) Object.assign(b, { x: X, y: Y, angle: Math.atan2(-Y, -X), etatJusqua: 1e9 }); else console.error('pas nee : ' + n); });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 30 + i * 8; P.graines.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 1.25 + 30, valeur: [1, 1, 2, 5, 16][i % 5], r: 5, attiree: false }); } j.aimant = 0; }, t);
  const cas = async (n, f, ms = 450) => { await p.evaluate(f); await p.waitForTimeout(ms); await photo(n); };
  for (const [m, t] of [['jour', 5], ['soir', 160]]) {
    await scene3d(t); await p.waitForTimeout(350); await photo(m + '-1-libre');
    await cas(m + '-2-bloc', () => { __essai.P.gelJusqua = __essai.P.temps + 10; });
    const t0 = await p.evaluate(() => __essai.P.temps), avant = await p.evaluate(() => __essai.P.bestioles.map((b) => [b.x, b.y])); await p.waitForFunction((t) => __essai.P.temps > t + .35, t0, { timeout: 5000 }).catch(() => {}); const apres = await p.evaluate(() => __essai.P.bestioles.map((b) => [b.x, b.y])); const t1 = await p.evaluate(() => __essai.P.temps), ok = t1 - t0 > .3 && avant.length >= 8 && JSON.stringify(avant) === JSON.stringify(apres); console.log(ok ? 'ok  ' : 'RATÉ', m, avant.length, 'bestioles gelées, aucune ne bouge'); if (!ok) err.push('ça bouge');
    await cas(m + '-3-degel', () => { __essai.P.gelJusqua = __essai.P.temps + .1; }, 230);
    await scene3d(t); await cas(m + '-4-sort', () => { const P = __essai.P; P.bestioles.forEach((b, i) => { if (['papillon', 'herisson', 'lucane', 'abeille', 'pissenlit'].includes(b.nom) || i === 0) b.geleJusqua = P.temps + 5; }); });
  }
  await p.evaluate(() => { const P = __essai.P; P.bestioles.length = 0; P.temps = 5; P.invoquerBoss && P.invoquerBoss(); }); await p.waitForTimeout(1600);
  await cas('reine', () => { const P = __essai.P, b = P.bestioles.find((q) => q.espece.boss); if (b) { b.x = 0; b.y = -150; P.geler(b, 3); } else console.error('pas de reine'); }, 500);
  await cas('reine-bloc', () => { __essai.P.gelJusqua = __essai.P.temps + 5; });
} catch (e) { err.push(String(e).slice(0, 500)); await photo('erreur').catch(() => {}); }
console.log(err.length ? [...new Set(err)].slice(0, 6) : 'aucune erreur'); await nav.close(); s.close(); process.exit(err.length ? 1 : 0);
