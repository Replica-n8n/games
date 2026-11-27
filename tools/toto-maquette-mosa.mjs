import { chromium, devices } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servir } from "./serveur.mjs";

/* toto : MAQUETTE du mosasaure, gardée pour l'histoire (dans le jeu depuis toto-1.23.0,
   `drawMosa`, sans masques : ils coûtaient 12 images/s). Le mosasaure, dessiné d'après
   les images de référence (Google Images, 2026-11-26) : long corps d'anguille, tête de
   crocodile allongée aux dents coniques, quatre palettes natatoires (celles de devant
   plus grandes), queue terminée par un croissant tourné vers le BAS, dos sombre et
   ventre clair, pas de vraie dorsale (une crête d'écailles). Il ondule comme une
   anguille. Taille : entre la requin au niveau 20 (L 185) et le mégalodon (L 1080).
   `node tools/toto-maquette-mosa.mjs` ; captures tools/captures/toto-mosa-*.png. */
const HERE = path.dirname(fileURLToPath(import.meta.url));
const CAPT = path.join(HERE, "captures");
const srv = await servir();
const nav = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const ctxN = await nav.newContext({ ...devices["Pixel 9 landscape"], deviceScaleFactor: 2, serviceWorkers: "block" });
const p = await ctxN.newPage();
const erreurs = []; p.on("pageerror", (e) => erreurs.push(e.message));

