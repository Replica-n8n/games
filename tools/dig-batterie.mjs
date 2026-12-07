// DIG : ce que coûte chaque écran (Julie, 2026-12-07 : « ma batterie diminue beaucoup quand je joue »).
// Pour chaque écran, sur 4 s : images dessinées par seconde et part du temps où le processeur travaille pour la page.
// node tools/dig-batterie.mjs   (GPU activé : sans lui, les chiffres mentent)
import { fileURLToPath } from 'node:url';
const { chromium, devices } = await import('file:///C:/Users/Julie/Claude - projet 1/vie/trophees-de-vie/node_modules/playwright/index.mjs');
const ici = fileURLToPath(new URL('..', import.meta.url)).split(String.fromCharCode(92)).join('/');
const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const ctx = await nav.newContext({ ...devices['Pixel 7'], viewport: { width: 412, height: 860 } });
const p = await ctx.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message));
await p.goto('file:///' + ici + 'dig/index.html'); await p.waitForTimeout(800);
await p.evaluate(() => { window.__rendus = 0; const r = rendu.render.bind(rendu); rendu.render = (...a) => { window.__rendus++; return r(...a); };
  for (const c of CHAINES) fait[c] = Math.min(longueur(c), 4); });
const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable');
const tache = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
const res = [];
async function mesurer(nom, preparer) {
  await p.evaluate(preparer); await p.waitForTimeout(1200);
  const r0 = await p.evaluate(() => window.__rendus), c0 = await tache(), t0 = Date.now();
  await p.waitForTimeout(4000);
  const r1 = await p.evaluate(() => window.__rendus), c1 = await tache(), s = (Date.now() - t0) / 1000;
  res.push({ écran: nom, 'images/s': Math.round((r1 - r0) / s), 'processeur %': Math.round((c1 - c0) / s * 100) });
}
await mesurer('accueil', () => ouvrirEtagere('accueil'));
await mesurer('galerie', () => ouvrirEtagere('etagere'));
await mesurer('carte Creuser', () => lancer(0));
await mesurer('fouille, doigt levé', () => document.getElementById('go').click());
await mesurer('vitrine (tourne)', () => ouvrirVitrine(1));
await mesurer('scène vivante', () => { fermerVitrine(); ouvrirVitrine(NIV.findIndex((d) => d.id === 'pompei' || (d.vivant && d.chaine === 'pompei'))); });
console.table(res);
await nav.close(); console.log(err.length ? err : 'aucune erreur');
