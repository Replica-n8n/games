import { chromium } from "playwright";
import { servir } from "./serveur.mjs";

/* Cortège : en partie, TOUT tient dans l'écran (fronton, compteurs, arène, jauge,
   tuiles), sur plusieurs tailles de téléphone. Né du 1.1.0 : la jauge ajoutée
   poussait les tuiles hors de l'écran (l'arène ne rétrécissait pas sous le plateau).
     node tools/cortege-tient.mjs */
const TAILLES = [[360, 640], [390, 700], [412, 780], [412, 870], [430, 932], [800, 600]];
const srv = await servir();
const nav = await chromium.launch();
const ko = [];
for (const [w, h] of TAILLES) {
  const p = await nav.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true });
  await p.goto(srv.base + "cortege/");
  await p.waitForSelector("#menu.show");
  await p.evaluate(() => window.__cortege.newGame());
  await p.waitForTimeout(600);
  const m = await p.evaluate(() => {
    const b = (s) => document.querySelector(s).getBoundingClientRect();
    return { syn: b("#syn").bottom, jauge: b("#jauge").bottom, cv: b("#cv").bottom, arene: b("#arena").bottom, app: document.querySelector(".app").getBoundingClientRect().height, H: innerHeight, defile: document.documentElement.scrollHeight > innerHeight + 1 };
  });
  if (m.syn > m.H + 0.5 || m.defile) ko.push(`${w}×${h} : tuiles jusqu'à ${Math.round(m.syn)} px pour ${m.H}`);
  if (Math.abs(m.app - m.H) > 1) ko.push(`${w}×${h} : la page fait ${Math.round(m.app)} px pour une fenêtre de ${m.H} (mesurée sur la fenêtre, jamais en dvh)`);
  if (m.cv > m.arene + 0.5) ko.push(`${w}×${h} : le plateau déborde de l'arène`);
  await p.close();
}
await nav.close();
srv.arreter();
if (ko.length) { console.log("✗ " + ko.join("\n✗ ")); process.exit(1); }
console.log(`✓ tout tient à l'écran sur ${TAILLES.length} tailles`);
process.exit(0);
