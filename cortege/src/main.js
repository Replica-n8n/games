// Cortège : branche le cœur, le rendu, les commandes, le son, les écrans.
import { TICK } from './core/balance.js';
import { chooseUpgrade, createGame, queueTurn, tick, EV } from './core/game.js';
import { dailySeed, localDate } from './core/rng.js';
import { initRender, layout, drawFrame } from './render/draw.js';
import { clearFx, fxEvent, tickFx } from './render/fx.js';
import { attachInput } from './input/input.js';
import { setSound, soundEvent, soundOn, unlockAudio, beep } from './audio/audio.js';
import * as store from './storage/storage.js';
import { $, show, hud, synergies, showUpgrades } from './ui/screens.js';
import { plural } from './ui/texts.js';

/** 'menu' | 'play' | 'pause' | 'up' | 'over' */
let mode = 'menu';
/** @type {ReturnType<typeof createGame>|null} */
let S = null;
let acc = 0, last = performance.now();
/** Crochet des bancs : fige la logique (le dessin continue). */
let frozen = false;

store.load();
setSound(store.get().prefs.sound);

const arena = $('arena');
initRender(/** @type {HTMLCanvasElement} */ ($('cv')));
const relayout = () => layout(arena.getBoundingClientRect(), S ? S.cols : 13, S ? S.rows : 19, S ? S.walls : null);
new ResizeObserver(relayout).observe(arena);
relayout();

// ---------- Partie ----------
function newGame(daily) {
  const date = localDate();
  S = createGame({ seed: daily ? dailySeed(date) : (Date.now() >>> 0) });
  S.date = date;
  clearFx();
  acc = 0;
  relayout();
  drain();
  mode = 'play';
  show(null);
  last = performance.now();
}

/** Les événements de la partie vont au dessin et au son. */
function drain() {
  const E = S.ev;
  for (let i = 0; i < E.n; i++) {
    const e = E.list[i];
    fxEvent(e, S);
    soundEvent(e);
  }
  E.n = 0;
}

function afterLogic() {
  if (S.phase === 'upgrade' && mode === 'play') {
    mode = 'up';
    showUpgrades(S, pick);
  } else if (S.phase === 'over' && mode === 'play') {
    mode = 'over';
    gameOver();
  }
}

function pick(i) {
  if (mode !== 'up' || !chooseUpgrade(S, i)) return;
  drain();
  mode = 'play';
  show(null);
  last = performance.now();
}

function gameOver() {
  const { prev, rec } = store.recordGame({ score: S.score, wave: S.wave, daily: S.daily, date: S.date });
  $('goS').textContent = String(S.score);
  $('goD').textContent = 'Vague ' + S.wave + ' · ' + plural(S.kills, 'monstre', 'monstres') + (S.daily ? ' · défi du ' + S.date : '');
  $('goR').textContent = rec ? 'Nouveau record !' : 'Record : ' + prev;
  const share = $('bCopy');
  share.hidden = !S.daily;
  share.textContent = navigator.share ? 'Partager mon résultat' : 'Copier mon résultat';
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
  synergies(null);
  hud(0, 0);
  records();
  show('menu');
}

function records() {
  const d = store.get(), today = d.daily[localDate()];
  $('recs').textContent = 'Record : ' + d.best + (today != null ? ' · Défi du jour : ' + today : '');
}

// ---------- Boucle : logique à pas fixe (60 Hz), dessin à chaque image ----------
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
  last = now;
  if (S && mode === 'play' && !frozen) {
    acc += dt;
    let steps = 0;
    while (acc >= TICK && steps < 10) {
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
  if (mode !== 'pause') tickFx(dt);
  drawFrame(S, mode === 'play' ? acc * 1000 : 0, now / 1000);
}

// ---------- Commandes ----------
attachInput({
  surface: arena,
  canTurn: () => mode === 'play',
  onTurn: (dx, dy) => { if (mode === 'play') queueTurn(S, dx, dy); },
  onPause: togglePause,
});
addEventListener('pointerdown', unlockAudio, { capture: true });
addEventListener('keydown', unlockAudio, { capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') togglePause(); });

$('bPlay').addEventListener('click', () => newGame(false));
$('bDaily').addEventListener('click', () => newGame(true));
$('bAgain').addEventListener('click', () => newGame(!!(S && S.daily)));
$('bMenu').addEventListener('click', toMenu);
$('bQuit').addEventListener('click', toMenu);
$('bResume').addEventListener('click', togglePause);
$('pz').addEventListener('click', togglePause);

$('bCopy').addEventListener('click', async () => {
  const b = $('bCopy'), text = `Cortège · défi du ${S.date} : vague ${S.wave}, ${S.score} pts`;
  try {
    if (navigator.share) { await navigator.share({ text }); return; }
    await navigator.clipboard.writeText(text);
    b.textContent = 'Copié !';
  } catch (e) {
    if (e && e.name === 'AbortError') return; // partage annulé par le joueur
    b.textContent = 'Copie impossible';
  }
});

const sb = $('snd');
const setSndBtn = () => { sb.textContent = soundOn() ? 'Son' : 'Muet'; sb.setAttribute('aria-pressed', String(soundOn())); };
setSndBtn();
sb.addEventListener('click', () => {
  setSound(!soundOn());
  store.setPref('sound', soundOn());
  setSndBtn();
  beep(660, 0.06);
});

records();
requestAnimationFrame(frame);

// Crochets de test (bancs Playwright).
/** @type {any} */ (window).__cortege = { get S() { return S; }, get mode() { return mode; }, newGame, EV, freeze(v) { frozen = !!v; } };
