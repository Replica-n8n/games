// DIG : photo d'une trouvaille dégagée, sous un angle. node tools/dig-vue1.mjs <id> <az> <el> [nom]
import { fileURLToPath } from 'node:url';
const { chromium, devices } = await import('file:///C:/Users/Julie/Claude - projet 1/vie/trophees-de-vie/node_modules/playwright/index.mjs');
const ici = fileURLToPath(new URL('..', import.meta.url)).split(String.fromCharCode(92)).join('/');
const [id, az, el, nom] = process.argv.slice(2);
const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const p = await (await nav.newContext({ ...devices['Pixel 7'], viewport: { width: 412, height: 860 } })).newPage();
await p.goto('file:///' + ici + 'dig/index.html'); await p.waitForTimeout(800);
await p.evaluate((id) => { lancer(NIV.findIndex((d) => d.id === id)); document.getElementById('go').click(); document.getElementById('indice').hidden = true; for (const e of [...M.values()]) if (e.t === 'sol' && e.y >= 1) retirer(e); verifierDecouvertes(); majHud(); document.getElementById('sortir').click(); }, id);
await p.waitForTimeout(700); await p.evaluate(([a, e]) => { az = a; el = e; }, [+az, +el]); await p.waitForTimeout(900);
await p.screenshot({ path: ici + 'tools/captures/dig/vue-' + (nom || id) + '.png', clip: { x: 0, y: 150, width: 412, height: 560 } });
await nav.close();
