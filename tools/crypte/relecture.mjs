// Écran de relecture des définitions : node relecture.mjs -> docs/crypte-relecture.html
// Une page autonome (aucun réseau) : chaque mot du pack avec sa définition, rangé par
// ordre alphabétique, et les donjons un par un. On coche ce qui ne va pas, « Copier »
// donne la liste à renvoyer. Un mot refusé va dans donnees/refuses.txt, puis node pack.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url));
const NOM = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile', 4: 'Expert' };
const esc = (/** @type {string} */ t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** @type {Map<string, {clue: string, ou: string[]}>} */
const mots = new Map();
let donjons = '';
for (const d of [1, 2, 3, 4]) {
  const pack = JSON.parse(fs.readFileSync(path.join(ici, `../../crypte/niveaux/pack-${d}.json`), 'utf8'));
  pack.forEach((/** @type {any} */ N, /** @type {number} */ i) => {
    const ou = `${NOM[/** @type {1} */ (d)]} ${i + 1}`;
    donjons += `<section><h3>${ou} · gardien ${N.boss.answer}</h3><p class="en">${esc(N.boss.clue)}</p>`;
    N.rooms.forEach((/** @type {any} */ rm, /** @type {number} */ k) => {
      donjons += `<h4>Salle ${k + 1} · ${rm.monster.name}</h4><div class="g">${rm.rows.map((/** @type {string} */ r) => [...r].map((c) => `<i class="${c === '#' ? 'm' : ''}"></i>`).join('')).join('')}</div><table>`;
      for (const w of rm.words) {
        donjons += `<tr><td>${w.d === 'H' ? '→' : '↓'} ${w.answer}</td><td>${esc(w.clue)}</td></tr>`;
        const m = mots.get(w.answer) || { clue: w.clue, ou: /** @type {string[]} */ ([]) };
        m.ou.push(ou);
        mots.set(w.answer, m);
      }
      donjons += '</table>';
    });
    donjons += '</section>';
  });
}
const lignes = [...mots].sort(([a], [b]) => a.localeCompare(b)).map(([m, v]) =>
  `<label><input type="checkbox" value="${m}"><b>${m}</b><span>${esc(v.clue)}</span><small>${v.ou.length > 1 ? v.ou.length + ' donjons' : v.ou[0]}</small></label>`).join('');
const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Relecture des définitions</title><style>
body{margin:0;font:15px/1.4 system-ui,sans-serif;background:#16110d;color:#efe4d0}
header{position:sticky;top:0;background:#16110dee;padding:10px 14px;border-bottom:1px solid #4a3f34;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
h1{font-size:18px;margin:0;flex:1}button{min-height:44px;padding:0 16px;border-radius:10px;border:0;font-weight:700;background:#e0892b;color:#1a0f06}
.onglets button{background:#2a231d;color:#efe4d0}.onglets button.on{background:#e0892b;color:#1a0f06}
main{padding:10px 14px;max-width:760px;margin:auto}label{display:grid;grid-template-columns:28px 110px 1fr;gap:4px 8px;align-items:center;padding:8px 4px;border-bottom:1px solid #2e2620}
label small{grid-column:3;color:#a8977a;font-size:12px}input{width:22px;height:22px}label:has(input:checked){background:#5a1a1066}
section{border:1px solid #4a3f34;border-radius:12px;padding:10px 12px;margin:12px 0}h3{margin:0 0 4px;color:#f0a24a}.en{margin:0 0 6px;font-style:italic}
h4{margin:12px 0 6px}.g{display:grid;grid-template-columns:repeat(7,14px);gap:1px;margin-bottom:6px}.g i{width:14px;height:14px;background:#efe4d0}.g i.m{background:#4a3f34}
table{border-collapse:collapse;width:100%}td{padding:3px 6px;border-bottom:1px solid #2e2620}td:first-child{white-space:nowrap;font-weight:700;width:120px}
#copie{white-space:pre-wrap;background:#2a231d;padding:8px;border-radius:8px}[hidden]{display:none!important}
</style></head><body><header><h1>Relecture · ${mots.size} mots</h1><span class="onglets"><button class="on" data-o="mots">Mots</button> <button data-o="donjons">Donjons</button></span><button id="copier">Copier les cochés</button></header>
<main><p id="copie" hidden></p><div id="mots">${lignes}</div><div id="donjons" hidden>${donjons}</div></main>
<script>
const cles='crypte-relecture';const vus=new Set(JSON.parse(localStorage.getItem(cles)||'[]'));
for(const c of document.querySelectorAll('input')){c.checked=vus.has(c.value);c.onchange=()=>{c.checked?vus.add(c.value):vus.delete(c.value);localStorage.setItem(cles,JSON.stringify([...vus]))}}
for(const b of document.querySelectorAll('[data-o]'))b.onclick=()=>{for(const x of document.querySelectorAll('[data-o]'))x.classList.toggle('on',x===b);mots.hidden=b.dataset.o!=='mots';donjons.hidden=b.dataset.o!=='donjons'};
copier.onclick=()=>{const t=[...vus].sort().map(m=>m+' : '+document.querySelector('input[value="'+m+'"]').parentElement.querySelector('span').textContent).join('\\n')||'Rien de coché';copie.textContent=t;copie.hidden=false;navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{})};
</script></body></html>`;
fs.writeFileSync(path.join(ici, '../../docs/crypte-relecture.html'), html);
console.log(`docs/crypte-relecture.html : ${mots.size} mots`);