const MAQUETTE = (() => {
  window.__mosa = null; window.__megaVu = null;
  const MOSA = { dos: "#33423f", flanc: "#5d6f62", ventre: "#d8cfb5", gorge: "#cbc2a6", trait: "rgba(10,16,22,.78)" };
  // l'épaisseur du corps, dessus et dessous, le long de la colonne (s = 0 au museau, 1 au bout)
  const EP = [[.15, .046, .04], [.22, .056, .054], [.32, .064, .064], [.44, .065, .066], [.56, .056, .054], [.68, .042, .038], [.8, .028, .024], [.9, .018, .015], [.95, .013, .011]];
  const ep = (s) => { let i = 0; while (i < EP.length - 2 && s > EP[i + 1][0]) i++; const [a, t0, b0] = EP[i], [b, t1, b1] = EP[i + 1], u = Math.min(1, Math.max(0, (s - a) / (b - a))), k = u * u * (3 - 2 * u); return [t0 + (t1 - t0) * k, b0 + (b1 - b0) * k]; };
  function drawMosa(L, t) { const lw = Math.max(1.5, L * .005), om = reduit.matches ? 0 : t * 2.4;
    // la colonne : la tête reste droite, l'ondulation grandit vers la queue
    const col = (s) => { const A = .05 * Math.pow(Math.max(0, s - .2), 1.5); return [(.5 - s) * L, A * Math.sin(6.5 * s - om) * L]; };
    const ang = (s) => { const [x0, y0] = col(s - .005), [x1, y1] = col(s + .005); return Math.atan2(y0 - y1, x0 - x1); };
    const bord = (s, cote) => { const [x, y] = col(s), a = ang(s), [h, b] = ep(s), d = cote < 0 ? -h : b; return [x - Math.sin(a) * d * L, y + Math.cos(a) * d * L]; };
    const corps = new Path2D(); const N = 46;
    for (let i = 0; i <= N; i++) { const s = .15 + (.8 * i) / N, [x, y] = bord(s, -1); i ? corps.lineTo(x, y) : corps.moveTo(x, y); }
    for (let i = N; i >= 0; i--) { const s = .15 + (.8 * i) / N, [x, y] = bord(s, 1); corps.lineTo(x, y); } corps.closePath();
    // la nageoire de queue : un croissant, le grand lobe vers le bas
    const [qx, qy] = col(.95), qa = ang(.95), queue = new Path2D();
    { const c = Math.cos(qa), sn = Math.sin(qa), P = (x, y) => [qx + (x * c - y * sn) * L, qy + (x * sn + y * c) * L];
      queue.moveTo(...P(.03, -.012)); queue.quadraticCurveTo(...P(-.03, -.03), ...P(-.075, -.065)); queue.quadraticCurveTo(...P(-.05, -.02), ...P(-.045, .0));
      queue.quadraticCurveTo(...P(-.07, .07), ...P(-.13, .15)); queue.quadraticCurveTo(...P(-.03, .08), ...P(.03, .012)); queue.closePath(); }
    // les palettes : devant (grandes) et derrière, celle du côté lointain plus sombre et un peu décalée
    const palette = (s, lon, larg, ph) => { const [x0, y0] = bord(s, 1), [cx0, cy0] = col(s), x = x0 + (cx0 - x0) * .35, y = y0 + (cy0 - y0) * .35, a = ang(s) - .6 + (reduit.matches ? 0 : Math.sin(t * 2.2 + ph) * .28), c = Math.cos(a), sn = Math.sin(a), P = (u, v) => [x + (-u * c - v * sn) * L, y + (-u * sn + v * c) * L];
      const f = new Path2D(); f.moveTo(...P(-.02, -.01)); f.bezierCurveTo(...P(.03, larg), ...P(lon * .7, larg * 1.1), ...P(lon, larg * .25)); f.bezierCurveTo(...P(lon * .8, -larg * .2), ...P(.04, -larg * .5), ...P(.02, -.015)); f.closePath(); return f; };
    const pAvLoin = palette(.31, .19, .045, 1.4), pArLoin = palette(.59, .12, .032, 2.6), pAv = palette(.28, .22, .052, 0), pAr = palette(.56, .14, .036, 1.2);
    // la tête : longue, basse, le crâne plat, l'œil haut et en arrière, la gueule entrouverte
    const [nx, ny] = col(.17), na = ang(.17), cn = Math.cos(na), snn = Math.sin(na), K = 1.22, H = (x, y) => [nx + (x * cn - y * snn) * L * K, ny + (x * snn + y * cn) * L * K];
    const crane = new Path2D(); crane.moveTo(...H(-.03, -.052)); crane.bezierCurveTo(...H(.03, -.07), ...H(.09, -.066), ...H(.13, -.05)); crane.bezierCurveTo(...H(.17, -.038), ...H(.22, -.026), ...H(.245, -.012));
    crane.quadraticCurveTo(...H(.257, -.002), ...H(.246, .006)); crane.lineTo(...H(.06, .014)); crane.quadraticCurveTo(...H(.02, .02), ...H(-.03, .03)); crane.closePath();
    /* la mâchoire du bas : profonde, articulée sous l'œil, elle s'ouvre lentement (gueule
       assez grande pour avaler la requin) */
    const g = reduit.matches ? .3 : .28 + .08 * Math.sin(t * .9), hx = .035, hy = .018, cg = Math.cos(g), sg = Math.sin(g);
    const J = (x, y) => H(hx + (x - hx) * cg - (y - hy) * sg, hy + (x - hx) * sg + (y - hy) * cg);
    const machoire = new Path2D(); machoire.moveTo(...J(.0, .02)); machoire.lineTo(...J(.238, .016)); machoire.quadraticCurveTo(...J(.25, .024), ...J(.236, .034));
    machoire.bezierCurveTo(...J(.18, .044), ...J(.1, .054), ...J(.03, .064)); machoire.quadraticCurveTo(...J(-.03, .066), ...J(-.05, .04)); machoire.closePath();
    const gorge = new Path2D(); gorge.moveTo(...J(.1, .052)); gorge.quadraticCurveTo(...H(.02, .1), ...bord(.25, 1)); gorge.lineTo(...bord(.17, 1)); gorge.lineTo(...H(-.03, .03)); gorge.lineTo(...J(-.02, .05)); gorge.closePath();
    const gueule = new Path2D(); gueule.moveTo(...H(.246, .006)); gueule.lineTo(...H(.06, .014)); gueule.lineTo(...H(hx, hy)); gueule.lineTo(...J(.0, .02)); gueule.lineTo(...J(.238, .016)); gueule.closePath();
    // 1. le côté lointain, plus sombre, derrière tout
    ctx.fillStyle = "#26312e"; ctx.fill(pAvLoin); ctx.fill(pArLoin); ctx.strokeStyle = MOSA.trait; ctx.lineWidth = lw; ctx.stroke(pAvLoin); ctx.stroke(pArLoin);
    // 2. le contour extérieur, puis les masses par-dessus : un seul trait autour de la bête
    silhouette([queue, corps, crane, machoire, gorge, pAv, pAr], MOSA.trait, lw);
    ctx.fillStyle = degradeV(-L * .08, L * .05, [[0, MOSA.dos], [1, MOSA.flanc]]); ctx.fill(queue);
    ctx.fillStyle = "#3a0a0e"; ctx.fill(gueule); ctx.save(); ctx.clip(gueule); ctx.strokeStyle = "#7c2328"; ctx.lineWidth = L * .012; ctx.beginPath(); ctx.moveTo(...J(.0, .02)); ctx.lineTo(...J(.238, .016)); ctx.stroke(); ctx.strokeStyle = "#6a1c20"; ctx.beginPath(); ctx.moveTo(...H(.06, .014)); ctx.lineTo(...H(.246, .006)); ctx.stroke(); ctx.restore();
    const gc = degradeV(-L * .07, L * .07, [[0, MOSA.dos], [.5, MOSA.flanc], [.74, MOSA.ventre], [1, MOSA.ventre]]); ctx.fillStyle = gc; ctx.fill(corps);
    ctx.fillStyle = gc; ctx.fill(crane); ctx.fillStyle = MOSA.ventre; ctx.fill(gorge);
    ctx.fillStyle = degradeV(J(.1, .02)[1] - L * .01, J(.1, .06)[1], [[0, MOSA.flanc], [.45, MOSA.gorge], [1, MOSA.ventre]]); ctx.fill(machoire);
    // 3. le dessin du corps : la coupure ondulée dos/ventre, des bandes sombres, des taches, la crête d'écailles
    /* l'ombre du dos, sur le corps puis sur la tête SANS le corps (leurs contours tournent en sens
       contraire : réunis, leur recouvrement sortait du masque et faisait une tache claire) */
    const ombreDos = () => {
    ctx.fillStyle = MOSA.dos; ctx.globalAlpha = .55; ctx.beginPath(); ctx.moveTo(L * .7, L * .016); for (let i = 0; i <= 40; i++) { const s = .15 + .8 * i / 40, [x, y] = col(s), a = ang(s), d = (.014 + Math.sin(s * 40) * .005) * L; ctx.lineTo(x - Math.sin(a) * d, y + Math.cos(a) * d); }
    ctx.lineTo(-L, -L); ctx.lineTo(L, -L); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    };
    ctx.save(); ctx.clip(corps); ombreDos(); ctx.restore();
    ctx.save(); ctx.clip(crane); const hors = new Path2D(); hors.rect(-2 * L, -2 * L, 4 * L, 4 * L); hors.addPath(corps); ctx.clip(hors, "evenodd"); ombreDos(); ctx.restore();
    ctx.save(); ctx.clip(corps);
    ctx.strokeStyle = "rgba(20,28,26,.35)"; ctx.lineCap = "round"; for (let k = 0; k < 11; k++) { const s = .24 + k * .062, [x, y] = bord(s, -1), a = ang(s), l = ep(s)[0] * L * .75; ctx.lineWidth = L * .012 * (1 - k * .05); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.sin(a) * -l + Math.cos(a) * L * .012, y + Math.cos(a) * -l + Math.sin(a) * L * .012); ctx.stroke(); }
    ctx.fillStyle = "rgba(225,220,195,.16)"; for (let k = 0; k < 26; k++) { const s = .2 + hash(k * 3.7) * .65, [x, y] = col(s), a = ang(s), d = -(.01 + hash(k * 9.1) * .045) * L; ctx.beginPath(); ctx.ellipse(x - Math.sin(a) * d, y + Math.cos(a) * d, L * .006, L * .004, a, 0, 6.3); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = "#28342f"; for (let k = 0; k < 18; k++) { const s = .2 + k * .036, [x, y] = bord(s, -1), a = ang(s), h = L * (.016 - k * .0006); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * L * .01, y + Math.sin(a) * L * .01); ctx.lineTo(x + Math.sin(a) * h - Math.cos(a) * L * .004, y - Math.cos(a) * h - Math.sin(a) * L * .004); ctx.lineTo(x - Math.cos(a) * L * .012, y - Math.sin(a) * L * .012); ctx.fill(); }
    // les palettes du côté proche, avec leurs « doigts » (les os de la nageoire)
    for (const [f, s, lon] of [[pAr, .56, .14], [pAv, .28, .22]]) { ctx.fillStyle = degradeV(bord(s, 1)[1], bord(s, 1)[1] + L * lon * .9, [[0, MOSA.flanc], [1, MOSA.dos]]); ctx.fill(f);
}
    // 4. la tête : les dents coniques, la narine, l'œil sous son arcade, le pli de la gueule
    const dent = (x, y, h, bas) => { const T = bas ? J : H, [a, b] = T(x - .008, y), [c, d] = T(x + .002, y + (bas ? -h : h)), [e, f] = T(x + .008, y); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, f); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    ctx.fillStyle = "#f2ecd8"; ctx.strokeStyle = "rgba(40,30,20,.45)"; ctx.lineWidth = lw * .5;
    for (let k = 0; k < 9; k++) { const u = k / 8, x = .228 - u * .155; dent(x, .006 + u * .006, .03 - u * .01 + (k % 3 === 1 ? .006 : 0), false); }
    for (let k = 0; k < 9; k++) { const u = k / 8, x = .226 - u * .17; dent(x, .016 + u * .004, .026 - u * .008 + (k % 3 === 2 ? .005 : 0), true); }
    ctx.fillStyle = "rgba(10,14,12,.8)"; ctx.beginPath(); ctx.ellipse(...H(.215, -.02), L * .006, L * .003, na - .2, 0, 6.3); ctx.fill();
    ctx.strokeStyle = "rgba(15,20,18,.55)"; ctx.lineWidth = lw * 1.3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(...H(.1, -.058)); ctx.quadraticCurveTo(...H(.075, -.066), ...H(.05, -.056)); ctx.stroke();
    ctx.fillStyle = "#d9a62e"; ctx.beginPath(); ctx.arc(...H(.077, -.044), L * .011, 0, 6.3); ctx.fill(); ctx.strokeStyle = MOSA.trait; ctx.lineWidth = lw * .8; ctx.stroke();
    ctx.fillStyle = "#0b0d0c"; ctx.beginPath(); ctx.ellipse(...H(.078, -.044), L * .0032, L * .009, na, 0, 6.3); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.arc(...H(.073, -.049), L * .0028, 0, 6.3); ctx.fill();
    
    ctx.strokeStyle = "rgba(15,20,18,.28)"; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(...H(-.005 - k * .014, -.03)); ctx.quadraticCurveTo(...H(-.012 - k * .014, .005), ...H(-.005 - k * .014, .035)); ctx.stroke(); }
  }
  window.__drawMosa = drawMosa;
  const ds = drawShark; drawShark = function () { if (!window.__sansRequin) ds(); };
  const db = drawBrulures;
  drawBrulures = function (x0, x1) { db(x0, x1); const g = window.__megaVu; if (g) { ctx.save(); ctx.translate(g.x, g.y); ctx.scale(MEGA_L, MEGA_L * 1.04); ctx.fillStyle = "rgba(8,14,22,.8)"; ctx.fill(megaForme()); ctx.restore(); } const m = window.__mosa; if (m) { ctx.save(); ctx.translate(m.x, m.y + (reduit.matches ? 0 : Math.sin(time * .9) * 6)); ctx.scale(m.d, 1); drawMosa(m.L, time); ctx.restore(); } };
  window.__megaIci = (x, y) => { mega = { x, y, d: 1, vx: 0 }; megaCd = 1e9; };
}).toString().replace(/^\(\) => \{/, "").replace(/\}$/, "");
await p.route("**/toto/", async (r) => { const rep = await r.fetch(); const html = await rep.text(); if (!html.includes("window.__essais={")) throw new Error("point d'injection introuvable");
  await r.fulfill({ response: rep, body: html.replace("window.__essais={", MAQUETTE + ";window.__essais={") }); });
