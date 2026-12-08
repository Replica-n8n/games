// DIG : combien de temps le menu met à changer d'écran (Julie, 2026-12-07 : « 5-6 secondes avant de changer d'écran »).
// Partie bien avancée, page fraîche (aucune vignette en mémoire) : on touche chaque entrée de l'accueil et on mesure
// quand la nouvelle vue est À L'ÉCRAN (première image peinte après le toucher), puis quand toutes ses vignettes sont là.
// node tools/dig-menu-vitesse.mjs   (processeur ralenti 4 fois, comme un téléphone ; GPU activé)
import { fileURLToPath } from 'node:url';
const { chromium, devices } = await import('file:///C:/Users/Julie/Claude - projet 1/vie/trophees-de-vie/node_modules/playwright/index.mjs');
const ici = fileURLToPath(new URL('..', import.meta.url)).split(String.fromCharCode(92)).join('/');
const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const ctx = await nav.newContext({ ...devices['Pixel 7'], viewport: { width: 412, height: 860 } });
const p = await ctx.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message));
await p.goto('file:///' + ici + 'dig/index.html'); await p.waitForTimeout(500);
await p.evaluate(() => { for (const c of CHAINES) fait[c] = longueur(c); for (const d of NIV) if (d.libre) libresFaits.add(d.id); sauver(); });
const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const res = []; let pire = 0;
for (const vue of ['chaines', 'libres', 'etagere']) {
  await p.reload(); await p.waitForFunction(() => !document.getElementById('etagere').hidden); await p.waitForTimeout(600);
  const r = await p.evaluate((vue) => new Promise((ok) => {
    const sec = document.querySelector(`#etagere section[data-vue="${vue}"]`), t0 = performance.now();
    const b = document.querySelector(`#etagere [data-aller="${vue}"]`); setTimeout(() => b.click(), 0);
    let vu = 0; const pret = () => [...sec.querySelectorAll('img')].every((i) => i.complete && i.naturalWidth);
    const suivre = () => { const t = performance.now() - t0;
      if (!vu && !sec.hidden) vu = t;
      if (vu && pret() && sec.querySelectorAll('img').length) return ok({ vu: Math.round(vu), images: Math.round(t), n: sec.querySelectorAll('img').length });
      if (t > 30000) return ok({ vu: Math.round(vu), images: -1 });
      requestAnimationFrame(suivre); };
    requestAnimationFrame(suivre); }), vue);
  res.push({ vue, 'écran visible (ms)': r.vu, 'toutes les vignettes (ms)': r.images, vignettes: r.n }); pire = Math.max(pire, r.vu);
}
console.table(res); console.log(err.length ? err : 'aucune erreur');
await nav.close(); process.exit(pire > 500 || err.length ? 1 : 0);
