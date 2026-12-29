// Le démarrage à froid : combien de temps avant de pouvoir jouer, et les images qui figent après « Jouer ». À lancer SEUL.
import { chromium } from 'playwright'; import { servir } from '../serveur.mjs';
const site = await servir(); let rate = 0;
for (const m of ['prairie', 'ile', 'volcan']) { const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }), p = await nav.newPage({ viewport: { width: 412, height: 838 }, deviceScaleFactor: 2 });
  await p.goto(site.jeu + '?muet=1&monde=' + m); await p.waitForFunction(() => window.pret && !document.getElementById('jouer').disabled, null, { timeout: 40000 });
  const r = await p.evaluate(async () => { const n0 = __essai.rendu.info.programs.length, t = Math.round(performance.now()); await new Promise((r) => setTimeout(r, 1500)); const im = []; let a = performance.now(); const d = a; document.getElementById('jouer').click(); await new Promise((ok) => { const f = () => { const n = performance.now(); im.push([Math.round(n - d), Math.round(n - a)]); a = n; n - d > 9000 ? ok() : requestAnimationFrame(f); }; requestAnimationFrame(f); }); return { pret: t, programmes: n0 + ' puis ' + __essai.rendu.info.programs.length, gels: im.filter((i) => i[1] > 100).map((i) => `à ${i[0]} : ${i[1]} ms`), temps: __essai.P.temps.toFixed(1), monde: __essai.monde }; });
  const pire = Math.max(0, ...r.gels.map((g) => +g.match(/: (\d+)/)[1])); if (pire > 400) rate++; console.log(m, JSON.stringify(r)); await nav.close(); }
site.arreter(); process.exit(rate ? 1 : 0);
