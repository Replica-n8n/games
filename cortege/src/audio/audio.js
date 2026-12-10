// Petits sons synthétisés (WebAudio), aucun fichier. Le contexte audio naît au
// premier geste du joueur : avant, les navigateurs le gardent muet.
import { EV } from '../core/events.js';

/** @type {AudioContext|null} */
let AC = null;
let on = true, lastHit = 0;

export function setSound(v) { on = !!v; }
export const soundOn = () => on;

export function unlockAudio() {
  try {
    AC = AC || new (window.AudioContext || /** @type {any} */ (window).webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
  } catch { AC = null; }
}

/** Une note : fréquence, durée, forme d'onde, volume, délai en secondes. */
export function beep(f, d = 0.06, type = 'square', v = 0.035, delay = 0) {
  if (!on || !AC) return;
  try {
    const t0 = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
    o.type = /** @type {OscillatorType} */ (type);
    o.frequency.value = f;
    g.gain.setValueAtTime(v, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g).connect(AC.destination);
    o.start(t0);
    o.stop(t0 + d);
  } catch { /* son indisponible : le jeu continue */ }
}

function hitBeep() {
  const n = performance.now();
  if (n - lastHit > 70) { lastHit = n; beep(440 + Math.random() * 120, 0.04); }
}

export function soundEvent(e) {
  switch (e.k) {
    case EV.recruit: beep(660, 0.08); beep(990, 0.1, 'square', 0.035, 0.07); break;
    case EV.crash: beep(120, 0.25, 'sawtooth', 0.06); break;
    case EV.heroHit: beep(170, 0.07, 'square', 0.05); break;
    case EV.hitSound: hitBeep(); break;
    case EV.ring: beep(220, 0.12, 'triangle', 0.05); break;
    case EV.kill: if (e.boss) beep(330, 0.3, 'square', 0.06); break;
    case EV.heroDie: beep(150, 0.2, 'sawtooth', 0.05); break;
    case EV.cleared: beep(523, 0.1); beep(784, 0.15, 'square', 0.035, 0.09); break;
    case EV.world: beep(392, 0.12, 'triangle', 0.05); beep(523, 0.12, 'triangle', 0.05, 0.12); beep(659, 0.2, 'triangle', 0.05, 0.24); break;
    case EV.orb: beep(880, 0.06, 'sine', 0.025); break;
    case EV.leap: beep(140, 0.08, 'sine', 0.04); break;
    case EV.fuse: beep(523, 0.1, 'square', 0.05); beep(659, 0.1, 'square', 0.05, 0.09); beep(784, 0.1, 'square', 0.05, 0.18); beep(1047, 0.25, 'square', 0.05, 0.27); break;
    case EV.encircle: beep(196, 0.18, 'sawtooth', 0.06); beep(392, 0.12, 'square', 0.05, 0.08); beep(784, 0.22, 'square', 0.05, 0.16); break;
    case EV.beam: beep(1200, 0.05, 'sawtooth', 0.03); break;
    case EV.bastion: beep(160, 0.15, 'square', 0.06); beep(320, 0.1, 'square', 0.04, 0.06); break;
    case EV.revive: beep(587, 0.08, 'triangle', 0.05); beep(880, 0.14, 'triangle', 0.05, 0.08); break;
    case EV.assist: beep(520, 0.06, 'triangle', 0.05); break;
    // La gemme monte d'une note à chaque cran de la jauge.
    case EV.gem: beep(880 + e.n * 70, 0.05, 'triangle', 0.035); break;
    case EV.super: beep(262, 0.12, 'square', 0.05); beep(392, 0.12, 'square', 0.05, 0.08); beep(523, 0.12, 'square', 0.05, 0.16); beep(784, 0.3, 'square', 0.05, 0.24); break;
    case EV.impact: beep(e.cls === 'meteore' ? 70 : 110, 0.3, 'sawtooth', 0.07); break;
    case EV.shock: beep(90, 0.35, 'sawtooth', 0.07); beep(180, 0.2, 'square', 0.05, 0.05); break;
    case EV.over: beep(200, 0.2, 'sawtooth'); beep(130, 0.4, 'sawtooth', 0.035, 0.18); break;
  }
}
