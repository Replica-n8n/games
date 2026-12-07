// DIG : de quel côté la galerie montre chaque trouvaille (Julie, 2026-12-07 : « certaines scènes tournent le dos »).
// Pour chaque trouvaille : sa vignette actuelle (encadrée), puis 8 autres côtés numérotés 0 à 7 (az = n × 45°).
// node tools/dig-cotes.mjs [id,id,...]   → tools/captures/dig/cotes-<n>.png (12 trouvailles par planche)
import { fileURLToPath } from 'node:url';
const { chromium } = await import('file:///C:/Users/Julie/Claude - projet 1/vie/trophees-de-vie/node_modules/playwright/index.mjs');
const ici = fileURLToPath(new URL('..', import.meta.url)).split(String.fromCharCode(92)).join('/');
const ids = process.argv[2] ? process.argv[2].split(',') : null;
const nav = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const p = await (await nav.newContext({ viewport: { width: 1500, height: 900 } })).newPage();
await p.goto('file:///' + ici + 'dig/index.html'); await p.waitForTimeout(800);
const lignes = await p.evaluate((ids) => {
  const out = [];
  NIV.forEach((d, i) => {
    if (ids && !ids.includes(d.id)) return;
    const az0 = d.azFin, imgs = [];
    d.img = null; imgs.push(vignette(i));
    for (let n = 0; n < 8; n++) { d.img = null; d.azFin = n * Math.PI / 4; imgs.push(vignette(i)); }
    d.azFin = az0; d.img = null;
    out.push({ id: d.id, nom: d.nom, az: az0 === undefined ? 'défaut' : (+az0).toFixed(2), imgs });
  });
  return out;
}, ids);
for (let k = 0; k * 12 < lignes.length; k++) {
  const part = lignes.slice(k * 12, k * 12 + 12);
  await p.setContent(`<body style="margin:0;font:12px sans-serif;background:#efe6d6">${part.map((l) => `<div style="display:flex;align-items:center;gap:2px;border-bottom:1px solid #c8b898">
    <div style="width:110px;padding:2px"><b>${l.nom}</b><br>${l.id}<br>az ${l.az}</div>
    ${l.imgs.map((s, j) => `<div style="position:relative"><img src="${s}" style="width:150px;height:137px;display:block;${j === 0 ? 'outline:3px solid #c0392b;outline-offset:-3px' : ''}"><span style="position:absolute;left:3px;top:1px;font-weight:bold">${j === 0 ? 'actuel' : j - 1}</span></div>`).join('')}</div>`).join('')}</body>`);
  await p.setViewportSize({ width: 1500, height: 140 * part.length + 4 });
  await p.screenshot({ path: ici + `tools/captures/dig/cotes-${k + 1}.png`, fullPage: true });
}
console.log(lignes.length + ' trouvailles, ' + Math.ceil(lignes.length / 12) + ' planches');
await nav.close();
