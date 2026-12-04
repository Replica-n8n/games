import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";
/* toto : MAQUETTE d'un panneau d'état plus petit (vie, ventre, croissance, nutriments).
   Rien n'est branché : chaque variante se pose par-dessus le vrai panneau en jeu.
   Captures tools/captures/toto-maquette-hud-*.png et la planche toto-maquette-hud-planche.png. */
const CAPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "captures");
const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const p = await (await nav.newContext({ ...devices["Pixel 9 landscape"], serviceWorkers: "block" })).newPage();
await p.addInitScript(() => localStorage.setItem("toto-aide", "1"));
await p.goto(srv.base + "toto/"); await p.click("#bNew"); await p.waitForTimeout(600);
await p.evaluate(() => { const E = window.__essais, P = E.P; P.lvl = 9; P.xp = 0; P.nut = { p: 148, f: 86, m: 37, mu: 12 }; P.hp = 1e5; P.inv = 0;
  setInterval(() => { P.hunger = 62; P.hp = 0.71 * 100 * 1.45; P.xp = 300; P.vx = P.vy = 0; }, 30); });
await p.waitForTimeout(1500);
// pictogrammes ajoutés pour la maquette : cœur (vie), estomac (ventre), flèche (croissance)
await p.evaluate(() => { const d = document.querySelector("svg defs") || document.querySelector("svg"); const s = document.querySelector("symbol").parentNode;
  s.insertAdjacentHTML("beforeend", `<symbol id="i-vie" viewBox="0 0 24 24"><path d="M12 21 3.5 12.6A5 5 0 0 1 12 6a5 5 0 0 1 8.5 6.6Z"/></symbol>
  <symbol id="i-ventre" viewBox="0 0 24 24"><path d="M3 12c3-5 8-6 12-4l5-3-1 5c2 3 1 7-3 8-5 1-10 0-13-6Z"/><circle cx="16.5" cy="10.5" r="1.3" fill="#fff"/></symbol>
  <symbol id="i-pousse" viewBox="0 0 24 24"><path d="M12 3 4 12h5v9h6v-9h5Z"/></symbol>`); });
const CSS = {
  A: `#stat{width:150px!important;padding:5px 9px 6px!important}#stg{font-size:16px!important}#lvl{font-size:14px}
      .jauge{grid-template-columns:18px 1fr!important;gap:6px!important;line-height:16px!important}.jauge>span{font-size:0!important}.jauge>span svg{font-size:16px;display:block}
      #nut{gap:0 8px!important;margin-top:2px!important}#mutok{margin:4px -2px 0!important;padding:2px 6px!important}#mutokt{font-size:0!important}#mutokt::after{content:"Muter";font-size:14px}#mutok{white-space:nowrap}#who{white-space:nowrap}`,
  B: `#stat{width:150px!important;padding:5px 9px 6px!important}#stg{font-size:16px!important}
      .jauge{grid-template-columns:18px 1fr!important;gap:6px!important;line-height:16px!important}.jauge>span{font-size:0!important}.jauge>span svg{font-size:16px;display:block}
      #nut{display:none!important}#mutok{margin:4px -2px 0!important;padding:2px 6px!important}#mutokt{font-size:0!important}#mutokt::after{content:"Muter";font-size:14px}#mutok{white-space:nowrap}#who{white-space:nowrap}`,
  C: `#stat{width:auto!important;padding:5px 10px!important;display:flex!important;align-items:center;gap:10px}#who{margin:0!important}#stg{font-size:16px!important}
      .jauge{display:flex!important;align-items:center;gap:5px!important;line-height:16px!important}.jauge>span{font-size:0!important}.jauge>span svg{font-size:16px;display:block}
      .jauge .bar{width:48px}#nut{display:none!important}#mutok{margin:0!important;padding:2px 6px!important}#who{white-space:nowrap}`,
};
const ICONES = ["i-vie", "i-ventre", "i-pousse"];
const VARS = [["0", "Aujourd'hui"], ["A", "A. Plaque fine"], ["B", "B. Jauges seules"], ["C", "C. Bandeau"]];
const imgs = [];
for (const [v] of VARS) {
  await p.evaluate(({ v, CSS, ICONES }) => { let st = document.getElementById("maq"); if (!st) { st = document.createElement("style"); st.id = "maq"; document.head.appendChild(st); } st.textContent = CSS[v] || "";
    const mt = document.getElementById("mutokt"); if (!mt.dataset.mot) mt.dataset.mot = mt.textContent; mt.textContent = CSS[v] ? "Muter" : mt.dataset.mot;
    document.querySelectorAll(".jauge>span").forEach((s, i) => { if (!s.dataset.mot) s.dataset.mot = s.textContent; s.innerHTML = CSS[v] ? `<svg class="pic" role="img" aria-label="${s.dataset.mot}"><use href="#${ICONES[i]}"/></svg>` : s.dataset.mot; }); }, { v, CSS, ICONES });
  await p.waitForTimeout(300); const f = path.join(CAPT, `toto-maquette-hud-${v}.png`); await p.screenshot({ path: f }); imgs.push(f);
  const r = await p.evaluate(() => { const b = document.getElementById("stat").getBoundingClientRect(); return Math.round(b.width) + " × " + Math.round(b.height); }); console.log(v, r);
}
const b64 = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const pl = await (await nav.newContext({ viewport: { width: 1600, height: 760 } })).newPage();
await pl.setContent(`<body style="margin:0;background:#0b1118;font:700 24px system-ui;color:#fff;display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px">${imgs.map((f, i) => `<figure style="margin:0"><div style="padding:4px 2px">${VARS[i][1]}</div><img src="${b64(f)}" style="display:block;width:100%;border-radius:8px"></figure>`).join("")}</body>`);
await pl.screenshot({ path: path.join(CAPT, "toto-maquette-hud-planche.png"), fullPage: true });
await nav.close(); srv.arreter();