await p.addInitScript(() => localStorage.setItem("toto-aide", "1"));
await p.goto(srv.base + "toto/"); await p.click("#bNew"); await p.waitForTimeout(400);

const tenir = (o) => p.evaluate((o) => { const E = window.__essais, P = E.P; clearInterval(window.__t); P.lvl = o.lvl; P.gates = { g1: 1, g2: 1, g3: 1 }; for (const g of E.GATES) g.hp = 0; P.habit = ""; P.evo = {};
  for (const id of ["hud", "btns", "narr", "mini", "stat", "obj", "bossbar", "aide"]) { const el = document.getElementById(id); if (el) el.style.visibility = o.hud ? "" : "hidden"; }
  window.__zoom = o.zoom || 0; window.__camCible = o.cam || null; window.__mosa = o.mosa || null;
  window.__t = setInterval(() => { P.x = o.px; P.y = o.py + Math.sin(performance.now() / 700) * 5; P.vx = 2.5; P.vy = 0; P.dang = 0; P.face = 1; P.hp = 1e5; P.hunger = 100; P.inv = 0; for (const e of E.ents) if (Math.hypot(e.x - o.px, e.y - o.py) < 1400 || (o.mosa && Math.hypot(e.x - o.mosa.x, e.y - o.mosa.y) < 1400)) e.dead = true; }, 4); }, o);
