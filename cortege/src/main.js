// Cortège : branche le cœur, le rendu, les commandes, le son, les écrans.
import { TICK } from './core/balance.js';
import { steer, applyChoice, resumeWave, createGame, swapHeroes, tick, topClass, touched, useSuper, canSuper, EV } from './core/game.js';
import { CLASS_KEYS, SUPER } from './core/balance.js';
import { jauge, gemVole, refus, jaugeZero } from './ui/jauge.js';
import { WORLDS, rangCarte, worldOf } from './core/worlds.js';
import { montrerCarte } from './ui/carte.js';
import { CLASS_COLORS } from './render/pixels.js';
import { initRender, layout, drawFrame } from './render/draw.js';
import { paintOutside } from './render/outside.js';
import { clearFx, finPas, fxEvent, tickFx, view } from './render/fx.js';
import { attachInput, manche } from './input/input.js';
import { setSound, soundEvent, soundOn, unlockAudio, beep } from './audio/audio.js';
import * as store from './storage/storage.js';
import { $, show, hud, synergies, showUpgrades, showRecruit, surTuile } from './ui/screens.js';
import { CLASS_TEXT } from './ui/texts.js';

/** 'menu' | 'play' | 'pause' | 'carte' | 'up' | 'over' */
let mode = 'menu';
/** @type {ReturnType<typeof createGame>|null} */
let S = null;
let acc = 0, last = performance.now();
/** Crochet des bancs : fige la logique (le dessin continue). */
let frozen = false;

store.load();
setSound(store.get().prefs.sound);

// Animations réduites (réglage du téléphone) : aucun tremblement d'écran.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
view.reduced = motion.matches;
motion.addEventListener('change', () => { view.reduced = motion.matches; });

const arena = $('arena');
initRender(/** @type {HTMLCanvasElement} */ ($('cv')));
/** Le dehors se repeint quand l'arène, la borne ou le monde changent, jamais à chaque image. */
let dehorsCle = '';
function paintDehors() {
  const r = (e) => { const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; };
  const box = r($('borne')), zone = r(arena), col = r(/** @type {HTMLElement} */ (document.querySelector('.app')));
  const w = window.innerWidth, h = window.innerHeight, world = S ? S.world : 0;
  const cle = [w, h, box.x, box.y, box.w, box.h, zone.y, zone.h, world].map(Math.round).join();
  if (cle === dehorsCle || !box.w) return;
  dehorsCle = cle;
  paintOutside(/** @type {HTMLCanvasElement} */ ($('dehors')), { w, h, box, zone, col, world, dpr: Math.min(window.devicePixelRatio || 1, 3) });
}
const relayout = () => { layout(arena.getBoundingClientRect(), S ? S.cols : 13, S ? S.rows : 19, S ? S.world : 0); requestAnimationFrame(paintDehors); };
new ResizeObserver(relayout).observe(arena);
relayout();

// ---------- Partie ----------
function newGame() {
  S = createGame({ seed: Date.now() >>> 0, slow: store.get().prefs.slow });
  cap = null;
  clearFx();
  jaugeZero();
  acc = 0;
  relayout();
  drain();
  mode = 'play';
  show(null);
  last = performance.now();
  montrerGeste();
}

/**
 * Le geste de départ se MONTRE : un doigt balaie l’arène tant que le joueur n’a jamais
 * tourné. Il part au premier virage (retenu) ou au bout de 4 s (il reviendra).
 */
let gesteT = 0;
function montrerGeste() {
  const g = $('geste');
  clearTimeout(gesteT);
  if (store.get().seen.geste) { g.hidden = true; return; }
  g.hidden = false;
  gesteT = setTimeout(() => { g.hidden = true; }, 4000);
}
function gesteFait() {
  if (store.get().seen.geste) return;
  store.setSeen('geste', true);
  clearTimeout(gesteT);
  $('geste').hidden = true;
}

