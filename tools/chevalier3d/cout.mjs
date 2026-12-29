// Ce que coûte chaque partie de l'image, en millisecondes de carte graphique : on retire une chose à la fois. À lancer SEUL. node tools/chevalier3d/cout.mjs [monde]
import { chromium } from 'playwright'; import { servir } from '../serveur.mjs';
const site = await servir(), nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] }), p = await nav.newPage({ viewport: { width: 412, height: 838 }, deviceScaleFactor: 2.6 });
await p.goto(site.jeu + '?banc=1&muet=1&graine=7'); await p.waitForFunction(() => window.pret); console.log(await p.evaluate(() => { const g = __essai.rendu.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
for (const m of process.argv[2] ? [process.argv[2]] : ['prairie', 'ile', 'volcan']) console.log(m, JSON.stringify(await p.evaluate(async (m) => {
  const x = __essai; x.lancer({ ou: m, prepare() { x.P.intouchable = true; x.P.xpProchain = 1e9; x.P.temps = 60; x.P.duree = 1e6; } }); const P = x.P; while (P.bestioles.length < 40) if (!P.naitre('escargot')) break; await new Promise((r) => setTimeout(r, 2500)); x.etat = 'choix';
  const R = x.rendu, g = R.getContext(), px = new Uint8Array(4), cam = x.cam, t = (n = 24) => { const l = []; for (let i = 0; i < n; i++) { const a = performance.now(); R.render(x.scene, cam); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); l.push(performance.now() - a); } l.sort((a, b) => a - b); return +l[n >> 1].toFixed(1); };
  t(8); const o = { finesse: R.getPixelRatio(), tout: t() }; const sans = (n, f, g2) => { f(); t(4); o['sans ' + n] = t(); g2(); };
  sans('ombres', () => { R.shadowMap.autoUpdate = false; }, () => { R.shadowMap.autoUpdate = true; });
  const gros = []; x.scene.traverse((q) => { if ((q.isMesh || q.isInstancedMesh) && q.visible) gros.push(q); }); const l = []; for (const q of gros) { q.visible = false; l.push([q, +(o.tout - t(6)).toFixed(1)]); q.visible = true; } l.sort((a, b) => b[1] - a[1]); o.lourds = l.slice(0, 6).map(([q, c]) => (q.name || q.geometry.type + ':' + q.material.type + (q.count ? 'x' + q.count : '') + (q.geometry.instanceCount ? 'i' + q.geometry.instanceCount : '')) + ' ' + c);
  const r = R.getPixelRatio(); R.setPixelRatio(1); o['netteté 1'] = t(); R.setPixelRatio(r); x.etat = 'jeu'; return o; }, m)));
await nav.close(); site.arreter();