const caps = [];
// 1. gros plan, au soleil, sans interface
await tenir({ lvl: 20, px: 3300, py: 700, zoom: .68, cam: { x: 4600, y: 820 }, mosa: { x: 4520, y: 780, d: 1, L: 760 } });
await p.waitForTimeout(1500); let f = path.join(CAPT, "toto-mosa-gros-plan.png"); await p.screenshot({ path: f }); caps.push(["Le mosasaure", f]); console.log("gros plan");
// 2. la comparaison : la requin au niveau 20, le mosasaure, le mégalodon
await p.evaluate(() => { window.__megaVu = { x: 5650, y: 1000 }; });
await tenir({ lvl: 20, px: 5090, py: 830, zoom: .25, cam: { x: 4850, y: 950 }, mosa: { x: 4420, y: 800, d: 1, L: 760 } });
await p.waitForTimeout(1500); f = path.join(CAPT, "toto-mosa-tailles.png"); await p.screenshot({ path: f }); caps.push(["Requin niv. 20 (L 185), mosasaure (L 760), mégalodon (L 1080)", f]); console.log("tailles");
// 3. en jeu, avec l'interface, à la caméra du jeu
await p.evaluate(() => { window.__megaVu = null; });
await tenir({ lvl: 20, px: 4600, py: 820, hud: true, zoom: .55, mosa: { x: 4600, y: 820, d: 1, L: 760 } });
await p.evaluate(() => { const P = window.__essais.P; clearInterval(window.__t); window.__t = setInterval(() => { P.x = 4600; P.y = 820; P.vx = 2.5; P.vy = 0; P.hp = 1e5; P.hunger = 100; }, 4); window.__sansRequin = true; });
await p.waitForTimeout(1800); f = path.join(CAPT, "toto-mosa-en-jeu.png"); await p.screenshot({ path: f }); caps.push(["En jeu (le mosasaure à la place de la requin)", f]); console.log("en jeu");
const b64 = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const pl = await (await nav.newContext({ viewport: { width: 1024, height: 1200 } })).newPage();
await pl.setContent(`<body style="margin:0;background:#0b1118;font:700 24px system-ui;display:grid;grid-template-columns:1fr;gap:12px;padding:12px;width:1000px">${caps.map(([n, f]) => `<figure style="margin:0;position:relative;overflow:hidden;border-radius:10px"><img src="${b64(f)}" style="width:100%;display:block"><figcaption style="position:absolute;left:14px;top:10px;background:#f5b800;color:#16233f;padding:4px 12px;border-radius:6px">${n}</figcaption></figure>`).join("")}</body>`);
await pl.screenshot({ path: path.join(CAPT, "toto-mosa-planche.png"), fullPage: true }); console.log("planche");
if (erreurs.length) console.log("ERREURS :", [...new Set(erreurs)].join(" | "));
await nav.close(); srv.arreter();