/** Les événements de la partie vont au dessin et au son. */
function drain() {
  const E = S.ev;
  for (let i = 0; i < E.n; i++) {
    const e = E.list[i];
    if (e.k === EV.world) { relayout(); store.atteint(rangCarte(S.world)); } // nouveau sol, et le lieu le plus loin
    if (e.k === EV.gem && mode !== 'menu') { const r = $('cv').getBoundingClientRect(), u = r.width / S.cols; gemVole(r.left + e.x * u, r.top + e.y * u); }
    fxEvent(e, S);
    soundEvent(e);
    buzz(e);
  }
  E.n = 0;
  finPas();
}

/** Vibration courte quand le cortège souffre, là où le téléphone sait vibrer. */
let lastBuzz = 0;
function buzz(e) {
  if (!navigator.vibrate) return;
  const ms = e.k === EV.crash ? 70 : e.k === EV.heroDie ? 50 : e.k === EV.heroHit ? 15 : 0;
  if (!ms) return;
  const now = performance.now();
  if (e.k === EV.heroHit && now - lastBuzz < 250) return;
  lastBuzz = now;
  try { navigator.vibrate(ms); } catch { /* refusé : rien */ }
}

/**
 * Après un chef, quand le lieu change sur la route (pas au retour au village) : la carte,
 * 3 s sans un mot, puis les améliorations. Le moteur attend, comme pendant les améliorations.
 */
let passerCarte = null;
function afterLogic() {
  if (S.phase === 'upgrade' && mode === 'play') {
    const de = rangCarte(S.world), vers = rangCarte(worldOf(S.wave + 1));
    if (vers > de) {
      mode = 'carte';
      show(null);
      const heros = S.heroes.map((h) => CLASS_COLORS[h.cls]);
      passerCarte = montrerCarte({ de, vers, loin: store.get().loin, heros, reduit: view.reduced }, () => { passerCarte = null; if (mode === 'carte') ameliorations(); });
      return;
    }
    ameliorations();
  } else if (S.phase === 'over' && mode === 'play') {
    mode = 'over';
    gameOver();
  }
}

function ameliorations() {
  mode = 'up';
  const vu = store.get().seen, demo = !vu.echange && vu.demos < 3 && S.heroes.length >= 2;
  if (demo) store.setSeen('demos', vu.demos + 1);
  showUpgrades(S, pick, (i, j) => {
    if (!store.get().seen.echange) store.setSeen('echange', true);
    swapHeroes(S, i, j); drain(); synergies(S);
  }, demo);
}

function pick(i) {
  if (mode !== 'up' || !S.choices) return;
  const id = S.choices[i], before = new Set(S.heroes);
  if (!applyChoice(S, i)) return;
  drain();
  synergies(S);
  // Une recrue : l'écran reste ouvert le temps de la voir arriver (et fusionner).
  if (id.startsWith('recruit:')) showRecruit(S, before, resume);
  else resume();
}

function resume() {
  if (mode !== 'up' || !resumeWave(S)) return;
  drain();
  mode = 'play';
  show(null);
  last = performance.now();
}

function gameOver() {
  const { prev, rec } = store.recordGame({ score: S.score, wave: S.wave });
  $('goS').textContent = String(S.score);
  const lieu = WORLDS[S.world].name + (S.loop ? ', ' + (S.loop + 1) + 'e tour' : '');
  $('goD').textContent = 'Tombé dans ' + lieu.charAt(0).toLowerCase() + lieu.slice(1);
  $('stWave').textContent = String(S.wave);
  $('stKills').textContent = String(S.kills);
  $('stRec').textContent = String(S.recruited);
  const top = topClass(S);
  $('stTop').textContent = CLASS_TEXT[top].name + ' ×' + S.peak[top];
  $('goR').textContent = rec ? 'Nouveau record !' : 'Record : ' + prev;
  setTimeout(() => { if (mode === 'over') show('go'); }, 600);
}

function togglePause() {
  if (mode === 'play') { mode = 'pause'; show('pause'); return true; }
  if (mode === 'pause') { mode = 'play'; show(null); last = performance.now(); return true; }
  return false;
}

function toMenu() {
  mode = 'menu';
  S = null;
  clearFx();
  jaugeZero();
  synergies(null);
  hud(0, 0);
  records();
  show('menu');
}

