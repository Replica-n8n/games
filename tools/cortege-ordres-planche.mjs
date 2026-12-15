// Planche des résultats de cortege-ordres.mjs : un graphique par bloc, sur fond clair.
//   node tools/cortege-ordres.mjs --bloc 1 > a.txt … puis
//   node tools/cortege-ordres-planche.mjs a.txt b.txt … → docs/cortege/ordres/planche.png
import { readFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const RE = /^\s{2}(.+?)\s+((?:[KAMC]\d?\s?)+?)\s+aides\s+(\d+)\s+vague ([\d.]+)\s+(référence|([+-][\d.]+) ± ([\d.]+)( \*)?)/;
const blocs = [];
const iS = process.argv.indexOf('--sortie'), SORTIE = iS > 0 ? process.argv[iS + 1] : 'docs/cortege/ordres/planche.png';
for (const f of process.argv.slice(2).filter((a, i, A) => a !== '--sortie' && A[i - 1] !== '--sortie')) {
  let cur = null;
  for (const l of readFileSync(f, 'utf8').split(/\r?\n/)) {
    if (/^\d\. /.test(l)) { cur = { titre: l, lignes: [] }; blocs.push(cur); continue; }
    const m = l.match(RE);
    if (m && cur) cur.lignes.push({ nom: m[1], file: m[2].trim(), aides: +m[3], moy: +m[4], ref: m[5] === 'référence', d: m[6] ? +m[6] : 0, ic: m[7] ? +m[7] : 0, sig: !!m[8] });
  }
}
blocs.sort((a, b) => a.titre.localeCompare(b.titre));

const COUL = { K: '#2f6db5', A: '#2e8b57', M: '#8a4fc0', C: '#b8860b' };
const pastilles = (f) => (f.includes(' ') ? f.split(' ') : [...f]).map((t) => `<span class="p" style="background:${COUL[t[0]]}">${t[0]}${t[1] ? '<sup>' + t[1] + '</sup>' : ''}</span>`).join('');
const MIN = 5, MAX = Math.max(20, Math.ceil(Math.max(...blocs.flatMap((b) => b.lignes.map((r) => r.moy))) + 2)), larg = (v) => ((v - MIN) / (MAX - MIN)) * 100;

const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#f7f4ee;font:15px system-ui,sans-serif;color:#222;padding:24px;width:1100px}
h1{font-size:22px;margin:0 0 4px} .sous{color:#555;margin:0 0 18px}
h2{font-size:17px;margin:20px 0 8px}
.l{display:grid;grid-template-columns:300px 230px 1fr 130px;align-items:center;gap:10px;margin:4px 0}
.p{display:inline-block;width:22px;height:22px;line-height:22px;text-align:center;color:#fff;border-radius:4px;margin-right:2px;font-weight:700;font-size:13px}
.p sup{font-size:9px}
.barre{position:relative;height:20px;background:#e6e0d4;border-radius:3px}
.b{position:absolute;left:0;top:0;bottom:0;background:#9a8f7a;border-radius:3px}
.b.ref{background:#555}.b.plus{background:#2e8b57}.b.moins{background:#c0392b}
.v{position:absolute;right:6px;top:1px;font-weight:600;font-size:13px}
.d{font-variant-numeric:tabular-nums;font-size:14px}.d.s{font-weight:700}
.leg{color:#555;font-size:13px;margin-top:18px}
</style>
<h1>Cortège : l'ordre de la file et le mélange des classes</h1>
<p class="sous">File figée (aucune recrue, aucun échange, partie arrêtée à la vague 70), robot qui esquive, mêmes 200 graines pour chaque file. Barre : vague moyenne atteinte.</p>
${blocs.map((b) => `<h2>${b.titre}</h2>${b.lignes.map((r) => `<div class="l"><div>${r.nom}</div><div>${pastilles(r.file)}</div>
<div class="barre"><div class="b ${r.ref ? 'ref' : r.sig ? (r.d > 0 ? 'plus' : 'moins') : ''}" style="width:${larg(r.moy)}%"></div><span class="v">${r.moy.toFixed(1)}</span></div>
<div class="d ${r.sig ? 's' : ''}">${r.ref ? 'référence' : `${r.d >= 0 ? '+' : ''}${r.d.toFixed(1)} ± ${r.ic.toFixed(1)}`}</div></div>`).join('')}`).join('')}
<p class="leg">Écart à la référence du bloc, en vagues, avec son intervalle à 95 %. En vert ou en rouge : écart sûr (hors du bruit) ; en gris : on ne peut pas le distinguer du hasard.
K chevalier, A archère, M mage, C clerc ; l'exposant est le palier. Échelle des barres : vague ${MIN} à ${MAX}.</p>`;

mkdirSync('docs/cortege/ordres', { recursive: true });
const nav = await chromium.launch();
const p = await nav.newPage({ viewport: { width: 1148, height: 600 } });
await p.setContent(html);
await p.screenshot({ path: SORTIE, fullPage: true });
await nav.close();
console.log(`✓ ${SORTIE} (${blocs.length} blocs, ${blocs.reduce((s, b) => s + b.lignes.length, 0)} files)`);
