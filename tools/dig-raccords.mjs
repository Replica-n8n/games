// DIG : la planche des raccords. Pour chaque expédition, ses quatre trouvailles côte à côte (vitrines de dig-vues.mjs,
// recadrées sur le bloc), pour juger si chacune s'intègre dans la suivante (Julie, 2026-12-06 : « les scènes 1 à 3 ne
// s'intègrent pas dans la 4 »). node tools/dig-raccords.mjs [chaîne…] → tools/captures/dig/raccords-<chaîne>.png
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const { chromium } = await import('file:///C:/Users/Julie/Claude - projet 1/vie/trophees-de-vie/node_modules/playwright/index.mjs');
const ici = fileURLToPath(new URL('..', import.meta.url)).split(String.fromCharCode(92)).join('/');
const N = (await import('file:///' + ici + 'dig/modeles.js')).default;
const chaines = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(N.CHAINES);
const nav = await chromium.launch(); const p = await nav.newPage({ viewport: { width: 1600, height: 560 } });
for (const c of chaines) {
  const niv = N.filter((d) => d.chaine === c);
  const img = (id, s) => 'data:image/png;base64,' + readFileSync(ici + `tools/captures/dig/vue-${id}-${s}.png`).toString('base64');
  const cases = niv.map((d, i) => `<figure><div class="v"><img src="${img(d.id, 'vitrine')}"></div><figcaption>${i + 1}. ${d.nom}${d.mini ? ` <small>(contient ${niv[i - 1].nom}, 1/${d.mini.k})</small>` : ''}</figcaption></figure>`).join('');
  await p.setContent(`<style>body{margin:0;background:#f4ead8;font:600 20px system-ui;display:flex;gap:8px;padding:8px}figure{margin:0;width:392px}.v{height:500px;overflow:hidden}.v img{width:392px;margin-top:-140px}figcaption{text-align:center}small{font-weight:400;color:#6a5a48}</style>${cases}`);
  await p.waitForTimeout(300); await p.screenshot({ path: ici + `tools/captures/dig/raccords-${c}.png` });
}
await nav.close(); console.log('planches :', chaines.join(', '));