function records() {
  const d = store.get();
  $('recs').textContent = 'Record : ' + d.best;
  $('oSlow').setAttribute('aria-pressed', String(d.prefs.slow));
}

// ---------- Boucle : logique à pas fixe (60 Hz), dessin à chaque image ----------
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
  last = now;
  // Arrêt sur image (1.5.0) : la logique attend, le dessin et les effets continuent.
  if (view.arret > 0) { view.arret = Math.max(0, view.arret - dt); if (S && mode === 'play') acc = 0; }
  else if (S && mode === 'play' && !frozen) {
    acc += dt;
    let steps = 0;
    while (acc >= TICK && steps < 10) {
      tenirCap();
      tick(S, TICK);
      acc -= TICK;
      steps++;
      drain();
      if (S.phase !== 'play') { acc = 0; break; }
    }
    if (steps >= 10) acc = 0;
    afterLogic();
    hud(S.wave, S.score);
    synergies(S);
  }
  jauge(mode === 'menu' || mode === 'over' ? null : S);
  if (mode === 'play' && S && S.gauge >= SUPER.gauge && !store.get().seen.pouvoir) bulle();
  if (mode !== 'pause') tickFx(dt);
  drawFrame(S, mode === 'play' ? acc * 1000 : 0, now / 1000);
}

// ---------- Super pouvoirs : une tuile touchée, ou les touches 1 à 4 ----------
/** Première jauge pleine d'un joueur : une bulle (créée ici : Pages peut servir l'ancienne
 * page avec ce script) et une vibration, une seule fois ; elle part au premier pouvoir ou après 8 s. */
function bulle() {
  store.setSeen('pouvoir', true);
  const a = document.createElement('div');
  a.className = 'astuce'; a.id = 'astuce'; a.setAttribute('role', 'status');
  a.textContent = 'Jauge pleine ! Touche une classe pour lancer son pouvoir';
  $('jauge').appendChild(a);
  try { if (navigator.vibrate) navigator.vibrate([40, 60, 40]); } catch { /* refusé : rien */ }
  setTimeout(() => a.remove(), 8000);
}

function lancer(k) {
  if (mode !== 'play' || !S) return;
  document.getElementById('astuce')?.remove();
  if (!canSuper(S, k)) { refus(); return; }
  useSuper(S, k);
  drain();
}
surTuile(lancer);
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || mode !== 'play') return;
  const i = '1234'.indexOf(e.key);
  if (i >= 0) { e.preventDefault(); lancer(CLASS_KEYS[i]); }
});

// ---------- Le manche : un cap tenu ----------
/**
 * Le cap demandé au manche est redonné au cœur à chaque pas tant que le pouce le tient
 * (un virage impossible maintenant part dès qu'il le devient). Lâché, un cap pas encore
 * atteint tient encore un court instant : un coup de doigt vers l'arrière finit son
 * demi-tour (deux virages) au lieu de s'arrêter au premier.
 */
let cap = null, capJusqua = 0;
function tenirCap() {
  if (manche.dir) { cap = manche.dir; capJusqua = S.time + 99; }
  if (!cap) return;
  if ((S.dir.x === cap[0] && S.dir.y === cap[1] && !manche.dir) || S.time > capJusqua) { cap = null; return; }
  steer(S, cap[0], cap[1]);
}
function capDonne(dx, dy, tenu) {
  if (mode !== 'play') return;
  cap = [dx, dy];
  capJusqua = tenu ? S.time + 99 : S.time + 0.7;
  steer(S, dx, dy);
  gesteFait();
}

