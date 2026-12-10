// La jauge des super pouvoirs, sous l'arène : une gemme ramassée y vole, le cran
// s'allume ; pleine, les tuiles de classe brillent (elles deviennent des boutons).
// Toucher une tuile trop tôt : la jauge refuse d'un petit coup, sans texte.
import { SUPER } from '../core/balance.js';
import { GEM } from '../render/sprites.js';
import { view } from '../render/fx.js';

const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
let shown = 0, vols = 0, built = false, gen = 0;

function build() {
  if (built) return;
  built = true;
  const seg = $('seg');
  for (let i = 0; i < SUPER.gauge; i++) seg.appendChild(document.createElement('i'));
  const ic = /** @type {HTMLCanvasElement} */ ($('gemIco'));
  ic.width = GEM.width; ic.height = GEM.height;
  ic.getContext('2d').drawImage(GEM, 0, 0);
}

function paint(pop = -1) {
  const seg = $('seg').children;
  for (let i = 0; i < seg.length; i++) {
    seg[i].classList.toggle('plein', i < shown);
    if (i === pop) { seg[i].classList.remove('pop'); void (/** @type {HTMLElement} */ (seg[i])).offsetWidth; seg[i].classList.add('pop'); }
  }
  $('jauge').setAttribute('aria-valuenow', String(shown));
}

/** À chaque image : suit la jauge de la partie (vidée par un pouvoir, remplie en fin de vague). */
export function jauge(S) {
  build();
  const g = S ? S.gauge : 0;
  if (g < shown || (g > shown + vols)) { shown = Math.max(0, g - vols); paint(); }
  const full = !!S && S.phase === 'play' && g >= SUPER.gauge;
  $('jauge').classList.toggle('pleine', full && shown >= SUPER.gauge);
  $('syn').classList.toggle('pret', full);
}

/** Une gemme ramassée en (x, y) de la page vole jusqu'au cran suivant. */
export function gemVole(x, y) {
  build();
  const seg = $('seg'), idx = Math.min(SUPER.gauge - 1, shown + vols), cible = seg.children[idx];
  if (!cible || view.reduced || vols >= 6) { shown = Math.min(SUPER.gauge, shown + 1); paint(shown - 1); return; }
  vols++;
  const r = cible.getBoundingClientRect(), c = document.createElement('canvas');
  c.className = 'gemvol';
  c.width = GEM.width; c.height = GEM.height;
  c.getContext('2d').drawImage(GEM, 0, 0);
  document.body.appendChild(c);
  const dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y;
  const a = c.animate([
    { transform: `translate(${x - 12}px, ${y - 10}px) scale(1)` },
    { transform: `translate(${x - 12 + dx * 0.5}px, ${y - 10 + dy * 0.5 - 50}px) scale(1.3)`, offset: 0.5 },
    { transform: `translate(${x - 12 + dx}px, ${y - 10 + dy}px) scale(0.8)` },
  ], { duration: 520, easing: 'cubic-bezier(.45, 0, .55, 1)' });
  const g0 = gen;
  const fin = () => { c.remove(); if (g0 !== gen) return; vols--; shown = Math.min(SUPER.gauge, shown + 1); paint(shown - 1); };
  a.onfinish = fin; a.oncancel = fin;
}

/** La jauge refuse (tuile touchée trop tôt). */
export function refus() {
  const j = $('jauge');
  j.classList.remove('non'); void j.offsetWidth; j.classList.add('non');
}

/** Nouvelle partie ou menu : jauge vide, aucune gemme en vol. */
export function jaugeZero() {
  for (const c of document.querySelectorAll('.gemvol')) c.remove();
  gen++; vols = 0; shown = 0;
  if (built) paint();
}