// ---------- Commandes ----------
attachInput({
  surface: arena,
  canTurn: () => mode === 'play',
  onTurn: (dx, dy) => capDonne(dx, dy, false),
  onSteer: capDonne,
  mancheEl: $('manche'),
  onTouch: () => { if (mode === 'play') touched(S); },
  onPause: togglePause,
});
addEventListener('pointerdown', unlockAudio, { capture: true });
addEventListener('keydown', unlockAudio, { capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') togglePause(); });

$('bPlay').addEventListener('click', () => newGame());
$('oSlow').addEventListener('click', () => { store.setPref('slow', !store.get().prefs.slow); records(); });
$('bAgain').addEventListener('click', () => newGame());
$('bMenu').addEventListener('click', toMenu);
$('bQuit').addEventListener('click', toMenu);
$('bResume').addEventListener('click', togglePause);
$('pz').addEventListener('click', togglePause);


const sb = $('snd');
const setSndBtn = () => { sb.setAttribute('aria-label', soundOn() ? 'Son' : 'Muet'); sb.setAttribute('aria-pressed', String(soundOn())); };
setSndBtn();
sb.addEventListener('click', () => {
  setSound(!soundOn());
  store.setPref('sound', soundOn());
  setSndBtn();
  beep(660, 0.06);
});

// ---------- Gestes du navigateur ----------
// Pas de zoom par double appui ni par pincement (iPhone) dans un jeu tactile.
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// Le geste retour d'Android pendant une partie ouvre la pause, un second la referme
// (même bloc que les autres jeux, chercher « geste retour »). Deux entrées
// d'historique « gardes » posées sur un TOUCHER, jamais dans popstate : Chrome
// saute au retour une entrée posée sans geste. Hors partie, retour = quitter.
{
  const enPartie = () => mode === 'play' || mode === 'pause' || mode === 'up' || mode === 'carte';
  const niveau = () => (history.state && history.state.garde) || 0;
  let dernier = niveau();
  const poser = () => { if (!enPartie()) return; while (niveau() < 2) history.pushState({ garde: niveau() + 1 }, ''); dernier = 2; };
  addEventListener('pointerdown', poser, true);
  addEventListener('keydown', poser, true);
  addEventListener('popstate', () => {
    const n = niveau(), recule = n < dernier;
    dernier = n;
    if (!recule) return;
    if (!enPartie()) { history.go(-(n + 1)); return; }
    if (mode === 'play' || mode === 'pause') togglePause();
  });
}

// ---------- Hors ligne et mises à jour ----------
// Un rechargement ne redemande pas sw.js : update() à l'ouverture et à chaque retour
// sur l'onglet. Une nouvelle version ne recharge JAMAIS la page d'elle-même : le
// bandeau du menu propose de recharger, entre deux parties.
if ('serviceWorker' in navigator) {
  const avait = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait) $('maj').hidden = false; });
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const maj = () => { reg.update().catch(() => {}); };
    maj();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) maj(); });
  }).catch(() => {});
  navigator.serviceWorker.ready.then((reg) => {
    if (!reg.active) return;
    const canal = new MessageChannel();
    canal.port1.onmessage = (e) => { $('version').textContent = 'Version ' + String(e.data).replace('cortege-', ''); };
    reg.active.postMessage('version', [canal.port2]);
  }).catch(() => {});
}
$('recharger').addEventListener('click', () => location.reload());

// ---------- Installer : sur le menu tant que le jeu n'est pas installé ----------
/** @type {any} */
let invitation = null;
const installe = () => matchMedia('(display-mode: standalone)').matches || /** @type {any} */ (navigator).standalone === true;
const majInstaller = () => { $('installer').hidden = installe(); if (installe()) $('aide-installer').hidden = true; };
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitation = e; majInstaller(); });
addEventListener('appinstalled', () => { invitation = null; majInstaller(); });
$('installer').addEventListener('click', () => {
  if (invitation) { const i = invitation; invitation = null; i.prompt(); i.userChoice?.then(majInstaller, majInstaller); return; }
  $('aide-installer').textContent = /iPhone|iPad|iPod/.test(navigator.userAgent)
    ? 'Sur iPhone : touche Partager, puis « Sur l’écran d’accueil ».'
    : 'Ouvre le menu du navigateur, puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».';
  $('aide-installer').hidden = !$('aide-installer').hidden;
});
majInstaller();

records();
requestAnimationFrame(frame);

// Crochets de test (bancs Playwright).
/** @type {any} */ (window).__cortege = { get S() { return S; }, get mode() { return mode; }, newGame, toMenu, EV, freeze(v) { frozen = !!v; }, passerCarte() { if (passerCarte) passerCarte(); } };
